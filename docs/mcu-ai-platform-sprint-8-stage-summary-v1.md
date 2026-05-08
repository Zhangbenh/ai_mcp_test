# 单片机 AI 开发平台 Sprint 8 阶段总结 v1.0

版本状态：基于 Sprint backlog v1.0 的 Sprint 8（第 15-16 周）执行结果整理形成。当前版本用于记录 Brief 确认、Project Context 固化、ManualConfirmation 基础流、多轮澄清对话 MVP 与阶段交接结论。

## 1. Sprint 目标回顾

Sprint 8 原始目标为：补齐 Brief 确认、风险门控、多轮澄清与 ManualConfirmation 基础流。

本阶段实际完成结果如下：

- 在 cloud 中补齐 `brief_confirmed` 状态推进、Project Context 固化、ManualConfirmation 对象承载、澄清消息写回与详情响应扩展。
- 新增 `POST /projects/:projectId/brief/confirm`、`GET /projects/:projectId/manual-confirmations` 与 `POST /projects/:projectId/clarification/messages`，使需求澄清步骤可以进入确认、挂起与继续追问三类分支。
- 在需求澄清链路中增加完整性校验：当 Brief 信息不足时，不直接推进步骤，而是把缺失项转成继续追问和对话消息。
- 在 web 中补齐 Brief 确认按钮、Project Context 展示、ManualConfirmation 展示块和需求澄清侧边栏的会话状态与历史回显。
- 在 contracts 中补齐 `project.brief.confirmed`、`manual.confirmation.created` 与 `clarification.message.responded` 等事件映射，使页面时间线和状态投影能够覆盖 Sprint 8 新对象。

## 2. 完成情况对照表

| Backlog ID | 计划项 | 实际交付结果 | 状态 |
| --- | --- | --- | --- |
| SB-S08-01 | 实现 brief_confirmed 状态推进和 Project Context 固化逻辑 | 已在 cloud 项目域中补齐 Brief 确认入口、Project Context 对象与 `brief_confirmed` 状态推进 | 已完成 |
| SB-S08-02 | 落地 ManualConfirmation 基础模型、读取接口和展示页 | 已补齐 ManualConfirmation 数据结构、读取接口、详情返回结构与页面展示块 | 已完成 |
| SB-S08-03 | 实现需求完整性校验、缺失字段转澄清问题和多轮追问触发逻辑 | 已在确认与追问链路中加入完整性校验，不足字段会转成继续追问，而不是错误推进步骤 | 已完成 |
| SB-S08-04 | 补充术语解释和学生可理解的提示文案骨架 | 需求澄清页已补齐术语解释与学生可理解的提示文案骨架，并在对话回复中提供继续追问提示 | 已完成 |
| SB-S08-05 | 完成 US-01 / US-09 第一轮联调回归 | 已完成 cloud/contracts/web 定向和全量测试回归，需求澄清与风险门控主线可演示 | 已完成 |
| SB-S08-06 | 实现需求澄清对话区 / 侧边栏 MVP、会话状态和历史回显 | 已补齐需求澄清侧边栏、会话消息历史回显、建议追问和澄清补充提交入口 | 已完成 |

## 3. 主要交付物

### 3.1 Cloud 需求澄清确认与门控主线

- `apps/cloud/src/projects/projects.types.ts`
- `apps/cloud/src/projects/projects.store.ts`
- `apps/cloud/src/projects/projects.controller.ts`
- `apps/cloud/src/projects/projects.service.ts`
- `apps/cloud/test/projects.test.ts`

### 3.2 Web / Contracts Sprint 8 页面与事件投影

- `apps/web/src/projects-api.ts`
- `apps/web/src/projects-api.test.ts`
- `apps/web/app/project-workspace.tsx`
- `apps/web/app/page.tsx`
- `apps/web/app/page.test.tsx`
- `apps/web/src/platform-summary.ts`
- `apps/web/src/platform-summary.test.ts`
- `packages/contracts/src/project-events.ts`
- `packages/contracts/src/project-events.test.ts`

## 4. 验证结果

本阶段已完成以下验证：

- `pnpm --filter @mcu-ai-platform/cloud exec vitest run`
- `pnpm --filter @mcu-ai-platform/contracts exec vitest run`
- `pnpm --filter @mcu-ai-platform/web exec vitest run`

上述验证结果为：

- cloud：3 个测试文件通过，16/16 测试通过
- contracts：3 个测试文件通过，10/10 测试通过
- web：6 个测试文件通过，19/19 测试通过

此外，已对运行中的开发页面和 cloud 需求澄清接口做过复核，确认：

- `POST /projects/:projectId/clarification/messages` 当前返回 200，不再停留在旧进程的 404 状态。
- 页面已能展示需求澄清侧边栏中的消息历史与继续追问入口。

## 5. 当前边界与风险

- Sprint 8 已完成需求澄清主线内部的 Brief 确认、ManualConfirmation 与多轮澄清 MVP，但前端工作台仍保留单页聚合工作台形态，没有完全对齐技术方案第 8 节要求的多页面向导式工作流。
- 当前需求澄清侧边栏已经具备历史回显和继续追问能力，但“跨步骤共用组件”“多页面路由壳”“页面级进入 / 离开守卫”“状态边界显式拆分”仍未显式落地为前端壳层能力。
- 当前 cloud 与 web 的 Sprint 8 功能闭环已稳定，但若直接在现有单页结构上继续堆叠 Sprint 9 以后各步骤页，容易再次偏离技术方案。

## 6. 对 Sprint 8.5 的交接建议

1. 先执行前端工作台对齐修正，把单页聚合工作台收口为多页面向导壳。
2. 把当前需求澄清侧边栏升级为跨步骤共用组件，并明确绑定 `projectVersionId`、`currentStep` 与步骤主对象。
3. 在进入 Sprint 9 的 HardwarePlan 主线前，补齐页面级 route guard、继续当前步骤入口、服务端状态 / 对话状态 / 本地 UI 状态边界和 SSE / 本地 WebSocket 事件边界。

## 7. 阶段结论

按 Sprint backlog v1.0 的执行口径，Sprint 8 已完成并具备进入 Sprint 8.5 的条件。

项目当前已经从“只能生成和编辑 ProjectBrief 草稿”推进到“可确认 Brief、可固化 Project Context、可创建 ManualConfirmation、可在同一步骤内继续多轮澄清并回显历史”的状态。后续不应直接在现有单页工作台上继续叠加 Sprint 9 以后页面，而应先按新增的 Sprint 8.5 backlog 完成前端工作台对齐修正。

## 8. 归档确认

2026-05-08 已按当前仓库状态完成一次 Sprint 8 归档复核，结论为：Sprint 8 可以正式判定为完成并归档。

本次归档复核依据如下：

- 以 `docs/mcu-ai-platform-development-plan-solo-backlog-v1.md` 作为权威执行基线，`SB-S08-01` 到 `SB-S08-06` 均已具备实现与对应验证面。
- 已完成 cloud、contracts、web 三个切面的全量测试，结果全部通过。
- 已完成运行中接口与页面复核，确认需求澄清侧边栏、Brief 确认与 ManualConfirmation 基础流均已可用。
- Sprint 8 之后新增的 Sprint 8.5 不用于否定 Sprint 8 的功能完成结论，而是专门用于承接技术方案第 8 节要求的前端壳层对齐补齐。

按上述复核结果，Sprint 8.5 及后续阶段应以当前 Brief 确认链路、Project Context 对象、ManualConfirmation 基础流与需求澄清对话 MVP 作为新的执行基线。