# 本地开发说明

## 1. 目标

本文档用于支撑当前阶段的本地开发环境初始化，使新机器可以按统一步骤拉起前端、云端和 Companion，并进入当前 Sprint 7 的项目、事件、AI 运行时、ProjectBrief 与本地运行时主线。

## 2. 前置依赖

| 组件 | 要求版本 | 用途 |
| --- | --- | --- |
| Node.js | 22 LTS 或更高 | 前端、云端、workspace 工具链 |
| pnpm | 11 或更高 | workspace 依赖安装与脚本执行 |
| Go | 1.22 或更高 | Companion 本地运行时 |

macOS 建议安装方式：

- Node.js：使用 nvm、fnm 或官方安装包。
- pnpm：执行 `brew install pnpm`，或通过 Corepack 启用。
- Go：执行 `brew install go`。

## 3. 初始化步骤

1. 在仓库根目录执行 `pnpm install`。
2. 执行 `pnpm setup:toolchains`，安装 PlatformIO Core 与 micro:bit 路径工具。
3. 执行 `pnpm check:host`，查看当前机器的串口、USB 设备和工具链基线。
4. 复制根目录 `.env.example`，或按需复制以下模块模板：
   - `apps/web/.env.example`
   - `apps/cloud/.env.example`
   - `apps/companion/.env.example`
5. 按实际本机环境填写数据库、Redis、对象存储和 Companion 配置。

## 4. 启动命令

### 4.0 一键启动整个系统

```bash
pnpm dev:stack
```

该命令会：

- 自动读取根目录 `.env`
- 按需拉起 cloud、companion、web
- 若某个服务已经在目标地址可用，则直接复用，不重复启动
- 把 PID 与日志写入 `.dev-stack/`

常用辅助命令：

- `pnpm dev:stack:status`
- `pnpm dev:stack:stop`

如果本机 `3000` 已被其他程序占用，而你又没有显式设置 `WEB_PORT`，脚本会自动回退到 `3001` 及后续可用端口。

### 4.1 前端工作台

```bash
pnpm dev:web
```

默认端口：3000。

### 4.2 云端控制平面

```bash
pnpm dev:cloud
```

默认端口：4000。

当前项目主线接口（Sprint 3-7）：

- `GET /projects`
- `POST /projects`
- `GET /projects/:projectId`
- `POST /projects/:projectId/workflow/advance`
- `POST /projects/:projectId/ai/execute`
- `POST /projects/:projectId/brief/generate`
- `PUT /projects/:projectId/brief`
- `GET /projects/:projectId/events/stream`

默认情况下，cloud 会把本地开发数据写入 `apps/cloud/.data/cloud-control-plane.json`。可通过环境变量 `MCU_CLOUD_DATA_DIR` 覆盖该目录。

当前 web 项目详情区已接入 Sprint 5 的最小工作流骨架：当项目停留在 `project_created` 时，可直接点击“推进到需求澄清”；cloud 会写入新的追加式事件，并通过 SSE 通道把该事件推送到前端页面。

当前 Sprint 6 已在此基础上补齐最小 AI runtime 主线：当项目进入 `requirements_clarification` 时，可直接触发需求澄清 AI；cloud 会经由 SkillRegistry、Retrieval、ModelRouter、PromptTemplateRegistry 与 OutputValidationService 的最小链路执行模型调用，并把 `ai.requirements.clarified` 结果事件写回项目流。

当前 Sprint 7 已在此基础上补齐 ProjectBrief 主线：当项目处于 `requirements_clarification` 时，可直接生成结构化 ProjectBrief 草稿；cloud 会写回 `brief.generation.started`、`brief.generation.delta`、`project.brief.generated` 或 `brief.generation.blocked` 事件，web 会在需求澄清页展示澄清问题、术语解释、对话入口占位和 Brief 草稿编辑表单。

若准备继续进入 Sprint 7 的需求澄清与 Brief 生成主线，请在未提交的本地 `.env` 或 `apps/cloud/.env` 中配置以下变量：

- `DEEPSEEK_API_KEY`
- `DEEPSEEK_BASE_URL`，默认值为 `https://api.deepseek.com`
- `DEEPSEEK_MODEL`，当前仓库先约束为 `deepseek-v4-flash` 或 `deepseek-v4-pro`

根据 DeepSeek 官方文档，当前接入方式使用 OpenAI 兼容格式，请求地址为 `https://api.deepseek.com/chat/completions`，鉴权头为 `Authorization: Bearer ${DEEPSEEK_API_KEY}`。真实密钥只应放在未提交的本地环境文件或部署 Secret 中。

### 4.3 本地 Companion

```bash
pnpm dev:companion
```

默认端口：4400。

当前 Companion 已提供 Sprint 4 起步阶段的本地接口：

- `GET /healthz`
- `GET /local/health`
- `GET /local/devices`
- `POST /local/pairing/session`
- `POST /local/pairing/session/confirm`

当前 web 首页会读取 Companion 的健康与设备快照，允许直接点击生成 pairing code，并跳转到独立确认页完成一次性 token 校验；如需覆盖默认地址，可通过环境变量 `NEXT_PUBLIC_COMPANION_BASE_URL` 指向本地 Companion。

若配置 `COMPANION_CLOUD_WS_URL`，Companion 会启动出站 WebSocket client 骨架，并在本地健康接口中回显连接状态、最近一次连接时间和 heartbeat 时间。

## 5. 最小验证命令

```bash
pnpm check:host
pnpm check
```

该命令会执行：

- 主机与设备基线检查
- Node workspace 的 lint、typecheck、test、format 检查
- Companion 的 gofmt 与 go test

## 6. 已知限制

- 当前前端与云端已完成 Sprint 3 的项目创建主线，并在 Sprint 5 增加了最小工作流推进、事件投影和 SSE 订阅；但数据存储仍是面向单机开发的文件持久化实现。
- 当前前端已完成 Sprint 4 的最小配对确认页与一次性 token 校验，但这仍是本地演示级配对流，尚未接入云端身份、用户登录或多设备绑定治理。
- 当前前端与云端已完成 Sprint 7 的 ProjectBrief 生成、风险拦截和草稿编辑，但需求澄清页当前仍只有对话入口占位与手工草稿编辑，多轮对话、`brief_confirmed` 和会话历史回显将在 Sprint 8 补齐。
- 当前需求澄清步骤仍允许重复触发 AI 与 Brief 生成，并会继续追加 `ai.requirements.clarified` 与 Brief 相关事件，尚未加入幂等、覆盖写入或人工确认门控。
- 当前 cloud 的 SSE 通道为进程内事件分发骨架，不提供断线重放、持久订阅位点或跨实例广播能力。
- 当前 RetrievalService 仅注入项目上下文与内部资料占位文本，尚未接入更完整的知识库、检索索引或外部资料源。
- 当前 Companion 的 `/local/devices` 已接入真实主机串口扫描；当前识别以 `/dev/cu.*` 串口路径和启发式板卡分类为主，尚未补齐更细的 USB 厂商/产品信息。
- 当前 Companion 的云端长连接已具备真实的 WebSocket dial 与 heartbeat 发送骨架，但云端 Companion Gateway 仍未在本 Sprint 内落成正式命令通道。
- 当前机器如果未接入 Arduino、ESP32、STM32、micro:bit 基准板卡，`pnpm check:host` 会明确提示“未检测到基准设备”，这不代表工具链安装失败。
