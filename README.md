# GWQVM — GWQ 工作室出品的虚拟机管理器

对标 VMware 的桌面虚拟机管理器，QEMU 后端。三端发布：Windows 桌面端（Electron）、Linux 桌面端（deb/rpm）、Android APK（Limbo 内核）。

## 当前版本：1.5.5（2026-12-13）

本版重点：
- **逃逸防护盾**：C 语言原生进程 `gwq-guard` 实时盯守 QEMU，发现异常子进程立即击杀并强制终止该虚拟机（源码见 `tools/guard/guard.c`，Windows/Linux 二进制已附）。
- **个性化窗口**：强调色 / 亚克力 / 动画速度 / 字号 / 界面密度。
- **安全启动（Secure Boot）**：EDK2 secure 固件 + 微软 PK/KEK/db，Standard Mode；检测并入「一键体检」。
- **TPM 2.0**：内置 ibmswtpm2 后端。
- **软件内更新**：内置官方发布页地址，启动与手动检查时严格比对版本，不一致才弹更新窗；下载后自动退出并拉起安装程序。

## 安装包下载（官网全量直链）

见 [RELEASES.md](RELEASES.md)（Windows exe / Android apk / Linux deb+rpm / 引擎包 / 源码包）。

> 说明：GitHub 单文件上限 100 MB，Windows 安装包（约 124 MB）无法直接入库，安装包统一走官网直链下载。

## 目录

- `windows/` — Windows 桌面端源码（Electron + Node）
- `linux/` — Linux 桌面端源码
- `android/` — Android APK 源码与打包脚本
- `website/` — 官网单页
- `tools/guard/` — 逃逸防护盾（C 语言）

## 署名

GWQ 工作室 · GWQVM
