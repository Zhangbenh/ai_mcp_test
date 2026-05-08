# 单片机 AI 开发平台 Sprint 6 阶段总结 v1.0

版本状态：基于 Sprint backlog v1.0 的 Sprint 6（第 11-12 周）执行结果整理形成。当前版本用于记录最小 AI runtime 调用链、需求澄清事件写回、DeepSeek 配置边界与前端演示入口的阶段交付结果。

## 1. Sprint 目标回顾

Sprint 6 原始目标为：建立最小 AI runtime 主线，使项目在 `requirements_clarification` 步骤能够执行一次受控模型调用，并把结果继续写回项目事件流。

本阶段实际完成结果如下：

- 在 cloud 中落地 SkillRegistry、PromptTemplateRegistry、ModelRouterService、RetrievalService、OutputValidationService 与 AIOrchestratorService 的最小骨架。
- 新增 `POST /projects/:projectId/ai/execute`，允许项目在 `requirements_clarification` 步骤执行当前 skill，并把结果写回 `ai.requirements.clarified` 事件。
- 在 `apps/cloud/src/ai/deepseek.config.ts` 中建立 DeepSeek 运行时配置边界，支持未配置密钥时走 mock，配置后走 OpenAI 兼容的 DeepSeek Chat API。
- 在 contracts 中补齐 Sprint 6 AI 事件的页面层映射，并在 web 中加入“运行需求澄清 AI”入口，使当前工作台可以直接演示完整主线。
- 完成“创建项目 -> 推进工作流 -> 运行需求澄清 AI -> 事件流回写”的最小演示闭环，并在本地以 live DeepSeek 路由完成一次实际复核。

## 2. 完成情况对照表

| Backlog ID | 计划项 | 实际交付结果 | 状态 |
| --- | --- | --- | --- |
| SB-S06-01 | 实现 SkillRegistry 最小存储与加载机制 | 已在 `apps/cloud/src/ai/skill-registry.ts` 中建立步骤到 skill 的最小解析能力，当前支持 `requirements_clarification -> clarify_requirement` | 已完成 |
| SB-S06-02 | 实现 AI Orchestrator、ModelRouter 和 PromptTemplateRegistry 骨架 | 已建立 AI 编排入口、模型路由和提示词模板渲染；未配置密钥时走 mock，配置 `DEEPSEEK_API_KEY` 后走 DeepSeek | 已完成 |
| SB-S06-03 | 实现 OutputValidationService 的最小字段级校验链 | 已对 `summary`、`firstQuestion`、`rationale`、`audience` 做字段级长度校验，并在不满足要求时拒绝结果 | 已完成 |
| SB-S06-04 | 实现 RetrievalService 和内部资料占位接入 | 已向模型调用链注入项目上下文、项目描述和 Sprint 目标等内部资料占位内容 | 已完成 |
| SB-S06-05 | 完成“创建项目 -> 模拟 AI 返回 -> 写回事件”的演示链路 | cloud 已能写回 `ai.requirements.clarified` 事件，web 已提供执行入口并展示事件时间线；本地已完成 mock 与 live DeepSeek 两种路径复核 | 已完成 |

## 3. 主要交付物

### 3.1 Cloud AI runtime

- `apps/cloud/src/ai/ai.types.ts`
- `apps/cloud/src/ai/skill-registry.ts`
- `apps/cloud/src/ai/prompt-template-registry.ts`
- `apps/cloud/src/ai/model-router.service.ts`
- `apps/cloud/src/ai/retrieval.service.ts`
- `apps/cloud/src/ai/output-validation.service.ts`
- `apps/cloud/src/ai/ai-orchestrator.service.ts`
- `apps/cloud/src/ai/deepseek.config.ts`
- `apps/cloud/src/projects/projects.controller.ts`
- `apps/cloud/src/projects/projects.module.ts`
- `apps/cloud/src/projects/projects.service.ts`

### 3.2 Web / Contracts 演示面

- `apps/web/src/projects-api.ts`
- `apps/web/src/projects-api.test.ts`
- `apps/web/app/project-workspace.tsx`
- `apps/web/src/platform-summary.ts`
- `apps/web/src/platform-summary.test.ts`
- `apps/web/app/page.tsx`
- `apps/web/app/page.test.tsx`
- `packages/contracts/src/project-events.ts`
- `packages/contracts/src/project-events.test.ts`

### 3.3 文档与运行时收口

- `docs/local-development.md`
- `docs/governance/change-log.md`
- `docs/governance/risk-log.md`
- `docs/secrets-management.md`
- `scripts/dev-stack.sh`

## 4. 验证结果

本阶段已完成以下验证：

- `pnpm --filter @mcu-ai-platform/cloud exec vitest run test/projects.test.ts test/deepseek-config.test.ts`
- `pnpm --filter @mcu-ai-platform/contracts exec vitest run src/project-events.test.ts`
- `pnpm --filter @mcu-ai-platform/web exec vitest run src/platform-summary.test.ts src/projects-api.test.ts app/page.test.tsx`
- `pnpm --filter @mcu-ai-platform/cloud lint && pnpm --filter @mcu-ai-platform/cloud typecheck`
- `pnpm --filter @mcu-ai-platform/contracts lint && pnpm --filter @mcu-ai-platform/contracts typecheck`
- `pnpm --filter @mcu-ai-platform/web lint && pnpm --filter @mcu-ai-platform/web typecheck`

此外，已完成一次本地 live 路由复核：

- 在本地 `.env` 配置 DeepSeek 变量后，`POST /projects/:projectId/ai/execute` 已返回 `provider=deepseek` 的 `ai.requirements.clarified` 事件。
- 浏览器工作台已显示需求澄清 AI 执行入口，并能回显 live 结果写回后的新增事件。

## 5. 当前边界与风险

- 当前 `requirements_clarification` 步骤允许重复执行 AI，并会继续追加多条 `ai.requirements.clarified` 事件，尚未加入幂等控制、覆盖写入或人工确认门控。
- 当前 RetrievalService 仅接入项目上下文与内部占位资料，尚未补齐更完整的知识库、索引检索或外部资料源。
- 当前 OutputValidationService 只覆盖字段级长度校验，不包含更强的结构化策略、规则引擎或领域语义校验。
- 当前 Sprint 6 仍停留在“需求澄清结果写回事件”的阶段，尚未把最新结果沉淀为正式 ProjectBrief、确认态或后续硬件规划输入。

## 6. 对 Sprint 7 的交接建议

1. 以 `ai.requirements.clarified` 事件为输入，生成结构化 ProjectBrief 草稿，并明确“最新版本”和“确认版本”的边界。
2. 为 `requirements_clarification` 加入幂等、最新结果选择或手工确认门控，避免同一步骤无限追加 AI 结果事件。
3. 在保持当前 API 和事件对象形状稳定的前提下，逐步补齐更真实的检索来源、模型调用审计和失败重试策略。

## 7. 阶段结论

按 Sprint backlog v1.0 的执行口径，Sprint 6 已完成并具备进入 Sprint 7 的条件。

项目当前已经从“只有工作流推进与事件投影”推进到“可在需求澄清步骤执行一次最小 AI runtime 调用、可把结果继续写回事件流、且可在工作台中直接观察和复核”的状态。后续 Sprint 应在保持当前 AI 执行入口、DeepSeek 配置边界和事件写回形状稳定的前提下，继续推进 ProjectBrief 生成、确认与后续规划链路。

## 8. 归档确认

2026-05-08 已按当前仓库状态完成一次 Sprint 6 归档复核，结论为：Sprint 6 可以正式判定为完成并归档。

本次归档复核依据如下：

- Sprint 6 backlog 中 `SB-S06-01` 到 `SB-S06-05` 的交付项均已有实现与对照记录。
- 已完成 cloud、contracts、web 三个切面的定向测试、lint 与 typecheck 复核，当前 Sprint 6 交付切面不存在未解决的静态检查错误。
- 已完成一轮本地 live DeepSeek 路由复核，确认在配置本地 `.env` 的前提下，当前 AI runtime 已能由 mock 正常切换到真实模型提供方。
- 当前工作区仍可能包含并行阶段的本地开发文件与被忽略的本地环境文件，但不影响 Sprint 6 对应能力的实现、验证与阶段归档结论。

按上述复核结果，Sprint 7 及后续阶段应以当前 `POST /projects/:projectId/ai/execute` 入口、`ai.requirements.clarified` 事件、DeepSeek 运行时配置边界与前端需求澄清演示链路作为新的执行基线。