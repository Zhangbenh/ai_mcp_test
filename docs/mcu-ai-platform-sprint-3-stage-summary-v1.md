# 单片机 AI 开发平台 Sprint 3 阶段总结 v1.0

版本状态：基于 Sprint backlog v1.0 的 Sprint 3（第 5-6 周）执行结果整理形成。当前版本用于记录项目主线、基础数据模型与最小前后端闭环的阶段交付结果。

## 1. Sprint 目标回顾

Sprint 3 原始目标为：建立项目主线和云端基础数据模型。

本阶段实际完成结果如下：

- 在 cloud 中落地 users、projects、project_versions、task_events 的最小持久化模型。
- 建立面向本地开发的轻量迁移入口，启动时自动生成并修正本地数据文件结构。
- 提供项目创建、项目列表、项目详情三个基础 API。
- 在项目创建链路中写入首个 project version 与追加式 task event。
- 定义项目步骤状态枚举，并在 project version 上落地 `currentStep`。
- 将 web 首页升级为 Sprint 3 项目工作台，支持项目列表、项目创建和当前项目详情摘要。

## 2. 完成情况对照表

| Backlog ID | 计划项 | 实际交付结果 | 状态 |
| --- | --- | --- | --- |
| SB-S03-01 | 落地 users、projects、project_versions 的基础数据模型与迁移 | 已在 cloud 中建立本地 JSON 持久化结构，并在启动时执行轻量迁移初始化 | 已完成 |
| SB-S03-02 | 实现项目创建、项目列表、项目详情基础 API | 已提供 `GET /projects`、`POST /projects`、`GET /projects/:projectId` 三个接口 | 已完成 |
| SB-S03-03 | 实现项目列表页和项目创建页最小版本 | web 首页已升级为 Sprint 3 项目工作台，提供项目创建、列表和当前项目摘要 | 已完成 |
| SB-S03-04 | 建立 task_events 基础表和追加式事件写入抽象 | 项目创建时会写入带 `sequence` 的追加式 task event 流 | 已完成 |
| SB-S03-05 | 定义项目步骤状态枚举和 project_version 当前步骤字段 | 已定义最小步骤枚举，并在首个版本上写入 `project_created` | 已完成 |

## 3. 主要交付物

### 3.1 Cloud 项目域

- `apps/cloud/src/projects/projects.module.ts`
- `apps/cloud/src/projects/projects.controller.ts`
- `apps/cloud/src/projects/projects.service.ts`
- `apps/cloud/src/projects/projects.store.ts`
- `apps/cloud/src/projects/projects.types.ts`

### 3.2 Web 项目工作台

- `apps/web/app/page.tsx`
- `apps/web/app/project-workspace.tsx`
- `apps/web/src/projects-api.ts`
- `apps/web/app/globals.css`

### 3.3 测试与留档

- `apps/cloud/test/projects.test.ts`
- `apps/web/app/page.test.tsx`
- `docs/governance/change-log.md`
- `docs/governance/risk-log.md`

## 4. 验证结果

本阶段已完成以下行为级验证：

- `pnpm --filter @mcu-ai-platform/cloud exec vitest run test/projects.test.ts`
- `pnpm --filter @mcu-ai-platform/web exec vitest run app/page.test.tsx`

上述验证覆盖：

- cloud 项目存储初始化与迁移落盘
- 项目创建、项目列表、项目详情 API
- project version 的 `currentStep` 与 append-only task event
- web 页面在空态与有项目两种场景下的最小渲染

## 5. 当前边界与风险

- Sprint 3 当前使用本地 JSON 文件作为持久化承载，只满足单机开发、演示与测试，不适合作为 staging 或生产方案。
- 项目主线目前只覆盖“创建项目 -> 写入首个版本与事件 -> 前端读取展示”的最小链路；真正的工作流推进、SSE 事件订阅与页面状态投影仍待 Sprint 5。
- 当前步骤枚举已建立，但只有 `project_created` 在本阶段被真正写入和使用。

## 6. 对 Sprint 4 的交接建议

1. 保持 Sprint 3 的项目对象形状与 API 契约不变，在其上叠加 Companion 配对、健康检查和设备发现骨架。
2. 若 Sprint 4 需要把项目数据带入本地联调，应先保留当前文件持久化实现，不要在同一 Sprint 同时切换数据库方案。
3. 在 Sprint 5 开始前，把当前 `task_events` 结构与项目步骤枚举作为工作流编排的唯一输入基线。

## 7. 阶段结论

按当前执行口径，Sprint 3 已完成并具备进入 Sprint 4 的条件。

项目当前已经不再停留在 Sprint 1 占位工程，而是形成了一个可创建项目、可持久化首个版本、可查看事件摘要的最小前后端闭环。后续 Sprint 需要在保持这些对象边界稳定的前提下继续叠加 Companion、工作流和事件投影能力。

## 8. 归档确认

2026-05-07 已按当前仓库状态完成一次归档复核，结论为：Sprint 3 可以正式判定为完成并归档。

本次归档复核依据如下：

- Sprint 3 backlog 中 `SB-S03-01` 到 `SB-S03-05` 的交付项均已有实现与对照记录。
- 当前工作区 `git status --short` 为空，说明 Sprint 3 收口内容已处于干净状态。
- 已重新执行 cloud 与 web 的 Sprint 3 相关验证：`pnpm --filter @mcu-ai-platform/cloud test`、`pnpm --filter @mcu-ai-platform/web test`、`pnpm --filter @mcu-ai-platform/cloud typecheck`、`pnpm --filter @mcu-ai-platform/web typecheck`，结果均通过。

按上述复核结果，Sprint 4 及后续阶段应以本文件和现有项目对象契约作为新的执行基线，不再把 Sprint 3 视为进行中状态。