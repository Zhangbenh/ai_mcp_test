# MCU AI Platform

Sprint 1 交付的是一套可运行的仓库基础骨架，围绕以下固定技术基线展开：

- 前端工作台：Next.js 15 + React 19 + TypeScript 5
- 云端控制平面：NestJS 11 + Node.js 22 LTS
- 本地 Companion：Go 1.22+
- 共享契约：TypeScript package，用于后续 DTO、Schema 与事件模型统一

## 目录结构

```text
apps/
  web/           Next.js 前端工作台
  cloud/         NestJS 云端控制平面占位工程
  companion/     Go Companion 本地执行占位工程
packages/
  contracts/     共享契约与 schema 基础包
docs/            架构、技术方案、开发计划与治理文档
ops/
  releases/      发布与交付骨架
scripts/         根级启动、构建与检查脚本
```

## 快速开始

1. 安装 Node.js 22+。
2. 安装 pnpm 11+。macOS 可执行 `brew install pnpm`。
3. 安装 Go 1.22+。macOS 可执行 `brew install go`。
4. 在仓库根目录执行 `pnpm install`。
5. 执行 `pnpm setup:toolchains` 安装仓库级 PlatformIO Core 与 micro:bit 工具。
6. 执行 `pnpm check:host` 查看本机工具链、串口与目标设备基线。
7. 复制 `.env.example` 到所需的 `.env` 文件，或按 [docs/local-development.md](docs/local-development.md) 的说明分模块配置。
8. 启动占位工程：

- `pnpm dev:web`
- `pnpm dev:cloud`
- `pnpm dev:companion`

## 质量门禁

- `pnpm check:node`：校验前端、云端、共享契约的 lint、typecheck、test 和 Prettier。
- `pnpm check:companion`：校验 Companion 的 gofmt 与 go test。
- `pnpm check`：执行全部 Sprint 1 最小门禁。

## 关键文档

- [docs/mcu-ai-platform-device-and-toolchain-baseline-v1.md](docs/mcu-ai-platform-device-and-toolchain-baseline-v1.md)
- [docs/governance/logging-field-spec-v1.md](docs/governance/logging-field-spec-v1.md)
- [docs/mcu-ai-platform-sprint-1-stage-summary-v1.md](docs/mcu-ai-platform-sprint-1-stage-summary-v1.md)
- [docs/local-development.md](docs/local-development.md)
- [docs/secrets-management.md](docs/secrets-management.md)
- [docs/governance/risk-log.md](docs/governance/risk-log.md)
- [docs/governance/change-log.md](docs/governance/change-log.md)
- [docs/governance/defect-log.md](docs/governance/defect-log.md)
- [docs/adr/ADR-000-template.md](docs/adr/ADR-000-template.md)

## Sprint 2 入口

- `pnpm setup:toolchains`：安装仓库级 PlatformIO Core 与 micro:bit 路径工具。
- `pnpm check:host`：输出本机 Node、Go、Python、PlatformIO、串口与目标设备检测结果。
- `pnpm open:webusb`：在系统 Chrome / Edge 中打开官方 micro:bit Python Editor，使用原生 WebUSB 设备选择器完成烧录。
- [ops/environments/README.md](ops/environments/README.md)：查看 dev / staging 环境骨架。
- [ops/releases/companion/README.md](ops/releases/companion/README.md)：查看 Companion 安装、签名、升级骨架。
