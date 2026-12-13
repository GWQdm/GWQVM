# GWQVM 完整源代码获取说明

本仓库放置了核心源码与构建脚本。**完整源码包**（Windows / Linux / Android 三端全部源码 + 官网 + 防护盾 guard.c）通过以下方式获取：

- 随软件附带：安装 GWQVM 1.5.5 后，安装目录 `resources/source/GWQVM-source.zip`
- 官网下载：https://aka.doubaocdn.com/s/51lxyVCzfO

仓库内已放置：

- `tools/guard/guard.c` — 逃逸防护盾 C 语言源码（1.5.5 新增，核心安全组件）
- `windows/package.json` / `linux/package.json` — 桌面端打包配置
- `windows/main/preload.js` — 渲染层 API 白名单
- `windows/main/health.js` — 一键体检（含安全启动检测项）
- `android/build_apk.sh` — Android APK 无 Gradle 打包脚本
- `README.md` / `RELEASES.md` — 版本说明与全部安装包直链

> 说明：GitHub 连接器不支持二进制入库（Contents API 单文件上限 100 MB，且推送通道按文本处理），因此 exe / apk / deb / rpm 与完整源码 zip 走官网直链；如需仓库内直存二进制，可在 GitHub 网页端手动上传 Release 附件。
