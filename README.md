# Gnome Monitor

GNOME 顶栏资源监控扩展，基于 Resource Monitor 独立维护，支持 **GNOME 43、48 和 51**，适用于 Debian 12、Debian 13 与 Arch Linux。

## 一键安装或更新

在已登录 GNOME 的桌面终端中，以普通用户执行。

```sh
curl -fsSL https://raw.githubusercontent.com/XARKUR/gnome-monitor/main/install.sh | sh
```

首次安装后启用扩展。更新前备份旧版，保留监控设备、显示偏好与用户选择的启用状态。原版 Resource Monitor 同时启用时，安装器会关闭原版，避免重复监控。安装完成后注销并重新登录加载新版本。

也可以克隆或下载项目，查看源码后执行 `./install.sh`。从已下载的源码安装无需联网或 Git。不要给整个安装命令加 sudo。

安装前预览可运行以下命令。

```sh
./install.sh --dry-run
# 或在线预览
curl -fsSL https://raw.githubusercontent.com/XARKUR/gnome-monitor/main/install.sh | sh -s -- --dry-run
```

## 功能

- CPU、内存、交换区、磁盘、网络和温度等可选指标。
- AMD、Intel 显卡通过驱动的 sysfs 接口采集数据，NVIDIA 使用 `nvidia-smi`。
- 显卡型号从驱动或本地 PCI 数据库自动识别，结合子设备编号匹配具体型号。
- 设备列表使用识别出的型号。默认顶栏名称跟随识别结果，也支持自定义标签。
- AMD、Intel PCI 显卡使用 PCI 地址保存设备选择，采样路径也固定到对应 PCI 设备，避免重启后 `card0`、`card1` 编号变化造成独显与核显数据错配。
- GPU 图标后不显示多余的前导圆点，指标之间保留分隔符。
- 读数缺失时显示不可用标记，具体可用指标取决于显卡及驱动提供的接口。
- 显存数值默认使用 GiB（1024³ 字节），不跟随全局十进制单位设置；设置中也可选 MiB、自动缩放或百分比。

首次安装后可右键顶栏监控区域打开设置，选择磁盘、网卡、GPU 和温度传感器。默认提供 CPU、内存等基础显示；更新不会重新应用示例预设。

旧版 GPU 与温度选择会按保存的硬件型号迁移，保留监控开关和自定义标签；若多张同型号显卡无法区分，或旧型号已经不存在，旧选择不会猜测绑定到另一张卡，请在设置中重新选择。GPU 利用率读取驱动的忙碌百分比，显存读取驱动的 VRAM 用量；显存占满不代表计算单元始终忙碌，集成显卡的共享系统内存也不等于独立 VRAM。

## 依赖

安装入口需要 Python 3.9+、GNOME Shell、GJS、`gsettings` 和 `glib-compile-schemas`。完整 GNOME 桌面通常已经具备这些组件。

```sh
# Debian 12 / 13
sudo apt install python3 gjs libglib2.0-bin

# Arch Linux
sudo pacman -S --needed python gjs glib2
```

安装器以当前用户运行，系统依赖通过发行版包管理器自行补齐。运行扩展无需 Python、Node.js 或编译工具。自动型号识别读取 Debian 的 `/usr/share/misc/pci.ids` 或 Arch 的 `/usr/share/hwdata/pci.ids`；数据库缺失或未收录时回退到设备编号。NVIDIA 驱动和 `nvidia-smi` 由系统提供。

## 安装位置与设置

用户扩展目录为 `${XDG_DATA_HOME:-~/.local/share}/gnome-shell/extensions/resource-monitor@system.local/`。

内部 UUID 继续使用 `resource-monitor@system.local`，设置 schema 为 `org.gnome.shell.extensions.system-resource-monitor`。重命名保留这两个标识，已有安装可以直接更新。

备份位于 `${XDG_DATA_HOME:-~/.local/share}/gnome-extension-project-backups/resource-monitor@system.local/`。文件替换失败时会恢复原目录，启用状态修改失败时会恢复原列表。

卸载前在“扩展”应用中停用，然后执行以下命令。已保存的监控偏好可供下次安装继续使用。

```sh
gnome-extensions uninstall resource-monitor@system.local
```

这是独立发布的分支，后续使用项目安装命令更新。扩展网站可能对这个本地 UUID 提示未收录。

## 可选预设

公开示例位于 `profiles/example.json`。需要自定义时复制为 `profiles/current.json`，该文件被 Git 忽略。主动应用预设使用以下命令。

```sh
python3 project.py preset --apply
```

设备标识、文件路径和用户设置保存在本机，不随公共仓库分发。

## 开发与验证

```sh
python3 project.py check
python3 project.py package             # GNOME 48 / 51
python3 project.py package --shell 43  # GNOME 43
```

开发检查另需 Node.js、GJS、GTK4 introspection 和 GLib 工具。测试使用临时目录和内存设置后端，覆盖设备解析、显卡命名、异步取消与乱序、指标转换、图标、翻译、打包及安装更新。

安装器根据 GNOME Shell 主版本选择加载方式。GNOME 43 使用独立的旧式入口，GNOME 48、51 使用 ESM 入口。三个版本共用采样、界面和设置。

在 Debian 12 的独立 GNOME 43.9 会话验证了顶栏采样和设置窗口，也已完成 GNOME 48.7、51.1 会话加载和 AMD 数据采样检查；完整多屏、缩放和硬件组合仍需实际验证。具体边界见 `VALIDATION.json`。

## 来源与许可

基于 Giuseppe Silvestro / 0ry0n 的 [Resource Monitor](https://github.com/0ry0n/Resource_Monitor)，来源提交记录于 `upstream.lock.json`。代码采用 GPL-3.0-or-later，内置图标保留 CC0 声明。原作者、翻译者与来源信息保留在 `AUTHORS`、`NOTICE` 和源码中。
