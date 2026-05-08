# 单片机 AI 开发平台 详细技术方案 v1.0

版本状态：基于 用户故事与验收标准 v1.0 与 系统架构设计 v1.0 形成的详细技术方案。当前版本作为研发实现基线。

## 1. 文档目标

本文档用于把已经确认的架构基线转化为可执行的研发方案，覆盖以下内容：

- 技术栈与核心框架选型
- 云端控制平面实现方案
- 本地 Companion 实现方案
- 前端工作台实现方案
- 数据模型与接口契约
- 工作流、任务与事件机制
- 部署、安全、可观测性与质量保障

本文档不负责排期拆解，排期与里程碑应放入后续开发计划文档。

## 2. 输入基线

当前技术方案以以下文档为唯一输入基线：

- 用户故事基线：[docs/mcu-ai-platform-user-stories.md](docs/mcu-ai-platform-user-stories.md)
- 架构基线：[docs/mcu-ai-platform-architecture-v1.md](docs/mcu-ai-platform-architecture-v1.md)

如果后续技术实现与这两份基线冲突，应优先回到架构文档修正，不允许绕过基线直接在实现层漂移。

## 3. 技术目标

### 3.1 本阶段目标

- 支撑方案 C 的完整主路径：云端控制平面 + 本地 Companion 执行平面
- 支撑向导式工作流与对话式补充交互并存
- 支撑 Arduino、ESP32、STM32、micro:bit 四类主控生态接入
- 支撑内置编译、烧录、串口日志采集，以及对构建失败、烧录失败和运行异常的基础调试分析
- 支撑结构化项目上下文、版本追踪和任务回放

### 3.2 本阶段不追求

- 微服务数量最大化
- 多套工具链路径并存
- 复杂插件系统
- 专业嵌入式调优能力
- 量产级硬件设计能力

## 4. 技术设计原则

### 4.1 本地执行优先

编译、烧录、串口连接、串口日志采集全部由本地 Companion 直接执行，云端只做编排、状态保存和结果展示。

### 4.2 单一稳定路径优先

每类主控生态只保留一条稳定工具链路径，不并行维护多条构建与烧录路线。

### 4.3 结构化上下文优先

需求、选型、接线、代码、构建、烧录、调试全部通过结构化对象串联，不依赖纯对话历史。

### 4.4 规则门控优先于 AI 输出

风险规则、兼容性规则、工作流门控优先级高于生成结果。AI 不允许直接绕过规则执行高风险动作。

### 4.5 事件驱动优先

长耗时任务全部通过结构化事件回传进度、状态和错误，使前端、云端和 Companion 对任务状态有一致认知。

## 5. 技术栈选型

### 5.1 前端工作台

当前确定选型：

- Next.js 15
- React 19
- TypeScript 5
- TanStack Query
- Zustand
- Server-Sent Events 用于云端流程事件流
- WebSocket 用于本地 Companion 串口会话与本机状态更新

选型原因：

- 统一承载登录、项目工作台、向导流程和对话交互
- 方便管理复杂的多页面工作台与客户端状态
- 易于承接流式输出、实时任务进度和本地 Companion 联动

### 5.2 云端控制平面

当前确定选型：

- NestJS 11
- Node.js 22 LTS
- Prisma ORM
- PostgreSQL 16
- Redis 7
- BullMQ
- S3 兼容对象存储
- pgvector

选型原因：

- NestJS 适合实现清晰的模块边界、SSE、WebSocket 和队列任务
- TypeScript 可与前端共享 DTO、事件模型和校验定义
- PostgreSQL 负责结构化核心数据，pgvector 支撑知识检索
- Redis + BullMQ 负责异步任务调度、重试和延迟执行

### 5.3 本地 Companion

当前确定选型：

- Go 1.22+
- net/http
- WebSocket 实现层（默认 Gorilla WebSocket；如替换实现，必须保持相同本地接口契约与连接语义）
- go.bug.st/serial
- os/exec 执行本地工具链
- SQLite 作为本地轻量缓存与任务恢复存储

选型原因：

- Go 更适合跨平台打包、设备通信、串口处理和本地 CLI 编排
- 单二进制易于安装、升级和后台运行
- 适合稳定执行长时间本地任务和设备 I/O

### 5.4 可观测性与运维

当前确定选型：

- OpenTelemetry
- Prometheus
- Grafana
- Loki 或 ELK
- Sentry

落地边界：

- OpenTelemetry：用于 API 请求、工作流步骤、队列任务、Companion 命令与外部能力调用的 trace/span 贯通
- Prometheus + Grafana：用于服务指标、任务吞吐、设备在线率、规则命中率和错误率看板
- Loki 或 ELK：用于结构化日志检索，日志字段至少包含 projectId、projectVersionId、correlationId、companionId
- Sentry：用于前端、云端与 Companion 的崩溃、异常聚合和版本回溯

## 6. 总体运行拓扑

```mermaid
flowchart LR
    Browser[前端工作台] --> CloudAPI[云端 API 与流程编排]
    Browser --> LocalAPI[Companion Local API]
    CloudAPI --> AIOrch[AI 编排模块]
    CloudAPI --> ProjectSvc[项目服务]
    CloudAPI --> RuleSvc[规则与知识服务]
  AIOrch --> ExtLayer[外部能力扩展层]
  ExtLayer --> MCP[外部 MCP 服务]
  ExtLayer --> ExtSkill[受管外部 Skills]
  ExtLayer --> RefSource[外部资料与模板源]
    CloudAPI --> Queue[任务队列]
    CloudAPI --> S3[对象存储]
    CloudAPI --> PG[(PostgreSQL)]
    CloudAPI --> Redis[(Redis)]
    Companion[本地 Companion] --> LocalAPI
    Companion --> Guard[本地执行门控器]
    Companion --> Toolchains[工具链适配器]
    Companion --> Devices[主控板与串口设备]
    Companion --> CloudWS[云端 Companion Gateway]
    CloudWS --> CloudAPI
```

### 6.1 三条核心通信链路

- 前端到云端：HTTPS + SSE
- 前端到 Companion：localhost HTTPS + WebSocket
- Companion 到云端：出站 WebSocket 长连接

## 7. 云端控制平面详细设计

### 7.1 部署形态

v1 采用模块化单体后端应用，代码内部分模块清晰分层，部署上保持单服务入口，避免过早拆分为多个独立微服务。

### 7.2 云端核心模块

#### API Gateway / BFF 模块

职责：

- 提供前端工作台 API
- 管理用户会话、项目访问权限和请求校验
- 聚合工作流输出，向前端提供统一视图模型

#### Workflow Orchestrator 模块

职责：

- 承载主流程状态机
- 触发需求澄清、选型、接线、代码生成、编译、烧录、调试等步骤
- 管理步骤完成条件、失败回退点和人工确认门控

#### Project Context 模块

职责：

- 保存和读取 Project、ProjectBrief、HardwarePlan、WiringPlan、CodeBundle、BuildJob、FlashJob、SerialSession、DebugSession、SafetyReview、ManualConfirmation
- 提供项目版本化与回放能力

#### AI Orchestrator 模块

职责：

- 负责模型调用、提示模板装配、上下文注入和结构化输出约束
- 将需求澄清、器件推荐、接线说明、代码生成、调试解释统一纳入同一编排层
- 驱动 OutputValidationService 执行字段级结构化校验，并根据校验结果决定重试、回退或创建 ManualConfirmation

#### Rule Engine 模块

职责：

- 执行风险规则、器件兼容性规则、工作流门控规则
- 在进入接线、烧录等步骤前做强校验

#### Manual Confirmation Service 模块

职责：

- 创建、读取、解析和关闭 ManualConfirmation 记录
- 保存触发步骤、原因码、待确认载荷、候选动作、确认人和过期时间
- 向前端输出人工确认视图模型，并在确认后把结果回流到 Workflow Orchestrator
- 支持云端主记录与 Companion 本地暂存记录的同构同步

#### MCP Gateway 模块

职责：

- 维护外部 MCP 服务注册表与白名单
- 调用受允许的外部 MCP 服务，并统一处理鉴权、超时、重试、熔断与缓存
- 将返回结果转成标准 Evidence 对象，供 AI Orchestrator 和 Rule Engine 使用

#### External Skill Adapter 模块

职责：

- 维护受管外部 Skills 的注册信息与版本元数据
- 以第三种正式形态接入非 MCP 化的外部 GitHub skills 或同类技能资产
- 统一执行输入输出 Schema 包装、权限治理、超时控制、结果归一化和来源审计
- 禁止外部 skill 直接触发本地设备执行或工作流状态推进

#### Companion Gateway 模块

职责：

- 维护 Companion 的设备注册、在线状态和心跳
- 向对应 Companion 下发构建、烧录、串口会话命令
- 接收 Companion 上报的结构化任务事件

#### Artifact Service 模块

职责：

- 保存代码工程包、构建产物、日志归档和调试附件
- 为 Companion 提供短时有效的下载链接与上传凭证

### 7.3 控制平面职责边界

第七部分先回答一个最容易混淆的问题：在当前方案里，到底是谁负责“理解”、谁负责“判断”、谁负责“暂停”、谁负责“执行”。

可以把云端控制平面与本地执行面理解为以下连续角色：

| 角色 | 主要职责 | 直接产出 | 明确不负责 |
| --- | --- | --- | --- |
| Workflow Orchestrator | 选择当前步骤、允许动作、回退点和推进条件 | 步骤状态、任务触发、暂停恢复 | 不负责模型推理 |
| Project Context | 维护 project_version 及前序结构化对象 | 上下文快照、历史对象 | 不负责门控判定 |
| SkillRegistry | 为当前步骤解析内部 skill 契约 | skill 配置、允许工具范围 | 不负责真实执行 |
| AI Orchestrator | 组装 prompt、schema、retrieval、tool binding 并发起模型调用 | 候选结构化结果 | 不负责最终放行 |
| OutputValidationService | 做字段级结构化校验 | 字段级错误、可重试信号 | 不负责业务风险 |
| Rule Engine | 做风险、兼容性、工作流门控校验 | 通过、拒绝、需人工确认 | 不负责设备执行 |
| Manual Confirmation Service | 记录并管理无法自动推进的决策点 | ManualConfirmation | 不负责自动决策 |
| Companion / Local Execution Guard | 执行本地健康检查、设备操作与离线等价门控 | BuildJob、FlashJob、SerialSession、执行事件 | 不负责云端流程编排 |

这一分工对应一个核心原则：大模型只负责生成候选结果；真正的步骤推进由 Workflow Orchestrator 控制，真正的业务放行由 Rule Engine 或 Local Execution Guard 控制，真正的真实设备动作由 Companion 执行。

### 7.4 AI 任务统一执行闭环

无论是需求澄清、硬件选型、接线生成、代码生成还是调试分析，系统都走同一条任务闭环，只是在结果落点上不同。

1. Workflow Orchestrator 进入某一步骤，并明确当前步骤允许生成什么对象、允许使用哪些工具、下一步候选动作是什么。
2. Project Context 装载当前 project_version 及前序对象，例如 ProjectBrief、HardwarePlan、WiringPlan、CodeBundle、BuildJob、FlashJob、SerialSession。
3. SkillRegistry 为该步骤解析一个内部 skill，内部 skill 决定 systemPromptTemplate、inputSchema、outputSchema、retrievalProfile、allowedTools、allowedMcpTools、allowedExternalSkills 和 retryPolicy。
4. RetrievalService 按 skill 配置装载内部知识；如需外部证据，则通过 MCP Gateway 或 External Skill Adapter 获取并归一化为 Evidence。
5. AI Orchestrator 调用 LangChain 组装 prompt、schema、上下文和 tool binding，并执行一次结构化模型调用。
6. OutputValidationService 先检查字段完整性、枚举值、Schema 约束和基础格式错误。
7. Rule Engine 再检查风险规则、器件兼容性、步骤门槛和工作流门控条件。
8. 若结果可自动通过，则写回对应领域对象；若结果需要人工介入，则 Manual Confirmation Service 创建 ManualConfirmation，Workflow Orchestrator 挂起当前步骤。
9. 如果该步骤只产生知识或计划结果，到这里结束；如果该步骤需要真实执行，则 Workflow Orchestrator 创建 BuildJob、FlashJob 或 SerialSession，并交给 Companion 执行。
10. Companion 把构建、烧录或串口反馈回流为结构化事件，必要时再成为下一轮 AI 分析输入。

这条闭环有两个结果分支：

- 生成类任务：结果写回 ProjectBrief、HardwarePlan、WiringPlan、CodeBundle、DebugSession 或教学解释载荷。
- 执行类任务：结果先落为 BuildJob、FlashJob 或 SerialSession，再由 Companion 执行并回流事件。

### 7.5 能力矩阵

为了避免把“AI 能力”理解成一组松散功能，可以把当前版本支持的能力归纳为下表：

| 能力 | 主要输入 | 常用外部能力 | 主要输出 | 通过条件 |
| --- | --- | --- | --- | --- |
| 需求澄清 | 用户原始想法、字段清单、风险词 | 术语或模板检索，可选 | ProjectBrief 草稿、澄清问题 | 字段完整且可进入 brief_confirmed |
| 器件推荐 | ProjectBrief、目标生态、预算限制 | datasheet、兼容资料、候选对比 | HardwarePlan | 兼容性和风险规则通过 |
| 架构与接线 | HardwarePlan、板卡接口、引脚映射 | 引脚资料、参考接线说明 | WiringPlan | 引脚、电压和供电规则通过 |
| 代码生成 | ProjectBrief、HardwarePlan、WiringPlan、ToolchainProfile | 示例工程、代码模板、依赖模板 | CodeBundle | manifest、模板和 Schema 通过 |
| 调试分析 | BuildJob、FlashJob、SerialSession 摘要、当前版本上下文 | 错误字典、只读分析工具、参考资料 | DebugSession | 问题分类、原因和回退节点明确 |
| 教学解释 | 当前步骤产物、年龄层、术语表、成败结果 | 术语表、教学模板、参考资料 | 教学解释载荷 | 语言可理解且与当前步骤一致 |

需要特别强调的是：编译、烧录、串口不是“大模型能力项”，而是 AI 任务在通过规则门控后可能触发的本地执行任务。

### 7.6 框架与抽象层分工

当前版本的核心技术判断可以浓缩为一行：LangChain 负责一次 AI 任务运行，Workflow Orchestrator 负责业务状态机，SkillRegistry 负责任务契约，MCP Gateway 与 External Skill Adapter 负责外部证据接入，Companion 负责真实执行。

对应到抽象层，当前分工如下：

| 抽象层 | 当前选型 | 负责 |
| --- | --- | --- |
| 业务流程状态机 | 自研 Workflow Orchestrator | 步骤推进、回退、暂停、恢复 |
| AI 任务运行时 | LangChain JS | prompt、retrieval、structured output、tool binding、callback streaming |
| 任务契约层 | 内部 SkillRegistry | step 级任务定义、允许工具范围、重试策略 |
| 外部能力边界层 | MCP Gateway + External Skill Adapter | 外部证据、外部工具、外部技能治理接入 |
| 本地执行运行时 | Companion 专用协议 | build、flash、serial、设备状态与执行事件 |

当前版本不采用以下路线：

- 不采用 AutoGen、CrewAI 或其他自由多智能体框架作为主骨架，因为本产品要求显式状态机、明确门控和高确定性执行。
- 不采用 LangGraph 作为主流程框架，因为产品主流程已经由 Workflow Orchestrator 明确定义，再引入 LangGraph 会形成双状态机。
- 不把大模型当作设备控制者，因为编译、烧录、串口、风险放行这些动作都需要独立的运行时语义和审计边界。

模型分层使用策略也归到这一层理解：

- 高能力模型：用于需求澄清、器件推荐、接线生成、代码生成、复杂调试归因。
- 轻量模型：用于结构化抽取、日志摘要、术语改写和教学解释润色。
- 兜底策略：当结构化输出校验失败时，允许在同一 skill 模板内重试；连续失败则回退到人工确认或重新提问。

### 7.7 外部能力扩展模型

本方案里第二个最容易混淆的点，是内部 skill、外部 MCP 服务、受管外部 Skills 和外部资料源之间到底是什么关系。

一句话概括：

- 内部 skill 决定为什么查、要输出什么。
- 外部 MCP 服务和受管外部 Skills 决定从哪里拿证据。
- Rule Engine 决定这些证据能不能用于推进流程。
- Companion 决定真实设备能不能执行。

当前版本正式承认三种外部能力接入形态：

| 形态 | 进入方式 | 典型用途 | 能否直接推进流程 | 能否直接操作本地设备 |
| --- | --- | --- | --- | --- |
| 外部 MCP 服务 | 通过 MCP Gateway 注册与治理 | datasheet、引脚资料、文档、只读检索工具 | 不能 | 不能 |
| 受管外部 Skills | 通过 External Skill Adapter 注册与治理 | 候选方案比对、资料抽取、远端无副作用分析 | 不能 | 不能 |
| 外部资料与模板源 | 作为静态参考资产纳入检索或模板库 | 示例工程、模板、术语或参考说明 | 不能 | 不能 |

这意味着 MCP 在本产品中的定位是“外部能力扩展层标准优先协议”，而不是“产品核心运行时主协议”。原因很简单：编译、烧录、串口属于长生命周期任务，需要设备锁、端口占用、进度事件、断线重连和权限管理等运行时语义，更适合继续留在 Companion 专用执行协议中。

外部能力扩展层的治理边界如下：

- 只允许只读检索、结构化资料抽取、兼容性对比和远端无副作用分析。
- 所有外部返回都必须归一化为 Evidence，而不是直接把自由文本写入领域对象。
- 任何外部能力都不能直接承担编译、烧录、串口连接、风险最终判定或工作流最终推进。
- 外部能力不可用、证据冲突或可信度不足时，默认进入 ManualConfirmation，而不是静默自动通过。

MCP Gateway 的职责是：

- 维护外部 MCP 服务注册表。
- 按内部 skill 的 allowedMcpTools 筛选可调用 MCP 工具。
- 统一处理鉴权、超时、重试、熔断和缓存。
- 将返回结果归一化为带来源、时间戳、可信度和服务标识的 Evidence。

External Skill Adapter 的职责是：

- 维护受管外部 Skills 的注册表、版本信息与白名单。
- 为外部能力补齐 inputSchema、outputSchema、allowedSteps、timeoutMs、trustLevel 和 provenance。
- 统一执行调用包装、超时、重试、熔断、审计和结果归一化。
- 将外部输出转换为 Evidence 或受控的结构化分析结果。

以 recommend_hardware 这个内部 skill 为例，完整链路如下：

1. Workflow Orchestrator 进入硬件选型步骤。
2. SkillRegistry 选择 recommend_hardware 这个内部 skill。
3. RetrievalService 先查询内部器件知识库与兼容性规则。
4. MCP Gateway 调用外部 MCP 服务补充 datasheet、引脚资料和第三方文档。
5. External Skill Adapter 视需要调用受管外部 Skill 做候选器件比对或资料抽取。
6. EvidenceNormalizer 将内外部结果统一成结构化证据集合。
7. LangChain 基于这些证据生成 HardwarePlan 候选结果。
8. OutputValidationService 先做字段级校验，Rule Engine 再做白名单、兼容性和风险校验。
9. 如果外部证据异常，则创建 ManualConfirmation，当前步骤暂停。
10. 只有通过校验的结果才会写入 HardwarePlan。

### 7.8 内部 Skill 运行契约

这里有两个名字相近但语义不同的概念，必须先拆开：

- 内部 skill：产品内部的步骤级任务契约，由 SkillRegistry 管理。
- 受管外部 Skill：通过 External Skill Adapter 接入的外部能力资产。

二者不能混用。内部 skill 决定当前步骤要完成什么、允许调用什么、输出什么；受管外部 Skill 只是内部 skill 可选择调用的一种外部能力来源。

每个内部 skill 至少包含以下字段：

- skillId
- targetStep
- systemPromptTemplate
- inputSchema
- outputSchema
- retrievalProfile
- allowedTools
- allowedMcpTools
- allowedExternalSkills
- modelProfile
- retryPolicy
- postValidationRules

当前版本内置的内部 skill 列表：

- clarify_requirement
- recommend_hardware
- generate_wiring_plan
- generate_code_bundle
- explain_solution
- explain_code
- diagnose_build_error
- diagnose_flash_error
- diagnose_runtime_behavior

内部 skill 的运行方式如下：

1. Workflow Orchestrator 根据当前步骤选择一个内部 skill。
2. AI Orchestrator 读取该 skill 的 prompt 模板、输入输出 Schema、检索配置和模型配置。
3. RetrievalService 按 skill 配置装载器件知识、规则知识、模板知识和项目上下文。
4. ToolBindingService 根据 allowedTools、allowedMcpTools 和 allowedExternalSkills 绑定允许调用的能力。
5. LangChain 执行模型调用并输出结构化结果。
6. OutputValidationService 做字段级校验，Rule Engine 做业务和风险校验。
7. 若结果可通过，则写回目标领域对象；若结果不可自动推进，则创建 ManualConfirmation。
8. 若结果可重试，则按 retryPolicy 重试；连续失败则回退到重新提问或人工确认。

Skill 的工具来源分为三类：

- 内部工具：项目上下文查询、规则查询、模板查询、日志摘要等内部 Service。
- 外部 MCP 工具：通过 MCP Gateway 暴露给内部 skill 的外部 MCP 服务。
- 受管外部 Skills：通过 External Skill Adapter 暴露给内部 skill 的第三方技能能力。

### 7.9 Tool Calling 边界

Tool calling 在本项目中不是自由 agent 自主权，而是内部 skill 契约下的受控调用机制。

允许模型调用的工具包括：

- 查询项目上下文摘要
- 查询器件知识与规则知识
- 查询代码模板与工程模板
- 查询最近一次构建、烧录、串口摘要
- 触发只读型分析函数
- 调用经白名单放行的外部 MCP 检索工具
- 调用经治理放行的受管外部 Skills，用于资料抽取、兼容性对比和远端无副作用分析

不允许模型直接调用的工具包括：

- 直接执行编译
- 直接执行烧录
- 直接打开串口
- 直接安装工具链
- 直接推进高风险工作流步骤
- 直接调用任何会改变本地设备状态、端口占用或工作流状态的外部服务

这些动作仍然必须由 Workflow Orchestrator、Rule Engine、Local Execution Guard 和 Companion 共同控制。

只有满足以下条件的外部能力源才能进入 tool calling 运行链路：

- 能通过 MCP 方式标准化接入，或可被封装成 MCP 工具
- 或者能够以受管外部 Skill 的方式接入 External Skill Adapter
- 输出可转换为结构化 Evidence 对象
- 能配置超时、重试和熔断策略
- 有明确的数据来源与版本信息
- 不直接执行本地高风险动作

外部能力目录必须按白名单维护，至少记录：

- sourceId
- sourceType
- provider
- endpointOrRef
- allowedSkills
- outputSchema
- timeoutMs
- cacheTTL
- trustLevel
- provenanceMode

### 7.10 AI 应用层工程落地

工程上，AI 应用层按以下结构实现：

- ModelRouterService：根据内部 skill 选择模型档位与供应商
- PromptTemplateRegistry：管理各内部 skill 的系统提示模板和变量插槽
- SkillRegistry：管理所有内部 skill 定义与版本
- RetrievalService：根据内部 skill 装配知识检索上下文
- MCPGatewayService：管理外部 MCP 服务注册、调用、超时与缓存
- ExternalSkillAdapterService：管理受管外部 Skills 的注册、调用、超时与结果归一化
- EvidenceNormalizer：把内部检索结果与外部结果统一成标准 Evidence
- ToolBindingService：向 LangChain 注册允许调用的工具
- OutputValidationService：负责 Zod、JSON Schema 和基础字段校验
- AIExecutionService：统一执行一次 AI 任务调用，并输出结构化结果与流式事件

统一调用链如下：

Workflow Orchestrator -> Project Context -> SkillRegistry -> RetrievalService -> MCPGatewayService / ExternalSkillAdapterService -> EvidenceNormalizer -> ToolBindingService -> LangChain Runnable -> OutputValidationService -> Rule Engine -> Manual Confirmation Service / Project Context -> Companion Gateway（仅在需要真实执行时）

其中：

- Workflow Orchestrator 负责选择步骤意图与推进条件。
- SkillRegistry 负责解析具体内部 skill 版本与 profile。
- OutputValidationService 负责字段级结构化校验。
- Rule Engine 负责业务规则、风险判定与工作流门控。
- Manual Confirmation Service 负责承接无法自动推进的决策点。
- Companion Gateway 只在需要真实执行时介入，不参与 AI 推理本身。

这意味着当前版本的实现路线可以明确归纳为：

- 用 LangChain JS 承担 AI 任务运行时。
- 用自研 Workflow Orchestrator 承担唯一的业务流程状态机。
- 用内部 SkillRegistry 承担步骤级任务契约层。
- 用 MCP Gateway 与 External Skill Adapter 承接外部知识、工具与技能能力接入。
- 暂不采用 AutoGen、CrewAI 作为主框架。
- 不采用 LangGraph 作为主流程状态机。
- 不将 MCP 用作产品核心运行时主协议。

## 8. 前端工作台详细设计

### 8.1 页面结构

前端页面不只是导航层，而是工作流状态的可视化入口。每个页面都需要明确进入条件、核心职责和离开条件，避免前端自行推断流程。

| 页面 | 核心职责 | 进入条件 | 离开条件或限制 |
| --- | --- | --- | --- |
| 登录与环境检测页 | 完成登录、Companion 配对与本地环境健康检查 | 用户未登录，或当前设备尚未完成本地初始化 | 登录完成后可进入项目列表；健康检查未通过时禁用 build、flash、serial 入口 |
| 项目列表页 | 展示项目、最近任务、设备在线状态与继续入口 | 用户已登录 | 选择项目后进入对应工作台，或进入项目创建页 |
| 项目创建页 | 创建 Project 与初始 project_version，记录初始项目想法，并提供对话入口补充约束 | 用户发起新项目 | Project 创建成功后进入需求澄清页 |
| 需求澄清页 | 展示和编辑 ProjectBrief 草稿、澄清问题、风险提示与多轮澄清对话 | 已创建项目 | 只有在 ProjectBrief 被确认后才允许进入硬件选型页 |
| 硬件选型页 | 展示候选 HardwarePlan、器件兼容性与推荐理由，并支持追问备选方案和取舍 | ProjectBrief 已确认 | 只有在用户确认 HardwarePlan 后才允许进入接线设计 |
| 架构与接线页 | 展示 WiringPlan、连接说明、供电与引脚风险，并支持追问接线与供电解释 | HardwarePlan 已确认 | 只有在 WiringPlan 被确认后才允许进入代码生成 |
| 代码工程页 | 展示 CodeBundle、manifest、依赖、差异与版本说明，并支持代码解释与参数追问 | WiringPlan 已确认 | CodeBundle 生成成功后才允许创建 BuildJob |
| 编译烧录页 | 发起和观察 BuildJob、FlashJob、ManualConfirmation，并支持围绕当前失败结果继续追问 | 当前版本已有 CodeBundle | 构建失败时禁止烧录；确认未完成时禁止真实设备烧录 |
| 调试诊断页 | 管理 SerialSession、DebugSession、异常摘要与建议，并支持围绕同一 DebugSession 连续补充现象与日志 | 设备在线，且用户已进入调试阶段 | 串口未连接时只展示历史记录，不展示实时串口流 |
| 项目历史与版本页 | 查看版本回放、审计记录、对象差异、回滚入口与恢复后继续对话入口 | 任意项目上下文 | 默认只读，不直接修改当前活跃版本 |

对话侧边栏为项目工作台的跨步骤共用组件，默认在项目创建、需求澄清、硬件选型、架构与接线、代码工程、编译烧录、调试诊断和项目历史页可见。侧边栏必须绑定当前 `projectVersionId`、`currentStep` 和该步骤的主对象，只允许细化当前步骤，不允许直接推进步骤或绕过 `ManualConfirmation`。

### 8.2 前端状态划分

前端状态必须区分“谁是数据源”和“哪些内容只能临时存在本地”，否则很容易把流程状态、页面状态和本地设备状态混在一起。

| 状态域 | 主要内容 | 数据源 | 管理方式 | 约束 |
| --- | --- | --- | --- | --- |
| 服务端状态 | Project、ProjectBrief、HardwarePlan、WiringPlan、CodeBundle、BuildJob、FlashJob、ManualConfirmation、事件摘要 | 云端 API + SSE | TanStack Query | 作为业务状态唯一真源，组件不能维护第二份业务副本 |
| 步骤内对话状态 | 当前步骤消息历史、候选追问、未提交输入、当前引用对象 | 云端 API + SSE + 本地草稿 | TanStack Query + Zustand | 必须绑定 `projectVersionId` 和 `currentStep`；切换步骤时默认只读历史，不复用到其他步骤 |
| 本地 UI 状态 | 当前步骤、页签、抽屉开合、筛选条件、尚未提交的表单输入 | 用户当前会话 | Zustand | 只保存交互态，不保存云端对象真值 |
| Companion 本地状态 | 设备在线情况、端口占用、串口连接状态、环境健康状态、本地待同步任务 | Companion Local API + 本地 WebSocket | 本地状态仓库 + WebSocket 事件归并 | 可作为执行前提示依据，但不能直接替代云端工作流状态 |

补充约束：

- 串口原始流不进入 TanStack Query 缓存，只进入本地会话态，避免污染业务缓存。
- 页面展示的“当前步骤”以 Workflow Orchestrator 返回的步骤状态为准，不由前端本地推断。

### 8.3 前端实时机制

前端实时链路需要把“云端流程事件”和“本地设备实时流”严格分开，否则会混淆任务进度、串口原始数据和本地健康变化。

- 云端 SSE：只承载工作流事件、任务状态变化、ManualConfirmation 状态变化和 AI 流式文本。
- 本地 WebSocket：只承载设备变化、端口占用、串口原始流、本地任务进度和本地健康快照。
- 所有进入页面层的事件都先映射为统一的 Event ViewModel，最小字段至少包含 source、eventType、correlationId、status、payload、timestamp。
- SSE 断线重连使用 lastEventId 续传；本地 WebSocket 重连后先推送一次最新本地快照，再恢复增量事件。
- 串口原始流默认只在前端和 Companion 之间传输，不默认写入云端 task_events；只有被用户选中的摘要或异常片段才进入 DebugSession。

## 9. 本地 Companion 详细设计

### 9.1 Companion 进程结构

```mermaid
flowchart TD
    CP[Companion 主进程] --> API[Local API Server]
    CP --> WS[Cloud WS Client]
    CP --> DEV[Device Manager]
    CP --> TOOL[Toolchain Manager]
  CP --> GUARD[Local Execution Guard]
    CP --> RUN[Task Runner]
    CP --> SER[Serial Manager]
    CP --> HEALTH[Health Checker]
    CP --> CACHE[Local Cache]
```

### 9.2 核心模块

#### Local API Server

职责：

- 对前端暴露 localhost 接口
- 提供设备发现、环境检查、任务提交、串口会话和健康检测能力

#### Cloud WS Client

职责：

- 与云端 Companion Gateway 建立出站长连接
- 接收任务命令、上传进度事件、上报心跳

#### Device Manager

职责：

- 识别 USB 设备、串口端口、板卡特征
- 为编译、烧录、串口步骤提供统一设备视图

#### Toolchain Manager

职责：

- 管理各生态工具链安装、版本、可用性检查
- 生成具体构建与烧录命令

#### Task Runner

职责：

- 执行 buildProject 与 flashFirmware
- 记录 stdout、stderr、退出码和中间状态
- 生成结构化任务事件

#### Serial Manager

职责：

- 管理串口连接、独占、断线重连与数据流转发
- 对串口数据做基础分片与速率控制

#### Health Checker

职责：

- 执行工具链、驱动、端口、板卡、权限健康检查
- 在真实任务开始前先失败、先提示、先修复

#### Local Execution Guard

职责：

- 对前端直连本地触发的 build、flash、serial 请求执行最后准入控制，尤其负责真实设备动作的本地放行判断
- 复用云端同步下发的门控策略快照、风险规则版本和显式确认信息，执行等价校验
- 当规则可自动判定时，创建本地 SafetyReview 并允许 Task Runner 或 Serial Manager 继续执行
- 当规则要求额外人工决策、确认信息不完整或证据不足时，创建本地 ManualConfirmation 并阻断真实执行
- 云端恢复后，把本地 SafetyReview、ManualConfirmation 与相关 FlashJob 审计记录补同步到云端

## 10. 工具链路径定义

### 10.1 工具链原则

- 每类主控生态只保留一条稳定路径
- 工具链差异由 Companion 适配，对上层只暴露统一的 toolchainProfile 和 manifest.json 契约
- 代码生成模块必须显式输出目标生态、目标工具链、框架和板卡元数据
- 模型层不能直接输出可执行命令行；真实构建与烧录命令只能由 Companion 根据 manifest.json、toolchainProfile 和本地设备上下文展开

### 10.2 当前确定的工具链路径

- Arduino：PlatformIO Core + Arduino Framework
- ESP32：PlatformIO Core + Arduino Framework for ESP32
- STM32：PlatformIO Core + STM32 Platform
- micro:bit：官方 MicroPython 打包与烧录路径

### 10.3 代码工程目录规范

#### PlatformIO 路径工程结构

```text
project-root/
  platformio.ini
  src/
    main.cpp
  lib/
  include/
  README.generated.md
  manifest.json
```

#### micro:bit 路径工程结构

```text
project-root/
  src/
    main.py
  runtime/
  README.generated.md
  manifest.json
```

### 10.4 manifest.json 最小字段

```json
{
  "projectId": "uuid",
  "versionId": "uuid",
  "ecosystem": "esp32",
  "toolchain": "platformio",
  "boardId": "esp32dev",
  "framework": "arduino",
  "entry": "src/main.cpp",
  "dependencies": [],
  "flashProfile": {
    "transport": "serial",
    "requiresConfirmation": true
  }
}
```

字段解释与使用边界：

- manifest.json 与 CodeBundle 一起版本化保存，是 BuildJob 和 FlashJob 在本地执行时的唯一工程元数据入口。
- ecosystem、toolchain、framework、boardId 必须与 HardwarePlan 中的已确认结论一致；不一致时由 Rule Engine 或 Local Execution Guard 阻断执行。
- entry 用于明确构建入口文件，Companion 不从自然语言描述推断入口文件路径。
- dependencies 只描述工程依赖，不承载运行期命令或任意脚本。
- flashProfile.requiresConfirmation 直接驱动 SafetyReview 与 ManualConfirmation 是否必须出现，不能由前端按钮状态替代。

## 11. 接口契约设计

### 11.1 前端到云端 API

关键接口：

- POST /api/projects
- POST /api/projects/:projectId/brief/generate
- POST /api/projects/:projectId/hardware-plans/generate
- POST /api/projects/:projectId/wiring-plans/generate
- POST /api/projects/:projectId/code-bundles/generate
- POST /api/projects/:projectId/build-jobs
- POST /api/projects/:projectId/flash-jobs
- GET /api/projects/:projectId/manual-confirmations
- POST /api/projects/:projectId/manual-confirmations/:confirmationId/resolve
- POST /api/projects/:projectId/debug-sessions
- GET /api/projects/:projectId/events

统一契约规则：

- 所有 generate、build、flash、debug 类写接口都按异步任务处理，响应至少返回 objectId、status、projectVersionId 和 correlationId。
- 前端读取项目详情、任务详情和人工确认详情时，使用云端提供的视图模型，不在前端通过多表结果自行拼接业务状态。
- GET /api/projects/:projectId/events 是追加式事件流接口，用于恢复页面状态和接收增量事件；前端不能仅凭某个页面局部状态推断任务是否结束。

### 11.2 前端到 Companion Local API

关键接口：

- GET /local/health
- GET /local/devices
- POST /local/pairing/session
- POST /local/build-jobs
- POST /local/flash-jobs
- POST /local/serial-sessions
- DELETE /local/serial-sessions/:sessionId
- GET /local/manual-confirmations
- POST /local/manual-confirmations/:confirmationId/resolve

这些本地接口存在两种正式触发来源：

- 前端直连触发：用于本地优先执行、即时反馈和用户主动发起的本机任务。
- 云端 Gateway 下发触发：用于标准工作流编排、任务追踪与跨端状态同步。

两种路径共用同一套 BuildJob、FlashJob、SerialSession 与结构化事件契约，不允许在确认、健康检查、白名单和审计规则上分叉。

涉及人工确认时，两种路径也共用同一份 ManualConfirmation 契约；云端在线时以云端记录为主，云端不可用时由 Companion 本地落库并在恢复后补同步。

本地接口额外规则：

- 所有写接口都要求本地配对会话、会话令牌和一次性请求校验通过，不能把 localhost 视为天然可信。
- 云端在线时，本地写接口返回本地执行结果和云端同步状态；云端离线时必须显式返回 pendingSync 标记。
- /local/serial-sessions 只负责会话建立和关闭，串口原始数据通过本地 WebSocket 推送，不通过轮询接口返回。

### 11.3 云端到 Companion 命令模型

```json
{
  "commandId": "uuid",
  "commandSource": "cloud_gateway",
  "projectId": "uuid",
  "projectVersionId": "uuid",
  "jobId": "uuid",
  "taskType": "build",
  "artifactUrl": "https://artifact-url",
  "toolchainProfile": {
    "ecosystem": "esp32",
    "toolchain": "platformio",
    "framework": "arduino",
    "boardId": "esp32dev"
  },
  "policySnapshotVersion": "risk-rules-v12",
  "timeoutSec": 600,
  "correlationId": "uuid"
}
```

前端直连本地路径时，也必须复用同一套 job / correlation 语义；差异只在触发源，不在执行契约。

按 taskType 的补充字段约束：

- build：必须包含 artifactUrl 和完整 toolchainProfile。
- flash：除 artifactUrl、toolchainProfile 外，还必须包含 flashProfile、safetyReviewId 和 confirmationSnapshotId 或等价确认载荷引用。
- serial：必须包含 sessionId、port、baudRate；不允许通过自由文本让 Companion 自行猜测串口参数。

### 11.4 Companion 回传事件模型

```json
{
  "eventId": "uuid",
  "correlationId": "uuid",
  "taskType": "build",
  "eventType": "task.progress",
  "status": "running",
  "source": "companion",
  "sequence": 3,
  "percent": 42,
  "message": "Resolving dependencies",
  "timestamp": "2026-05-06T10:00:00Z"
}
```

当流程需要人工确认时，事件类型使用 manual_confirmation.required，payload 至少包含 confirmationId、reasonCode、summary、candidateActions 和 expiresAt。

事件约束：

- task.created、task.progress、task.succeeded、task.failed 用于 build、flash 等任务生命周期，必须共享同一 correlationId。
- manual_confirmation.required 和 manual_confirmation.resolved 用于暂停与恢复流程，resolved 事件必须携带 resolution、resolvedBy 和 resolvedAt。
- 串口原始数据不进入云端 task_events 主流；云端只接收串口摘要、错误片段和用户明确提交的诊断证据。

### 11.5 前端 Event ViewModel Schema 草案

Event ViewModel 是前端对云端 SSE 事件和本地 WebSocket 事件的统一投影，不等同于原始 task_events。它既要保留可追踪字段，也要补足页面渲染和交互控制所需字段。

以下 schema 采用 JSON Schema 2020-12 草案表达。前端可以新增纯展示字段，但不得移除 required 字段，也不得改变已有枚举语义。

```json
{
  "$id": "EventViewModel",
  "type": "object",
  "additionalProperties": false,
  "properties": {
    "eventId": {
      "type": "string",
      "format": "uuid"
    },
    "streamSource": {
      "type": "string",
      "enum": ["cloud_sse", "local_ws"]
    },
    "source": {
      "type": "string",
      "enum": ["workflow", "cloud", "companion", "manual_confirmation", "ai_orchestrator"]
    },
    "scopeType": {
      "type": "string",
      "enum": ["workflow", "build_job", "flash_job", "serial_session", "manual_confirmation", "debug_session", "ai_response"]
    },
    "scopeId": {
      "type": "string",
      "minLength": 1
    },
    "correlationId": {
      "type": "string",
      "format": "uuid"
    },
    "eventType": {
      "type": "string",
      "enum": [
        "task.created",
        "task.progress",
        "task.succeeded",
        "task.failed",
        "manual_confirmation.required",
        "manual_confirmation.resolved",
        "serial.summary",
        "debug.generated",
        "ai.chunk"
      ]
    },
    "status": {
      "type": "string",
      "enum": ["pending", "queued", "running", "paused", "awaiting_confirmation", "succeeded", "failed", "canceled", "completed"]
    },
    "severity": {
      "type": "string",
      "enum": ["info", "warning", "error"]
    },
    "title": {
      "type": "string",
      "minLength": 1
    },
    "summary": {
      "type": "string"
    },
    "payload": {
      "type": "object",
      "additionalProperties": true
    },
    "displayActions": {
      "type": "array",
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "actionKey": {
            "type": "string",
            "minLength": 1
          },
          "label": {
            "type": "string",
            "minLength": 1
          },
          "actionType": {
            "type": "string",
            "enum": ["navigate", "retry", "resolve_confirmation", "open_local_session"]
          }
        },
        "required": ["actionKey", "label", "actionType"]
      }
    },
    "isTerminal": {
      "type": "boolean"
    },
    "sequence": {
      "type": "integer",
      "minimum": 0
    },
    "timestamp": {
      "type": "string",
      "format": "date-time"
    },
    "rawEventRef": {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "channel": {
          "type": "string",
          "enum": ["task_events", "companion_local_stream"]
        },
        "rawEventId": {
          "type": "string",
          "minLength": 1
        }
      },
      "required": ["channel", "rawEventId"]
    }
  },
  "required": [
    "eventId",
    "streamSource",
    "source",
    "scopeType",
    "scopeId",
    "correlationId",
    "eventType",
    "status",
    "payload",
    "isTerminal",
    "timestamp"
  ]
}
```

补充约束：

- eventType 为 task.progress 时，payload 至少包含 percent 或 message 之一。
- eventType 为 manual_confirmation.required 时，payload 至少包含 confirmationId、reasonCode、candidateActions、expiresAt。
- Event ViewModel 是展示投影，不得作为业务真值回写云端主对象；页面真实状态仍以 BuildJob、FlashJob、ManualConfirmation 等对象为准。

## 12. 数据模型设计

### 12.1 核心表

核心表按职责分组如下：

| 对象域 | 核心表 | 作用 |
| --- | --- | --- |
| 身份与协作 | users、teams | 用户身份、团队归属与权限边界 |
| 项目主线 | projects、project_versions | 项目实体、版本主线与当前活跃版本 |
| 需求与设计对象 | project_briefs、hardware_plans、wiring_plans、code_bundles | 各阶段的结构化产物，每个 project_version 对应一组主对象 |
| 执行任务对象 | build_jobs、flash_jobs、serial_sessions、debug_sessions | 长耗时执行对象，承载状态、结果、日志引用和 correlationId |
| 风险与人工确认 | safety_reviews、manual_confirmations | 风险门控、人工决策、暂停原因与恢复动作 |
| 知识与规则 | components、compatibility_rules、safety_rules、knowledge_documents | 器件知识、兼容性判断依据、安全规则与检索资料 |
| Companion 连接 | companion_devices、companion_sessions | 本地设备注册、配对状态、在线会话与心跳 |
| 事件与审计 | task_events | 追加式事件日志，用于任务回放、审计和问题定位 |

### 12.2 关键关系

- 一个 Project 对应多个 project_versions
- 每个 project_version 对应一份 brief、hardware_plan、wiring_plan、code_bundle
- build_jobs、flash_jobs、serial_sessions、debug_sessions 都绑定到具体 project_version
- manual_confirmations 绑定到具体 project_version，并可关联 safety_reviews、flash_jobs 或 debug_sessions
- task_events 通过 correlationId 关联到 build_jobs、flash_jobs、serial_sessions 或 manual_confirmations
- task_events 是追加式审计流，不作为业务真值主表；当前状态仍以各 job / session 主表字段为准

### 12.3 存储分层

- PostgreSQL：结构化业务数据
- S3：代码包、编译日志、烧录日志、附件
- Redis：任务状态缓存、队列、临时会话信息
- SQLite：Companion 本地缓存、断点任务恢复、串口会话元数据、manual_confirmation 暂存与门控策略快照

### 12.4 核心对象 Schema 草案

以下 schema 作为持久化对象、服务间 DTO 和前端读取模型的统一基线。create / update DTO 可以裁剪 required 字段，但字段命名、关联关系、状态枚举和离线补同步语义不得漂移。

#### 12.4.1 BuildJob Schema

```json
{
  "$id": "BuildJob",
  "type": "object",
  "additionalProperties": false,
  "properties": {
    "buildJobId": {
      "type": "string",
      "format": "uuid"
    },
    "projectId": {
      "type": "string",
      "format": "uuid"
    },
    "projectVersionId": {
      "type": "string",
      "format": "uuid"
    },
    "codeBundleId": {
      "type": "string",
      "format": "uuid"
    },
    "correlationId": {
      "type": "string",
      "format": "uuid"
    },
    "triggerSource": {
      "type": "string",
      "enum": ["workflow_orchestrator", "local_frontend"]
    },
    "recordOrigin": {
      "type": "string",
      "enum": ["cloud", "companion_local"]
    },
    "status": {
      "type": "string",
      "enum": ["queued", "preparing", "running", "succeeded", "failed", "canceled"]
    },
    "syncState": {
      "type": "string",
      "enum": ["synced", "pending_sync", "sync_failed"]
    },
    "toolchainProfile": {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "ecosystem": {
          "type": "string",
          "enum": ["arduino", "esp32", "stm32", "microbit"]
        },
        "toolchain": {
          "type": "string",
          "minLength": 1
        },
        "framework": {
          "type": "string",
          "minLength": 1
        },
        "boardId": {
          "type": "string",
          "minLength": 1
        }
      },
      "required": ["ecosystem", "toolchain", "framework", "boardId"]
    },
    "healthCheckSummary": {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "status": {
          "type": "string",
          "enum": ["pending", "passed", "failed"]
        },
        "checkedAt": {
          "type": "string",
          "format": "date-time"
        },
        "issueCodes": {
          "type": "array",
          "items": {
            "type": "string"
          }
        }
      },
      "required": ["status"]
    },
    "artifactRefs": {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "sourceCodeUrl": {
          "type": "string",
          "format": "uri"
        },
        "manifestUrl": {
          "type": "string",
          "format": "uri"
        },
        "buildLogUrl": {
          "type": "string",
          "format": "uri"
        },
        "outputPackageUrl": {
          "type": "string",
          "format": "uri"
        }
      }
    },
    "result": {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "exitCode": {
          "type": "integer"
        },
        "reasonCode": {
          "type": "string"
        },
        "summary": {
          "type": "string"
        }
      }
    },
    "createdAt": {
      "type": "string",
      "format": "date-time"
    },
    "startedAt": {
      "type": "string",
      "format": "date-time"
    },
    "finishedAt": {
      "type": "string",
      "format": "date-time"
    }
  },
  "required": [
    "buildJobId",
    "projectId",
    "projectVersionId",
    "codeBundleId",
    "correlationId",
    "triggerSource",
    "recordOrigin",
    "status",
    "syncState",
    "toolchainProfile",
    "createdAt"
  ]
}
```

状态约束：

- BuildJob 状态机固定为 queued -> preparing -> running -> succeeded / failed / canceled。
- recordOrigin 为 companion_local 时，syncState 不允许为空，且首次创建默认值必须为 pending_sync 或 synced。
- toolchainProfile.toolchain 和 toolchainProfile.framework 的取值必须与 manifest.json 一致，并受第 10 节工具链路径基线约束。
- outputPackageUrl 只有在 status 为 succeeded 时才允许出现。

#### 12.4.2 FlashJob Schema

```json
{
  "$id": "FlashJob",
  "type": "object",
  "additionalProperties": false,
  "properties": {
    "flashJobId": {
      "type": "string",
      "format": "uuid"
    },
    "projectId": {
      "type": "string",
      "format": "uuid"
    },
    "projectVersionId": {
      "type": "string",
      "format": "uuid"
    },
    "buildJobId": {
      "type": "string",
      "format": "uuid"
    },
    "safetyReviewId": {
      "type": "string",
      "format": "uuid"
    },
    "manualConfirmationId": {
      "type": "string",
      "format": "uuid"
    },
    "confirmationSnapshotId": {
      "type": "string",
      "format": "uuid"
    },
    "policySnapshotVersion": {
      "type": "string",
      "minLength": 1
    },
    "correlationId": {
      "type": "string",
      "format": "uuid"
    },
    "triggerSource": {
      "type": "string",
      "enum": ["workflow_orchestrator", "local_frontend"]
    },
    "recordOrigin": {
      "type": "string",
      "enum": ["cloud", "companion_local"]
    },
    "status": {
      "type": "string",
      "enum": ["queued", "awaiting_confirmation", "preparing", "running", "succeeded", "failed", "canceled"]
    },
    "syncState": {
      "type": "string",
      "enum": ["synced", "pending_sync", "sync_failed"]
    },
    "toolchainProfile": {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "ecosystem": {
          "type": "string",
          "enum": ["arduino", "esp32", "stm32", "microbit"]
        },
        "toolchain": {
          "type": "string",
          "minLength": 1
        },
        "framework": {
          "type": "string",
          "minLength": 1
        },
        "boardId": {
          "type": "string",
          "minLength": 1
        }
      },
      "required": ["ecosystem", "toolchain", "framework", "boardId"]
    },
    "flashProfile": {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "transport": {
          "type": "string",
          "enum": ["serial", "usb_hid"]
        },
        "port": {
          "type": "string"
        },
        "baudRate": {
          "type": "integer",
          "minimum": 1
        },
        "requiresConfirmation": {
          "type": "boolean"
        }
      },
      "required": ["transport", "requiresConfirmation"]
    },
    "targetDevice": {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "deviceId": {
          "type": "string",
          "minLength": 1
        },
        "port": {
          "type": "string",
          "minLength": 1
        },
        "boardId": {
          "type": "string",
          "minLength": 1
        }
      },
      "required": ["deviceId", "port", "boardId"]
    },
    "result": {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "exitCode": {
          "type": "integer"
        },
        "reasonCode": {
          "type": "string"
        },
        "summary": {
          "type": "string"
        },
        "logUrl": {
          "type": "string",
          "format": "uri"
        }
      }
    },
    "createdAt": {
      "type": "string",
      "format": "date-time"
    },
    "startedAt": {
      "type": "string",
      "format": "date-time"
    },
    "finishedAt": {
      "type": "string",
      "format": "date-time"
    }
  },
  "required": [
    "flashJobId",
    "projectId",
    "projectVersionId",
    "buildJobId",
    "safetyReviewId",
    "policySnapshotVersion",
    "correlationId",
    "triggerSource",
    "recordOrigin",
    "status",
    "syncState",
    "toolchainProfile",
    "flashProfile",
    "targetDevice",
    "createdAt"
  ]
}
```

状态约束：

- 当 flashProfile.requiresConfirmation 为 true 时，FlashJob 在进入 running 之前必须先存在 confirmationSnapshotId，或显式关联一个已 resolved 的 ManualConfirmation。
- status 为 awaiting_confirmation 时，不允许出现 startedAt。
- toolchainProfile.toolchain 和 toolchainProfile.framework 的取值必须与 manifest.json 一致，并受第 10 节工具链路径基线约束。
- FlashJob 必须引用一个已存在的 BuildJob，不允许直接对无构建产物的 project_version 发起真实烧录。

#### 12.4.3 ManualConfirmation Schema

```json
{
  "$id": "ManualConfirmation",
  "type": "object",
  "additionalProperties": false,
  "properties": {
    "confirmationId": {
      "type": "string",
      "format": "uuid"
    },
    "projectId": {
      "type": "string",
      "format": "uuid"
    },
    "projectVersionId": {
      "type": "string",
      "format": "uuid"
    },
    "recordOrigin": {
      "type": "string",
      "enum": ["cloud", "companion_local"]
    },
    "syncState": {
      "type": "string",
      "enum": ["synced", "pending_sync", "sync_failed"]
    },
    "status": {
      "type": "string",
      "enum": ["pending", "resolved", "expired", "canceled"]
    },
    "triggerStep": {
      "type": "string",
      "enum": ["clarify_requirement", "recommend_hardware", "generate_wiring_plan", "generate_code_bundle", "build", "flash", "serial", "debug"]
    },
    "reasonCode": {
      "type": "string",
      "minLength": 1
    },
    "summary": {
      "type": "string",
      "minLength": 1
    },
    "sourceObjectType": {
      "type": "string",
      "enum": ["project_brief", "hardware_plan", "wiring_plan", "safety_review", "build_job", "flash_job", "debug_session", "external_evidence"]
    },
    "sourceObjectId": {
      "type": "string",
      "minLength": 1
    },
    "policySnapshotVersion": {
      "type": "string"
    },
    "candidateActions": {
      "type": "array",
      "minItems": 1,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "actionKey": {
            "type": "string",
            "minLength": 1
          },
          "label": {
            "type": "string",
            "minLength": 1
          },
          "requiresComment": {
            "type": "boolean"
          },
          "nextStep": {
            "type": "string"
          }
        },
        "required": ["actionKey", "label", "requiresComment"]
      }
    },
    "evidenceRefs": {
      "type": "array",
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "sourceType": {
            "type": "string",
            "enum": ["internal_rule", "mcp", "external_skill", "companion_local"]
          },
          "sourceId": {
            "type": "string",
            "minLength": 1
          },
          "evidenceId": {
            "type": "string",
            "minLength": 1
          }
        },
        "required": ["sourceType", "sourceId", "evidenceId"]
      }
    },
    "resolution": {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "actionKey": {
          "type": "string",
          "minLength": 1
        },
        "comment": {
          "type": "string"
        },
        "resolvedBy": {
          "type": "string",
          "format": "uuid"
        },
        "resolvedAt": {
          "type": "string",
          "format": "date-time"
        }
      },
      "required": ["actionKey", "resolvedBy", "resolvedAt"]
    },
    "expiresAt": {
      "type": "string",
      "format": "date-time"
    },
    "createdAt": {
      "type": "string",
      "format": "date-time"
    },
    "updatedAt": {
      "type": "string",
      "format": "date-time"
    }
  },
  "required": [
    "confirmationId",
    "projectId",
    "projectVersionId",
    "recordOrigin",
    "syncState",
    "status",
    "triggerStep",
    "reasonCode",
    "summary",
    "sourceObjectType",
    "sourceObjectId",
    "candidateActions",
    "expiresAt",
    "createdAt",
    "updatedAt"
  ]
}
```

状态约束：

- ManualConfirmation.status 为 pending 时，resolution 必须为空，candidateActions 和 expiresAt 必须存在。
- ManualConfirmation.status 为 resolved 时，resolution 必须存在，且 actionKey 必须属于 candidateActions 中的某一项。
- recordOrigin 为 companion_local 时，syncState 首次创建必须为 pending_sync，云端补同步成功后才能改为 synced。

## 13. 关键流程技术实现

### 13.1 项目创建与需求澄清流程

1. 前端提交自然语言项目想法到云端，接口返回 projectId、projectVersionId 和 correlationId。
2. Workflow Orchestrator 创建 Project 与初始 project_version，并把当前步骤设置为需求澄清。
3. AI Orchestrator 生成结构化 ProjectBrief 草稿与澄清问题集合。
4. OutputValidationService 校验必填字段、枚举值和结构完整性；字段不足时不推进步骤，只把缺失项转成可回答问题。
5. Rule Engine 检查高风险场景；若风险无法自动判定，则创建 ManualConfirmation 并暂停流程。
6. 云端通过 SSE 返回草稿、澄清问题和风险提示；用户补齐并确认后，Project Context 固化 ProjectBrief，project_version 进入 brief_confirmed。

### 13.2 代码生成到本地编译流程

1. 云端生成 CodeBundle、manifest.json 和对应 Artifact，并写入对象存储。
2. Workflow Orchestrator 创建 BuildJob，分配 correlationId，并把任务状态置为 queued。
3. 云端编排路径由 Companion Gateway 下发 build 命令；前端直连本地路径也必须创建同构 BuildJob。
4. Companion 下载 CodeBundle，解析 manifest.json，随后由 Health Checker 执行工具链、板卡、端口和依赖健康检查。
5. Task Runner 根据 toolchainProfile 展开真实构建命令并执行，持续上报 task.progress。
6. 构建成功时写回构建产物与日志引用并把 BuildJob 标记为 succeeded；构建失败时写回标准化错误摘要并标记为 failed。
7. 云端持久化事件并通过 SSE 推送到前端；离线路径先本地暂存，恢复连接后补同步。

前端直接调用 /local/build-jobs 时，也必须沿用同一套 BuildJob 与 task_events 语义；云端在线时同步回写，云端不可用时本地暂存后补同步。

### 13.3 本地烧录流程

1. 前端发起烧录请求，必须指向明确的 projectVersionId、BuildJob 产物和显式确认信息。
2. 云端在线时，Workflow Orchestrator 创建 FlashJob，Rule Engine 生成 SafetyReview 并执行风险门控；通过后才允许下发给 Companion。
3. 当前端直连本地且云端暂不可用时，Local Execution Guard 基于最近同步的门控策略快照执行等价校验，并创建本地 FlashJob 与 SafetyReview。
4. 如果显式确认缺失、规则要求额外人工决策、外部证据不足或策略版本失效，则创建 ManualConfirmation，流程暂停，不进入真实烧录。
5. Companion 执行设备检查、端口检查、串口占用检查和目标板卡匹配检查。
6. Task Runner 根据 FlashJob、manifest.json 和 flashProfile 执行烧录，并持续回传任务事件。
7. 烧录结果、日志与审计信息写回 FlashJob；离线路径下额外写入 pendingSync 状态，等待恢复后补同步。
8. 只有在 FlashJob 成功结束后，前端才允许进入运行验证或串口调试阶段。

前端直接调用 /local/flash-jobs 时，也必须沿用同一套 FlashJob、SafetyReview、ManualConfirmation 与审计语义，不得绕过显式确认、健康检查和命令白名单。

### 13.4 串口调试流程

1. 前端向 Companion 请求打开串口会话，请求中必须包含 sessionId、port、baudRate 和 projectVersionId。
2. Companion 校验设备可达性与串口独占状态；不通过时直接返回结构化失败原因，不创建活跃会话。
3. Serial Manager 持续读取串口原始数据并通过本地 WebSocket 推送给前端，同时只把关键生命周期事件写入 SerialSession。
4. 前端可将串口摘要、异常片段或用户选中的证据提交到云端生成 DebugSession；未被选中的原始流不上传云端。
5. AI Orchestrator 结合项目上下文生成调试分析结果，写回 DebugSession，并与 SerialSession、project_version 建立关联。
6. 如果调试结果指向接线、代码或配置问题，Workflow Orchestrator 重新打开对应步骤，而不是直接覆盖已有结构化对象。

## 14. 安全设计

### 14.1 权限模型

- 云端采用团队、项目、成员三级权限模型
- Companion 通过一次性配对流程绑定到用户会话和团队上下文
- 所有高风险动作都要求显式确认

### 14.2 Companion 安全要求

- 仅接受来自合法前端会话的 localhost 请求
- 校验 Origin、会话令牌和一次性配对 token
- 不允许执行未注册工具链命令或任意 shell 命令
- 所有执行动作必须经过命令白名单与参数校验
- 本地执行门控器只能使用经过版本校验的门控策略快照，快照失效时必须降级为 ManualConfirmation，而不是默认放行

### 14.3 数据安全

- 云端敏感配置通过 Secrets Manager 管理
- Artifact 下载链接使用短时签名 URL
- 项目代码、日志和附件按项目维度隔离
- 审计日志保留关键执行动作和风险门控记录

## 15. 部署方案

### 15.1 云端环境

- Web 前端：CDN + Node Runtime
- 后端服务：容器化部署在 Kubernetes 或等价容器平台
- PostgreSQL：托管实例
- Redis：托管实例
- 对象存储：S3 兼容服务
- 可观测性：Prometheus + Grafana + Loki + Sentry

部署约束：

- v1 保持单一后端服务入口，队列 worker 可以独立扩缩，但仍属于同一代码基线和同一发布单元。
- staging 环境必须接入至少一台真实 Companion 和至少一块真实设备，用于验证编译、烧录和串口链路。

### 15.2 Companion 发布

- macOS 与 Windows 提供安装包
- Companion 作为后台常驻服务运行
- 通过自更新机制升级版本
- 与云端保持最小版本兼容校验

发布约束：

- 安装包必须签名，升级过程必须保留回滚能力和版本审计。
- 云端在下发命令前必须校验 Companion 最低兼容版本，不兼容时只允许执行升级或诊断操作。

### 15.3 环境划分

| 环境 | 用途 | 约束 |
| --- | --- | --- |
| dev | 本地开发与模块联调 | 允许使用测试设备、测试模型和低成本外部能力 |
| staging | 集成验证与回归测试 | 配置必须与 prod 保持相同分层、同类依赖与同一安全门控策略，并包含真实 Companion 与真实设备链路 |
| prod | 正式用户环境 | 只允许白名单外部能力、正式模型配置和签名 Companion 版本 |

## 16. 质量保障方案

### 16.1 测试分层

| 测试层 | 覆盖范围 | 最低目标 |
| --- | --- | --- |
| 单元测试 | 规则引擎、数据转换、事件映射、API 校验、Schema 校验 | 验证纯逻辑正确性和异常分支 |
| 集成测试 | 工作流步骤、Artifact 存储、BullMQ 任务流、ManualConfirmation 回流 | 验证模块间契约和状态推进 |
| Companion 集成测试 | 工具链命令、设备识别、串口会话、错误回传、本地门控 | 验证本地执行面与设备交互正确性 |
| 端到端测试 | 从项目创建到编译、烧录、调试的主流程 | 验证用户主路径、审计链和回放链完整 |

### 16.2 关键验收门槛

| 门槛 | 判定方式 |
| --- | --- |
| BuildJob 事件链完整率达到 100% | 每个 BuildJob 都必须至少拥有 created、progress、terminal 三类事件中的合法序列 |
| FlashJob 执行前健康检查覆盖率达到 100% | 每个 FlashJob 在进入真实执行前都必须关联健康检查结果与 SafetyReview |
| SerialSession 关键事件与占用状态写回完整率达到 100% | 每个串口会话都必须记录 open、close、error、exclusive_conflict 等关键事件 |
| 串口会话独占冲突可稳定识别 | 在占用冲突测试中必须返回确定性的冲突原因码，而不是通用失败文案 |
| 所有 AI 结构化输出必须通过 JSON Schema 校验 | 未通过校验的结果只能进入重试、补问或 ManualConfirmation，不能直接写入主对象 |
| 所有失败任务都能形成可读的前端错误展示 | 失败事件必须包含可展示 summary、reasonCode 和可选恢复动作 |

## 17. 当前版本明确的技术决策

1. 前端工作台采用 Next.js + React + TypeScript。
2. 云端控制平面采用 NestJS 模块化单体架构。
3. 任务调度采用 Redis + BullMQ，而不是额外引入重量级工作流平台。
4. 数据主存储采用 PostgreSQL，知识检索采用 pgvector，产物存储采用 S3。
5. 本地 Companion 采用 Go 实现，并通过本地 API 与云端 Gateway 双通道工作。
6. Arduino、ESP32、STM32 统一通过 PlatformIO 路径接入；micro:bit 采用官方 MicroPython 路径。
7. 前端与云端采用 SSE 做流程事件流；前端与 Companion 采用 WebSocket 做本地实时链路。
8. AI 应用层采用 LangChain JS + 自研 Workflow Orchestrator + 内部 SkillRegistry。
9. MCP 作为外部能力扩展层标准优先协议，用于接入器件资料、文档检索、示例工程等外部服务；非 MCP 化外部 GitHub skills 允许以“受管外部 Skill”作为第三种正式接入形态。
10. 外部 GitHub skills、外部 MCP 服务和外部资料源都必须经过内部治理和白名单控制，外部能力证据异常时默认进入人工确认。

## 18. 后续维护规则

- 如果改动系统分层、工具链路径、任务协议、数据对象或安全模型，必须先更新架构文档，再更新本文档。
- 如果改动技术框架、部署形态、接口协议、数据模型或测试门槛，必须更新本文档。
- 如果技术实现与当前方案存在偏差，必须在本文档新增变更记录。

## 19. 技术方案变更记录

- 2026-05-06：创建 v1.0 技术方案，基于已冻结的用户故事基线与架构基线形成研发实现方案。影响范围：技术选型、接口、数据模型、部署、安全、测试。
- 2026-05-06：确认外部能力扩展层为当前版本必需层，并采用 MCP 作为外部知识与工具接入的标准协议；内部 skill 与外部 MCP 服务、外部 skills 采用组合式实现。影响范围：AI 应用层、集成层、skills 设计、外部服务接入策略。
- 2026-05-06：收口本地直连执行路径、受管外部 Skill 第三种接入形态、外部证据异常进入人工确认、SerialSession 一等对象和输出校验责任边界。影响范围：AI 编排层、外部能力扩展层、接口契约、数据模型、关键流程与质量门槛。
- 2026-05-07：补充 BuildJob、FlashJob、ManualConfirmation、Event ViewModel 的正式 Schema 草案，明确 required 字段、状态枚举、离线补同步语义和前端展示投影边界。影响范围：接口契约、数据模型、前端事件建模、任务执行对象实现。