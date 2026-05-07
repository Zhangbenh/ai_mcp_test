# 本地开发说明

## 1. 目标

本文档用于支撑当前阶段的本地开发环境初始化，使新机器可以按统一步骤拉起前端、云端和 Companion，并进入 Sprint 3 的项目主线。

## 2. 前置依赖

| 组件 | 要求版本 | 用途 |
| --- | --- | --- |
| Node.js | 22 LTS 或更高 | 前端、云端、workspace 工具链 |
| pnpm | 11 或更高 | workspace 依赖安装与脚本执行 |
| Go | 1.22 或更高 | Companion 占位工程 |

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

Sprint 3 新增接口：

- `GET /projects`
- `POST /projects`
- `GET /projects/:projectId`

默认情况下，cloud 会把本地开发数据写入 `apps/cloud/.data/cloud-control-plane.json`。可通过环境变量 `MCU_CLOUD_DATA_DIR` 覆盖该目录。

### 4.3 本地 Companion

```bash
pnpm dev:companion
```

默认端口：4400。

当前 Sprint 1 Companion 只提供占位接口：

- `GET /healthz`
- `GET /local/health`
- `GET /local/devices`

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

- 当前云端和前端仍是 Sprint 1 占位工程，只验证仓库承载面，不包含业务闭环。
- 当前前端与云端已完成 Sprint 3 的项目创建、项目列表、项目详情和基础事件流闭环，但数据存储仍是面向单机开发的文件持久化实现。
- 当前 Companion 的 `/local/devices` 返回空设备列表，仅为 Sprint 4 的真实设备发现预留接口形状。
- 当前机器如果未接入 Arduino、ESP32、STM32、micro:bit 基准板卡，`pnpm check:host` 会明确提示“未检测到基准设备”，这不代表工具链安装失败。
