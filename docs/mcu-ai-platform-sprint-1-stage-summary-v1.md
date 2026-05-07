# 单片机 AI 开发平台 Sprint 1 阶段总结 v1.0

版本状态：基于 Sprint Backlog v1.0 的 Sprint 1（第 1-2 周）执行结果整理形成。当前版本用于阶段复盘、里程碑自检、后续 Sprint 交接和任务系统留档。

## 1. 文档目标

本文档用于正式记录 Sprint 1 的阶段交付结果，明确以下内容：

- Sprint 目标与实际完成范围
- Sprint 1 backlog 任务的完成情况对照
- 当前仓库、环境、CI 和治理文档的落地结果
- 通过的最小验证项与当前阶段边界

## 2. 输入基线

当前总结以下列文档为唯一输入基线：

- Sprint backlog：[docs/mcu-ai-platform-development-plan-solo-backlog-v1.md](docs/mcu-ai-platform-development-plan-solo-backlog-v1.md)
- 单人开发计划：[docs/mcu-ai-platform-development-plan-solo-v1.md](docs/mcu-ai-platform-development-plan-solo-v1.md)
- 架构基线：[docs/mcu-ai-platform-architecture-v1.md](docs/mcu-ai-platform-architecture-v1.md)
- 技术方案：[docs/mcu-ai-platform-technical-design-v1.md](docs/mcu-ai-platform-technical-design-v1.md)

若后续 Sprint 1 的完成口径需要调整，应先回到 backlog 或计划基线修正，再更新本总结。

## 3. Sprint 目标回顾

Sprint 1 原始目标为：完成仓库基建、开发环境和最小发布骨架。

本阶段实际完成结果如下：

- 建立单仓多包目录骨架，区分前端、云端、Companion、共享契约、docs、scripts 和 ops/releases。
- 初始化前端、云端、Companion 的最小占位工程，并补齐根级启动、构建和检查脚本。
- 建立 lint、format、test、CI 的最小质量门禁。
- 建立环境变量模板、Secrets 说明和本地开发说明。
- 建立风险日志、变更记录和 ADR 模板，并补齐最小发布骨架说明。

结论：Sprint 1 按 backlog 口径完成，已满足 M0 第一阶段对“基础工程可运行、开发环境可用、发布骨架已预留”的要求。

## 4. 完成情况对照表

| Backlog ID | 计划项 | 实际交付结果 | 状态 | 交付证据 |
| --- | --- | --- | --- | --- |
| SB-S01-01 | 建立仓库目录结构，分出前端、云端、Companion、共享契约和 docs 区域 | 已建立 `apps/web`、`apps/cloud`、`apps/companion`、`packages/contracts`、`docs`、`scripts`、`ops/releases` | 已完成 | [README.md](../README.md)、[apps/web/package.json](../apps/web/package.json)、[apps/cloud/package.json](../apps/cloud/package.json)、[apps/companion/go.mod](../apps/companion/go.mod)、[packages/contracts/package.json](../packages/contracts/package.json) |
| SB-S01-02 | 初始化前端、后端和 Companion 的最小工程脚手架与启动脚本 | 已提供 Next.js、NestJS、Go Companion 占位工程及根级启动脚本 | 已完成 | [package.json](../package.json)、[apps/web/app/page.tsx](../apps/web/app/page.tsx)、[apps/cloud/src/main.ts](../apps/cloud/src/main.ts)、[apps/companion/cmd/companion/main.go](../apps/companion/cmd/companion/main.go)、[scripts/dev-companion.sh](../scripts/dev-companion.sh) |
| SB-S01-03 | 配置 lint、format、test 和基础 CI 流水线 | 已配置 root quality scripts、workspace 测试与 GitHub Actions CI | 已完成 | [package.json](../package.json)、[eslint.config.mjs](../eslint.config.mjs)、[.prettierrc.json](../.prettierrc.json)、[.github/workflows/ci.yml](../.github/workflows/ci.yml)、[scripts/check-companion.sh](../scripts/check-companion.sh) |
| SB-S01-04 | 建立环境变量模板、Secrets 说明和本地开发说明 | 已建立根级与模块级 `.env.example`，并补齐开发说明和 secrets 文档 | 已完成 | [.env.example](../.env.example)、[apps/web/.env.example](../apps/web/.env.example)、[apps/cloud/.env.example](../apps/cloud/.env.example)、[apps/companion/.env.example](../apps/companion/.env.example)、[docs/local-development.md](docs/local-development.md)、[docs/secrets-management.md](docs/secrets-management.md) |
| SB-S01-05 | 建立风险日志、变更记录和决策记录模板 | 已建立风险日志、变更记录、ADR 目录说明与模板，并预留发布骨架目录 | 已完成 | [docs/governance/risk-log.md](governance/risk-log.md)、[docs/governance/change-log.md](governance/change-log.md)、[docs/adr/README.md](adr/README.md)、[docs/adr/ADR-000-template.md](adr/ADR-000-template.md)、[ops/releases/README.md](../ops/releases/README.md) |

## 5. 本阶段主要交付物

### 5.1 仓库与工程骨架

- 前端工作台占位工程：[apps/web](../apps/web)
- 云端控制平面占位工程：[apps/cloud](../apps/cloud)
- 本地 Companion 占位工程：[apps/companion](../apps/companion)
- 共享契约包：[packages/contracts](../packages/contracts)

### 5.2 根级工程配置

- workspace 与统一脚本入口：[package.json](../package.json)
- TypeScript 基线：[tsconfig.base.json](../tsconfig.base.json)
- ESLint 配置：[eslint.config.mjs](../eslint.config.mjs)
- Prettier 配置：[.prettierrc.json](../.prettierrc.json)

### 5.3 环境与治理文档

- 本地开发说明：[docs/local-development.md](docs/local-development.md)
- Secrets 管理说明：[docs/secrets-management.md](docs/secrets-management.md)
- 风险日志：[docs/governance/risk-log.md](governance/risk-log.md)
- 变更记录：[docs/governance/change-log.md](governance/change-log.md)
- ADR 模板：[docs/adr/ADR-000-template.md](adr/ADR-000-template.md)

### 5.4 发布骨架

- 发布目录说明：[ops/releases/README.md](../ops/releases/README.md)

## 6. 验证结果

### 6.1 质量门禁

本阶段通过的最小质量门禁如下：

```bash
npm run check
```

覆盖内容：

- Node workspace 的 lint、typecheck、test、format 检查
- Companion 的 gofmt 与 go test 检查

### 6.2 运行验证

本阶段对占位服务完成了最小启动与接口探测：

- 前端工作台可在 `http://localhost:3000` 正常返回 200。
- 云端控制平面可启动，并通过 `GET /health` 返回正常健康响应。
- Companion 可启动，并通过 `GET /local/health` 返回正常健康响应。

### 6.3 开发机工具链状态

在当前验证机器上，已确认以下工具链可用：

- Node.js：`v24.15.0`
- npm：`11.12.1`
- Go：`go1.26.2`
- pnpm：`11.0.7`（机器已安装，但当前仓库仍以 npm workspaces 为准）

## 7. 当前阶段边界与未纳入范围

以下内容不属于 Sprint 1 完成范围，当前仍保持未开始或仅预留承载面：

- 真实设备采购、驱动验证和基准板卡矩阵
- PlatformIO、micro:bit 等本地工具链验证
- dev / staging 部署骨架与环境清单
- 统一日志字段、correlationId、projectVersionId 规范落地
- Companion 安装包、签名和升级流程的正式实现

这部分内容对应 Sprint 2 backlog，不应与 Sprint 1 的完成口径混淆。

## 8. 风险与观察

- 当前前端、云端和 Companion 仍是占位工程，主要作用是验证仓库承载面，而非业务闭环。
- 云端开发态已固定为 `ts-node` 启动链；此前 `tsx` 在 Nest 装饰器元数据场景下会导致依赖注入失效。
- 当前仓库质量门禁已经覆盖 Node workspace 与 Companion 占位工程，但尚未进入真实设备或部署环境验证。

## 9. 对 Sprint 2 的交接建议

Sprint 2 建议直接承接以下工作，不重新打开 Sprint 1 已收口范围：

1. 完成设备采购与识别验证，形成基准设备清单。
2. 安装并验证 PlatformIO 与 micro:bit 路径所需本地工具链。
3. 建立 dev / staging 的最小部署骨架与配置模板。
4. 定义统一日志字段、correlationId、projectVersionId 等追踪规范。
5. 继续扩展 Companion 发布目录，预留安装包、签名与升级承载面。

## 10. 阶段结论

Sprint 1 已按 backlog 完成全部计划项，并通过最小质量门禁与占位服务运行验证。

当前仓库已经具备进入 Sprint 2 的基础条件：

- 代码结构稳定
- 启动链可用
- 文档基线齐备
- 质量门禁已建立
- 发布骨架已预留

因此，Sprint 1 可以正式收口，后续工作应转入 Sprint 2 的设备、工具链与 staging 准备。
