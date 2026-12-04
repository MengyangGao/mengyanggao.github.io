---
title_en: "Post-Training and Intelligence: Reflections on the Ant LingBo Robotics Challenge"
title_zh: 后训练与智能——记蚂蚁灵波具身大模型决赛
summary: 记首届蚂蚁灵波具身大模型挑战赛决赛，以及关于 VLA 后训练、机器人开发平台和 Agentic Robotics 的一些思考。
publish_date: 2026-12-01
tags: [robotics, embodied-ai, robot-learning, agentic-robotics]
draft: false
---

> 2026.12.01 · [Mengyang Gao](https://gaomengyang.com/)

前段时间和队友参加了首届蚂蚁灵波具身大模型挑战赛，全球 1,855 支报名队伍中有 15 支晋级决赛，我们是其中之一。11 月中旬去了上海张江，参加 48 小时的真机黑客松。

本文记录一下这两天做了什么、踩了什么坑、技术交流的收获，以及我最近对机器人和具身智能的一些思考。

## 比赛

初赛是在 RoboTwin 2.0 上训练和评测模型。决赛组委会给每支队伍配了一套松灵 [COBOT MAGIC](https://global.agilex.ai/products/cobot-magic)，2024 年 Mobile ALOHA 那种构型：四个 PiPER 机械臂（双臂主从遥操作）、头部 D435 和两个腕部 D405。还有 RTX 4060 工控机、RTX 5080 推理机，云端开发机配了 8 张 72GB 的 RTX PRO 5000。

基础模型统一为 LingBot-VLA 2.0，官方提供了 647 条示范数据。三个任务：

- Task 1：把指定果蔬放进指定颜色的盘子。橙子、橘子、柿子长得很像，盘子也有颜色相近的。公开数据还缺了杨桃、青椒等类别，评测时也有遮挡。
- Task 2：把化妆品放进透明亚克力收纳盒的指定层。眉笔不好夹，盒子的侧壁和层板不好辨认，放进去的时候还容易撞墙。
- Task 3：双臂协作，一边夹簸箕，一边夹扫帚，把垃圾扫进去再倒入垃圾桶。道具的把手相当不好夹。

比赛要求核心动作由官方基座模型生成，三轮真机评测取最高分。

这次用的是蚂蚁灵波的采训推一体平台 RobbyForge。机器人一直上电，平时处于遥操作模式，想采数据就在软件里点一下。界面能实时看三路 RGB、关节角和 URDF 可视化。采完可以回看、标注、整理、上传数据集，用官方模板 SFT，也可以在云端改代码训练，再部署到推理机。比赛用的 LeRobot 版本是 0.4.2，

我们决赛大部分时间都花在遥操作、SFT 和真机测试上。比赛前半程一度排在第一，后面两轮其他队伍的进步比我们快。Demo Day 听完大家的方案，才意识到有些问题其实不需要采那么多数据。

## 技术细节和遇到的问题

### VLA 后训练与指令遵循能力

[LingBot-VLA 2.0](https://arxiv.org/abs/2607.06403) 和 [π0.5](https://www.pi.website/blog/pi05) 都采用 VLM + Action Expert 的架构，通过 Flow Matching 生成连续动作。π0.5 基于 PaliGemma；灵波 2.0 用 Qwen3-VL-4B，Action Expert 引入稀疏 MoE，训练时还用 LingBot-Depth、MoGe-2、DINO-Video 等教师模型做感知蒸馏。

我们做 SFT 时有个很烦人的现象：**随着训练步数增加，动作越来越丝滑，但视觉识别能力（或者说指令遵循能力）变弱了**，抓错果蔬、放错盘子的情况反而更多了。当时怀疑是 Catastrophic Forgetting，也有可能 VLM 本身的能力还在，只是 Action Expert 越来越依赖位置、背景和示教中的操作顺序，对指令的变化不敏感。

当时可以固定桌面布局，只换 language instruction，对比不同 checkpoint 的动作，再单独测试 VLM 的视觉 grounding 能力，看看问题究竟出在哪个环节。可惜没做。

PI 有篇很值得读的工作：[Knowledge Insulating Vision-Language-Action Models](https://www.pi.website/research/knowledge_insulation)。他们用 FAST 离散动作监督训练 VLM，同时隔离连续 Action Expert 回传到 VLM 的梯度。以后想对比一下全量微调、冻结 vision encoder 或 VLM、不同模块的 LR，以及保留视觉监督的后训练方式。

动作方面我们尝试了 PI 的 [Training-time RTC](https://arxiv.org/abs/2512.05964)，也探索过 inference-time RTC、异步推理和 window 等配置。RTC 解决的是异步推理中新旧 action chunk 的衔接问题。真机上的动作比较流畅，不过训练步数增加后动作本身也有改善，没有单独测过 RTC 的收益。

### 数据采集和质量

我们踩了一个很大的坑：**事先没有统一示教的标准，也没有及时检查采集的数据**。Task 2 数采过程中换了人，新接手的队友对任务的理解和之前不一样，采出来的动作路径有很大差别。等这批数据补训进去，模型出来后才发现问题，再去回看数据、讨论任务应该怎么做。最后弃掉了这批数据，模型退回上一版，前后浪费了快半天。如果当时换人的时候大家一起做几次示教，或者先回看几条新采的 episode，应该就能发现这个问题。

另外，Task 2 基于官方数据训练出来的模型存在放错层、撞透明盒侧板的问题。我们后来决定完全弃掉官方 Task 2 数据，但已经没有多少时间重新训了。

我们对官方 647 条数据做过一次梳理，发现有些场景和目标物体没有覆盖到，当然这也正常，更考验了模型泛化能力。

我思考，除了物体类别，还可以统计位置、颜色组合、遮挡及指令的分布。一个已经能稳定抓取的水果，有没有必要重复采几十条类似的轨迹？小规模模仿学习数据的轨迹多样性究竟应该做到什么程度？像 Task 3 的簸箕，至少夹持的位置和接触方式得先研究清楚；

至于机械臂怎么从初始位置运动过去，我觉得没必要每次都走完全一样的轨迹。相比重复采集类似的轨迹，也许更应该关注不同初始状态、接触状态以及**执行失败后的恢复动作**有没有被覆盖到。

### 外挂视觉模块

我们当时也探索过 [SAM3](https://ai.meta.com/research/sam3/) 和 [Rex-Omni](https://github.com/IDEA-Research/Rex-Omni)。队友试了下 SAM3，反馈效果不好，也怀疑过代码有问题，可惜当时正在做技术路线选择，没有继续坚持VLM这条路，这是我的一个重大失误。具体是哪个环节出了问题，当时没查清楚。赛后了解到第三名 SST 用的也是 SAM3，原版模型对比赛中一些物体的分割效果确实不理想，他们用官方的示教视频制作了训练数据，对 SAM3 做了微调（后面会讲）。

当时没有继续探索 VLM 的另一个原因是 5080 的显存和推理速度。其实像 Task 1、Task 2，开局先识别一次目标和目的地，再用 tracking 处理后续的帧，目标丢失或任务改变时重新识别就可以了。VLM 甚至可以放在另一台机器上运行，或者调用赛制允许的视觉 API，不需要和 VLA 争抢显存。

### 机械臂的执行误差

Task 2 有个很奇怪的现象：让机器人放上层，它放中层；让它放中层，它放下层；让它放下层，它就放到盒子外面了。后来做了下辨识，给执行加了些运动补偿，才有所改善。

回来看了下 [PiPER SDK](https://github.com/agilexrobotics/piper_sdk) 和[主从臂控制文档](https://github.com/agilexrobotics/piper_sdk/blob/master/assets/double_piper.MD)。除了位置速度控制和 High Following Mode，SDK 还提供了 [JointMitCtrl](https://github.com/agilexrobotics/piper_sdk/blob/master/piper_sdk/demo/V2/V2_piper_ctrl_joint_mit.py)，可以指定期望位置、速度、Kp、Kd 和前馈力矩。MIT 控制的典型形式是 PD + Feedforward：

$$
\tau = K_p(q_d-q)+K_d(\dot q_d-\dot q)+\tau_{ff}
$$

假如关节刚度有限，重力补偿又做得不好，机械臂在不同姿态和负载下就会有不同程度的误差。但放错层也可能是 VLA 预测、action 解码或者标定的问题。我们交流了下，冠军团队也遇到了机械臂执行不准确的问题。

这里可以把成功示教时的 command 通过推理的控制链路 replay 一次，在相同初始状态下对比关节反馈和实际末端位置。这也更提醒前面做数据采集时要多保留原始数据，越多维度越好，指不定什么时候用的上。

## 技术交流

Demo Day 以及赛后，我们和其他队伍交流了一些技术方案。

### 第一名 TARS：外挂视觉模块

和冠军队伍 TARS 交流了比较久。他们认为前两个任务的主要问题在于目标识别，LingBot-VLA 的抓放能力已经够用了。解决方式也很直接：把图像中与当前指令无关的果蔬、盘子和其他干扰物抹掉，再送给 VLA。

他们用 Qwen-VL 做第一次识别（约 14.2 秒），之后在 CPU 上做 tracking 和图像处理。原来用于训练的数据也用同样的方式处理，前两项任务基本没有额外采数据。赛后在小红书上看到他们提到 CPU 抹除的时间是几十毫秒，后期连腕部画面也做了抹除。最终 TARS 拿了 82.5 分，据赛后分享，Task 1 全部成功，Task 2 成功率约 90%。

Task 3 则重新采了 334 条数据，弃掉全部 216 条官方 Task 3 数据。官方示教是夹簸箕半圆形的把手，平行夹爪稍微夹偏一点就容易把簸箕转过去。他们把夹持位置改到了簸箕后沿约 2mm 的薄壁，现场 PPT 上夹持松动的次数从 43 降到 0。其实拿到簸箕的时候就可以先研究一下它的 Affordance，官方示教的抓法不一定适合这套夹爪。

他们还遇到了机械臂往前伸的时候末端下坠的问题，做了一个 500g 负载的实验，采了约 100 条测量数据，拟合不同姿态下的误差，在推理时补偿。

### 第二名 EVA：RSI

EVA 走的是 RSI（Recursive Self-Improvement）的路线。用已有模型跑真机，通过外部模型辅助评判和筛选轨迹，有问题的时候人接管，再用收集到的数据训练模型。48 小时内做了 110+ 次自主测试、7 轮数据回流，采集了 705 条数据，其中包括 24 段 DAgger 接管。根据蚂蚁灵波赛后的官方文章，真机成功率从 10% 提升到了 73.83%。视觉上还用了 Grounding DINO、分割和深度监督。

[DAgger](https://proceedings.mlr.press/v15/ross11a.html) 这篇工作是 2011 年的了，主要解决模仿学习中的 Distribution Shift。举个例子，人正常做示教一般不会把化妆盒撞歪，但模型自己执行的时候可能就把盒子撞歪了。普通的示教数据很少覆盖这种状态，也就没有相应的恢复动作。PI 的 [RECAP](https://www.pi.website/blog/pistar06) 还用了真实执行的经验、奖励和 advantage conditioning 做 RL 后训练。EVA 的公开分享里主要讲的是数据回流和迭代训练。

DAgger 和 RECAP 在决赛前我们原本也是要用的。都讨论过，后来时间不够。其实至少可以先把 DAgger 的流程跑通，平时测试模型的时候也顺便采一些接管数据。

### 第三名 SST：DeepSeek + SAM3

SST 最终拿了 65.87 分，全程只额外采了 13 条真机数据。用 DeepSeek 解析指令、SAM3 分割目标和目的地，然后将 mask 之外的像素乘 0.1，训练和推理都用处理后的图像。

当 SAM3 无法准确识别比赛中的一些物体时，他们利用**已有的示教视频来生成标注数据。根据示教后半段机械臂已经抓取的物体确定目标，把视频倒过来做 tracking，得到前面帧中目标物体的 mask，再用这些数据微调 SAM3。**我觉得这个方法很有意思，之前我们也有六百多条带图像和动作的示教数据，但主要就是拿来做 SFT，没有怎么利用其中的视觉信息。

动作方面他们还采用了预测 50 步、执行前 16 步的方案，配合动作平滑。

### 第四名 VIDA 及其他队伍

同济的 VIDA 在训练和推理的图像中加了 Bounding Box，Task 2 还专门框出了收纳盒的层位。他们也尝试了 Dense Prompt 和自己的 [GeoAAC](https://arxiv.org/abs/2609.20776)。后者利用 Flow Matching 去噪过程中的几何信息估计动作的可靠性，动态调整每次预测后实际执行的步数。FDU-SONIC 则花时间统计了官方数据里的物体和场景分布，再针对没有覆盖到的情况补采。

还有一些 AI Infra 上的东西也想记录一下，比如计算与通信重叠、减少 Host/GPU 交互、CUDA Kernel 优化等。有人把训练从 15s/step 降到了 4s/step，训 8K steps 就是从 33 小时降到不到 9 小时。冠军报告了 4.7 倍训练提速，训练负责人在小红书上说最后训到了第 21 版模型。还有队伍做了训练过程中在线合入新数据，以及 open-loop evaluation。我们当时经常在等模型训练，也花了很多时间在真机上测不同的 checkpoint。用独立的示教数据做 open-loop evaluation，至少可以先排除一些明显有问题的 checkpoint。当然，离线动作预测误差小不代表真机闭环成功率就高，最终还是得上真机测。

另外一个让我印象比较深的队伍是「今天也要好好检东西」。他们走仿真路线，现场做了实物扫描、标定和系统辨识，最后成绩却不太好。我觉得在 48 小时的约束下，三轮测评任务一样，还有真机和六百多条真机数据可用，从头做 Digital Twin 并不划算。有了几何模型，透明盒子的光学特性、簸箕的接触和摩擦还得调，Sim-to-Real gap 也得做实验才能确定。

关于赛制，这次三轮测评的任务布局相近，第一轮见过的物体和布局可以直接用来指导后面的数采。如果明年还办，我觉得三轮都保留一部分没有公开过的物体、布局和指令，或者每一轮单独评测不同未见场景。这样更能考察泛化能力。

## 机器人开发的变化

几年前给本科机器人实验室写过一篇[拓竹 X1C 操作指南](https://gaomengyang.com/blog/bambu-lab-x1c-guide/)。以前用 3D 打印机还要花不少时间学习手动调平、换料和切片，出了问题也要自己去排查。自2022年底，很多东西都被拓竹封装起来了，一个完全不懂 G-code、不了解数控和机械结构的人，也可以很方便地用 3D 打印机做自己想要的东西。iPhone对智能手机领域的革新也是类似的，用产品定义和极致的工程能力把复杂的技术细节封装起来，对用户层友好。

这次用蚂蚁的 RobbyForge 有点类似的感受。以前做机器人，机械、电气、通信、驱动、标定、控制，可能要折腾好久才开始做应用。这次现场有不少纯软件和 ML 背景的朋友，熟悉比赛规则和平台之后，就可以开始采数据、训练模型和做真机实验。再加上现在 Coding Agent 的能力，连很多代码实现和调试的工作也不一定需要自己做了。

类似 RobbyForge 的平台和工具还有 Hugging Face 的 [LeRobot / LeLab](https://github.com/huggingface/leLab)、Seeed 的 [SenseCraft Robotics](https://wiki.seeedstudio.com/cn/sensecraft_robotics/)，以及做机器人数据可视化和调试的 [Rerun](https://rerun.io/) 和 [Foxglove](https://foxglove.dev/)。希望以后换一套本体时，相机、控制接口、数据集这些东西不用再从头折腾一遍。

不过现在机器人本体的差异还是很大。人形机器人究竟需要几个传感器？位置在哪里？再拿灵巧手来说，高自由度的手越来越多，腱绳、直驱、连杆传动都有，关节和触觉传感器的布置也不一样。以后会不会出现一些比较主流的硬件构型，或者在不同构型之间建立更通用的能力描述、数据格式和控制接口？

数采也一样，除了主从遥操作，还有各种数据手套、外骨骼、手柄、[UMI](https://real.stanford.edu/umi/)、第一人称人类视频EGO。人类互联网视频的规模很大，但没有直接对应某台机器人的关节角和接触力。怎么从这些数据学习操作，怎么在不同本体之间迁移，也是我很感兴趣的问题。

不过即使数采、训练和部署都变得很方便，每增加一个新任务还是要重新采数据、训练和评测的话，开发成本依然不低。

这几年我比较关注两家做机器人基础模型的公司：[Physical Intelligence](https://www.pi.website/blog) 和 [Generalist](https://generalistai.com/blog)。PI 的很多工作我都挺喜欢的，像 FAST、Knowledge Insulation、RTC、π*0.6 的后训练，以及今年的记忆和在线 RL，有不少都可以直接用到项目里。PI 今年提出了 Physical Intelligence Layer，10 月又开放了 [Pi API beta](https://www.pi.website/blog)，开始提供模型微调和云端推理的服务。

Generalist 更强调从物理交互数据出发做 Scaling。[GEN-1.5](https://generalistai.com/blog/gen-1.5) 展示了 In-Context Learning，在一些任务中通过十几秒的示范、不更新模型参数就能适配新的任务。[GEN-1](https://generalistai.com/blog/towards-machines-with-a-thousand-hands) 也做了跨末端执行器的实验。以后如果要给机器人增加一个新技能，我希望直接给它示范一两遍就可以了，而不是像现在一样采一批数据、训一版模型、再去评测。换个机械臂或者夹爪的时候，也希望能尽可能复用原来的模型和数据，而不是重新开始。

## Agentic Robotics

如果把比赛规则、机器人、算力、代码、文档都给 Codex、Claude Code 或 Cursor，再给它 RobbyForge 的工具接口，它能不能把这场比赛打完？

现在用 Coding Agent 训练 VLA，它可以读 loss、看日志、排查代码问题，但训练出来的模型在真机上表现怎么样，很多时候还需要人去测试，再把结果告诉它。如果有个 Harness 把相机数据、关节反馈、数采、训练、部署和真机评测的接口都接进去，它能不能自己分析失败的原因、设计实验、修改代码、训练模型，然后再评测一轮？发现某些场景缺数据的时候，也可以告诉人去补采什么。摆放道具、人工遥操作和必要的安全监督等工作，暂时还是需要人来做。

我觉得比接入这些工具更难的是 Failure Attribution（失败归因）。比如前面 Task 2 放错层的问题，即使 Agent 看到了失败的视频，也很难直接判断是 VLM 对层位的理解出了问题、Action Expert 预测错了，还是机械臂实际执行的动作有偏差。它得知道怎么设计对照实验，比如 replay 成功示教时的 command，对比关节反馈和实际末端位置，再决定应该改数据、改模型还是改控制链路。否则一看到失败就补数据、重新 SFT，可能训练了半天也没解决真正的问题。（虽然但是，人的决策能力也依然受知识、经验、环境等影响，也不是百分百正确）

除了让 AI 来开发和改进机器人，我也想让 AI 在机器人上作为 Agent，去理解任务、调用已有的技能和完成操作。2022–2024 年学习和实践过 SayCan、Code as Policies、VoxPoser、ReKep 等工作，毕业设计也是用 VLM 配合检测、分割、几何约束、抓取和导航来做家庭场景的移动操作。那时候 LLM/VLM 的能力和各种工具都比较有限，现在回头看，有不少东西还可以重新做一遍。

这也是我一直在关注 OpenAI 和 Anthropic 等基模团队的原因。OpenAI 在[招机器人方向的人才](https://openai.com/careers/search/?q=robotics)，包括人形机器人的软硬件研发，也公开了一些[模型参与物理工程研发的工作](https://openai.com/index/accelerating-engineering-for-the-physical-world/)。Anthropic 的 [Project Fetch](https://www.anthropic.com/research/project-fetch-phase-two)、[Claude Robotics](https://www.anthropic.com/research/claude-plays-robotics) 和 [Model Hardware Standard](https://www.anthropic.com/news/model-hardware-standard-research-preview) 里有一些关于通用模型如何控制机器人、编程和训练 policy 的实验及硬件接口的探索。国内的 [Kimi](https://finance.sina.com.cn/stock/estate/integration/2026-09-18/doc-inisftxc0288772.shtml) 和 [DeepSeek](https://www.thepaper.cn/newsDetail_forward_34601256) 等公司也值得关注。近期的模型在 3D、空间理解和工具调用等方面都有一些进展，也陆续有具身智能方向的招聘消息。

OpenAI 和 Anthropic 有自己的 SOTA 模型、大量的算力，还可以参与模型能力的改进。最近看它们在数学和工程领域做的一些工作，我很期待这种研发方式在 Robotics 领域能做到什么程度。像 OpenAI 这样的公司深入做机器人和物理智能是迟早的事。

机器人圈子常说「降临派」和「投降派」，讨论传统 Robotics 会不会被基础模型吃掉。这几年从 Diffusion Policy 到 VLA、WAM，又开始讨论 RSI、ICL 等各种东西。具体的技术方案和名词还会不断变化。我更感兴趣的其实是：**模型应该如何表征和理解物理世界？如何从视觉、语言、动作和物理交互中学习？又如何把学到的知识用到不同的机器人和任务上？**

随着基础模型的空间理解、物理预测和动作生成能力提升，现在很多需要单独开发的感知、抓取位姿估计和规划模块，会逐渐被基础模型吸收。以后开发机器人应用的时候，可能不需要再像现在这样逐个实现这些模块了。至于模型内部用 Flow Matching、Diffusion 还是离散 token，可能也不是应用开发者需要关心的事情了。说不定哪天自己折腾了很久的问题，又被一个模型版本的小迭代给解决了（笑）。

不过模型再强，机器人本身的物理性能还是会限制它能做什么。像杯子开始滑了，机器人能不能及时感知并调整夹持力，还取决于传感器、执行器和控制链路的延迟。力、触觉、历史观测怎么进模型，以什么频率生成动作？现阶段实时控制、关节限位和碰撞安全检测这些东西还是放在底层比较合适。

我其实不太在意最后的机器人是不是 End-to-End。通用 VLM 如果能很好地理解空间和任务，可以让它调用定位、抓取、导航等已有的技能；如果 VLA 或 WAM 本身就能完成这些工作，也没必要再套一层 Agent。

相比之下，我更想看看机器人能不能在日常使用中不断学习。比如换了一个道具之后失败了，能不能自己想办法解决，记住成功的经验，或者收集数据来进一步训练模型？像这次比赛的 TARS，发现簸箕的把手不好夹，换了一个夹持位置就解决了问题。什么时候机器人也能自己发现和解决这类问题？

---

胡乱记录了一些东西（可能有些错误和遗漏），也是为了自己以后如果忘了，可以回来再看看。

感谢组委会的辛苦组织，感谢 Motion 的队友们，还有感谢所有参赛选手。
