#!/usr/bin/env bash
# GWQVM Android 打包脚本（无 Gradle，纯 SDK 工具链）
set -euo pipefail
cd "$(dirname "$0")"

JAVA_HOME=/home/user/build-tools/jdk-17.0.21.1+2
SDK=/home/user/build-tools/sdk
BT=$SDK/build-tools/34.0.0
AJAR=$SDK/platforms/android-34/android.jar
export JAVA_HOME
export PATH="$JAVA_HOME/bin:$BT:$PATH"

VER_NAME=1.5.5
VER_CODE=155
OUTGWQ=GWQVM-Android-$VER_NAME.apk

# 每次出包把版本号同步进清单，避免 APK 里还是旧版本号（aapt2 的 --version-* 会被清单属性覆盖）
sync_manifest_version() {
  python3 - "$VER_NAME" "$VER_CODE" <<'EOP'
import re,sys
name,code=sys.argv[1],sys.argv[2]
p='AndroidManifest.xml'
s=open(p,encoding='utf-8').read()
s=re.sub(r'android:versionCode="[^"]*"','android:versionCode="%s"'%code,s)
s=re.sub(r'android:versionName="[^"]*"','android:versionName="%s"'%name,s)
open(p,'w',encoding='utf-8').write(s)
EOP
}
sync_manifest_version

echo "== 1/7 aapt2 compile =="
rm -rf build/gen build/classes build/dex build/res.zip build/base.apk build/app-unsigned.apk build/app-aligned.apk
mkdir -p build/gen build/classes build/dex
aapt2 compile --dir res -o build/res.zip

echo "== 2/7 aapt2 link =="
aapt2 link -o build/base.apk \
  -I "$AJAR" \
  --manifest AndroidManifest.xml \
  --java build/gen \
  --min-sdk-version 24 --target-sdk-version 34 \
  --version-code $VER_CODE --version-name $VER_NAME \
  -A assets \
  --auto-add-overlay \
  build/res.zip

echo "== 3/7 javac =="
find src build/gen -name '*.java' > build/sources.txt
javac -encoding UTF-8 -source 8 -target 8 -nowarn \
  -cp "$AJAR" -d build/classes @build/sources.txt

echo "== 4/7 d8 =="
d8 --release --min-api 24 --lib "$AJAR" --output build/dex $(find build/classes -name '*.class')

echo "== 5/7 合成 dex =="
cp build/base.apk build/app-unsigned.apk
(cd build/dex && zip -q -X ../app-unsigned.apk classes.dex)

echo "== 6/7 zipalign =="
zipalign -f -p 4 build/app-unsigned.apk build/app-aligned.apk

echo "== 7/7 apksigner =="
apksigner sign \
  --ks build/gwq-debug.jks --ks-pass pass:gwqvm2026 --key-pass pass:gwqvm2026 --ks-key-alias gwq \
  --v1-signing-enabled false --v2-signing-enabled true --v3-signing-enabled true \
  --out "$OUTGWQ" build/app-aligned.apk
apksigner verify --print-certs "$OUTGWQ" | head -5
ls -lh "$OUTGWQ"
