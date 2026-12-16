---
title_en: Ubuntu 22.04/24.04 Development Environment Setup Guide
title_zh: Ubuntu 22.04/24.04 开发环境配置指南
summary: Ubuntu AI 与机器人开发环境配置笔记，涵盖 NVIDIA、CUDA、Python、PyTorch、ROS 2 及远程开发。
publish_date: 2026-02-22
modify_date: 2026-12-16
tags: [ubuntu, nvidia, cuda, pytorch, ros2, miniconda, uv, vscode, github, tailscale, rustdesk]
draft: false
---

## 1. APT 换源与基础工具

修改软件源配置文件：

- Ubuntu 22.04：`/etc/apt/sources.list`
- Ubuntu 24.04：`/etc/apt/sources.list.d/ubuntu.sources`

将 `http://archive.ubuntu.com/ubuntu/`（或地区镜像）替换为以下任一地址：

| 镜像站 | 地址 |
| --- | --- |
| [清华](https://mirrors.tuna.tsinghua.edu.cn/help/ubuntu/) | `https://mirrors.tuna.tsinghua.edu.cn/ubuntu/` |
| [中科大](https://mirrors.ustc.edu.cn/help/ubuntu.html) | `https://mirrors.ustc.edu.cn/ubuntu/` |
| [阿里云](https://developer.aliyun.com/mirror/ubuntu/) | `https://mirrors.aliyun.com/ubuntu/` |

保留 `security.ubuntu.com` 及原有发行版、组件配置。

```bash
sudo apt update
```

升级系统（可能包含内核及驱动更新）：

```bash
sudo apt upgrade
```

基础开发工具：

```bash
sudo apt install build-essential cmake pkg-config git curl wget vim
mkdir -p ~/packages
```

## 2. NVIDIA Driver

查看推荐驱动：

```bash
ubuntu-drivers devices
```

自动安装：

```bash
sudo ubuntu-drivers install
```

RTX 50 系列（Blackwell）需要 open 内核模块，NVIDIA 用户态驱动仍包含闭源组件。手动安装时先用 `ubuntu-drivers list` 核对推荐分支和可用包，以下以 620 为例：

```bash
sudo apt install nvidia-driver-620-open
```

### Secure Boot / MOK

安装驱动时若提示设置 MOK 密码，重启后选择：

Enroll MOK → Continue → Yes → 输入密码 → Reboot

```bash
sudo reboot
```

验证：

```bash
nvidia-smi
```

参考：[NVIDIA 驱动](https://documentation.ubuntu.com/server/how-to/graphics/install-nvidia-drivers/) · [Secure Boot](https://documentation.ubuntu.com/security/security-features/platform-protections/secure-boot/)

### Hybrid Graphics / PRIME

混合显卡笔记本可使用核显渲染桌面，NVIDIA 独显用于 CUDA 和按需图形渲染。Ubuntu Desktop 可通过 PRIME 配置（已是 `on-demand` 时无需重复切换）：

```bash
sudo apt install nvidia-prime mesa-utils
prime-select query
# 需要切换时执行以下两行
sudo prime-select on-demand
sudo reboot
```

在本地图形终端验证：

```bash
echo $XDG_SESSION_TYPE
glxinfo -B
nvidia-smi
# X11：查看 RandR providers
xrandr --listproviders
# X11：验证 NVIDIA GLX offload
__NV_PRIME_RENDER_OFFLOAD=1 __GLX_VENDOR_LIBRARY_NAME=nvidia glxinfo -B
```

默认 `OpenGL renderer string` 应为预期的核显，`Accelerated: yes`；offload 测试应显示 NVIDIA。`nvidia-smi` 正常、`prime-select` 返回 `on-demand` 均不能单独证明桌面实际由核显渲染。Wayland 下的 GLX 查询只反映 Xwayland 客户端，不能直接判定合成器使用的 GPU。

若 X11 下内屏连接 AMD、默认桌面却由 NVIDIA 渲染，先检查现有配置：

```bash
grep -RiEn 'PrimaryGPU|BusID|ServerLayout' \
  /etc/X11/xorg.conf /etc/X11/xorg.conf.d/ \
  /usr/share/X11/xorg.conf.d/ 2>/dev/null
```

无冲突时，可新增 `/etc/X11/xorg.conf.d/99-amdgpu-primary.conf`：

```ini
Section "OutputClass"
    Identifier "AMD Primary GPU"
    MatchDriver "amdgpu"
    Option "PrimaryGPU" "yes"
EndSection
```

重启后验证默认 renderer、offload 和 CUDA。若黑屏，通过 `Ctrl+Alt+F3` 登录 TTY，删除该文件并重启。正常运行的设备无需添加；该配置不适用于 Wayland。

ASUS FA401KM 故障记录：[Linux Hybrid Graphics Debugging](/blog/linux-hybrid-graphics-debugging/)。

参考：[NVIDIA PRIME Render Offload](https://download.nvidia.com/XFree86/Linux-x86_64/620.73.04/README/primerenderoffload.html) · [Xorg Configuration](https://manpages.ubuntu.com/manpages/noble/man5/xorg.conf.5.html)

## 3. CUDA Toolkit

添加 NVIDIA 官方源（22.04 将 `ubuntu2404` 改为 `ubuntu2204`）：

```bash
cd ~/packages
wget https://developer.download.nvidia.com/compute/cuda/repos/ubuntu2404/x86_64/cuda-keyring_1.1-1_all.deb
sudo dpkg -i cuda-keyring_1.1-1_all.deb
sudo apt update
```

安装 CUDA 13.2：

```bash
sudo apt install cuda-toolkit-13-2
```

在 `~/.bashrc` 中添加：

```bash
export PATH=/usr/local/cuda-13.2/bin:$PATH
```

```bash
source ~/.bashrc
nvcc -V
```

`nvidia-smi` 显示驱动支持的 CUDA 版本，`nvcc -V` 显示本地 Toolkit 版本，`torch.version.cuda` 显示 PyTorch 的 CUDA 构建版本。三者不必相同，需满足驱动兼容性要求。

参考：[CUDA Installation Guide](https://docs.nvidia.com/cuda/cuda-installation-guide-linux/) · [CUDA Compatibility](https://docs.nvidia.com/deploy/cuda-compatibility/)

## 4. Miniconda、pip 与 uv

### Miniconda

```bash
cd ~/packages
wget https://mirrors.tuna.tsinghua.edu.cn/anaconda/miniconda/Miniconda3-latest-Linux-x86_64.sh
bash Miniconda3-latest-Linux-x86_64.sh
```

安装时选择初始化 Bash，随后重新打开终端。为下文的 Python 工具与 PyTorch 创建并激活独立环境：

```bash
conda create -n dev python=3.12 pip
conda activate dev
```

Conda 换源，编辑 `~/.condarc`：

```yaml
channels:
  - defaults
default_channels:
  - https://mirrors.tuna.tsinghua.edu.cn/anaconda/pkgs/main
  - https://mirrors.tuna.tsinghua.edu.cn/anaconda/pkgs/r
custom_channels:
  conda-forge: https://mirrors.tuna.tsinghua.edu.cn/anaconda/cloud
show_channel_urls: true
```

### pip / uv

```bash
pip config --user set global.index-url https://pypi.tuna.tsinghua.edu.cn/simple
pip install -U uv
```

在 `~/.bashrc` 中添加：

```bash
export UV_DEFAULT_INDEX=https://pypi.tuna.tsinghua.edu.cn/simple
```

## 5. PyTorch

```bash
pip install torch torchvision
```

指定 CUDA 构建版本（以 cu132 为例，其他版本见 [PyTorch](https://pytorch.org/get-started/locally/)）：

```bash
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu132
```

PyTorch 会安装它声明的 NCCL 版本。若下载慢，可从 PyPI 镜像预装所选 PyTorch 构建要求的同一版本，例如依赖明确要求 `2.30.7` 时：

```bash
pip install nvidia-nccl-cu13==2.30.7
```

GPU 测试：

```bash
python -c "import torch; print(torch.__version__, torch.cuda.is_available()); print(torch.rand(3, 3, device='cuda'))"
```

常用 Python 库：

```bash
pip install numpy scipy pandas matplotlib opencv-python pillow \
  scikit-learn transformers accelerate huggingface-hub safetensors \
  mujoco gymnasium
```

## 6. ROS 2

Ubuntu 22.04 对应 [Humble](https://docs.ros.org/en/humble/Installation/Ubuntu-Install-Debs.html)，24.04 对应 [Jazzy](https://docs.ros.org/en/jazzy/Installation/Ubuntu-Install-Debs.html)。

[FishROS](https://fishros.github.io/install/#/) 一键安装：

```bash
conda deactivate
cd ~/packages
wget https://fishros.com/install -O fishros
bash fishros
```

选择 ROS 安装 → 镜像源 → 对应 ROS 版本 → Desktop。

```bash
source /opt/ros/jazzy/setup.bash
# Ubuntu 22.04 改用 source /opt/ros/humble/setup.bash
ros2 --help
```

ROS 的 APT Python 包默认使用系统 Python。

## 7. Git / GitHub

```
sudo apt install git gh git-lfs

git lfs install
git config --global user.name "Your Name"
git config --global user.email "Your Email"

gh auth login
```

交互选项选择 `GitHub.com → SSH → 生成或选择公钥 → 浏览器认证`。

最后验证：

```
gh auth status
ssh -T git@github.com
```

## 8. Bash：ble.sh + Starship

### ble.sh

```bash
cd ~/packages
git clone --recursive https://github.com/akinomyoga/ble.sh.git
cd ble.sh
make install
```

### Starship

```bash
mkdir -p ~/.local/bin ~/.config
curl -fsSL https://starship.rs/install.sh | sh -s -- -y -b "$HOME/.local/bin"
```

`~/.bashrc` 中，在交互式检查之后、Conda 初始化之前添加：

```bash
source -- "$HOME/.local/share/blesh/ble.sh" --attach=none
```

在文件末尾添加：

```bash
export PATH="$HOME/.local/bin:$PATH"
eval "$(starship init bash)"
[[ ! ${BLE_VERSION-} ]] || ble-attach
```

```bash
conda config --set changeps1 false
```

`~/.config/starship.toml`：

```toml
add_newline = false
format = "$conda$username$hostname$directory$git_branch$git_commit$git_status$character"

[conda]
ignore_base = false
format = '[\($environment\)](bold green) '

[username]
show_always = true
format = '[$user](bold green)'

[hostname]
ssh_only = false
format = '[@$hostname](bold green) '

[git_branch]
format = '[$branch](bold purple) '

[git_commit]
only_detached = false
format = '[$hash](bold yellow) '
```

多行粘贴使用 Enter 执行，隐藏 MULTILINE 提示。`~/.blerc`：

```bash
function blerc/emacs-load-hook {
    ble-bind -f RET 'accept-line syntax'
    ble-bind -f C-m 'accept-line syntax'
    bleopt keymap_emacs_mode_string_multiline=
    return 0
}
blehook/eval-after-load keymap_emacs blerc/emacs-load-hook
```

```bash
exec bash
```

## 9. 软件

### VS Code

```bash
cd ~/packages
wget -O vscode.deb https://update.code.visualstudio.com/latest/linux-deb-x64/stable
sudo apt install ./vscode.deb
```

Markdown 预览：`Ctrl+Shift+V`；侧边预览：`Ctrl+K V`。

单回车换行，`~/.config/Code/User/settings.json`：

```json
{
  "markdown.preview.breaks": true
}
```

### 中文输入法

```bash
sudo apt install ibus-libpinyin
```

重新登录，Settings → Keyboard → Input Sources → Chinese (Intelligent Pinyin)。

## 10. SSH、Tailscale 与 RustDesk

### SSH

Ubuntu：

```bash
sudo apt install openssh-server
sudo systemctl enable --now ssh
```

客户端（替换用户名与主机名）：

```bash
ssh-keygen -t ed25519
ssh-copy-id user@hostname
```

### Tailscale

```bash
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up
```

浏览器完成授权：

```bash
tailscale status
tailscale ip -4
```

客户端 `~/.ssh/config`：

```ssh-config
Host devhost
    HostName TAILSCALE_HOSTNAME_OR_IP
    User youruser
    IdentityFile ~/.ssh/id_ed25519
    IdentitiesOnly yes
    ServerAliveInterval 30
    ServerAliveCountMax 3
```

```bash
ssh devhost
```

### RustDesk

从 [GitHub Releases](https://github.com/rustdesk/rustdesk/releases/latest) 下载 x86_64 `.deb`，以下以 `rustdesk.deb` 为文件名：

```bash
sudo apt install ./rustdesk.deb
sudo systemctl enable --now rustdesk
```

Settings → Security → Enable direct IP access，设置永久密码，默认端口 `21118`。

使用 UFW 时，放行 Tailscale 接口：

```bash
sudo ufw allow in on tailscale0 to any port 22 proto tcp
sudo ufw allow in on tailscale0 to any port 21118 proto tcp
```

Mac：

```bash
brew install --cask rustdesk
```

在 RustDesk 中输入目标设备的 Tailscale IP 即可直连。

## 11. 电源管理

插电时关闭自动休眠：Settings → Power → Automatic Suspend，关闭 Plugged In，保留所需的 On Battery Power 设置。

插电合盖不休眠：创建 `/etc/systemd/logind.conf.d/99-lid.conf`（需 root 权限）。

```ini
[Login]
HandleLidSwitch=suspend
HandleLidSwitchExternalPower=ignore
HandleLidSwitchDocked=ignore
```

```bash
sudo reboot
```

### Power Profiles

Ubuntu Desktop（使用 power-profiles-daemon 时）：

```bash
powerprofilesctl list
powerprofilesctl get
cat /sys/firmware/acpi/platform_profile
```

最后一个接口取决于设备及内核支持。电源模式可能同时涉及 CPU EPP 与固件平台策略。

## 12. Troubleshooting

### Desktop Freeze

桌面无响应时，尝试 SSH 或 `Ctrl+Alt+F3` 进入 TTY 登录，优先保存日志：

```bash
sudo journalctl -k -b --no-pager > ~/kernel.log
sudo journalctl -k -b -n 100 --no-pager
# 上一次启动（需要保留了 journal）
sudo journalctl -k -b -1 --no-pager
```

GNOME/GDM 无法恢复时，可重启显示管理器（结束图形会话，未保存的数据可能丢失）：

```bash
sudo systemctl restart gdm3
```

### SSH / Tailscale

客户端：

```bash
tailscale status
tailscale ping devhost
ssh -G devhost | grep -E '^(hostname|user|identityfile) '
ssh -v -o ConnectTimeout=5 devhost
```

服务端：

```bash
systemctl status ssh
ip -br addr
sudo ufw status
```
