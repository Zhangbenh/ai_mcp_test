# 单片机 AI 开发平台 Sprint 5 阶段总结 v1.0

版本状态：基于 Sprint backlog v1.0 的 Sprint 5（第 9-10 周）执行结果整理形成。当前版本用于记录工作流状态机、事件投影、SSE 基础通道和页面状态展示的阶段交付结果。

## 1. Sprint 目标回顾

Sprint 5 原始目标为：建立工作流状态机、事件骨架和页面状态投影。

本阶段实际完成结果如下：

- 在 cloud 中补齐 Workflow Orchestrator 最小骨架，支持把项目从 `project_created` 推进到 `requirements_clarification`。
- 新增 `POST /projects/:projectId/workflow/advance` 和 `GET /projects/:projectId/events/stream`，让追加式事件既能落库，也能经由 SSE 推送到前端。
- 在 `packages/contracts` 中补齐项目事件 schema、页面层 Event ViewModel 映射和统一校验入口。
- 在 web 中新增项目事件 store 和 SSE 订阅逻辑，并把项目详情页升级为“当前步骤 + 页面层事件时间线”的最小展示。
- 在当前项目卡片中加入“推进到需求澄清”入口，使 Sprint 5 的工作流推进可以从 UI 直接触发和观察。

## 2. 完成情况对照表

| Backlog ID | 计划项 | 实际交付结果 | 状态 |
| --- | --- | --- | --- |
| SB-S05-01 | 实现 Workflow Orchestrator 的最小步骤推进骨架 | 已支持 `project_created -> requirements_clarification` 单步推进，并在推进时写入新的 append-only task event | 已完成 |
| SB-S05-02 | 定义 Event ViewModel 映射骨架和前端事件 store | 已在 contracts 中定义事件 ViewModel 映射，并在 web 中新增事件 store 与 SSE 应用逻辑 | 已完成 |
| SB-S05-03 | 建立 SSE 基础通道并完成前端订阅 | cloud 已提供项目级 SSE 事件流；web 已对当前项目建立订阅并把流式事件投影到页面 | 已完成 |
| SB-S05-04 | 定义基础 DTO / Schema 校验工具和共享契约目录 | 已在 `packages/contracts` 中补充项目事件 schema 与 `validateWithSchema` 统一入口 | 已完成 |
| SB-S05-05 | 实现项目详情页中的当前步骤、事件流最小展示 | 项目详情页已展示当前步骤、页面层事件标题/说明，并提供工作流推进入口 | 已完成 |

## 3. 主要交付物

### 3.1 Cloud 工作流与事件通道

- `apps/cloud/src/projects/workflow-orchestrator.ts`
- `apps/cloud/src/projects/project-events-stream.service.ts`
- `apps/cloud/src/projects/projects.controller.ts`
- `apps/cloud/src/projects/projects.service.ts`
- `apps/cloud/test/projects.test.ts`

### 3.2 共享契约与前端事件投影

- `packages/contracts/src/project-events.ts`
- `packages/contracts/src/validation.ts`
- `packages/contracts/src/project-events.test.ts`
- `apps/web/src/project-events-store.ts`
- `apps/web/src/project-events-store.test.ts`
- `apps/web/src/projects-api.ts`
- `apps/web/app/project-workspace.tsx`
- `apps/web/app/page.test.tsx`

### 3.3 文档与留档

- `docs/local-development.md`
- `docs/governance/change-log.md`

## 4. 验证结果

本阶段已完成以下验证：

- `pnpm --filter @mcu-ai-platform/cloud exec vitest run test/projects.test.ts`
- `pnpm --filter @mcu-ai-platform/contracts exec vitest run src/project-events.test.ts`
- `pnpm --filter @mcu-ai-platform/web exec vitest run src/project-events-store.test.ts app/page.test.tsx`
- `pnpm --filter @mcu-ai-platform/cloud lint && pnpm --filter @mcu-ai-platform/cloud typecheck`
- `pnpm --filter @mcu-ai-platform/web lint && pnpm --filter @mcu-ai-platform/web typecheck`
- `pnpm --filter @mcu-ai-platform/contracts lint && pnpm --filter @mcu-ai-platform/contracts typecheck`

上述验证覆盖：

- cloud 工作流推进接口与 SSE 事件输出
- contracts 事件 schema、ViewModel 映射与统一校验入口
- web 事件 store、EventSource 订阅和项目详情区的最小页面投影

## 5. 当前边界与风险

- 当前状态机只覆盖 `project_created -> requirements_clarification` 的最小推进，不包含更深阶段的编排、回退、重试或规则门控。
- 当前 SSE 通道仅为单进程内事件广播骨架，不包含重放、游标、离线补同步或跨实例共享。
- 当前共享契约主要覆盖 Sprint 5 的事件对象和页面投影对象，尚未把整个项目域 DTO 完整迁入统一 schema 体系。
- 当前 cloud 仍使用本地 JSON 文件持久化；这对事件流演示与单机开发足够，但不适合作为多实例运行方案。

## 6. 对 Sprint 6 的交接建议

1. 保持现有 `task_events` 结构、事件序号语义和 SSE 事件名稳定，不要在 Sprint 6 中频繁改形状。
2. Sprint 6 引入 AI runtime 时，应把新的执行结果继续投影为 append-only 事件，而不是绕开当前事件骨架直接写页面状态。
3. 后续扩展工作流状态机时，优先继续补齐 `requirements_clarification` 之后的步骤推进和失败分支，不要在还没有事件依据的情况下直接跳到深层页面开发。

## 7. 阶段结论

按 Sprint backlog v1.0 的执行口径，Sprint 5 已完成并具备进入 Sprint 6 的条件。

项目当前已经从“创建项目后只能停留在初始状态”推进到“可推进一步工作流、可经由 SSE 收到追加事件、可在页面层看到结构化事件投影”的状态。后续 Sprint 应在保持这些事件边界稳定的前提下继续叠加 AI runtime 和更完整的流程编排能力。

## 8. 归档确认

2026-05-07 已按当前仓库状态完成一次 Sprint 5 归档复核，结论为：Sprint 5 可以正式判定为完成并归档。

本次归档复核依据如下：

- Sprint 5 backlog 中 `SB-S05-01` 到 `SB-S05-05` 的交付项均已有实现与对照记录。
- 已完成 cloud、contracts、web 三个切面的定向验证，包括工作流推进接口、SSE 事件输出、共享 schema / ViewModel 映射、前端事件 store 和页面投影展示。
- 已完成 `cloud / web / contracts` 的 lint 与 typecheck 复核，当前 Sprint 5 交付切面不存在未解决的类型或静态检查错误。
- 当前工作区仍可能包含并行阶段的本地变更，但不影响 Sprint 5 对应能力的实现、验证与阶段归档结论。

按上述复核结果，Sprint 6 及后续阶段应以当前 Workflow Orchestrator、追加式 task events、SSE 通道、共享事件契约和页面投影层作为新的执行基线。