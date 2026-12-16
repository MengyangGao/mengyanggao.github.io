---
title_en: "Linux Hybrid Graphics: Debugging a Desktop Freeze"
title_zh: "Ubuntu 混合显卡冻结：AMD、NVIDIA、PRIME 与 DMA Fence"
summary: "ASUS FA401KM 上的 X11 桌面冻结、DRM fence 阻塞及 AMD PrimaryGPU 配置记录。"
publish_date: 2026-12-16
modify_date: 2026-12-16
tags: [linux, ubuntu, amd, nvidia, gpu, prime, drm, xorg, power-management, debugging]
draft: false
---

2026 年 12 月 16 日，我在新配置的 Ubuntu 开发环境上第二次遇到了桌面冻结。第一次发生在拔掉 USB 鼠标之后，第二次发生在 GNOME 设置中将 Power Saver 切换为 Balanced 后。鼠标光标依然可以移动，但窗口不再更新，悬停与点击都没有反馈。

在 ChatGPT 和 Kimi Code 的辅助下，我检查了内核日志，并新增了一个 Xorg 配置，让 AMD 负责桌面渲染，NVIDIA 用于 CUDA 和按需图形渲染。这里记录排查过程和验证结果。

## 1. 环境与现场恢复

| 项目 | 配置 |
| --- | --- |
| Laptop | ASUS TX Air FA401KM（天选 Air 2025） |
| CPU / APU | AMD Ryzen AI 7 H 350 |
| iGPU | AMD Radeon 860M |
| dGPU | NVIDIA GeForce RTX 5060 Laptop GPU（8 GB） |
| RAM / SSD | 32 GB / 2 TB |
| OS | Ubuntu 24.04.5 LTS / Windows 11 双系统 |
| Kernel | 7.0.0-44-generic（HWE） |
| BIOS | FA401KM.308 |
| NVIDIA Driver | 620.73.04 Open Kernel Modules |
| Mesa | 25.2.8 |
| Desktop | GNOME 46 / X11 |
| CUDA / PyTorch | CUDA Toolkit 13.2.86 / PyTorch 2.15.0+cu132 |

`Ctrl+Alt+F3` 进入 TTY3，登录和执行命令均正常。切回 TTY2 时桌面变黑，随后重启 GDM：

```bash
sudo systemctl restart gdm3
```

桌面恢复。重启 GDM 会结束原图形会话，未保存的工作可能丢失。

## 2. 内核日志

通过 TTY 查看日志，桌面恢复后导出故障时间段：

```bash
sudo journalctl -k -b --since "14:50" --until "15:10" --no-pager > ~/freeze.log
```

日志中的关键时间线如下（本地时间 UTC+8）：

| 时间 | 事件 |
| --- | --- |
| 14:48:09 | 开机阶段已出现 NVIDIA SBIOS/PshareStatus 报错 |
| 14:57:59 | 再次出现 NVIDIA 平台电源模式查询报错 |
| 约 14:58 | 切换 Power Saver → Balanced；桌面冻结 |
| 14:58:46–48 | NVIDIA 报错重复出现，ACPI deferred work 出现执行耗时警告 |
| 15:00:22 | DRM commit worker 被报告阻塞超过 122 秒 |
| 15:02:25 | 同一线程阻塞超过 245 秒；AMD GPU 上下文清理及 mutex 等待也出现阻塞 |
| 15:03:45 | 切换至 TTY，内核接管文本控制台 |
| 15:11:01–13 | GDM 重启，新图形会话建立 |

DRM commit worker 的调用栈（节选）：

```text
Workqueue: events_unbound commit_work
  dma_fence_default_wait
  dma_fence_wait_timeout
  drm_atomic_helper_wait_for_fences
  commit_tail
  commit_work
```

随后另一条阻塞链中出现：

```text
state:D
  drm_sched_entity_flush
  amdgpu_ctx_mgr_entity_flush
  amdgpu_flush
```

`D` 表示不可中断的等待。DRM 显示提交在等待 fence，随后 AMDGPU 上下文清理也发生阻塞。调用栈未给出 fence 的生产者。

## 3. 图形栈与混合显卡

### Driver、Graphics API 与 Display Stack

- Kernel driver：本机 AMD 使用 `amdgpu`，NVIDIA 使用 `nvidia`、`nvidia_drm`、`nvidia_modeset` 等模块。
- Userspace graphics：AMD 的 OpenGL 由 Mesa/RadeonSI 提供，NVIDIA 使用自己的 OpenGL 实现；GLVND 负责 GLX 等接口的 vendor dispatch。
- DRM/KMS：内核管理图形设备、显示模式、framebuffer、connector、CRTC 等对象，KMS 负责显示配置及扫描输出。
- Xorg / GNOME Shell：用户态图形会话与合成器，决定日常桌面如何使用图形设备。
- CUDA：NVIDIA 的计算平台，与 Xorg 选择哪块 GPU 作为默认桌面 renderer 是不同的问题。

PRIME 支持跨 GPU 共享缓冲区，渲染设备与显示输出设备可以不同。

### 实际 GPU 拓扑

通过以下命令调查实际拓扑：

```bash
prime-select query
xrandr --listproviders
nvidia-smi
lspci -nnk
```

`prime-select query` 返回 `on-demand`，但原始诊断记录显示默认 GLX Renderer 是 NVIDIA；Xorg 与 GNOME Shell 也占用 NVIDIA 显存。内屏 eDP connector 则属于 AMD。

```text
Before

GNOME / Xorg / applications
            |
       RTX 5060 (render)
            |
     PRIME / shared buffer / fence
            |
       Radeon 860M (scanout)
            |
        Internal eDP panel
```

这是 NVIDIA 主渲染、AMD 输出的 Reverse PRIME 路径，与预期的 on-demand 桌面配置不符。

### DMA-BUF 与 DMA Fence

DMA-BUF 用于跨设备共享缓冲区，DMA Fence 表示异步硬件操作的完成状态。

NVIDIA 渲染的缓冲区交给 AMD 扫描输出时，AMD 的 atomic commit 可能需要等待生产者的 fence。如果 fence 一直没有 signal，新的桌面帧便无法提交。鼠标光标可能仍由硬件 cursor plane 更新。

本机阻塞在 `drm_atomic_helper_wait_for_fences()`，与该机制一致。由于未在冻结时捕获 fence owner，NVIDIA PRIME fence 未发出完成信号目前只是首要假设。

## 4. 平台电源管理

GNOME 的电源模式由 power-profiles-daemon 管理，可能涉及 CPU EPP 和 platform profile（AMD PMF、ASUS WMI、ACPI 固件接口）。NVIDIA 驱动也可能处理平台通知。

故障期间的确出现了：

```text
NV_ERR_INVALID_DATA (0x00000025)
failed to get platform power mode from SBIOS
PshareStatus
```

以及 `acpi_os_execute_deferred` 的耗时警告。

本机同时暴露了 `amd-pmf` 和 `asus-wmi` 两个平台 profile 后端，使用 `amd-pstate-epp`，但没有 `nvidia-powerd.service`。两个后端是否发生写入冲突尚无证据。

相同的 NVIDIA 报错在 14:48:09 开机时已出现，当时没有冻结。电源模式切换可能是触发条件，但缺少 ACPI 调用和 fence 状态的现场记录，无法确认二者的因果关系。第一次冻结也没有对应的 hung-task 日志。

## 5. 上游 Issue

[NVIDIA/open-gpu-kernel-modules #1290](https://github.com/NVIDIA/open-gpu-kernel-modules/issues/1290) 的 2026 年 12 月 3 日评论记录了相似的故障：Gigabyte AERO X16、Ryzen AI 7 350 / Radeon 860M、RTX 5060 Laptop、7.0.0-44 内核、Xorg，使用 NVIDIA 580.178.04 Open 驱动。

报告者在故障现场发现未完成的 `nvidia.prime` fence，AMD scheduler 任务依赖该 fence。他改用核显渲染桌面。

## 6. Xorg PrimaryGPU 配置

保留 X11、现有内核及 NVIDIA 驱动，指定 AMD 为 Xorg 主显卡。

首先检查原有 Xorg 配置：

```bash
ls -l /etc/X11/xorg.conf.d/ /usr/share/X11/xorg.conf.d/

grep -RiEn 'PrimaryGPU|BusID|ServerLayout' \
  /etc/X11/xorg.conf /etc/X11/xorg.conf.d/ \
  /usr/share/X11/xorg.conf.d/ 2>/dev/null

cat /usr/share/X11/xorg.conf.d/{10-amdgpu,10-nvidia,11-nvidia-offload}.conf
```

本机没有冲突的自定义 `PrimaryGPU` 配置；发行版已有 AMD 和 NVIDIA OutputClass，以及允许 NVIDIA GPU screens 的 offload 配置。我没有修改这些发行版管理的文件，而是新增一个独立的配置：

```bash
sudo mkdir -p /etc/X11/xorg.conf.d
sudo nano /etc/X11/xorg.conf.d/99-amdgpu-primary.conf
```

```ini
Section "OutputClass"
    Identifier "AMD Primary GPU"
    MatchDriver "amdgpu"
    Option "PrimaryGPU" "yes"
EndSection
```

保存工作并重启：

```bash
sudo reboot
```

根据 [Xorg 配置手册](https://manpages.ubuntu.com/manpages/noble/man5/xorg.conf.5.html)，`PrimaryGPU` 可以覆盖默认的主显卡选择。它不关闭 NVIDIA，也不修改 BIOS、内核或 CUDA。

```text
After

GNOME / Xorg / ordinary graphics apps      CUDA / PyTorch
                  |                             |
       Radeon 860M (render + scanout)       RTX 5060
                  |                     (compute / explicit offload)
           Internal eDP panel
```

如果修改后无法进入桌面，可以通过 `Ctrl+Alt+F3` 登录 TTY，删除此次新增的文件并重启：

```bash
sudo rm /etc/X11/xorg.conf.d/99-amdgpu-primary.conf
sudo reboot
```

适用条件：X11、AMD 内屏输出、NVIDIA 默认渲染。Wayland 不使用这份 Xorg 配置。

## 7. 验证结果

安装 GLX 诊断工具：

```bash
sudo apt install mesa-utils
```

### 默认桌面渲染

```bash
echo $XDG_SESSION_TYPE
prime-select query
xrandr --listproviders
glxinfo -B
nvidia-smi
```

实际结果：

```text
x11
on-demand
OpenGL vendor string: AMD
Accelerated: yes
OpenGL renderer string: AMD Radeon 860M Graphics
```

首次重启后的 `nvidia-smi` 显示 NVIDIA 仅使用 2 MiB / 8151 MiB 显存，没有运行中的 GPU 进程。该快照不能证明独显已进入 runtime D3。

### NVIDIA 按需图形渲染

```bash
__NV_PRIME_RENDER_OFFLOAD=1 __GLX_VENDOR_LIBRARY_NAME=nvidia glxinfo -B
```

实际结果：

```text
OpenGL vendor string: NVIDIA Corporation
OpenGL renderer string: NVIDIA GeForce RTX 5060 Laptop GPU/PCIe/SSE2
OpenGL core profile version string: 4.6.0 NVIDIA 620.73.04
```

修改后的 `xrandr --listproviders` 只列出 AMD，但 GLX offload 实测成功，应以应用的 renderer 和运行结果为准。Vulkan 与外接显示器尚未测试。

### CUDA / PyTorch

```bash
python -c "import torch; print(torch.__version__); print(torch.cuda.is_available()); print(torch.cuda.get_device_name(0)); print(torch.ones(3, device='cuda'))"
```

实际输出：

```text
2.15.0+cu132
True
NVIDIA GeForce RTX 5060 Laptop GPU
tensor([1., 1., 1.], device='cuda:0')
```

`python -m mujoco.viewer` 也可以正常打开 GUI。

## 8. 当前状态（2026-12-16）

| 测试 | 结果 |
| --- | --- |
| AMD 默认 OpenGL 渲染 | 通过 |
| NVIDIA GLX offload | 通过 |
| PyTorch CUDA tensor | 通过 |
| MuJoCo GUI | 正常启动 |
| 电源模式切换、USB 热插拔、长时间运行 | 待验证 |

目前只完成了上述基本功能测试，冻结是否还会复现、整机功耗是否变化，都需要继续观察。

相关配置：[Ubuntu Development Environment Setup Guide](/blog/ubuntu-dev-setup/)。

## References

- [NVIDIA Open GPU Kernel Modules — Issue #1290](https://github.com/NVIDIA/open-gpu-kernel-modules/issues/1290)
- [NVIDIA 620.73.04 — PRIME Render Offload](https://download.nvidia.com/XFree86/Linux-x86_64/620.73.04/README/primerenderoffload.html)
- [Ubuntu 24.04 Xorg configuration manual](https://manpages.ubuntu.com/manpages/noble/man5/xorg.conf.5.html)
- [Linux Kernel — Buffer Sharing and Synchronization (DMA-BUF)](https://docs.kernel.org/driver-api/dma-buf.html)
- [Linux Kernel — Platform Profile Selection](https://docs.kernel.org/userspace-api/sysfs-platform_profile.html)
