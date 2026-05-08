# 单片机 AI 开发平台 Sprint 4 阶段总结 v1.0

版本状态：基于 Sprint backlog v1.0 的 Sprint 4（第 7-8 周）执行结果整理形成。当前版本用于记录 Companion 配对、健康检查、设备发现和 Cloud WS 基础连接骨架的阶段交付结果。

## 1. Sprint 目标回顾

Sprint 4 原始目标为：建立 Companion 配对、健康检查和设备发现骨架。

本阶段实际完成结果如下：

- 在 Companion 中建立 `/local/health`、`/local/devices`、`/local/pairing/session` 和 `/local/pairing/session/confirm` 的最小本地接口面。
- 将 `/local/devices` 从占位 DTO 升级为真实主机串口扫描，并在当前开发机识别到 Arduino USB CDC 设备 `/dev/cu.usbmodem1101`。
- 建立 Companion pairing session 的本地会话模型，并补齐独立配对确认页与一次性 token 校验。
- 在 web 首页接入本地运行时、设备快照、配对状态和最近一次确认时间展示。
- 为 Companion 增加真实的 Cloud WebSocket dial 与 heartbeat client 骨架，并把连接状态回显到本地健康接口。

## 2. 完成情况对照表

| Backlog ID | 计划项 | 实际交付结果 | 状态 |
| --- | --- | --- | --- |
| SB-S04-01 | 实现 Companion pairing session 的最小 API 和本地会话模型 | 已提供 `POST /local/pairing/session`、`POST /local/pairing/session/confirm`、本地会话状态与一次性确认语义；前端已可完成“发起配对 -> 确认配对”最小流程 | 已完成 |
| SB-S04-02 | 实现 `/local/health` 和 `/local/devices` 基础接口 | 已提供本地健康状态、配对状态、Cloud WS 状态与设备快照接口 | 已完成 |
| SB-S04-03 | 建立 Companion 到云端的心跳和基础 WS 连接骨架 | 已建立出站 WS dial、heartbeat 发送、连接中/已连接/连接异常状态切换 | 已完成 |
| SB-S04-04 | 前端接入本地设备状态展示与健康检测页 | web 首页已展示 Companion 本地状态、设备快照、配对状态和确认完成时间，并新增独立确认页 | 已完成 |
| SB-S04-05 | 为设备发现结果定义统一 DTO 和错误码骨架 | 设备发现已统一返回设备 DTO、扫描状态和问题数组，并覆盖真实扫描结果 | 已完成 |

## 3. 主要交付物

### 3.1 Companion 本地运行时

- `apps/companion/internal/server/server.go`
- `apps/companion/internal/server/runtime.go`
- `apps/companion/internal/server/cloud_websocket.go`
- `apps/companion/go.mod`
- `apps/companion/go.sum`

### 3.2 Web 本地运行时与确认页

- `apps/web/app/page.tsx`
- `apps/web/app/local-runtime-panel.tsx`
- `apps/web/app/pairing/confirm/page.tsx`
- `apps/web/app/pairing/confirm/pairing-confirmation-panel.tsx`
- `apps/web/src/companion-api.ts`
- `apps/web/app/globals.css`

### 3.3 测试与留档

- `apps/companion/internal/server/server_test.go`
- `apps/web/app/page.test.tsx`
- `apps/web/app/pairing/confirm/page.test.tsx`
- `apps/web/src/companion-api.test.ts`
- `docs/local-development.md`
- `docs/governance/change-log.md`

## 4. 验证结果

本阶段已完成以下验证：

- `go test ./internal/server`
- `pnpm exec vitest run src/companion-api.test.ts app/pairing/confirm/page.test.tsx`
- `bash ./scripts/check-companion.sh`
- `pnpm --filter @mcu-ai-platform/web lint`
- `pnpm --filter @mcu-ai-platform/web typecheck`
- `pnpm --filter @mcu-ai-platform/web test`
- `pnpm exec prettier --check --ignore-unknown apps/companion/go.mod apps/companion/go.sum apps/companion/internal/server/server.go apps/companion/internal/server/runtime.go apps/companion/internal/server/cloud_websocket.go apps/companion/internal/server/server_test.go apps/web/app/page.tsx apps/web/app/local-runtime-panel.tsx apps/web/app/page.test.tsx apps/web/app/pairing/confirm/page.tsx apps/web/app/pairing/confirm/pairing-confirmation-panel.tsx apps/web/app/pairing/confirm/page.test.tsx apps/web/app/globals.css apps/web/src/companion-api.ts apps/web/src/companion-api.test.ts docs/local-development.md docs/governance/change-log.md`

此外，已完成一次浏览器手工联调验证：

- 首页点击“开始配对”后，能够生成 pairing code 并跳转到确认页。
- 确认页点击“确认本机配对”后，Companion 返回成功结果并拒绝重复提交。
- 返回首页后，本地运行时状态会显示“已配对”并回显最近一次确认时间。

## 5. 当前边界与风险

- 当前配对确认仍是本地演示级闭环，只依赖 Companion 生成的一次性 token，并未接入云端身份、用户登录或多机治理。
- 当前 `/local/devices` 已接入真实串口扫描，但板卡识别仍基于路径启发式，完整设备矩阵仍需继续补齐。
- 当前 Cloud WS 仅覆盖 dial、heartbeat 与健康状态回显，云端 Companion Gateway 还未承接真实命令下发与结构化事件回收。

## 6. 对 Sprint 5 的交接建议

1. 保持当前 Companion Local API 契约稳定，尤其是 `pairing.status`、`confirmedAt` 和 `supportedRoutes` 字段形状，不要在 Sprint 5 中反复改动。
2. Sprint 5 优先回到工作流状态机、事件投影和 SSE 基础通道，不要把 Sprint 4 的本地配对面继续扩成完整身份系统。
3. 后续如果需要把 build、flash、serial 入口与本地环境门控挂钩，可把当前 `paired` 状态作为最小前置条件，但不要把它等同于正式登录态。

## 7. 阶段结论

按当前执行口径，Sprint 4 已完成并具备进入 Sprint 5 的条件。

项目当前已经从“本地配对和设备健康骨架”推进到“真实设备扫描 + 可确认的最小配对闭环 + Cloud WS 心跳骨架”的状态。后续 Sprint 应在保持这些本地执行边界稳定的前提下，回到工作流推进、事件投影和云端编排主线。

## 8. 归档确认

2026-05-07 已按当前仓库状态完成一次归档复核，结论为：Sprint 4 可以正式判定为完成并归档。

本次归档复核依据如下：

- Sprint 4 backlog 中 `SB-S04-01` 到 `SB-S04-05` 的交付项均已有实现与对照记录。
- 已完成 Companion 与 web 的自动校验，包括本地接口测试、web lint、typecheck、test 和格式检查。
- 已完成浏览器手工复核：`开始配对 -> 进入确认页 -> 确认本机配对 -> 返回首页显示已配对` 路径通过。
- 当前工作区虽仍保留 Sprint 4 收口变更，尚未进入用户自己的提交流程，但功能实现、自动校验和手工联调均已完成，不再把 Sprint 4 视为进行中状态。

按上述复核结果，Sprint 5 及后续阶段应以本文件、当前 Companion Local API 契约和现有本地配对确认页作为新的执行基线。