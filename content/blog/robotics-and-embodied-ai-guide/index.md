---
title_en: A Learning Guide to Robotics and Embodied AI
title_zh: 机器人与具身智能学习指南
summary: 从机器人技术栈、硬件与仿真，到具身智能研究前沿，整理课程、论文、开源项目、竞赛与实习资源。
publish_date: 2026-11-28
tags: [robotics, embodied-ai, robot-learning]
draft: false
---

> 2026.11.28 · [Mengyang Gao](https://gaomengyang.com/)

这是我对机器人学和具身智能的认知笔记，也是一份持续维护的学习资源地图。机器人不简单等同于人形本体 + VLA，而是横跨机械、电子电气、计算机与控制的系统工程。除了 Robot Learning，也值得关注传统机器人算法、通用 AI、Agent 和工程系统。

这篇不是教材，不必从头到尾读完。刚入门可以先看「分类与技术栈」和「怎么学」，有基础的同学可以直接看 Robot Learning、Agentic Robotics，或者按需查阅后面的公司、硬件、研究者和学习资源。更多论文笔记见 [Awesome-Robotics-Embodied-AI](https://github.com/MengyangGao/Awesome-Robotics-Embodied-AI)。

## 分类与技术栈

机器人是交叉学科，如果从大学专业和学科领域来分，可以先从下面四个方向理解（数学、力学、优化和工程实验贯穿其中）：

- Mechanical Engineering 机械：结构、力学、传动、机加工、工业设计；SolidWorks / Creo / Fusion、CAE、3D 打印。
- Electrical / Electronic Engineering 电子电气：电路、电源、电机驱动、PCB（KiCad / Altium）、嵌入式软硬件（STM32 / ESP32、FreeRTOS、CAN / EtherCAT）。
- Computer Science 计算机：软件、视觉、机器学习、AI Infra；Python / C++、Linux、Git、[PyTorch](https://pytorch.org/)、[JAX](https://jax.dev/)、[CUDA](https://developer.nvidia.com/cuda-toolkit)。
- Control / Automation 控制与自动化：运动学、动力学、状态估计、反馈控制、优化、系统辨识；线性代数、概率统计、SE(3)、数值优化等是常用基础；[MATLAB](https://www.mathworks.com/products/matlab.html)。

机器人是在物理世界中执行动作的工程系统，可以有不同程度的感知、决策和自主能力。机器人是机电一体化系统的重要子类，但机电一体化并不等同于机器人。按功能和技术方向来分（这些方向并不是互斥的）：

- **Perception / State Estimation 感知与状态估计**：机器人怎么知道自己在哪里、周围有什么？
  - 视觉与空间感知：RGB/RGB-D、点云、检测、分割、6D Pose、3D 重建、标定。[OpenCV](https://opencv.org/)、[Open3D](https://www.open3d.org/)、[PCL](https://pointclouds.org/)、[Grounding DINO](https://github.com/IDEA-Research/GroundingDINO)、[SAM 2](https://github.com/facebookresearch/sam2)、[DINOv3](https://github.com/facebookresearch/dinov3)、[FoundationPose](https://github.com/NVlabs/FoundationPose)。
  - 本体与接触感知：IMU、编码器、力矩、触觉等；多传感器融合、EKF / UKF、Factor Graph（[GTSAM](https://gtsam.org/)）。
  - SLAM（Simultaneous Localization and Mapping）：同时定位与建图，包括视觉、激光、多传感器融合等路线。[ORB-SLAM3](https://github.com/UZ-SLAMLab/ORB_SLAM3)、[VINS-Fusion](https://github.com/HKUST-Aerial-Robotics/VINS-Fusion)、[FAST-LIO](https://github.com/hku-mars/FAST_LIO)、[Point-LIO](https://github.com/hku-mars/Point-LIO)。
- **Decision / Planning 决策与规划**：任务分解、行为树、记忆、路径与运动规划、TAMP（Task and Motion Planning）；[BehaviorTree.CPP](https://www.behaviortree.dev/)、[OMPL](https://ompl.kavrakilab.org/)、[ReKep](https://rekep-robot.github.io/)。
- **Manipulation / Grasping 操作与抓取**：机械臂、夹爪、灵巧手、吸盘；FK/IK、碰撞检测、轨迹规划、力控。[MoveIt 2](https://moveit.picknik.ai/)、[AnyGrasp](https://github.com/graspnet/anygrasp_sdk)、[Ruckig](https://github.com/pantor/ruckig)。
- **Locomotion / Mobility 移动**：轮式、双足、四足、履带、飞行等，足式机器人还涉及步态与接触。
- **Control / Motion Control 控制与运控**：PID、LQR、MPC、阻抗/导纳控制、WBC（全身控制）、RL 运控；逆动力学、QP、接触约束、轨迹跟踪。[Pinocchio](https://github.com/stack-of-tasks/pinocchio)、[OCS2](https://github.com/leggedrobotics/ocs2)、[legged_gym](https://github.com/leggedrobotics/legged_gym)。操作和移动都离不开控制。
- **Navigation 导航**：横跨感知、规划和控制的方向。定位/地图 + 全局路径规划（A*、Dijkstra）+ 局部避障与跟踪（DWA 等）；[Nav2](https://docs.nav2.org/)、[EGO-Planner](https://github.com/ZJU-FAST-Lab/ego-planner)。学习式/语义导航可关注 ObjectNav、VLN、[SemExp](https://github.com/devendrachaplot/Object-Goal-Navigation)、[NaVid](https://github.com/jzhzhang/NaVid-VLN-CE)、[NaVILA](https://navila-bot.github.io/)。导航不一定需要 SLAM，也可以使用已有地图或其他定位方式。
- **System / Infra 软件系统**：[ROS 2](https://docs.ros.org/)、[ros2_control](https://control.ros.org/)、通信、时间同步、日志、部署、测试；ROS 是中间件，不是算法。实时系统还涉及 RTOS、调度、延迟和抖动，部署可关注 [ONNX Runtime](https://onnxruntime.ai/)、[TensorRT](https://developer.nvidia.com/tensorrt)。

一个典型机器人系统是闭环的，而不是输入一句话就输出一段动作：

```text
任务 / 人机交互
       ↓
环境 → 感知与状态估计 → 决策 / 规划 / Policy → 反馈控制 → 执行器
  ↑          ↑                              ↑              │
  └──────────┴────── 传感器、状态与执行反馈 ─────┴──────────────┘
                  独立安全监控、限位、故障处理
```

其中模型和控制器可以是学习式的，也可以是传统算法。对工程系统而言，还要考虑标定、通信延迟、控制周期、误差累积、急停、软硬限位、碰撞检测、故障恢复和维护。机器人一次跑通与长期稳定工作是两件不同的事情。

交叉应用场景：移动操作、无人机、自动驾驶、群体智能、多机器人协作、工业/物流、家庭服务、医疗/康复/护理、农业、航天等等。

### 仿真器 / 平台

为什么要仿真？机器人有实体，制造和迭代慢、硬件贵，真机试错还可能有危险。不能指望机器人全程在真实场景去犯错和成长。所以有了仿真器，可以低成本验证算法、并行训练和生成数据。

- 物理引擎：[MuJoCo](https://mujoco.readthedocs.io/)（Google DeepMind）、[PyBullet](https://pybullet.org/)、[Genesis World](https://github.com/Genesis-Embodied-AI/genesis-world)。
- 仿真平台：[Isaac Sim](https://developer.nvidia.com/isaac/sim)（NVIDIA）、[Gazebo](https://gazebosim.org/)（ROS 生态）、[SAPIEN](https://sapien.ucsd.edu/)。
- 机器人学习框架：[Isaac Lab](https://isaac-sim.github.io/IsaacLab/)、[MuJoCo Playground](https://github.com/google-deepmind/mujoco_playground)、[ManiSkill](https://maniskill.readthedocs.io/)、[UniLab](https://unilabsim.github.io/)。
- 任务/数据/评测：[RoboTwin](https://github.com/RoboTwin-Platform/RoboTwin)、[BEHAVIOR-1K / OmniGibson](https://behavior.stanford.edu/)、[Habitat](https://aihabitat.org/)。

模型格式：URDF（ROS）、MJCF（MuJoCo）、USD（Isaac Sim）、SDF（Gazebo）。转换时注意惯量、关节轴、碰撞体、限位和执行器参数。

Sim2Real 有很大的 Gap：System Identification（系统辨识）、Domain Randomization（领域随机化）、Domain Adaptation（域适应）。参考 [Sharpa RL Lab](https://github.com/sharpa-robotics/sharpa-rl-lab)、范子琦的 [robot_lab](https://github.com/fan-ziqi/robot_lab)（训练）、[rl_sar](https://github.com/fan-ziqi/rl_sar)（仿真验证与真机部署），以及 [Isaac Lab 中文文档](https://docs.robotsfan.com/isaaclab/)（非官方翻译）。

MuJoCo 很适合入门，个人电脑上就能看各种机器人模型（Isaac Lab 则通常需要 NVIDIA GPU）：

```bash
python -m pip install mujoco
git clone https://github.com/google-deepmind/mujoco_menagerie.git
python -m mujoco.viewer --mjcf mujoco_menagerie/sharpa_wave/scene_left.xml
```

也可以通过 `python -m mujoco.viewer` 打开仿真器，手动把 [MuJoCo Menagerie](https://github.com/google-deepmind/mujoco_menagerie) 里的场景 XML 拖进去。[MJCF Modeling 文档](https://mujoco.readthedocs.io/en/stable/modeling.html)、[macOS 启动说明](https://mujoco.readthedocs.io/en/stable/python.html)（必要时使用 `mjpython`）。

## 怎么学？先做一个能工作的系统

不建议一开始花几个月把所有数学、课程和论文学完，再开始做机器人。机器人知识跨度太大，更适合围绕 Project 学习，缺什么补什么。可以先具备一定的 Python / C++、Linux、Git、线性代数和基本机器人学知识，然后选择一个具体方向。专业背景不同，起点也不一样：

| 背景 | 建议先补什么 | 可以先做什么 |
| --- | --- | --- |
| 机械 / 机电 | 编程、嵌入式、反馈控制 | 自己设计并驱动一个关节、外骨骼、平衡车 |
| 电子 / 电气 | 机械结构、运动学、软件系统 | 电机闭环、编码器反馈、多轴通信 |
| 自动化 / 控制 | 软件工程、感知、机器人系统 | 轨迹跟踪、视觉伺服、四足运控 |
| 计算机 / AI | 坐标变换、运动学、控制、真实硬件 | SLAM + Nav2、机械臂抓取、LeRobot |

可以按三个阶段逐步深入，但不是硬性顺序：

1. **单模块跑通**：以一个传感器、一个关节或一个仿真模型为起点。用 Python/C++ 读取和记录状态，理解坐标系、时间戳、控制命令和反馈。推荐 [Modern Robotics](https://modernrobotics.northwestern.edu/)、[ROS 2](https://docs.ros.org/)、[MuJoCo](https://mujoco.readthedocs.io/)。验收标准不是看完多少课，而是能解释、修改并复现结果。
2. **完成一个闭环项目**：选机械臂、移动机器人、足式机器人等方向，将感知、规划、控制和执行连起来。先在仿真中做，再在条件允许时上真机。用成功率、误差、延迟和不同初始状态评测，不只录制最好的一次视频。
3. **研究和学习式方法**：以已经理解的机器人任务为基础，再尝试 BC / ACT / Diffusion Policy、RL、VLA、World Model 或 Agentic Robotics。比较传统方法和学习式 baseline，分析数据、泛化、速度与失败恢复。也可以在第二阶段就尝试模型，只要知道它解决的是系统里的什么问题。

一些适合动手的 Project：

| 方向 | Project | 做到什么算完成 |
| --- | --- | --- |
| 机电 / 嵌入式 | 平衡车、低成本外骨骼 | 电机闭环、机械限位、连续稳定运行 |
| 机械臂 / 控制 | MuJoCo / SO-101 机械臂 | FK/IK、末端轨迹跟踪、姿态或位置误差评估 |
| 视觉与操作 | RGB-D + 抓取 / 视觉伺服 | 标定、目标位姿、不同物体下的闭环误差 |
| 移动机器人 | SLAM + Nav2 | 在不同地图和初始位姿完成导航，测试避障与恢复 |
| 足式运控 | MuJoCo / Isaac Lab 四足 RL | baseline 训练、多地形评测、Sim2Real 参数分析 |
| Robot Learning | SO-101 + LeRobot | 遥操作、数据检查、训练、部署、未见初始状态评测 |
| Agentic Robotics | VLM + MuJoCo / ROS 2 | 工具调用、反馈、重规划、判分与停止条件 |
| 全栈 | 移动操作机器人 | 从用户指令到任务成功，分析系统整体瓶颈 |

不一定非得先购买昂贵的机器人。仿真、低成本机械臂、二手传感器、3D 打印和开源软硬件都能帮助个人起步。如果最终选择做某一细分方向，也不必成为每个模块的专家，但最好理解自己这一部分在整个系统里的输入输出和约束。

## Robot Learning / 具身智能前沿

### 数据与方法

- Imitation Learning（模仿学习）：从专家示范学习策略，例如 BC、ACT、Diffusion Policy。
- Reinforcement Learning（强化学习）：通过交互和奖励优化策略，例如 PPO、SAC。足式运控已经大量使用仿真 RL。
- VLA（Vision-Language-Action）：视觉、语言、机器人状态 → 动作/动作块。常见训练方式是模仿学习，也可以结合 RL 后训练。
- WM / WAM（World Model / World Action Model）：预测世界动态；WAM 将未来观测与动作联系起来，具体定义和实现因论文而异。

数据来源大致三种：

- 真机数据（Teleoperation、真实运行数据、人工纠正），直接但昂贵。
- 人类数据（第一视角视频、MoCap / Retargeting），以及 [UMI](https://umi-gripper.github.io/) 等用人手操作采集可供机器人学习的示范方式。前者可能缺少直接的机器人动作标签，后者则需要处理坐标、动作接口及本体适配。
- 仿真数据（Simulation），规模化潜力很大，但需要处理 Sim2Real gap。

### 推荐阅读的 Paper / Project

- **RL 基础**：[TRPO](https://arxiv.org/abs/1502.05477)、[PPO](https://arxiv.org/abs/1707.06347)、[SAC](https://arxiv.org/abs/1801.01290)
- **模仿学习 / 低成本真机**：[ALOHA / ACT](https://tonyzhaozh.github.io/aloha/)、[Mobile ALOHA](https://mobile-aloha.github.io/)、[Diffusion Policy](https://diffusion-policy.cs.columbia.edu/)、[3D Diffusion Policy](https://3d-diffusion-policy.github.io/)、[UMI](https://umi-gripper.github.io/)、[DAgger](https://arxiv.org/abs/1011.0686)
- **跨本体与数据集**：[Open X-Embodiment / RT-X](https://robotics-transformer-x.github.io/)、[DROID](https://droid-dataset.github.io/)、[Octo](https://octo-models.github.io/)
- **VLA / Robot Foundation Model**：[RT-2](https://robotics-transformer2.github.io/)、[OpenVLA](https://openvla.github.io/)、[RDT](https://github.com/thu-ml/RoboticsDiffusionTransformer)、[NVIDIA GR00T](https://github.com/NVIDIA/Isaac-GR00T)、[Gemini Robotics](https://deepmind.google/models/gemini-robotics/)
- **Physical Intelligence**：[π0](https://www.pi.website/blog/pi0) → [π0.5](https://www.pi.website/blog/pi05) → [π*0.6 / RECAP](https://www.pi.website/blog/pistar06) → [π0.7](https://www.pi.website/blog/pi07)；[openpi](https://github.com/Physical-Intelligence/openpi)、[RTC](https://arxiv.org/abs/2506.07339)、[MEM](https://www.pi.website/research/memory)、[RL Token](https://www.pi.website/research/rlt)
- **新一代物理基础模型**：Generalist [GEN-0](https://generalistai.com/blog/gen-0)、[GEN-1](https://generalistai.com/blog/gen-1)、[GEN-1.5](https://generalistai.com/blog/gen-1.5)；[Sunday ACT-2 Preview](https://www.sunday.ai/blog/act-2-preview)、[Genesis AI](https://www.genesis.ai/)、[LingBot-VLA 2.0](https://arxiv.org/abs/2607.06403)（[代码](https://github.com/Robbyant/lingbot-vla-v2)）
- **World Model / WAM**：[DreamDojo](https://dreamdojo-world.github.io/)、[DreamZero](https://dreamzero0.github.io/)、[LingBot-VA](https://github.com/Robbyant/lingbot-va)
- **Benchmark**：[LIBERO](https://libero-project.github.io/)、[CALVIN](https://github.com/mees/calvin)、[ManiSkill](https://maniskill.readthedocs.io/)、[RoboTwin](https://robotwin-platform.github.io/)、[BEHAVIOR-1K](https://behavior.stanford.edu/)、[RoboDojo](https://robodojo-benchmark.com/)、[RoboLab](https://github.com/NVlabs/RoboLab)

一些关键词：Action Chunking、Flow Matching、Cross-Embodiment、SFT、[RECAP](https://www.pi.website/blog/pistar06)（利用真实经验和纠正做 RL 后训练）、[Training-time RTC](https://arxiv.org/abs/2512.05964)、ICL（In-Context Learning）、Memory、Test-Time Adaptation、RSI（Recursive Self-Improvement）。

[LeRobot](https://github.com/huggingface/lerobot) 是 Hugging Face 的开源机器人学习框架，包含硬件接口、数据采集、训练和部署等，很多 VLA 项目都在用。[Seeed Robotics Wiki](https://wiki.seeedstudio.com/cn/robotics_page/) 里面也有很多可以动手做的东西。入门可以先用 SO-101 做一遍遥操作采集 → ACT / Diffusion Policy 训练 → 真机部署与评测。

不同任务的数据和训练需求并不相同。动作精度、任务泛化和长程决策也不是一个指标。除了训练 loss，建议关注随机初始条件下的成功率、完成时间、动作连续性、失败分布、推理延迟和恢复能力。数据最好保留观测、动作、时间戳、标定参数和成功/失败信息，避免只留下筛选过的成功视频。

### Agentic Robotics / Robotics Harness

随着 LLM/VLM 的空间理解、代码、推理和工具调用能力提高，通用模型 + Harness + 机器人算法正在成为值得关注的路线。类似 Coding Agent 通过文件、终端和测试与环境交互，Robotics Agent 可以通过相机、状态估计、ROS、SDK、仿真器和技能库观察、规划、执行并检查结果。

这其实并非全新的思想。2022–2024 年本科期间，我陆续学习、复现和实践过 SayCan、Code as Policies、VoxPoser、ReKep 等方向的工作，也做过一个 [LLM-Robot](https://github.com/MengyangGao/LLM-Robot) 课程设计，探索用语言/视觉模型做高层规划、调用原子动作或技能接口。如今模型自身的能力和工具生态都有了很大进步，这类思路也有了新的发展空间。

- [SayCan](https://say-can.github.io/)：结合语言模型的任务规划与技能可行性。
- [Code as Policies](https://code-as-policies.github.io/)：通过语言模型生成调用机器人 API 的策略代码。
- [VoxPoser](https://voxposer.github.io/)：通过语言与视觉构造空间价值图，辅助机器人运动规划。
- [ReKep](https://rekep-robot.github.io/)：将任务表示为关键点之间的关系约束，并进行优化求解。

一种可能的系统结构：

```text
通用模型 / Agent：任务理解、推理、技能选择、异常处理
                         ↕
Robotics Harness：状态、记忆、工具、校验、执行反馈
                         ↕
视觉 / 几何规划 / IK | 小模型 / VLA | WAM / 仿真
                         ↓
实时控制 / 力控 / WBC / 电机驱动
                         ↓
                 真实机器人与环境
                         ↑
           传感器反馈与独立安全约束
```

Harness 不是特定的神经网络架构，而是连接模型、工具和执行环境的系统设计。VLA 可以负责动作生成，WAM 可以预测动作与未来观测的关系，经典规划器可以检查可达性与碰撞。这些模块可以按任务组合，并非每个系统都需要全部组件。

通用模型近期的一些工作：

- [Claude Fable 5.2](https://www.anthropic.com/claude-fable-and-mythos-5-2)：官方展示了双臂机器人仿真操作、硬件设计等能力。
- [GPT-6.2 Astra / Sol](https://openai.com/index/introducing-gpt-6-2-astra-sol/)：3D、代码与 Agent；另外可看看 [GPT-6 Astra 具身能力评测](https://arxiv.org/abs/2610.22471)（注意是 GPT-6，不是 6.2）。
- [Kimi K3.1 Pro](https://www.kimi.com/en/blog/kimi-k3-1-pro)：空间理解、CAD/3D 建模。
- [Gemini 4 Argon for Robotics](https://deepmind.google/blog/gemini-4-argon-for-robotics/) / [Gemini Robotics 2.5](https://deepmind.google/blog/gemini-robotics-2-5-accelerates-real-world-physical-intelligence/)：机器人操作、仿真与数据生成。

相关工作：

- [Voyager](https://voyager.minedojo.org/)：在 Minecraft 里通过代码、反馈和技能库探索。
- [RoboHarness](https://github.com/BinceQu/RoboHarness)、[Show-Harness](https://arxiv.org/abs/2609.10522)：视觉/几何/语义工具接口连接通用模型与机器人。
- [RHO](https://sky.cs.berkeley.edu/project/rho/)、[NVIDIA ASPIRE](https://research.nvidia.com/labs/gear/aspire/)：利用 Agent 编写、搜索和改进机器人策略/技能。
- [Unitree RobotSkills](https://github.com/unitreerobotics/unitree_robotskills)：通用 Agent + SDK + Skills 接入宇树机器人。
- [Apple AMP1](https://github.com/apple-aiml-research/ml-amp)：通用模型直接通过工具控制机械臂，引入持久记忆；[MIT PEAR](https://github.com/mit-han-lab/pear)：在仿真中用 RL 后训练模型使用机器人工具。
- [RoboHarness-Zero](https://arxiv.org/abs/2611.30550)：VLM + VLA 的混合方案；[RoboDojo](https://robodojo-benchmark.com/)：Agentic Robotics 评测。
- [迮炎杰的双灵巧手 MuJoCo 魔方实验](https://dex-rubik-cube.yanjieze.com/)、[Awesome Agentic Robotics](https://github.com/jiaming-ai/awesome-agentic-robotics)。

[Claude Fable 5.2](https://www.anthropic.com/claude-fable-and-mythos-5-2)、[GPT-6.2 Astra / Sol](https://openai.com/index/introducing-gpt-6-2-astra-sol/) 等模型在机器人仿真、空间理解、工程设计和工具调用上的进步值得关注。也可以参考 [Playground Robot Intelligence Index](https://www.withplayground.ai/research/robot-intelligence-index)。不过，不同评测的任务、硬件、Harness 和推理预算存在差别，仿真成绩也不能直接等同于真机成功率。

另一个值得关注的趋势是大小模型协同：复杂任务由通用大模型处理，局部感知和技能可以交给小模型、VLA 或几何算法，底层高频控制由本地控制器完成。高层规划可以按事件触发或秒级运行，局部策略可能以数十 Hz 运行，底层伺服可达到数百 Hz 至 kHz 量级，具体取决于机器人和任务。小模型有助于降低推理延迟和成本，但硬实时仍需要考虑最坏执行时间、抖动、通信和安全约束。

ICL（In-Context Learning）、Memory、Test-Time Adaptation、RSI（Recursive Self-Improvement）也值得关注。利用反馈调整后续行为、积累可复用的技能、在仿真中迭代代码，以及通过真机数据更新策略，是不同时间尺度的学习与改进方式。上下文学习不等于参数更新，数据闭环也不等于已经实现通用递归自我改进。

**Harness、VLA、WAM 和传统控制并不是互斥的路线。** 随着通用模型与轻量模型不断发展，Agentic Robotics 可能在长程任务、跨技能组合和异常恢复中发挥更大的作用。不过最终需要比较的是实际任务成功率、泛化能力、延迟、成本和可靠性，而不是某个架构是否足够新。

## 机器人竞赛 / 科研 / 实习

### 机器人竞赛

对于本科生来说，机器人比赛是不错的实践机会，可以围绕具体需求学习，并培养团队协作和动手能力。

国内两个很值得参加的本科生机器人比赛：[ROBOCON（RC）](https://robocon.org.cn/h-col-104.html) 和 [RoboMaster（RM）](https://www.robomaster.com/zh-CN)。RM 是大疆举办的，核心对抗形式相对稳定；Robocon 每年的赛题都会变。建议加入学校的机器人团队，如果没有也可以自己组建（机器人是很烧钱的，最好能拉到一些投资/赞助）。

一些素材：

- [RC 机器人比赛到底是小儿科还是顶级赛事？](https://www.bilibili.com/video/BV1zBs6eiED5/)
- [2024 RC 东北大学 Action 战队：帅，是一辈子的事！！！](https://www.bilibili.com/video/BV18S42197Pe/)
- [2023 RC 电子科大 LIMIT 战队的 RR 机器人](https://www.bilibili.com/video/BV1iz4y1E7Cd/)
- [RoboMaster 2024 上交交龙 vs 广工 DynamicX](https://www.bilibili.com/video/BV1Vn4y1o7fS/)

除了 RC、RM，还有一些偏算法、科研和自主机器人的竞赛：

- [ABU Robocon](https://app7.rthk.hk/special/aburobocon2026/local_contest.php)：RC 的亚太国际赛，通常由各地选拔队伍参赛。
- [RoboCup](https://www.robocup.org/)：不仅是机器人足球（小型、仿真、人形等），还有 @Home（家庭服务）、Rescue（救援）、Industrial（工业）。对感知、导航、多机器人协作、运控感兴趣的同学可以看看。[2026 各赛项](https://2026.robocup.org/Leagues/)。
- [ICRA](https://www.ieee-ras.org/conferences-workshops/fully-sponsored/icra/) 是机器人领域的学术会议，每年也会举办各种 Competition/Challenge，例如足式机器人、抓取与操作、自动驾驶小车等。[ICRA 2026 赛项](https://2026.ieee-icra.org/program/competitions/)、[ICRA 2027 赛项](https://2027.ieee-icra.org/program/competitions/)。IROS 等会议也有类似活动。
- [RoboTwin Challenge](https://robotwin-platform.github.io/doc/index.html)：CVPR 2025 Workshop 的双臂操作挑战赛；近年来也有面向 VLA、机器人操作、仿真和真机部署的各类学术/产业挑战赛。这类比赛不一定需要自己从零设计机器人，适合偏算法的同学。

比赛很多，没必要只盯 RC 和 RM，也不一定非得打竞赛。竞赛的价值在于有需求、有资源、有团队，能做出一台真正可以工作的机器人。RC/RM 偏完整机电系统的快速迭代，RoboCup @Home 偏家庭服务和自主系统，学术会议的 Challenge 更容易围绕算法、benchmark 或特定任务展开。选择比赛时可以看自己想学什么，而不只是奖项级别。

#### 2026 蚂蚁灵波具身大模型挑战赛

今年 11 月和队友参加了首届蚂蚁灵波具身大模型挑战赛，从近 2,000 支报名队伍中进入线下决赛十五强。决赛使用 LingBot-VLA 2.0 与双臂机器人，完成果蔬摆放、透明化妆品收纳和双臂清扫等任务。

有意思的是，在相近的基座模型、硬件与任务约束下，决赛方案依然百花齐放。从现场交流和公开复盘来看，除了常规 SFT，还涉及外挂视觉模块（如 Qwen3-VL 一类 VLM）辅助理解和规划、特征工程、针对性遥操作补采、失败轨迹回流、数据增广、Action Chunk 调整、仿真及标定等：

| 队伍 | 公开方案中的技术点 |
| --- | --- |
| TARS | 通用模型与视觉提示、针对性补采、机械臂负载误差补偿 |
| EVA | 失败轨迹回流与迭代后训练（RSI-style 数据闭环） |
| SST | DeepSeek、视觉分割与 VLA 协同，少量针对性补采 |
| Vida | 多模态视觉提示、动态 Action Chunk |
| FDU_SONIC | 分析数据分布，针对真机失败案例补采 |

ICL、RSI、仿真与真机数据结合等也都是值得继续探索的思路，并不代表每支队伍都使用了这些方法。透明物体的层位判断、双臂接触操作等任务也说明，单纯增加训练步数并不一定能解决感知、标定和数据分布的问题。找到系统瓶颈往往比盲目增加算力更重要。

比赛同时也是一次机器人开发基础设施在真实使用场景中的集成验证：RobbyForge 将数采、训练、推理和真机评测串联起来，多团队集中使用自然会暴露一些平时不容易遇到的问题。类似地，[LeRobot](https://github.com/huggingface/lerobot) 从广泛使用的 v0.4 系列发展到 v0.7.0，数据格式、接口和工具链也在持续迭代。任何新事物都需要在实践中成长，在迭代中成熟。开源项目的 issue、PR、文档和可复现的失败案例，也是推动生态发展的方式。

赛后资料：[赛事规模](https://www.jfdaily.com.cn/wx/detail.do?id=1202180)、[极客公园：决赛方案](https://www.geekpark.net/news/374103)、[投资界](https://news.pedaily.cn/202611/572112.shtml)、[获奖方案报道](https://aitest123.com/news/ouauv4)、[LingBot-VLA 2.0](https://github.com/Robbyant/lingbot-vla-v2)、[LeRobot Releases](https://github.com/huggingface/lerobot/releases)。

### 科研 Research

如果以后想读博、做科研，本科阶段就可以主动去接触实验室，没必要等到读硕士才开始。对硕士和博士来说，找一个值得研究的问题，以及找到合适的导师和团队，往往比选某个时髦的关键词重要。

- 本科生：可以先做 Research Assistant（RA）、科研实习，从复现论文、搭建实验环境、采数据、实现 baseline 开始，慢慢参与选题和实验。有些科研项目本科生也完全可以做主力。
- 硕士生：如果有读博打算，尽早找导师和课题，争取有独立贡献的研究工作、论文或开源项目；申请博士时，研究经历和推荐信很重要。
- 博士生：除了 Paper，还要关注真正的问题、长期研究方向，以及自己究竟掌握了什么技术。机器人科研尤其需要实验条件、算力、本体和数据。

如何找实验室？后面的资源索引列了很多学者和团队，直接去看个人主页、近几年的 Paper、GitHub 和招生信息。举个例子，[穆尧](https://yaomarkmu.github.io/)（港大博士，现上海交大）的 [ScaleLab](https://scalelab-sjtu.github.io/) 就公开了团队方向和招募信息。海外也一样，可以从 Berkeley RAIL、Stanford IRIS 等实验室的主页找导师、博士生和项目。有感兴趣的方向，可以带上自己的 CV、Project 和具体想法去联系老师或博士生，主动争取机会。

常见会议：机器人 ICRA、IROS、RSS、CoRL；视觉 CVPR、ICCV、ECCV；机器学习 NeurIPS、ICML、ICLR。除了正式论文，Workshop、Challenge、开源项目也值得参与。

读论文建议结合代码和实验：先弄清楚问题、数据和评价指标，然后看 baseline 是否可复现，最后再判断方法创新是否真正解决了问题。机器人科研特别适合保留失败案例、训练配置、真实环境设置、硬件型号和实验日志。一次成功的 Demo 不等于泛化，论文提交也不等于正式录用。对想走学术路线的同学，真正参与从问题到验证的过程、获得有实质内容的推荐信，比机械追求作者数量更重要。

### 实习 Internship

如果你的目标是去工业界做研发，更推荐优先考虑高质量的实习，而不是单纯为了发 Paper 去做科研。企业最终是有需求的：机器人要能用、系统要能部署、算法要有性能、产品要能交付。当然企业里面也有偏研究的团队和 Research Scientist 岗位，论文和科研能力对这些岗位仍然很重要。

- 本科生不必等到大三大四才找实习。会机械、嵌入式、C++、ROS、视觉、控制中的某一块，就可以去试着投递相关岗位，没必要等自己成为全栈工程师。
- 硕士阶段可以结合自己的方向找算法、运控、机器人软件、AI Infra、嵌入式或系统集成等研发实习。很多研究型实习和学术科研本身也有交集。
- 找实习时，建议直接看资源索引中这些公司的官网 Careers、实验室主页、GitHub、招聘平台（[BOSS 直聘](https://www.zhipin.com/)、[LinkedIn Jobs](https://www.linkedin.com/jobs/) 等），了解岗位实际需要什么。海外也有专门的研究实习，例如 [NVIDIA Robotics Research](https://research.nvidia.com/labs/srl/)；具体资格看招聘 JD。

实习的价值更多在于参与真实的项目和需求、认识优秀的工程师、接触学校里很难获得的硬件和数据。选团队时，看有没有人带、能不能接触核心工作、能不能真正做东西，而不只是公司名气。如果有机会，也可以看看公司的产品、技术博客和开源工作，再决定值不值得去。

科研、竞赛、实习都需要时间，选适合自己的一条或几条就行。自己做 Project 也很好，例如平衡车、外骨骼、机械臂、SLAM + Nav2、足式 RL、SO-101 + LeRobot。

## 资源索引

下面是公司、硬件、研究者和课程资料索引，按需查阅即可。

### 常见机器人公司 / 研究团队

下面的公司和团队是资源索引，而不是排名。不同方向的同学可以按以下方式筛选：工业机器人看精度、节拍与控制；消费机电看软硬协同；本体看执行器、运控、SDK 和模型；具身模型团队看数据、动作表示、训练和泛化；仿真团队看接触建模、数据生成、评测与部署。公司发布的 Demo 和独立可复现结果也应区别看待。

#### 本体、大脑与应用

- **本体 / 人形 / 足式**：[Boston Dynamics](https://bostondynamics.com/)、[Tesla Optimus](https://www.tesla.com/AI)、[Figure](https://www.figure.ai/)、[1X](https://www.1x.tech/)、[宇树 Unitree](https://www.unitree.com/)、[智元 AgiBot](https://www.agibot.com/)、[众擎 EngineAI](https://www.engineai.com.cn/)、[逐际动力 LimX](https://www.limxdynamics.com/)、[云深处 DEEP Robotics](https://www.deeprobotics.cn/)、[加速进化 Booster](https://www.boosterobotics.com/)、[松延动力 NOETIX](https://noetixrobotics.com/)、[高擎动力](https://github.com/HighTorque-Robotics)、[RoboParty 萝博派对（开源本体）](https://roboparty.com/)、[Agility Robotics](https://www.agilityrobotics.com/)、[Apptronik](https://apptronik.com/)、[ANYbotics](https://www.anybotics.com/)、[优必选](https://www.ubtrobot.com/)、[傅利叶](https://www.fftai.com/)、[星动纪元](https://www.robotera.com/)
- **大脑 / 模型 / 全栈操作**：[Physical Intelligence (π)](https://www.pi.website/)、[Generalist](https://generalistai.com/)、[Sunday Robotics](https://www.sunday.ai/)（家庭机器人，本体 + 模型 + 数据）、[Genesis AI](https://www.genesis.ai/)、[Skild AI](https://www.skild.ai/)、[星海图 GALAXEA](https://galaxea-ai.com/)、[自变量 X Square](https://x2robot.com/)、[智平方 AI² Robotics](https://ai2robotics.com/)、[蚂蚁灵波 Robbyant](https://technology.robbyant.com/lingbot-vla-v2)、[将闲科技](https://www.bilibili.com/video/BV18BQnBBEhW/)、[银河通用 Galbot](https://www.galbot.com/)、[千寻智能 Spirit AI](https://www.spirit-ai.com/)、[Astribot](https://www.astribot.com/)、[Dyna Robotics](https://www.dyna.co/)、[穹彻智能](https://www.noematrix.com/)、[灵初智能](https://www.psibot.ai/)、[它石智航](https://tarsrobot.jobs.feishu.cn/)、[极佳视界](https://www.gigaai.com/)
- **灵巧手**：[Shadow Robot](https://www.shadowrobot.com/)、[Sharpa](https://www.sharpa.com/)、[Wuji 舞肌](https://wuji.tech/en/hand)、[因时机器人](https://inspire-robots.com/)、[灵心巧手 Linkerbot](https://linkerhand.com/)、[灵巧智能 DexRobot](https://www.dex-robot.com/)、[睿研智控](https://www.ruirobot.cn/)、[戴盟机器人](https://www.dm-robotics.com/)、[傲意科技](https://www.oymotion.com/)；另有各本体公司的自研灵巧手。
- **机械臂 / 移动底盘**：[Universal Robots](https://www.universal-robots.com/)、[Franka](https://franka.de/)、[Trossen](https://www.trossenrobotics.com/)、[松灵 AgileX](https://github.com/agilexrobotics)、[ARX 方舟无限](https://www.arx-x.com/)、[Seeed Studio 矽递科技](https://wiki.seeedstudio.com/cn/robotics_page/)
- **工业机器人**：[ABB Robotics](https://new.abb.com/products/robotics)、[KUKA 库卡](https://www.kuka.com/)、[FANUC 发那科](https://www.fanuc.com/)、[Yaskawa 安川](https://www.yaskawa-global.com/)（传统工业机器人四大家族）。
- **仓储物流**：[Amazon Robotics](https://www.amazon.science/tag/robotics)、[极智嘉 Geek+](https://www.geekplus.com/)、[海柔创新 Hai Robotics](https://www.hairobotics.com/)（箱式仓储机器人）、[快仓 Quicktron](https://www.quicktron.com/)、[Exotec](https://www.exotec.com/)。
- **消费机器人 / 精密机电**：[DJI 大疆](https://www.dji.com/)、[Bambu Lab 拓竹](https://bambulab.com/)、[Insta360 影石](https://www.insta360.com/)、[Mammotion 库犸](https://mammotion.com/)、[Roborock 石头](https://global.roborock.com/)、[ECOVACS 科沃斯](https://www.ecovacs.com/)、[云鲸](https://www.narwal.com/)、[追觅](https://www.dreametech.com/)
- **医疗 / 康复**：[Intuitive](https://www.intuitive.com/)、[Hocoma](https://www.hocoma.com/)、[Ekso Bionics](https://eksobionics.com/)。
- **农业 / 特种**：[极飞](https://www.xa.com/en)、[Carbon Robotics](https://carbonrobotics.com/)、[Blue Robotics](https://bluerobotics.com/)。
- **仿真 / 合成数据**：[光轮智能 Lightwheel](https://www.lightwheel.ai/)、[跨维智能 DexForce](https://www.dexforce.com/)、[NVIDIA Cosmos](https://developer.nvidia.com/cosmos)。

大疆（飞控、感知导航）、拓竹（精细运动控制、软硬协同）、影石（视觉、影像）、库犸（户外导航）这些公司也很值得研究。机器人这个领域很大，没必要只关注人形机器人。

#### 通用 AI、视觉、空间智能与基础设施

- **[OpenAI](https://openai.com/research/)**：GPT、推理、RL/Post-training、Agent；早期 [Dactyl](https://openai.com/index/learning-dexterity/)
- **[Google DeepMind](https://deepmind.google/) / [Google Research](https://research.google/)**：Gemini、Alpha 系列、RT-X、Gemini Robotics、Genie、MuJoCo、JAX
- **[Anthropic](https://www.anthropic.com/research)**：Claude、Agentic Coding、对齐、可解释性、工具调用
- **[Meta AI / FAIR](https://ai.meta.com/research/)**：[SAM 2](https://github.com/facebookresearch/sam2)、[SAM 3](https://github.com/facebookresearch/sam3)、[DINOv3](https://github.com/facebookresearch/dinov3)、[V-JEPA](https://github.com/facebookresearch/jepa)、Llama；视觉与自监督学习、World Model
- **[Microsoft Research / MSRA](https://www.microsoft.com/en-us/research/lab/microsoft-research-asia/)**：ResNet、Swin Transformer、视觉、多模态与系统研究（包括历史工作）
- **[NVIDIA Research](https://research.nvidia.com/) / [GEAR](https://research.nvidia.com/labs/gear/)**：GPU/CUDA、Isaac、GR00T、Cosmos、仿真、Robot Learning
- **[Hugging Face](https://huggingface.co/) / [LeRobot](https://github.com/huggingface/lerobot)**：模型、数据、开源生态与机器人学习框架
- **[Thinking Machines Lab](https://thinkingmachines.ai/)、[xAI](https://x.ai/)、[Mistral AI](https://mistral.ai/)、[SSI](https://ssi.inc/)**：通用模型、训练与推理新架构、安全与 Agent；不等于均已有机器人产品
- **[World Labs](https://www.worldlabs.ai/)**：3D、空间智能、生成式世界模型
- **[Ai2](https://allenai.org/)、[Toyota Research Institute](https://www.tri.global/)**：开放基础模型、具身智能、机器人操作与学习
- **[IDEA 研究院](https://github.com/IDEA-Research)（粤港澳大湾区）**：DINO 检测器、[Grounding DINO](https://github.com/IDEA-Research/GroundingDINO)、Grounded SAM；与 FAIR 的自监督 DINO 是不同研究脉络
- **[上海人工智能实验室 / OpenGVLab](https://opengvlab.com/)**：[InternVL](https://github.com/OpenGVLab/InternVL)、[InternVideo](https://github.com/OpenGVLab/InternVideo)、视觉中心的多模态 AI
- **[商汤 SenseNova](https://www.sensenova.ai/)、[香港生成式 AI 研发中心 HKGAI](https://www.hkgai.org/)**：多模态、空间理解、通用模型与应用研究；商汤有 GPT-6-Astra 具身能力专题研究（见下文 Agentic Robotics）
- **[阿里 Qwen](https://github.com/QwenLM)、[DeepSeek](https://github.com/deepseek-ai)、[月之暗面 Kimi](https://www.kimi.ai/)、[智谱 GLM](https://github.com/zai-org)**：LLM/VLM、推理、开放权重、Agent 与后训练
- **[字节 Seed](https://seed.bytedance.com/)、[腾讯混元](https://hunyuan.tencent.com/)、[MiniMax](https://www.minimaxi.com/)、[阶跃星辰](https://www.stepfun.com/)、[蚂蚁 Ling](https://github.com/inclusionAI)**：多模态基础模型、视频、Agent、模型与系统研究

#### 汽车、自动驾驶、手机与消费电子

- **[Tesla](https://www.tesla.com/AI)、[小鹏 XPENG](https://www.xpeng.com/brand)**：自动驾驶与人形机器人（Optimus、IRON）；[小鹏 Physical AI 架构](https://www.xpeng.com/news/01a212b0d830a1e838d68a02a2110174)
- **[Waymo](https://waymo.com/research/)、[Wayve](https://wayve.ai/)、[Momenta](https://www.momenta.cn/)、[地平线](https://www.horizon.auto/)、[文远知行](https://www.weride.ai/)、[百度 Apollo](https://apollo.auto/)**：自动驾驶感知、规划、端到端模型、数据闭环；并非都在开发人形机器人
- **[小米 Robotics](https://robotics.xiaomi.com/)**：CyberOne / CyberDog、Xiaomi-Robotics 系列 VLA、世界模型与后训练
- **[vivo 机器人 Lab](https://www.vivo.com.cn/brand/news/detail?id=1299&type=1)**：机器人“大脑”和“眼睛”、AI、空间感知、家庭机器人
- **[荣耀 HONOR](https://www.honor.com/global/news/honor-mwc2026-launch/)**：Robot Phone、人形机器人展示，消费电子与具身交互
- **[Apple Machine Learning Research](https://machinelearning.apple.com/research/)**：[ELEGNT](https://machinelearning.apple.com/research/elegnt-expressive-functional-movement)、3D、交互、端侧智能与机器人研究
- **[OPPO](https://www.oppo.com/en/newsroom/stories/oppo-uses-robotics-to-empower-product-innovation/)、[华为](https://www.huawei.com/)**：前者已有机器人辅助产品测试案例，后者可关注计算、AI 与智能汽车生态；不将二者直接归为已发布通用机器人本体的公司

#### 高校实验室

- 美国：[MIT CSAIL](https://www.csail.mit.edu/)、[Stanford AI Lab](https://ai.stanford.edu/)、[Berkeley BAIR](https://bair.berkeley.edu/) / [RAIL](https://rail.eecs.berkeley.edu/)、[Stanford IRIS](https://irislab.stanford.edu/) / [IPRL](https://iprl.stanford.edu/)、[CMU Robotics Institute](https://www.ri.cmu.edu/)、[UW Robotics](https://robotics.cs.washington.edu/)、[Michigan Robotics](https://robotics.umich.edu/)、[Georgia Tech IRIM](https://research.gatech.edu/robotics)、[UPenn GRASP](https://www.grasp.upenn.edu/)。
- 欧洲：[ETH RSL](https://rsl.ethz.ch/)、[DLR Robotics and Mechatronics](https://www.dlr.de/en/rm/)、[Max Planck Institute for Intelligent Systems](https://is.mpg.de/)。
- 中国及香港：[清华 AIR](https://air.tsinghua.edu.cn/)、[上交 ScaleLab](https://scalelab-sjtu.github.io/)（穆尧）、[北大 CFCS](https://cfcs.pku.edu.cn/)、[浙大 FAST Lab](https://github.com/ZJU-FAST-Lab)、[HKU MARS Lab](https://github.com/hku-mars)、[HKUST Aerial Robotics](https://github.com/HKUST-Aerial-Robotics)、[香港物流机械人研究中心 HKCLR](https://www.hkclr.hk/)。

公司/团队太多了，个人认为可以重点关注：

- 模型算法：[Physical Intelligence](https://www.pi.website/)、[Generalist](https://generalistai.com/)、[Sunday Robotics](https://www.sunday.ai/)（尤其是家庭服务机器人方向）。
- 灵巧手：[Sharpa](https://www.sharpa.com/)、[Wuji](https://wuji.tech/en/hand)。
- 全栈：[宇树科技](https://www.unitree.com/)、[智元机器人](https://www.agibot.com/)。
- 行业基石：[NVIDIA](https://developer.nvidia.com/robotics)、[Google DeepMind](https://deepmind.google/)。
- 通用大模型：[OpenAI](https://openai.com/)、[Anthropic](https://www.anthropic.com/)、[Google](https://deepmind.google/)、[Kimi](https://www.kimi.ai/)。

### 行业常用的硬件

#### 电机、关节、驱动与传动

- **智能电机／一体化关节**：[达妙科技 DAMIAO](https://www.damiaokeji.com/)、[RobStride 灵足时代](https://www.robstride.com/)、[CubeMars](https://www.cubemars.com/)
- **串行总线舵机**：[飞特 FEETECH](https://ftservo.com/)、[ROBOTIS DYNAMIXEL（韩国）](https://emanual.robotis.com/docs/en/dxl/)
- **直驱与力控执行**：[本末科技 Direct Drive Tech](https://www.directdrive.com.cn/)、[maxon](https://www.maxongroup.com/)
- **开源驱动器**：[ODrive](https://www.odriverobotics.com/)、[VESC](https://vesc-project.com/)、[moteus](https://mjbots.com/)
- **工业伺服驱动**：[Elmo](https://www.elmomc.com/)、[Ingenia](https://www.ingeniamc.com/)、[Copley Controls](https://www.copleycontrols.com/)
- **谐波减速器**：[Harmonic Drive](https://www.harmonicdrive.net/)、[绿的谐波 Leaderdrive](https://www.leaderdrive.com/)、[来福谐波 Laifual](https://www.laifualdrive.com/)
- **RV／摆线针轮**：[Nabtesco](https://precision.nabtesco.com/)、[Sumitomo Drive Technologies](https://www.sumitomodrive.com/)
- **丝杆、导轨与轴承**：[THK](https://www.thk.com/)、[HIWIN 上银](https://www.hiwin.com/)、[NSK](https://www.nsk.com/)、[Schaeffler](https://www.schaeffler.com/)
- **光学／磁式编码器**：[HEIDENHAIN](https://www.heidenhain.com/)、[Renishaw](https://www.renishaw.com/)／[RLS](https://www.rls.si/)、[Tamagawa Seiki](https://www.tamagawa-seiki.com/)
- **大空心轴／紧凑反馈**：[Netzer](https://www.netzerprecision.com/)、[ams OSRAM](https://ams-osram.com/)、[Broadcom](https://www.broadcom.com/products/motion-control-encoders)

#### 机械臂、手、移动机器人

机械臂：

- 入门：[SO-101 / LeRobot](https://huggingface.co/docs/lerobot/so101)，[开源图纸和 BOM](https://github.com/TheRobotStudio/SO-ARM100)，可以自己制作，也可以找 [Seeed Studio](https://www.seeedstudio.com/)、[WowRobo](https://shop.wowrobo.com/) 等买套件。还可以看看 [Koch Arm](https://github.com/AlexanderKoch-Koch/low_cost_robot)、[AM-ARM200](https://github.com/liyiteng/AM-ARM)。
- 进阶：[Trossen](https://www.trossenrobotics.com/)（ALOHA 系列部分采用 DYNAMIXEL）、[松灵 PiPER](https://global.agilex.ai/products/piper)、[ARX 方舟无限](https://www.arx-x.com/)、[Seeed reBot Arm](https://github.com/Seeed-Projects/reBot-DevArm)、[高擎 Panthera-HT](https://github.com/HighTorque-Robotics/Panthera-HT_Main)、[星海图](https://galaxea-ai.com/) 等。
- 高阶：[Franka](https://franka.de/)、[UR](https://www.universal-robots.com/) 等科研/工业协作臂。

其他：

- 人形：科研和二次开发可以重点关注宇树 G1/H1/R1 系列（[SDK、URDF 等](https://github.com/unitreerobotics)、[开发文档](https://support.unitree.com/home/en/developer/)），另外有加速进化、逐际动力、智元等。
- 四足：宇树 Go 系列、云深处；DIY：[StanfordQuadruped](https://github.com/stanfordroboticsclub/StanfordQuadruped)、[OpenCat](https://github.com/PetoiCamp/OpenCat)、[Mini Pupper](https://github.com/mangdangroboticsclub/mini_pupper)、[Sesame](https://github.com/dorianborian/sesame-robot)。
- 底盘：[松灵 AgileX](https://github.com/agilexrobotics) Tracer / Scout / Ranger、[Clearpath](https://clearpathrobotics.com/)、[TurtleBot](https://www.turtlebot.com/)。
- 灵巧手：[Shadow Hand](https://www.shadowrobot.com/)、[Allegro Hand](https://www.allegrohand.com/)、[LEAP Hand](https://github.com/leap-hand/LEAP_Hand_Sim)、Sharpa、Wuji 等；夹爪：[Robotiq](https://robotiq.com/)、[OnRobot](https://onrobot.com/)、[SCHUNK](https://schunk.com/)。

#### 传感器、计算平台与遥操作设备

- **RGB-D / 双目**：[RealSense](https://www.realsenseai.com/) D405（近距离）、D435/D455；[奥比中光](https://www.orbbec.com/) Gemini；[ZED](https://www.stereolabs.com/)、[Luxonis OAK](https://www.luxonis.com/)。
- **工业相机**：[海康机器人](https://www.hikrobotics.com/)、[Basler](https://www.baslerweb.com/)、[Allied Vision](https://www.alliedvision.com/)、[Teledyne FLIR](https://www.flir.com/)。
- **激光雷达**：3D：[Livox Mid-360](https://www.livoxtech.com/mid-360)、[禾赛](https://www.hesaitech.com/)、[速腾聚创](https://www.robosense.ai/)、[Ouster](https://ouster.com/)；2D：[思岚](https://www.slamtec.com/)、[Hokuyo](https://www.hokuyo-aut.jp/)、[SICK](https://www.sick.com/)。
- **力/力矩**：[ATI](https://ati.novanta.com/)、[Bota Systems](https://www.botasys.com/)、[坤维科技](https://www.kunweitech.com/)。
- **触觉**：[GelSight](https://www.gelsight.com/)、[DIGIT](https://digit.ml/)、[XELA](https://xelarobotics.com/)、[Contactile](https://contactile.com/)、[帕西尼](https://www.paxini.com/)、他山科技；开源：[ReSkin](https://reskin.dev/)、[AnySkin](https://github.com/raunaqbhirangi/anyskin)。这块还没有收敛到通用的硬件方案。
- **IMU**：[Bosch Sensortec](https://www.bosch-sensortec.com/)、[ST](https://www.st.com/en/mems-and-sensors.html)、[ADI](https://www.analog.com/)、[VectorNav](https://www.vectornav.com/)。
- **动捕/遥操作**：[Vicon](https://www.vicon.com/)、[OptiTrack](https://optitrack.com/)、[Xsens](https://www.xsens.com/)、[诺亦腾](https://www.noitom.com/)、[MANUS](https://www.manus-meta.com/)、[GELLO](https://wuphilipp.github.io/gello/)、[UMI](https://umi-gripper.github.io/)、[OpenTeleVision](https://github.com/OpenTeleVision/TeleVision)。
- **主控/边缘计算**：[STM32](https://www.st.com/stm32)、[TI C2000](https://www.ti.com/microcontrollers-mcus-processors/c2000-real-time-control-mcus/overview.html)、[ESP32](https://www.espressif.com/)、[NVIDIA Jetson](https://developer.nvidia.com/embedded-computing)、[Raspberry Pi](https://www.raspberrypi.com/)、[Rockchip](https://www.rock-chips.com/) RK3588、x86 工控机。
- **工业控制**：[Beckhoff](https://www.beckhoff.com/)、[B&R](https://www.br-automation.com/)、[Siemens](https://www.siemens.com/)、[NI](https://www.ni.com/)。

### 值得关注的学者 / 研究者 / 工程师

直接看这些人的个人主页、论文、项目和 GitHub，往往比看新闻更有用。

#### 经典机器人、控制、规划与感知

| 研究者 | 代表方向 / 工作 |
| --- | --- |
| [Marc Raibert](https://theaiinstitute.com/) | 动态腿足机器人、Boston Dynamics 创始人 |
| [Rodney Brooks](https://people.csail.mit.edu/brooks/) | 行为式机器人、Subsumption Architecture、iRobot |
| [Oussama Khatib](https://cs.stanford.edu/group/manips/) | Operational Space Control、操作与全身控制 |
| [Russ Tedrake](https://underactuated.csail.mit.edu/) | 欠驱动机器人、优化控制、Drake |
| [Kevin Lynch](https://modernrobotics.northwestern.edu/) | 运动学、动力学、操作、Modern Robotics |
| [Steven LaValle](https://lavalle.pl/) | RRT、运动规划、Planning Algorithms |
| [Dieter Fox](https://homes.cs.washington.edu/~fox/)、[Sebastian Thrun](https://web.stanford.edu/~thrun/index2.html)、[Wolfram Burgard](https://www.informatik.uni-freiburg.de/~burgard/) | Probabilistic Robotics、贝叶斯状态估计、SLAM 与自主机器人 |
| [Leslie Kaelbling](https://www.csail.mit.edu/person/leslie-kaelbling) | POMDP、任务与运动规划、RL |
| [Daniela Rus](https://www.csail.mit.edu/person/daniela-rus) | 自主系统、可重构机器人、软体机器人 |
| [Ken Goldberg](https://goldberg.berkeley.edu/) | 抓取、Dex-Net、机器人操作与自动化 |
| [Marco Hutter](https://rsl.ethz.ch/) | ANYmal、足式控制与学习 |
| [张富 Fu Zhang](https://mech.hku.hk/academic-staff/zhang-f/) | 激光惯性里程计、FAST-LIO、Point-LIO、无人机 |
| [Jan Peters](https://www.ias.informatik.tu-darmstadt.de/Team/JanPeters) | 机器人强化学习、运动基元 |
| [Marc Toussaint](https://www.user.tu-berlin.de/~mtoussai/) | 几何、优化与任务运动规划 |
| [沈劭劼 Shaojie Shen](https://ri.hkust.edu.hk/people/shaojie-shen-chenshaojie) | VINS、无人机自主导航与感知 |

#### 强化学习、Robot Learning、具身智能

| 研究者 | 代表方向 / 工作 |
| --- | --- |
| [Richard Sutton](http://incompleteideas.net/)、[Andrew Barto](https://people.cs.umass.edu/~barto/) | RL 奠基、TD Learning、经典教材 |
| [David Silver](https://www.davidsilver.uk/) | AlphaGo / AlphaZero、RL 与搜索 |
| [John Schulman](https://joschu.net/) | TRPO、PPO；OpenAI 联合创始人，曾共同负责后训练团队，现 [Thinking Machines Lab](https://thinkingmachines.ai/) 联合创始人兼首席科学家，Pieter Abbeel 的博士生 |
| [Pieter Abbeel](https://abbeel.berkeley.edu/brief_bio.html) | UC Berkeley 教授；逆强化学习、模仿学习、Robot Learning；[曾在 OpenAI 任职](https://chai.berkeley.edu/people/pieter-abbeel/)（2016–2017），Covariant 联合创始人、Amazon Scholar |
| [Sergey Levine](https://people.eecs.berkeley.edu/~svlevine/) | UC Berkeley 教授，[RAIL](https://rail.eecs.berkeley.edu/)；深度 RL、离线 RL、机器人策略，Physical Intelligence 联合创始人 |
| [Chelsea Finn](https://ai.stanford.edu/~cbfinn/) | Stanford 教授，[IRIS Lab](https://irislab.stanford.edu/)；MAML、Meta Learning、Robot Learning，Physical Intelligence 联合创始人，Tony Zhao 的博士导师 |
| [Shuran Song](https://shurans.github.io/) | Stanford 教授，3D 感知、Diffusion Policy、UMI、机器人操作 |
| [Tony Zhao](https://tonyzhaozh.github.io/) | [ALOHA / ACT](https://tonyzhaozh.github.io/aloha/)、低成本双臂操作，Sunday Robotics 联合创始人兼 CEO |
| [迟宬 Cheng Chi](https://cheng-chi.github.io/) | [Diffusion Policy](https://diffusion-policy.cs.columbia.edu/)、[UMI](https://umi-gripper.github.io/)，Sunday Robotics 联合创始人兼 CTO |
| [Pete Florence](https://www.peteflorence.com/) | 视觉操作、机器人策略与基础模型 |
| [Deepak Pathak](https://deepakpathak.com/) | CMU 教授，自监督学习、探索、机器人运动与适应；Skild AI 联合创始人兼 CEO |
| [Xue Bin Peng](https://xbpeng.github.io/) | DeepMimic、物理角色控制、运动学习 |
| [何泰然 Tairan He](https://tairanhe.com/) | 人形机器人、Sim2Real、全身控制与运动策略 |
| [迮炎杰 Yanjie Ze](https://yanjieze.com/) | DP3、视觉运动策略、灵巧手、人形操作 |
| [达兴烨 Xingye Da](https://developer.nvidia.com/blog/author/xda/) | 双足动力学、运动控制、学习式人形机器人 |
| [许华哲 Huazhe Xu](https://hxu.rocks/) | Robot Learning、灵巧操作、具身模型 |
| [穆尧 Yao Mu](https://yaomarkmu.github.io/) | 香港大学博士、上海交大助理教授，[ScaleLab](https://scalelab-sjtu.github.io/)；[RoboTwin](https://github.com/RoboTwin-Platform/RoboTwin)、多模态具身智能与 Robot Learning |
| [刘松铭 Songming Liu](https://csuastt.github.io/) | RDT 系列、双臂操作基础模型、数据 Scaling |
| [Yuke Zhu](https://www.cs.utexas.edu/~yukez/)、[Jim Fan](https://jimfan.me/)、[石冠亚 Guanya Shi](https://www.gshi.me/) | GEAR、具身基础模型、Agentic Robotics、学习控制（Shi） |
| [Guanzhi Wang](https://research.nvidia.com/labs/gear/aspire/) | Agent、自动技能探索、ASPIRE |

Pieter Abbeel 的[个人简介](https://abbeel.berkeley.edu/brief_bio.html)很值得看。他的学生后来参与创办了 OpenAI、Physical Intelligence、Skild AI、Perplexity 等公司。沿着这些学者的论文和师承关系去看，会发现今天很多 AI 公司和机器人公司的技术脉络其实是连在一起的。

#### SLAM / 视觉与空间智能

| 研究者 | 方向 |
| --- | --- |
| [Andrew Davison](https://www.doc.ic.ac.uk/~ajd/) | MonoSLAM、视觉 SLAM |
| [Davide Scaramuzza](https://rpg.ifi.uzh.ch/people_scaramuzza.html) | VIO、事件相机、无人机 |
| [Frank Dellaert](https://dellaert.github.io/) | 因子图、GTSAM |
| [Cyrill Stachniss](https://www.ipb.uni-bonn.de/people/cyrill-stachniss/) | SLAM、移动机器人、公开课 |
| [Luca Carlone](https://lucacarlone.mit.edu/) | 鲁棒估计、语义地图 |
| [Marc Pollefeys](https://people.inf.ethz.ch/pomarc/) | 多视图几何、3D 重建 |
| [Andreas Geiger](https://www.cvlibs.net/) | KITTI、自动驾驶视觉、3D |

#### 计算机视觉、空间智能与通用 AI

| 研究者 | 代表方向 / 工作 |
| --- | --- |
| [Yann LeCun](https://yann.lecun.com/) | CNN、自监督学习、JEPA、世界模型 |
| [Fei-Fei Li 李飞飞](https://neuroscience.stanford.edu/people/fei-fei-li) | ImageNet、视觉认知、空间智能、World Labs |
| [Jitendra Malik](https://people.eecs.berkeley.edu/~malik/) | 视觉、分割、三维感知、视觉与行动 |
| [Kaiming He 何恺明](https://people.csail.mit.edu/kaiming/) | ResNet、Mask R-CNN、MAE |
| [Ross Girshick](https://www.rossgirshick.info/)、[Alexey Dosovitskiy](https://dosovits.github.io/) | R-CNN 系列；ViT、视觉表示学习 |
| [Justin Johnson](https://web.eecs.umich.edu/~justincj/)、[Ben Mildenhall](https://bmild.github.io/) | 视觉推理、3D 生成；NeRF、新视角合成 |
| [Alexander Kirillov](https://alexander-kirillov.github.io/)、[Mathilde Caron](https://github.com/facebookresearch/dino) | SAM；DINO、自监督视觉表示 |
| [刘世龙 Shilong Liu](https://github.com/IDEA-Research/GroundingDINO)、[张磊 Lei Zhang](https://github.com/IDEA-Research) | DINO 检测与 Grounding DINO（研究项目入口） |
| [林达华 Dahua Lin](https://dahua.me/)、[王晓刚 Xiaogang Wang](https://www.ee.cuhk.edu.hk/~xgwang/) | 多模态、视觉、感知与基础模型 |
| [Demis Hassabis](https://deepmind.google/)、[Dario Amodei](https://www.darioamodei.com/)、[Ilya Sutskever](https://ssi.inc/) | 通用智能、科学 AI、模型 Scaling / 安全、深度学习研究与方向判断（团队/个人文章入口） |
| [Andrej Karpathy](https://karpathy.ai/)、[Diederik Kingma](https://dpkingma.com/) | 神经网络、LLM 教学与工程；VAE、Adam、生成模型 |

#### 一些很优秀的工程师 / 开源开发者

除了上面做学术研究的人，也推荐关注一些自己造机器人、写开源代码、分享技术的人。对本科生来说，他们做的 Project 很值得参考。

国内：

- [邢伯阳（华北舵狗王）](https://space.bilibili.com/99573889)：四足、人形、运控；幽灵蛛、Tinymal-B、青龙等项目。
- [彭志辉（稚晖君）](https://github.com/peng-zhihui)：嵌入式、机械、AI；推荐看他的 [Dummy 机械臂](https://github.com/peng-zhihui/Dummy-Robot)。
- [穆世博（世博同学）](https://github.com/MuShibo)：[桌面级双轮腿机器人](https://github.com/MuShibo/Micro-Wheeled_leg-Robot)，很适合学习如何自己做一台机器人。
- [范子琦（fan-ziqi）](https://github.com/fan-ziqi)：[Isaac Lab 中文文档](https://docs.robotsfan.com/isaaclab/)、[robot_lab](https://github.com/fan-ziqi/robot_lab)、[rl_sar](https://github.com/fan-ziqi/rl_sar)。足式/人形 RL 运控，尤其推荐想学习 Sim2Real 的同学关注。
- [灯哥开源](https://space.bilibili.com/493192058)：[菠萝狗 Py-Apple](https://github.com/ToanTech/py-apple-quadruped-robot)，机械、PCB、嵌入式、四足控制，适合从零造机器人的同学。
- [Junheng Li (J_H_Li)](https://junhengl.github.io/posts/2025/08/blog-post-1/)：[HECTOR 仿真](https://github.com/DRCL-USC/Hector_Simulation)、HECTOR Mini 双足机器人，动力学、MPC、WBC，也分享自己做硬件的过程。
- [Guowei Shi (Peterxjerk)](https://github.com/Peterxjerk)：双足机器人非线性 MPC、WBC，有开源运控框架。
- [Li Yiteng](https://github.com/liyiteng) 和 Wu Zhiyong：[AM-ARM200](https://github.com/liyiteng/AM-ARM)、[AlohaMini](https://github.com/liyiteng/AlohaMini)，低成本开源机械臂和双臂移动操作平台。
- [陈天行 Tianxing Chen](https://github.com/TianxingChen)：具身智能技术指南、RoboScholar，机器人基础模型、数据和评测。
- [Lain](https://lain-ego0.github.io/)：嵌入式、运动控制，LocoWiki、机器人工程师学习计划。

海外：

- [James Bruton (XRobots)](https://www.xrobots.tech/all-projects/)（[YouTube](https://www.youtube.com/@jamesbruton)）：自己设计制作各种机器人，四足、双足、平衡机器人、3D 打印等。
- [Alexander Koch](https://github.com/AlexanderKoch-Koch)：[Low-Cost Robot Arm](https://github.com/AlexanderKoch-Koch/low_cost_robot)，低成本机械臂和遥操作。
- [TheRobotStudio](https://github.com/TheRobotStudio)：[SO-ARM100/101](https://github.com/TheRobotStudio/SO-ARM100)、开源人形 HOPE Jr 等项目。
- [Dorian Todd](https://github.com/dorianborian)：[Sesame Robot](https://github.com/dorianborian/sesame-robot)，基于 ESP32 的低成本迷你四足。
- [Kenneth Shaw](https://kennyshaw.net/)：[LEAP Hand](https://github.com/leap-hand)、[LEAP Hand v2](https://v2.leaphand.com/)，低成本灵巧手、仿真与 Robot Learning。
- [Philipp Wu](https://wuphilipp.github.io/)：[GELLO](https://wuphilipp.github.io/gello/)，低成本遥操作与数据采集。
- [Chris Annin](https://github.com/Annin-Robotics)：[AR4](https://github.com/Annin-Robotics/ar4-hmi) 六轴机械臂及控制软件（注意非商业使用许可）。

还有一些机器人软件生态的贡献者：[Morgan Quigley](https://codebot.github.io/www/)、[Ken Conley](https://github.com/kwc)（ROS），[Steve Macenski](https://github.com/SteveMacenski)（Nav2），[Dave Coleman](https://github.com/davetcoleman)（MoveIt）。

### 学习素材 / 网络课程 / 博客

#### 学习指南

- **[机器人工程师学习计划](https://zhuanlan.zhihu.com/p/22266788) by YY硕（杨硕）**。有些具体技术/学习资料可能已经过时了，但对机器人这个系统工程的分析思路是很对的，慢慢读，非常有助于建立整体认知。[我的 GitHub 备份](https://github.com/MengyangGao/Robotics-Engineers-Study-Plan)。
- [具身智能技术指南](https://github.com/TianxingChen/Embodied-AI-Guide)（偏学术）。
- [机器人工程师学习计划（试读版）](https://lain-database.feishu.cn/wiki/PgYswrFOZixDJEkilrPcSJ1cnRD) by Lain。很详细，对嵌入式、运控、竞赛和真机工程的分析值得一读。[个人主页 / LocoWiki 入口](https://lain-ego0.github.io/)。
- [CS 自学指南](https://csdiy.wiki/)、[南科手册](https://sustech.online/)、[上海交通大学生存手册](https://survivesjtu.gitbook.io/survivesjtumanual/)：不只是机器人技术，更多是学习和信息获取。

#### 科普视频

首先推荐新石器公园里面机器人相关的四期视频，可以建立一个基础的认知：

- [第一期：机器人概述和核心技术介绍](https://www.bilibili.com/video/BV14qdhY5EEb/)
- [第二期：足式运动控制和全身控制](https://www.bilibili.com/video/BV1GvGtzjEcc/)
- [第三期：机器人驱动与关节电机](https://www.bilibili.com/video/BV1saVZz9EGr/)
- [第四期：机器人导航、SLAM与路径规划](https://www.bilibili.com/video/BV1qQttzbETC/)

另外像 [同济子豪兄](https://space.bilibili.com/1900783)、[张小珺商业访谈录](https://space.bilibili.com/280780745)、[硅谷101](https://space.bilibili.com/508452265)、[可lip](https://space.bilibili.com/104331347) 等也可以看一下。

#### 网络课程 / 教材

- **机器人学**：[The Robotics Book](https://theroboticsbook.com/)、[Modern Robotics（Northwestern）](https://modernrobotics.northwestern.edu/)、[Planning Algorithms（LaValle）](http://lavalle.pl/planning/)
- **动力学与控制**：[MIT Underactuated Robotics](https://underactuated.csail.mit.edu/)、[CMU 16-745 Optimal Control](https://optimalcontrol.ri.cmu.edu/)
- **视觉、空间与图形学**：[Stanford CS231n](https://cs231n.stanford.edu/)、[GAMES101](https://games-cn.org/intro-graphics/)、[3Blue1Brown](https://www.3blue1brown.com/)
- **强化学习**：[Sutton & Barto 教材](http://incompleteideas.net/book/the-book-2nd.html)、[David Silver RL 课程](https://www.davidsilver.uk/teaching/)、[Berkeley CS285](https://rail.eecs.berkeley.edu/deeprlcourse/)、[OpenAI Spinning Up](https://spinningup.openai.com/)
- **深度学习 / LLM**：[Dive into Deep Learning](https://d2l.ai/)、[Stanford CS336](https://stanford-cs336.github.io/)、[Karpathy Zero to Hero](https://karpathy.ai/zero-to-hero.html)
- **软件与 ROS**：[MIT Missing Semester](https://missing.csail.mit.edu/)、[鱼香 ROS](https://fishros.com/#/home)、[ROS 2 官方文档](https://docs.ros.org/)
- 视觉/SLAM：[Computer Vision: Algorithms and Applications](https://szeliski.org/Book/)、[Multiple View Geometry](https://www.robots.ox.ac.uk/~vgg/hzbook/)、[视觉 SLAM 十四讲](https://github.com/gaoxiang12/slambook2)、[Probabilistic Robotics](https://www.probabilistic-robotics.org/)、[Cyrill Stachniss 公开课](https://www.youtube.com/@CyrillStachniss)。
- 机器人操作：[MIT Robotic Manipulation](https://manipulation.csail.mit.edu/)、[Hugging Face Robotics Course](https://huggingface.co/learn/robotics-course)、[LeRobot 文档](https://huggingface.co/docs/lerobot/index)。
- RL 工具：[CleanRL](https://github.com/vwxyzjn/cleanrl)、[Stable-Baselines3](https://github.com/DLR-RM/stable-baselines3)、[RSL-RL](https://github.com/leggedrobotics/rsl_rl)。

#### 优质博客 / UP 主

- [Axi's Blog](https://axi404.top/)：VLA、Robot Learning 笔记。
- [赵旭晖的博客](https://zhaoxuhui.top/)：感知、导航、SLAM。
- [RobotsFan](https://www.robotsfan.com/index.html)（范子琦）、[July 博客](https://blog.csdn.net/v_JULY_v?type=blog)：机器人、算法与 AI 相关资料。
- [机器人工匠阿杰](https://space.bilibili.com/411541289)：ROS、导航。
- [材机战士](https://space.bilibili.com/87193773)、[荔枝澄](https://space.bilibili.com/399384226)：MuJoCo、机械臂算法。
- [灯哥开源](https://space.bilibili.com/493192058)、[喵星考拉](https://space.bilibili.com/431953269)：机器人软硬件、机械加工与 DIY。
- [Seeed Studio Robotics](https://wiki.seeedstudio.com/cn/robotics_page/)、[矽递科技 B 站](https://space.bilibili.com/3546665994685307)：开源硬件、机械臂、Physical AI 教程。
- [古月居](https://www.guyuehome.com/)、[鱼香 ROS](https://fishros.com/#/home)、[RoboWiki](https://robowiki.org.cn/learn/index.html)：ROS 与机器人中文教程。

#### 论文 / 开源 / 会议

机器人：[ICRA / IROS](https://www.ieee-ras.org/)、[RSS](https://roboticsconference.org/)、[CoRL](https://www.corl.org/)、[RA-L](https://www.ieee-ras.org/publications/ra-l)、[Science Robotics](https://www.science.org/journal/scirobotics)。视觉/AI：[CVPR](https://cvpr.thecvf.com/)、[ICCV](https://www.thecvf.com/)、[ECCV](https://eccv.ecva.net/)、[NeurIPS](https://neurips.cc/)、[ICML](https://icml.cc/)、[ICLR](https://iclr.cc/)。

检索：[arXiv](https://arxiv.org/list/cs.RO/recent)、[Google Scholar](https://scholar.google.com/)、[OpenReview](https://openreview.net/)、[GitHub](https://github.com/)、[Hugging Face](https://huggingface.co/)；[Awesome Robotics Foundation Models](https://github.com/robotics-survey/Awesome-Robotics-Foundation-Models)。

相关链接：[个人主页](https://gaomengyang.com/)、[GitHub](https://github.com/MengyangGao)、[B站](https://space.bilibili.com/95498738)。
