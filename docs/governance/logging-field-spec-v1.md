# 统一日志字段规范 v1.0

版本状态：基于 Sprint 2（第 3-4 周）统一日志字段目标整理形成。当前版本用于云端、前端、Companion、任务事件和后续可观测链路的统一字段约束。

## 1. 目标

本文档用于统一以下日志字段口径：

- 基础结构化日志字段
- 任务与工作流日志字段
- Companion 本地执行日志字段
- 后续进入 Loki / ELK / OpenTelemetry 时的字段映射基线

## 2. 设计原则

- 同一业务动作必须共享同一 `correlationId`。
- 同一项目上下文必须通过 `projectId` 与 `projectVersionId` 追踪。
- 任何来自 Companion 的执行日志都应带 `companionId`。
- 字段命名固定为 camelCase，不允许不同服务自行变体。

## 3. 字段分层

### 3.1 全局必填字段

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `timestamp` | ISO8601 string | 是 | 日志产生时间 |
| `level` | enum | 是 | `debug` / `info` / `warn` / `error` |
| `service` | string | 是 | 产生日志的服务名，如 `web`、`cloud-api`、`companion` |
| `environment` | enum | 是 | `dev` / `staging` / `prod` |
| `source` | enum | 是 | `web` / `cloud` / `companion` / `workflow` / `external` |
| `message` | string | 是 | 人类可读摘要 |

### 3.2 项目与任务上下文字段

| 字段 | 类型 | 适用场景 | 说明 |
| --- | --- | --- | --- |
| `projectId` | uuid | 项目相关动作 | 项目标识 |
| `projectVersionId` | uuid | 版本相关动作 | 项目版本标识 |
| `correlationId` | uuid | 所有异步任务、工作流动作、跨服务链路 | 统一关联当前动作全链路 |
| `objectType` | string | 对象日志 | 如 `build_job`、`flash_job`、`task_event` |
| `objectId` | string | 对象日志 | 当前对象标识 |
| `eventType` | string | 事件日志 | 如 `task.created`、`task.progress` |

### 3.3 Companion 与设备字段

| 字段 | 类型 | 适用场景 | 说明 |
| --- | --- | --- | --- |
| `companionId` | string | Companion、本地执行、设备发现 | Companion 实例标识 |
| `deviceId` | string | 设备识别、执行日志 | 本机设备标识 |
| `port` | string | 串口与烧录相关动作 | 本地端口名 |
| `toolchain` | string | 构建、烧录、工具链检查 | 如 `platformio`、`micropython` |
| `boardId` | string | 构建、设备识别 | 目标板卡标识 |

### 3.4 可观测关联字段

| 字段 | 类型 | 适用场景 | 说明 |
| --- | --- | --- | --- |
| `traceId` | string | 接入 OpenTelemetry 后 | 分布式追踪标识 |
| `spanId` | string | 接入 OpenTelemetry 后 | 当前 span 标识 |
| `metadata` | object | 扩展信息 | 只允许放附加上下文，不替代标准字段 |

## 4. 最小约束

### 4.1 云端工作流 / 任务日志

以下字段必须同时存在：

- `timestamp`
- `level`
- `service`
- `environment`
- `source`
- `message`
- `projectId`
- `projectVersionId`
- `correlationId`

### 4.2 Companion 执行日志

以下字段必须同时存在：

- `timestamp`
- `level`
- `service`
- `environment`
- `source`
- `message`
- `projectId`
- `projectVersionId`
- `correlationId`
- `companionId`

## 5. 示例

### 5.1 云端任务日志

```json
{
  "timestamp": "2026-05-07T10:00:00Z",
  "level": "info",
  "service": "cloud-api",
  "environment": "dev",
  "source": "cloud",
  "message": "Build job created",
  "projectId": "11111111-1111-1111-1111-111111111111",
  "projectVersionId": "22222222-2222-2222-2222-222222222222",
  "correlationId": "33333333-3333-3333-3333-333333333333",
  "objectType": "build_job",
  "objectId": "build-job-001",
  "eventType": "task.created"
}
```

### 5.2 Companion 执行日志

```json
{
  "timestamp": "2026-05-07T10:01:00Z",
  "level": "info",
  "service": "companion",
  "environment": "dev",
  "source": "companion",
  "message": "Toolchain check completed",
  "projectId": "11111111-1111-1111-1111-111111111111",
  "projectVersionId": "22222222-2222-2222-2222-222222222222",
  "correlationId": "33333333-3333-3333-3333-333333333333",
  "companionId": "companion-dev-macbook",
  "toolchain": "platformio",
  "boardId": "esp32dev"
}
```

## 6. 仓库内落点

当前仓库已在共享契约中预留日志字段 schema：

- [packages/contracts/src/logging.ts](../../packages/contracts/src/logging.ts)

后续前端、云端和 Companion 的日志对象必须围绕该 schema 延展，而不是各自再定义一套名字不同的字段。
