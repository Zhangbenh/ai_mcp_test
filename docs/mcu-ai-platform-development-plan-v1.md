# 单片机 AI 开发平台 开发计划 v1.0

版本状态：基于 用户故事与验收标准 v1.0、系统架构设计 v1.0 与详细技术方案 v1.0 形成的开发计划基线。当前版本用于 MVP 研发排期、资源配置、里程碑管理、验收推进与发布准备。

## 1. 文档目标

本文档用于把已经冻结的需求基线、架构基线和技术方案基线转化为可执行的研发计划，重点回答以下问题：

- MVP 需要按什么阶段推进
- 每个阶段要交付什么、由谁负责、何时验收
- 哪些工作流可以并行，哪些链路属于关键路径
- 试点、发布和质量门槛应如何安排
- 当资源、依赖或风险变化时，计划应如何调整

## 2. 输入基线

当前开发计划以以下文档为唯一输入基线：

- 用户故事基线：[docs/mcu-ai-platform-user-stories.md](docs/mcu-ai-platform-user-stories.md)
- 架构基线：[docs/mcu-ai-platform-architecture-v1.md](docs/mcu-ai-platform-architecture-v1.md)
- 技术方案基线：[docs/mcu-ai-platform-technical-design-v1.md](docs/mcu-ai-platform-technical-design-v1.md)
- 参考分析文档：[docs/mcu-ai-platform-reference-analysis-v1.md](docs/mcu-ai-platform-reference-analysis-v1.md)

如果后续实现与上述基线冲突，必须先更新基线文档，再更新本开发计划，不允许开发计划单独漂移。

## 3. 计划假设

### 3.1 范围假设

- 本计划只覆盖当前 MVP 范围，不包含多人协作、复杂 PCB 设计、量产级 BOM 优化和高风险行业场景。
- 产品交付目标是“面向初中学生创客的可运行原型平台”，而不是专业嵌入式 IDE 或量产工程工具。
- 编译、烧录、串口能力必须按“云端控制平面 + 本地 Companion 执行平面”路线交付，不考虑纯云端替代路径。
- 外部能力扩展层为 MVP 必需层，但只承担只读检索、资料抽取和远端无副作用分析，不承担真实设备执行。

### 3.2 资源与团队假设

本计划默认按 20 周、10 个双周 Sprint、7 人左右核心团队制定。如果实际投入低于 6 FTE，应同步延长整体周期到 24 周左右，并优先保证关键路径不被打断。

| 角色 | 建议投入 | 核心职责 | 关键产出 |
| --- | --- | --- | --- |
| 产品负责人 / 项目经理 | 1.0 FTE | 需求冻结、范围管理、优先级、验收推进 | 需求裁剪、Sprint 目标、UAT 结论 |
| 技术负责人 / 架构负责人 | 1.0 FTE | 架构守护、关键设计评审、跨模块依赖收口 | 技术决策、关键链路验收、风险裁决 |
| 前端工程师 | 1.5 FTE | 工作台页面、事件流展示、本地 WebSocket 与 SSE 交互 | 页面闭环、Event ViewModel、任务可视化 |
| 云端后端工程师 | 2.0 FTE | API、Workflow、Project Context、Artifact、规则与任务编排 | 云端核心模块、DTO、持久化、队列流程 |
| AI 应用层工程师 | 1.0 FTE | SkillRegistry、AI Orchestrator、检索、外部能力治理 | Prompt/Schema、结构化输出、Evidence 归一化 |
| Companion / Go 工程师 | 1.0 FTE | Companion、设备识别、工具链编排、串口与本地门控 | 本地执行平面、Build/Flash/Serial 闭环 |
| QA / 测试工程师 | 0.5-1.0 FTE | 集成测试、设备矩阵、回归、发布验收 | 用例库、回归报告、发布门槛验证 |

补充说明：

- 设计支持、教学内容支持和运维支持默认按兼职参与处理，不单独列入核心 FTE。
- 如果 AI 应用层与后端由同一人承担，应适度下调并行目标，把外部能力扩展和教学解释的交付放在后半程。

### 3.3 节奏假设

- 计划起点以 T0 表示，T0 为项目正式启动并完成资源确认的日期。
- 研发采用双周 Sprint 节奏，总计 10 个 Sprint，对应约 20 周。
- 每个 Sprint 均包含计划、开发、联调、演示、回顾五个环节。
- 从 Sprint 6 开始必须进入持续集成回归，不允许到最后阶段再集中补测试。

### 3.4 基准设备矩阵假设

为避免设备支持范围过散，本计划默认以下基准板卡优先进入首轮验证矩阵：

| 生态 | 基准板卡 | 主要用途 |
| --- | --- | --- |
| Arduino | Arduino Uno R3 | 基础编译、上传、串口验证 |
| ESP32 | ESP32 DevKitC | Wi-Fi 相关项目、传感器与显示闭环 |
| STM32 | Nucleo-F103RB | STM32 基础生态验证 |
| micro:bit | micro:bit v2 | 教育型项目闭环与简化下载路径 |

## 4. MVP 出站目标

本开发计划的最终目标不是“功能列表完成”，而是达到以下可发布状态：

- 学生用户可以完成项目创建、需求澄清、硬件选型、接线生成、代码生成、编译、烧录、调试和教学解释的完整主路径。
- 四类主控生态都至少有一块基准板卡通过正式设备矩阵验证。
- BuildJob、FlashJob、ManualConfirmation、SerialSession 与 Event ViewModel 的契约在前后端和 Companion 之间保持一致。
- 云端在线与本地离线补同步两条执行路径都能复用统一的审计、门控和任务对象语义。
- staging 环境完成真实设备回归、试点项目演示和最小发布演练。

正式出站条件：

- 完成第 16 章质量门槛定义对应的验证项。
- 完成至少 4 个代表性样例项目的端到端回归。
- Alpha、Beta、RC 三个发布门槛均已通过。
- 关键高风险问题已关闭或有明确发布豁免结论。

## 5. 工作包拆解

为避免开发计划只停留在里程碑层，当前版本按 11 个工作包管理交付。

| 工作包 | 名称 | 目标 | 主要交付物 | 责任角色 | 优先级 |
| --- | --- | --- | --- | --- | --- |
| WP-01 | 工程基建与环境 | 建立仓库、CI/CD、环境、代码规范与发布骨架 | Monorepo 或多仓结构、CI、环境说明、基础脚手架 | 技术负责人 + 各端工程师 | P0 |
| WP-02 | 云端主线与项目模型 | 建立项目、版本、任务、事件的统一骨架 | Projects、ProjectVersions、task_events、基础 API | 后端工程师 | P0 |
| WP-03 | AI 任务运行时 | 落地 SkillRegistry、AI Orchestrator、Schema 校验与输出治理 | Skill 定义、模型调用链、OutputValidationService | AI 工程师 | P0 |
| WP-04 | 需求澄清与方案生成 | 完成 ProjectBrief、HardwarePlan、WiringPlan 主流程 | Brief/Hardware/Wiring 生成接口、页面与关键步骤对话侧边栏 | AI 工程师 + 前端 + 后端 | P0 |
| WP-05 | 外部能力与知识资产 | 打通 MCP Gateway、External Skill Adapter、知识资料与模板 | Evidence 归一化、白名单目录、模板资产 | AI 工程师 + 后端 | P0 |
| WP-06 | Companion 基础能力 | 建立配对、设备发现、健康检查、任务接收、日志回传骨架 | Companion Shell、Local API、Cloud WS Client | Go 工程师 | P0 |
| WP-07 | 编译执行闭环 | 交付 CodeBundle、manifest、BuildJob 与本地编译 | Artifact、BuildJob、buildProject | 后端 + Go + 前端 | P0 |
| WP-08 | 烧录与风险门控闭环 | 交付 FlashJob、SafetyReview、ManualConfirmation、本地执行门控 | FlashJob、ManualConfirmation、Local Execution Guard | 后端 + Go + 前端 | P0 |
| WP-09 | 串口调试与教学解释 | 交付 SerialSession、DebugSession、教学解释与历史回放 | Serial/Debug 页面、教学解释、回退闭环 | 前端 + AI + Go | P0 |
| WP-10 | 质量、可观测与安全 | 交付测试体系、遥测、告警、安全校验与运行保障 | 回归套件、指标面板、Sentry、发布检查项 | QA + 技术负责人 | P0 |
| WP-11 | 试点与发布准备 | 完成样例项目、试点验证、用户演示与发布演练 | Alpha/Beta/RC 报告、试点反馈、发布清单 | 产品负责人 + 全团队 | P0 |

## 6. 里程碑总览

| 里程碑 | 周期 | 目标 | 关键交付物 | 退出门槛 |
| --- | --- | --- | --- | --- |
| M0 启动与基建完成 | T0-T0+2 周 | 完成工程基建和团队协作节奏搭建 | 仓库、CI、环境、设备矩阵、Sprint 机制 | 所有角色完成启动；dev 环境可用 |
| M1 项目主线与 Companion 骨架 | T0+3-T0+6 周 | 打通项目、版本、配对、事件和设备健康骨架 | Project 主线、Companion 配对、Local Health、基础事件流 | 能创建项目并看到设备健康状态 |
| M2 方案生成闭环 | T0+7-T0+10 周 | 打通需求澄清、硬件选型、接线生成与 ManualConfirmation 基础流 | ProjectBrief、HardwarePlan、WiringPlan、关键步骤对话侧边栏、规则门控 | 能完成方案生成闭环并通过演示 |
| M3 代码与编译闭环 | T0+11-T0+14 周 | 打通 CodeBundle、Artifact、BuildJob 和本地编译 | manifest、BuildJob、编译页面、构建事件链 | 至少 2 类生态完成编译闭环演示 |
| M4 烧录与调试闭环 | T0+15-T0+18 周 | 打通 FlashJob、串口会话、DebugSession 与教学解释 | FlashJob、SerialSession、DebugSession、教学解释 | 主流程可从创建项目走到调试分析 |
| M5 稳定化与发布准备 | T0+19-T0+20 周 | 完成全矩阵回归、试点、发布演练与 Go/No-Go | RC 版本、回归报告、试点反馈、发布清单 | 满足发布门槛并完成试点签字 |

## 7. Sprint 级开发计划

### 7.1 Sprint 1（第 1-2 周）

| 项目 | 内容 |
| --- | --- |
| 目标 | 建立研发启动面和工程基建，确保后续工作基于统一代码结构和交付节奏展开 |
| 关键开发项 | 仓库结构、CI/CD、基础 lint/test 流水线、dev/staging 环境骨架、设备采购清单、代码规范、日志字段规范 |
| 关键交付物 | 基础工程脚手架、环境变量模板、设备矩阵初稿、Sprint 仪式与变更流程 |
| 退出门槛 | 所有人可在本地运行基础工程；staging 骨架环境可部署；设备采购和账号权限已确认 |

### 7.2 Sprint 2（第 3-4 周）

| 项目 | 内容 |
| --- | --- |
| 目标 | 打通项目主线、版本主线和 Companion 配对骨架 |
| 关键开发项 | Project / ProjectVersion 基础模型、用户会话、项目列表与创建页、Companion pairing、/local/health、/local/devices、SSE/WebSocket 基础通道 |
| 关键交付物 | 用户可创建项目、前端可看到设备健康状态、云端和 Companion 建立稳定基础连接 |
| 退出门槛 | M1 演示完成：创建项目、配对 Companion、看到设备与环境健康快照 |

### 7.3 Sprint 3（第 5-6 周）

| 项目 | 内容 |
| --- | --- |
| 目标 | 落地 AI 任务运行时骨架、需求澄清与对话侧边栏 MVP |
| 关键开发项 | Workflow Orchestrator、SkillRegistry、AI Orchestrator、ProjectBrief schema、OutputValidationService、需求澄清页、需求澄清对话侧边栏 MVP、Brief SSE 流式返回 |
| 关键交付物 | ProjectBrief 生成接口、澄清问题机制、步骤内对话入口、基础 Event ViewModel 映射 |
| 退出门槛 | 用户可以从项目想法生成结构化 ProjectBrief 草稿，并完成一次多轮澄清与 brief_confirmed 演示 |

### 7.4 Sprint 4（第 7-8 周）

| 项目 | 内容 |
| --- | --- |
| 目标 | 打通硬件选型、接线生成、规则门控和步骤内追问闭环 |
| 关键开发项 | HardwarePlan、WiringPlan、Rule Engine 基础规则、MCP Gateway 首批只读接入、External Skill Adapter 骨架、ManualConfirmation 基础页、硬件选型/接线步骤对话侧边栏 |
| 关键交付物 | 硬件选型页、接线页、风险提示、ManualConfirmation 基础流与步骤内追问能力 |
| 退出门槛 | M2 演示完成：从 ProjectBrief 生成 HardwarePlan 与 WiringPlan，风险不确定时能进入人工确认 |

### 7.5 Sprint 5（第 9-10 周）

| 项目 | 内容 |
| --- | --- |
| 目标 | 打通代码工程生成、模板资产、Artifact 与代码解释追问主线 |
| 关键开发项 | CodeBundle schema、manifest 生成、代码模板库、Artifact Service、代码工程页、Explain Code 首版、代码工程页步骤内对话入口 |
| 关键交付物 | CodeBundle、manifest.json、工程说明、模板版本化管理与代码追问入口 |
| 退出门槛 | 用户可以基于已确认方案生成可下载的代码工程包，并查看代码解释 |

### 7.6 Sprint 6（第 11-12 周）

| 项目 | 内容 |
| --- | --- |
| 目标 | 打通 BuildJob、本地编译与构建结果追问闭环 |
| 关键开发项 | BuildJob schema 落地、Companion prepareToolchain/buildProject、Health Checker、构建日志结构化、编译烧录页首版、构建事件回流、构建失败上下文化追问入口 |
| 关键交付物 | BuildJob、构建日志、task.created/task.progress/task.succeeded/task.failed 事件链与失败追问能力 |
| 退出门槛 | M3 Alpha：至少 2 类主控生态完成从 CodeBundle 到 BuildJob succeeded 的端到端演示 |

### 7.7 Sprint 7（第 13-14 周）

| 项目 | 内容 |
| --- | --- |
| 目标 | 打通 FlashJob、SafetyReview、ManualConfirmation 与本地执行门控 |
| 关键开发项 | FlashJob、SafetyReview、ManualConfirmation resolution、Local Execution Guard、前端显式确认交互、离线 pendingSync 处理 |
| 关键交付物 | FlashJob 闭环、人工确认弹层/页面、本地离线补同步骨架 |
| 退出门槛 | 烧录在云端在线和本地离线路径下都能复用统一对象与审计语义 |

### 7.8 Sprint 8（第 15-16 周）

| 项目 | 内容 |
| --- | --- |
| 目标 | 打通串口调试、调试诊断、教学解释与历史续聊闭环 |
| 关键开发项 | SerialSession、DebugSession、串口 WebSocket、日志摘要、调试分析、教学解释载荷、项目历史与版本页、调试诊断页多轮对话、历史恢复后继续对话入口 |
| 关键交付物 | 调试诊断页、串口会话、DebugSession 结果、历史回放基础能力与历史续聊入口 |
| 退出门槛 | M4 Beta：主流程可从项目创建走到串口调试与异常分析，并能回退到对应步骤或基于历史上下文继续对话 |

### 7.9 Sprint 9（第 17-18 周）

| 项目 | 内容 |
| --- | --- |
| 目标 | 做全链路稳定化、设备矩阵扩展和发布前硬化 |
| 关键开发项 | 四类生态全矩阵回归、Sentry 与指标面板、错误分类收口、权限与签名检查、外部能力白名单硬化、性能与可靠性修复 |
| 关键交付物 | staging Beta 版本、完整回归报告、指标与日志面板、设备矩阵覆盖结果 |
| 退出门槛 | 四类生态基准板卡全部通过主路径验证，关键 P0 问题可控 |

### 7.10 Sprint 10（第 19-20 周）

| 项目 | 内容 |
| --- | --- |
| 目标 | 完成试点、用户验收和发布演练 |
| 关键开发项 | 4 个样例项目端到端演示、试点用户验证、缺陷关闭、发布 Runbook、Go/No-Go 评审 |
| 关键交付物 | RC 版本、试点反馈、发布清单、培训与支持材料 |
| 退出门槛 | M5 GA 准备完成：满足发布门槛，试点通过，具备正式上线条件 |

## 8. 并行工作流安排

虽然计划按 Sprint 管理，但执行上需要明确哪些工作流可以并行推进。

| 工作流 | Sprint 重点区间 | 并行说明 |
| --- | --- | --- |
| 工程基建与环境 | S1-S2 | 必须先完成最小骨架，之后转为持续支持 |
| 云端主线与数据对象 | S2-S8 | 是 AI、前端和 Companion 的共同依赖，贯穿主线 |
| AI 任务运行时与知识资产 | S3-S9 | 与前端方案页、规则门控、外部能力接入并行推进 |
| Companion 执行平面 | S2-S9 | 与云端任务对象同步设计，不能后置到最后补齐 |
| 前端工作台 | S2-S10 | 跟随工作流节点逐步展开，以页面闭环驱动联调 |
| 测试、可观测与安全 | S1-S10 | 从启动即介入，后期只做放大，不做从零补建 |

## 9. 关键依赖与关键路径

### 9.1 关键路径

当前 MVP 的关键路径固定为：

项目主线与事件骨架 -> AI 任务运行时 -> ProjectBrief / HardwarePlan / WiringPlan -> CodeBundle / manifest -> BuildJob -> FlashJob + ManualConfirmation + Local Execution Guard -> SerialSession / DebugSession -> staging 试点与发布

这条路径上任一环节延误，都会直接影响后续阶段，因此不得把 Companion、规则门控或事件模型视为可后补模块。

### 9.2 外部依赖表

| 依赖项 | 最晚准备时间 | 影响范围 | 风险 | 兜底方案 |
| --- | --- | --- | --- | --- |
| 模型供应商与 API Key | S2 前 | AI Orchestrator、调试分析、教学解释 | 无法完成 AI 主线联调 | 先接单一 provider，保留切换接口 |
| 基准设备采购与驱动安装 | S1 前 | Companion、Build/Flash/Serial、测试 | 无法做真实设备回归 | 优先保证 4 类基准板卡到位 |
| 签名证书与安装包流程 | S7 前 | Companion 发布与升级 | 无法按正式路径验证发布 | staging 先用内部签名流程，prod 前补齐正式证书 |
| 对象存储与 Redis 环境 | S2 前 | Artifact、BullMQ、日志归档 | 无法验证长任务和产物链路 | dev 可用轻量替代，staging 必须切正式配置 |
| 外部 MCP / 资料源白名单 | S4 前 | 硬件选型、调试分析 | Evidence 不稳定 | 先以内置资料和静态模板兜底 |
| 试点用户与样例项目 | S8 前 | Beta、RC、发布准备 | 无法完成真实 UAT | 先用内部样例项目完成预演 |

## 10. 测试与验收计划

### 10.1 测试分层落位

| 阶段 | 测试重点 | 责任方 |
| --- | --- | --- |
| S1-S2 | 基础脚手架、接口冒烟、环境健康、设备发现 | 后端 + Go + QA |
| S3-S4 | AI 输出 Schema 校验、规则门控、ManualConfirmation 基础流 | AI + 后端 + QA |
| S5-S6 | CodeBundle、Artifact、BuildJob 事件链、构建回放 | 后端 + Go + 前端 + QA |
| S7-S8 | FlashJob、离线补同步、串口调试、DebugSession 回退流 | Go + 后端 + 前端 + QA |
| S9-S10 | 设备矩阵回归、稳定性、安全、试点项目与发布演练 | 全团队 |

### 10.2 样例项目验收矩阵

为了避免上线前只有抽象能力验证，没有真实场景验证，当前计划要求至少完成以下样例项目：

| 样例项目 | 目标生态 | 验证重点 |
| --- | --- | --- |
| 温度显示小装置 | micro:bit | 需求澄清、教学解释、简化下载路径 |
| 距离感知报警器 | Arduino | 硬件选型、接线、编译、串口输出 |
| 环境监测显示终端 | ESP32 | 代码生成、编译、烧录、串口调试 |
| 传感器采集与状态指示原型 | STM32 | 生态适配、Build/Flash 主线、错误回传 |

### 10.3 里程碑验收口径

| 里程碑 | 验收方式 | 必须参与角色 |
| --- | --- | --- |
| M1 | 工程演示 + 设备健康检查演示 | 产品、技术、前端、Go |
| M2 | 方案生成 Demo + 风险门控 Demo | 产品、AI、后端、前端 |
| M3 | Alpha 编译闭环演示 | 技术、后端、Go、QA |
| M4 | Beta 主流程演示 | 产品、技术、前端、AI、Go、QA |
| M5 | RC/UAT/Go-NoGo 评审 | 全团队 |

## 11. 环境与发布计划

### 11.1 环境节奏

| 环境 | 启用时间 | 主要用途 | 约束 |
| --- | --- | --- | --- |
| dev | S1 | 日常开发、模块联调 | 允许轻量替代服务和测试模型 |
| staging | S3 起持续可用 | 集成验证、真实设备回归、Beta/RC 验收 | 必须尽量贴近 prod，接入真实 Companion 与设备 |
| prod | S10 发布前准备 | 正式上线 | 只允许白名单服务、正式模型配置和签名安装包 |

### 11.2 发布分级

| 发布级别 | 目标时间 | 目的 | 放行条件 |
| --- | --- | --- | --- |
| Alpha | S6 结束 | 验证代码生成到编译闭环 | BuildJob 主链路稳定，至少 2 类生态通过 |
| Beta | S8 结束 | 验证创建项目到调试分析主流程 | FlashJob、SerialSession、DebugSession 闭环完成 |
| RC | S9 结束 | 做全量回归和试点准备 | 四类生态基准板卡回归通过，关键 P0/P1 已清理 |
| GA | S10 结束 | 正式发布或试点上线 | Go/No-Go 通过，试点反馈可接受 |

## 12. 风险清单与应对

| 风险 | 触发信号 | 影响 | 应对策略 | 检查点 |
| --- | --- | --- | --- | --- |
| Companion 开发滞后 | S4 前仍未稳定识别设备和健康检查 | 编译、烧录、串口链路整体延误 | 把 Go 资源优先锁定在关键路径，前端直连与云端编排共用一套契约先落地 | 每周技术风险会 |
| AI 输出不稳定 | S3-S5 schema 校验失败率高 | ProjectBrief、HardwarePlan、CodeBundle 不可用 | 提高模板约束，增加 Rule Engine 和 ManualConfirmation 兜底，必要时裁剪复杂生成项 | Sprint Review |
| 外部资料质量不足 | 选型或调试 evidence 冲突高 | 推荐可信度下降 | 先以内置模板和静态资料兜底，外部能力以白名单逐步放开 | S4、S8 |
| 设备矩阵过散 | 临近 S9 仍新增太多板卡需求 | 回归成本失控 | 严格以基准板卡为正式支持范围，扩展板卡进入后续版本 | 里程碑评审 |
| 离线补同步语义复杂 | S7 后仍频繁出现审计不一致 | FlashJob、ManualConfirmation 记录失真 | 优先保证对象一致性，再扩展离线场景；必要时缩减离线能力覆盖面 | S7、S8 |
| 发布前缺陷积压 | S9 结束仍存在多条 P0/P1 缺陷 | 无法进入 RC/GA | 在 S8 后冻结新功能，只做修复与发布准备 | S9 Go/No-Go |

## 13. 项目治理与节奏

### 13.1 固定会议节奏

- 每日站会：同步进度、阻塞和当天联调安排。
- 每周技术评审：收口关键设计、接口变更和风险处理。
- 每周产品验收会：验证当前 Sprint 输出是否仍符合用户故事基线。
- 双周 Sprint 计划会：确认目标、资源和验收口径。
- 双周 Sprint Review / Retro：演示成果，关闭或升级风险。
- 里程碑 Go/No-Go 评审：在 Alpha、Beta、RC、GA 前执行。

### 13.2 变更管理规则

- 任何影响关键路径的需求新增，都必须经过产品负责人和技术负责人共同确认。
- 任何新增支持板卡、扩展生态或新增外部能力接入，都必须判断是否进入 MVP，默认进入后续版本。
- 任何导致 BuildJob、FlashJob、ManualConfirmation、Event ViewModel 契约变化的改动，都必须先更新技术方案和本计划。

## 14. 完成定义（Definition of Done）

某项功能只有同时满足以下条件，才可以在计划层视为完成：

- 对应需求、接口、对象和页面已经联通，不是单端假完成。
- 关键字段、状态枚举和错误码已纳入正式契约。
- 至少有一条自动化或半自动化回归路径覆盖该能力。
- 关键异常分支已验证，不只验证成功路径。
- 已补充必要的运行说明、联调说明或发布说明。
- 产品负责人和技术负责人都认可其满足当前里程碑目标。

## 15. 开发计划调整规则

- 如果团队实际投入低于 6 FTE，优先延长周期，不优先压缩关键路径质量门槛。
- 如果外部依赖未能按时到位，优先保证内置资料、静态模板和基础主路径，不等待“全能力接入”后再开始主流程开发。
- 如果 Alpha 前 BuildJob 闭环未完成，必须暂停新增页面范围，集中修通对象和事件链。
- 如果 Beta 前 FlashJob 或 ManualConfirmation 仍不稳定，必须停止新增生态扩展，优先稳定现有四类基准板卡。

## 16. 开发计划变更记录

- 2026-05-07：创建 v1.0 开发计划，基于已冻结的需求、架构和技术方案基线，形成 MVP 阶段里程碑、Sprint 计划、资源假设、依赖管理、风险控制、测试与发布计划。影响范围：研发排期、团队协作、里程碑验收、发布准备。