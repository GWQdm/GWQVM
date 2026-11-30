# GWQVM
下载链接：https://4kn1bh9hmb0jr.doubao.link/app/app_17k2f7sht6a/#download
GWQVM — 亚克力材质虚拟机管理软件
由 GWQ 工作室 出品 · 基于开源 QEMU 虚拟化引擎
GWQVM 是一款现代化的 Windows 桌面虚拟机管理软件，提供与 VMware 一致的虚拟机创建、设置与运行体验，界面采用 亚克力（Acrylic）材质，支持深色 / 浅色 / 跟随系统三种主题与细腻动画。⚠️ 重要说明（请先阅读）
• GWQVM 是虚拟机管理前端（图形界面），本身不包含 QEMU 运行时。 要真正运行虚拟机，可通过应用内「下载 QEMU」自动下载安装，或在「设置」中一键识别已安装的 QEMU / 手动指定 qemu-system-x86_64.exe 路径。QEMU 也可在 https://www.qemu.org/download/#windows 手动下载（Windows 版本由 qemu.weilnetz.de 提供）。
• 本软件按「现状」（AS IS）免费提供，不附带任何担保。使用前请阅读并同意《GWQVM 软件许可与免责协议》（首次启动及安装程序中均会展示）。
• 对 Windows / Linux / macOS 客户机系统的兼容性取决于 QEMU 后端与固件（BIOS / UEFI / OVMF）自身的支持情况。macOS 客户机通常需要 OpenCore 引导与 AppleSMC OSK，属于高级用法。✨ 功能特性
• VMware 式新建向导：选择操作系统（Windows / Linux / macOS 全版本）→ 命名 → 处理器与内存 → 磁盘 → 安装介质 → 网络与显示 → 汇总。
• 深度自定义设置：处理器（核心/插槽/线程/CPU 模型/加速模式/主板）、内存（含「硬盘转运行内存」）、磁盘（容量/格式/总线/缓存，支持多块磁盘）、光驱、网络、显示（显卡/显存/分辨率）、声音、USB、共享文件夹、启动顺序、固件（UEFI/BIOS）、高级 QEMU 参数。
• GWQVM BIOS：为虚拟机固件（SeaBIOS / OVMF）打补丁，开机时 BIOS 首行显示 GWQVM，随后是正常的 BIOS 文字（内存、磁盘、启动信息等）。这是对固件 ROM 的真实修改，不是开机动画。可在虚拟机「设置 → 启动」中开关。
• 内嵌显示：虚拟机画面内嵌在主窗口中（基于 VNC），不弹独立窗口。
• 全屏模式：支持 VMware 式全屏，鼠标触碰顶部自动滑出工具栏（退出全屏/关机/重启/睡眠/强制关机/强制重启/快照等），支持鼠标捕捉与释放。
• 完整电源控制：关机（ACPI）、重启、暂停、继续、强制关机、强制重启、重启进 BIOS、Ctrl+Alt+Del、快照（保存/恢复/删除）。
• CPU 虚拟化检测：启动时检测主机 CPU 虚拟化状态；未开启时提示并自动回退到 TCG 软件模拟，并支持「确定（以后不再提醒）」。
• QEMU 一键识别：设置中可「一键识别」全盘扫描 qemu-system-x86_64.exe，找到即停止并自动添加；未找到时提供重新检测 / 手动添加 / 下载 / 取消。
• 应用内下载 QEMU：带进度条直接从应用内下载 QEMU 安装程序，下载完成可一键运行安装。
• 下载管理器：右下角悬浮下载球，点击查看下载列表，支持暂停 / 继续 / 取消；QEMU 与镜像下载统一管理，关闭窗口下载自动转入后台继续。
• 镜像库：按 Windows / Linux / macOS 分类，共 39 个版本；支持 macOS 26 Tahoe。Linux 官方直链在应用内全速下载（不限速，支持暂停/继续）；Windows / macOS 官方不提供 ISO 直链，一键跳转官网获取。
• 真实品牌图标：Windows / Apple（macOS）/ Linux 客户机使用对应的官方 Logo（微软四格窗、苹果标志、Linux 企鹅 Tux），而非表情符号。
• 硬盘转运行内存：允许为虚拟机分配超过物理内存的容量，超出部分由硬盘页面文件承载（带风险提示）。
• 磁盘格式：qcow2 / vmdk / vdi / raw / vhdx，qcow2 支持快照与动态增长。
• 亚克力材质 UI：深色 / 浅色 / 跟随系统，动画细节丰富。
• iOS 27 液态玻璃效果（设置 → 外观 可开关，默认关闭）：实时流动的彩色液态玻璃质感。
• 首次运行配置向导：欢迎 → 免责协议 → QEMU 配置 → 主题 → 完成。
• 安装程序：NSIS 安装包，内置免责协议页面、开始菜单/桌面快捷方式、可自定义安装目录。📦 构建
前置要求：Node.js（≥ 18）与 npm。
bash
自动换行
复制
npm install
npm run dist          # 生成 dist/GWQVM-Setup-1.0.0.exe
npm start             # 开发模式直接运行
构建产物位于 dist/ 目录。首次构建时 electron-builder 会联网下载打包工具（NSIS、winCodeSign 等）。
应用图标由 scripts/gen-icon.js 纯 Node 脚本生成（无第三方依赖），运行 node scripts/gen-icon.js 可重新生成 assets/icon.png 与 assets/icon.ico。🗂 项目结构
代码块
自动换行
复制
gwqvm/
├── main/            # Electron 主进程
│   ├── main.js      # 窗口、IPC
│   ├── preload.js   # 安全桥接
│   ├── core.js      # 系统信息、持久化
│   ├── qemu.js      # QEMU 检测、预设
│   ├── args.js      # QEMU 命令行生成
│   ├── vnc.js       # 内嵌 VNC (RFB) 客户端
│   └── runner.js    # 会话管理、QMP 电源控制
├── renderer/        # 界面
│   ├── index.html / styles.css / app.js
├── assets/          # 图标、免责协议
├── build/           # electron-builder 资源（license.txt）
└── scripts/         # 图标生成等工具🔧 常见问题
Q：启动时提示「未找到 QEMU」？ A：安装 QEMU 或在「设置」中指定 qemu-system-x86_64.exe 路径。
Q：提示「未开启 CPU 虚拟化」？ A：这是正常提示。未开启时使用软件模拟（TCG），性能较低；可在主板 BIOS/UEFI 中开启 Intel VT-x / AMD-V 以提升性能。
Q：macOS 客户机无法启动？ A：macOS 虚拟化需 OpenCore 引导镜像与 AppleSMC OSK，且与 QEMU 版本、OVMF 固件有关，属于高级用法，GWQVM 不保证其可用性。📄 免责声明
本软件免费提供，按「现状」提供，不附带任何担保。使用本软件创建、运行、删除虚拟机可能造成数据丢失或系统损坏，相关风险由用户自行承担。详见安装程序或应用内的《GWQVM 软件许可与免责协议》。
