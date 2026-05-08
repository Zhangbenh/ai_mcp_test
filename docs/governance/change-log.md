# 变更记录

| 日期 | 范围 | 变更内容 | 影响 |
| --- | --- | --- | --- |
| 2026-05-07 | Sprint 1 / WP-01 | 建立 monorepo 目录骨架，初始化前端、云端、Companion 与共享契约，占位 CI、环境模板和治理文档 | 为 Sprint 2 起的项目主线、Companion 配对与事件骨架提供承载面 |
| 2026-05-07 | Sprint 2 / WP-01 | 补充主机与设备基线脚本、PlatformIO 与 micro:bit 工具链安装入口、设备矩阵、dev/staging 配置模板、统一日志字段规范与 Companion 发布骨架 | 为 Sprint 3-4 的项目主线、设备发现、staging 联调与后续发布流程提供基础承载面 |
| 2026-05-07 | Sprint 2 / WP-01 | 完成 Arduino 基准板接入验证，当前主机新增 `/dev/cu.usbmodem1101`；按当前执行口径将 `SB-S02-01` 标记为“已接入”，同时保留 D-003 作为未关闭风险 | 为 Sprint 2 当前收口与后续 ESP32 / STM32 设备矩阵补齐提供新的执行基线 |
| 2026-05-07 | Sprint 2 / WP-01 | 形成 Sprint 2 阶段总结文档，明确 Sprint 2 可按当前执行口径暂时完成；同时新增 `check-host` 退出码问题留档 | 为 Sprint 3 切换和 Sprint 2 风险持续跟踪提供正式阶段留档 |
| 2026-05-07 | Sprint 3 / WP-02 | 在 cloud 中落地 users、projects、project_versions、task_events 的文件持久化模型与轻量迁移，并提供项目创建、列表、详情 API | 为 Sprint 3 项目主线、Sprint 5 事件投影和后续工作流推进提供最小数据承载位 |
| 2026-05-07 | Sprint 3 / WP-02 | 将 web 首页升级为 Sprint 3 项目工作台，接入项目列表、项目创建和当前项目详情摘要 | 前端已从 Sprint 1 占位页切换到可消费 cloud 项目域的最小 UI 主线 |
| 2026-05-07 | Sprint 3 / Governance | 基于 backlog 对照、clean worktree 与 cloud/web 测试和 typecheck 复核结果，正式确认 Sprint 3 完成并归档 | Sprint 4 及后续阶段可将现有项目主线、事件骨架和阶段总结作为新的执行基线 |
| 2026-05-07 | Sprint 4 / WP-06 | 在 Companion 中落地 `/local/health`、`/local/devices`、`/local/pairing/session` 的统一状态骨架，并让 web 首页接入本地运行时与设备快照展示 | Sprint 4 已完成第一批 Companion 本地 API 与前端状态面板起步，但真实设备扫描、配对确认交互和云端长连接仍待继续补齐 |
| 2026-05-07 | Sprint 4 / WP-06 | 将 `/local/devices` 升级为真实主机串口扫描，前端补齐“开始配对 -> 返回 pairing code”最小闭环，并为 Companion 增加真实的 Cloud WS dial 与 heartbeat 骨架 | Sprint 4 已进入可联调状态：Arduino 串口设备可被本地面板读取，配对码可从首页直接生成，Companion 云端连接状态已有真实运行时反馈 |
| 2026-05-07 | Sprint 4 / WP-06 | 补齐独立配对确认页与一次性 token 校验，配对成功后 Companion 本地状态切换为 `paired`，首页可回显确认时间 | Sprint 4 的本地演示从“生成配对码”升级为“生成会话 -> 确认配对 -> 回显已配对状态”的最小可信闭环 |
| 2026-05-07 | Sprint 4 / Governance | 基于 backlog 对照、Companion/web 自动校验与浏览器手工配对复核结果，正式确认 Sprint 4 完成并归档 | Sprint 5 可在现有 Companion Local API、确认页和 Cloud WS 骨架之上继续推进工作流状态机、事件投影与 SSE |
| 2026-05-07 | Sprint 5 / WP-02 | 在 cloud 中落地最小 Workflow Orchestrator、`POST /projects/:projectId/workflow/advance` 与 `GET /projects/:projectId/events/stream`，把项目从 `project_created` 推进到 `requirements_clarification` 并通过 SSE 暴露追加事件 | Sprint 5 已完成最小工作流推进与事件通道，后续 AI runtime、Brief 生成和更深的状态机扩展可在现有事件序列基础上继续演进 |
| 2026-05-07 | Sprint 5 / WP-02 | 在 contracts 中补充项目事件 schema、事件 ViewModel 映射与统一校验入口，并让 web 项目详情页接入事件 store、SSE 订阅和“推进到需求澄清”入口 | 前端现已从原始事件展示升级为页面层事件投影，Sprint 5 的当前步骤与事件流最小展示达到可演示状态 |
| 2026-05-07 | Sprint 5 / Governance | 基于单人 backlog 对照、cloud/contracts/web 定向测试、lint 与 typecheck 复核结果，正式确认 Sprint 5 完成并归档 | Sprint 6 可直接以当前 Workflow Orchestrator、SSE 通道、共享事件契约和页面投影层作为新的执行基线 |
| 2026-05-08 | Sprint 6 / WP-03 | 在 cloud 中落地 SkillRegistry、PromptTemplateRegistry、ModelRouter、RetrievalService、OutputValidationService 与 AIOrchestratorService，并新增 `POST /projects/:projectId/ai/execute` 把需求澄清结果写回 `ai.requirements.clarified` 事件 | Sprint 6 已完成最小 AI runtime 调用链，项目可在 `requirements_clarification` 步骤执行受控模型调用并继续沿用追加式事件流 |
| 2026-05-08 | Sprint 6 / WP-03 | 在 web 与 contracts 中补齐 AI 需求澄清入口、事件映射、平台阶段文案与最小演示链路，并完成 DeepSeek 环境配置与本地一键启动收口 | 前端现已可直接演示“创建项目 -> 推进工作流 -> 运行需求澄清 AI -> 页面回显结果事件”的 Sprint 6 主线 |
| 2026-05-08 | Sprint 6 / Governance | 基于单人 backlog 对照、cloud/contracts/web 定向测试、lint、typecheck 与本地 live DeepSeek 路由复核结果，正式确认 Sprint 6 完成并归档 | Sprint 7 可直接以当前 `ai.requirements.clarified` 事件、DeepSeek 配置边界和项目级 AI 执行入口作为新的执行基线 |
| 2026-05-08 | Sprint 7 / WP-04 | 在 cloud 中补齐 ProjectBrief 数据模型、`POST /projects/:projectId/brief/generate`、`PUT /projects/:projectId/brief`、高风险关键词拦截与 Brief 状态事件写回 | Sprint 7 已完成从需求澄清结果到结构化 Brief 草稿的主线，后续可在现有对象和事件形状上继续推进 brief_confirmed 与多轮澄清 |
| 2026-05-08 | Sprint 7 / WP-04 | 在 web 与 contracts 中补齐需求澄清页、澄清问题卡片、对话入口占位、草稿编辑与 Brief 事件投影 | 当前工作台已可演示“进入需求澄清 -> 生成 ProjectBrief 草稿 -> 查看问题与术语 -> 编辑保存 -> 高风险需求拦截”的 Sprint 7 主线 |
| 2026-05-08 | Sprint 7 / Governance | 基于单人 backlog 对照、cloud/contracts/web 定向测试与运行中页面快照复核结果，正式确认 Sprint 7 完成并归档 | Sprint 8 可直接以现有 ProjectBrief 对象、Brief 生成/更新接口、风险拦截规则和需求澄清工作台作为新的执行基线 |
| 2026-05-08 | Sprint 8 / WP-04 | 在 cloud、web 与 contracts 中补齐 Brief 确认、Project Context 固化、ManualConfirmation 基础流与需求澄清多轮对话 MVP | Sprint 8 已完成需求澄清主线内部的确认、挂起与继续追问三类分支，后续可在当前对象和事件形状上继续推进多页面工作台与更深步骤页 |
| 2026-05-08 | Sprint 8 / Governance | 基于单人 backlog 对照、cloud/contracts/web 全量测试、接口复核与运行中页面快照结果，正式确认 Sprint 8 完成并归档 | Sprint 8.5 应以前端工作台对齐修正为首要目标，并以现有 Brief 确认链路、Project Context、ManualConfirmation 与对话 MVP 作为新的执行基线 |
| 2026-05-07 | 基础设施 / Workspace | 仓库从 npm workspaces 迁移回 pnpm workspaces，恢复 `pnpm-workspace.yaml` 并切换根脚本、CI、开发文档与 dev compose 命令 | 统一本地与 CI 的包管理行为，避免 npm / pnpm 混用导致的锁文件与脚本漂移 |
