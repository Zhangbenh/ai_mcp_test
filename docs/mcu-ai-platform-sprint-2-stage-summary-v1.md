# 单片机 AI 开发平台 Sprint 2 阶段总结 v1.0

版本状态：基于 Sprint Backlog v1.0 的 Sprint 2（第 3-4 周）执行结果整理形成。当前版本用于阶段复盘、设备与工具链基线留档、暂时收口判断和后续 Sprint 交接。

## 1. 文档目标

本文档用于正式记录 Sprint 2 的阶段交付结果，明确以下内容：

- Sprint 2 目标与实际完成范围
- Sprint 2 backlog 任务的完成情况对照
- 设备、工具链、staging 骨架、日志规范和 Companion 发布骨架的当前落地状态
- 当前风险、未关闭缺陷和“暂时完成”判断边界

## 2. 输入基线

当前总结以下列文档为唯一输入基线：

- Sprint backlog：[docs/mcu-ai-platform-development-plan-solo-backlog-v1.md](mcu-ai-platform-development-plan-solo-backlog-v1.md)
- 单人开发计划：[docs/mcu-ai-platform-development-plan-solo-v1.md](mcu-ai-platform-development-plan-solo-v1.md)
- 技术方案：[docs/mcu-ai-platform-technical-design-v1.md](mcu-ai-platform-technical-design-v1.md)
- 设备与工具链基线：[docs/mcu-ai-platform-device-and-toolchain-baseline-v1.md](mcu-ai-platform-device-and-toolchain-baseline-v1.md)
- 缺陷清单：[docs/governance/defect-log.md](governance/defect-log.md)
- 风险日志：[docs/governance/risk-log.md](governance/risk-log.md)

若后续 Sprint 2 的完成口径需要调整，应先回到 backlog 或计划基线修正，再更新本总结。

## 3. Sprint 目标回顾

Sprint 2 原始目标为：完成设备、工具链和 staging 骨架准备。

本阶段实际完成结果如下：

- 完成 Arduino、ESP32、STM32、micro:bit 四类基准板卡的设备矩阵定义、线材基线和识别要求整理。
- 完成 PlatformIO、micro:bit helper、串口工具等本地工具链安装与版本记录。
- 完成 Arduino 基准板接入验证，当前主机新增 `/dev/cu.usbmodem1101` 串口，并按当前执行口径将 `SB-S02-01` 标记为“已接入”。
- 完成 micro:bit 主机识别与最小真机烧录排查，确认 DAPLink 特殊 MSD 写入路径仍存在未关闭风险 D-003。
- 完成 dev / staging 的基础部署骨架、配置模板与真实设备检查清单。
- 完成统一日志字段、`correlationId`、`projectVersionId` 等追踪规范文档。
- 完成 Companion 安装包、签名、升级流程的目录与说明骨架。

结论：按当前执行口径，Sprint 2 可以判定为暂时完成并阶段性收口，但这不是“严格无遗留完成”。当前仍保留设备矩阵未闭合、micro:bit 烧录路径异常和主机检查脚本退出码问题等未关闭风险。

## 4. 完成情况对照表

| Backlog ID | 计划项 | 实际交付结果 | 状态 | 交付证据 |
| --- | --- | --- | --- | --- |
| SB-S02-01 | 采购并验证 4 类基准板卡、数据线、驱动和串口工具 | 已完成四类设备矩阵定义；Arduino 已新增 `/dev/cu.usbmodem1101` 串口、micro:bit 已完成主机识别；按当前执行口径标记为“已接入”，ESP32 / STM32 实物验证继续作为后续设备矩阵风险保留 | 阶段完成（按当前执行口径） | [docs/mcu-ai-platform-device-and-toolchain-baseline-v1.md](mcu-ai-platform-device-and-toolchain-baseline-v1.md)、[docs/governance/defect-log.md](governance/defect-log.md)、[docs/governance/risk-log.md](governance/risk-log.md) |
| SB-S02-02 | 安装并验证 PlatformIO、micro:bit 路径所需的本地工具链 | 已记录 Node、npm、pnpm、Go、Python、PlatformIO、uflash、screen 版本，工具链可调用；当前 `check-host` 脚本仍有退出码观察项 | 已完成 | [docs/mcu-ai-platform-device-and-toolchain-baseline-v1.md](mcu-ai-platform-device-and-toolchain-baseline-v1.md)、[scripts/install-mcu-toolchains.sh](../scripts/install-mcu-toolchains.sh)、[scripts/check-host-baseline.sh](../scripts/check-host-baseline.sh)、[docs/governance/defect-log.md](governance/defect-log.md) |
| SB-S02-03 | 搭建 dev / staging 的基础部署骨架与配置清单 | 已建立 staging compose、环境模板和真实设备检查清单 | 已完成 | [ops/environments/README.md](../ops/environments/README.md)、[ops/environments/staging/compose.yaml](../ops/environments/staging/compose.yaml)、[ops/environments/staging/stack.env.example](../ops/environments/staging/stack.env.example)、[ops/environments/staging/real-device-checklist.md](../ops/environments/staging/real-device-checklist.md) |
| SB-S02-04 | 定义统一日志字段、correlationId、projectVersionId 等追踪规范 | 已形成统一日志字段规范，定义环境、项目、版本、关联链路等核心字段 | 已完成 | [docs/governance/logging-field-spec-v1.md](governance/logging-field-spec-v1.md) |
| SB-S02-05 | 预留 Companion 安装包、签名与升级流程的目录和说明骨架 | 已建立 Companion 发布目录、安装包说明、签名说明、升级说明和 manifest 模板 | 已完成 | [ops/releases/companion/README.md](../ops/releases/companion/README.md)、[ops/releases/companion/installers/macos/README.md](../ops/releases/companion/installers/macos/README.md)、[ops/releases/companion/signing/README.md](../ops/releases/companion/signing/README.md)、[ops/releases/companion/upgrade/README.md](../ops/releases/companion/upgrade/README.md)、[ops/releases/companion/manifests/companion-release-manifest.template.json](../ops/releases/companion/manifests/companion-release-manifest.template.json) |

## 5. 本阶段主要交付物

### 5.1 设备与工具链基线

- 设备与工具链基线文档：[docs/mcu-ai-platform-device-and-toolchain-baseline-v1.md](mcu-ai-platform-device-and-toolchain-baseline-v1.md)
- 工具链安装脚本：[scripts/install-mcu-toolchains.sh](../scripts/install-mcu-toolchains.sh)
- 主机基线检查脚本：[scripts/check-host-baseline.sh](../scripts/check-host-baseline.sh)

### 5.2 dev / staging 骨架

- 环境说明：[ops/environments/README.md](../ops/environments/README.md)
- staging compose：[ops/environments/staging/compose.yaml](../ops/environments/staging/compose.yaml)
- staging 环境模板：[ops/environments/staging/stack.env.example](../ops/environments/staging/stack.env.example)
- staging 真实设备检查清单：[ops/environments/staging/real-device-checklist.md](../ops/environments/staging/real-device-checklist.md)

### 5.3 日志与治理文档

- 日志字段规范：[docs/governance/logging-field-spec-v1.md](governance/logging-field-spec-v1.md)
- 风险日志：[docs/governance/risk-log.md](governance/risk-log.md)
- 缺陷清单：[docs/governance/defect-log.md](governance/defect-log.md)
- 变更记录：[docs/governance/change-log.md](governance/change-log.md)

### 5.4 Companion 发布骨架

- Companion 发布说明：[ops/releases/companion/README.md](../ops/releases/companion/README.md)
- macOS 安装包说明：[ops/releases/companion/installers/macos/README.md](../ops/releases/companion/installers/macos/README.md)
- 签名说明：[ops/releases/companion/signing/README.md](../ops/releases/companion/signing/README.md)
- 升级说明：[ops/releases/companion/upgrade/README.md](../ops/releases/companion/upgrade/README.md)
- 发布 manifest 模板：[ops/releases/companion/manifests/companion-release-manifest.template.json](../ops/releases/companion/manifests/companion-release-manifest.template.json)

## 6. 验证结果

### 6.1 主机与工具链验证

本阶段已确认以下主机与工具链信息：

- Node.js：`v24.15.0`
- npm：`11.12.1`
- pnpm：`11.0.7`
- Go：`go1.26.2`
- Python：`3.9.6`
- PlatformIO Core：`6.1.19`
- uflash：`2.0.0`
- screen：`4.00.03`

验证方式包括：

- 直接运行主机基线脚本：`bash ./scripts/check-host-baseline.sh`
- 直接运行设备枚举命令：`ls /dev/cu.*`
- 结合串口与 USB / IOKit 输出判断已接入设备状态

当前观察：`scripts/check-host-baseline.sh` 能正确输出主机与工具链版本，但 `screen -v` 在当前 macOS 上返回退出码 1，因此 `pnpm check:host` 目前不适合作为“必须返回 0”的严格自动化门禁。该问题已作为未关闭缺陷保留。

### 6.2 设备识别验证

本阶段确认的设备识别结果如下：

- Arduino：检测到新增串口 `/dev/cu.usbmodem1101`
- micro:bit：检测到挂载卷 `MICROBIT` 与串口 `/dev/cu.usbmodem1102`
- ESP32：当前未检测到真实设备
- STM32：当前未检测到真实设备

其中，micro:bit 的主机识别已完成，但 `.hex` 烧录路径仍未通过，当前保留为 D-003。

### 6.3 非设备交付验证

本阶段已完成以下非设备交付验证：

- staging 目录结构、compose 文件和环境模板已存在
- Companion 发布目录、安装包目录、签名目录、升级目录和 manifest 模板已存在
- 统一日志字段规范已形成独立文档，可供后续服务复用

## 7. 当前阶段边界与未关闭项

以下内容不影响本次“暂时完成”判断，但仍属于 Sprint 2 结束时的未关闭项：

- ESP32、STM32 实物尚未接入，设备矩阵仍未完全闭合
- micro:bit 的 DAPLink 特殊 MSD 写入路径异常仍未关闭，当前保留 D-003
- `pnpm check:host` 当前存在退出码问题，不适合作为严格自动化通过门禁
- PlatformIO 在当前 Python + LibreSSL 组合下仍会输出 `NotOpenSSLWarning`

因此，Sprint 2 的当前结论应理解为“阶段性收口，可进入下一 Sprint”，而不是“所有设备与风险均已完全关闭”。

## 8. 风险与观察

- 当前执行口径将 `SB-S02-01` 视为“已接入”，重点依据是 Arduino 串口已识别、micro:bit 已完成主机识别。这一口径适合当前单人推进节奏，但不等同于完整设备矩阵完成。
- D-003 说明 micro:bit 在当前主机上的 USB 盘烧录路径仍不稳定，后续会影响 Sprint 19 之后的烧录主线，但当前不再阻塞 Sprint 3 启动。
- D-001 与 R-002 说明 ESP32、STM32 的设备接入仍需补齐，否则后续 `/local/devices` 和设备矩阵回归会继续带风险推进。
- 当前主机基线脚本需要后续清理退出码行为，否则会影响设备和工具链检查脚本的自动化稳定性。

## 9. 对 Sprint 3 的交接建议

Sprint 3 建议承接以下工作，不重新打开已按当前口径收口的 Sprint 2 范围：

1. 正式转入项目主线和基础数据模型实现。
2. 将 ESP32、STM32 实物接入作为设备矩阵补齐事项持续跟踪，但不阻塞 Sprint 3 主线启动。
3. 保留 D-003 作为未关闭风险，不在 Sprint 3 主线中再扩大为新的阻塞面。
4. 修正 `check-host` 脚本的退出码行为，为后续设备与构建前健康检查提供稳定入口。

## 10. 阶段结论

按当前执行口径，Sprint 2 可以判定为暂时完成并阶段性收口。

支撑这一结论的前提是：

- `SB-S02-01` 已按当前执行口径记为“已接入”
- `SB-S02-02` 到 `SB-S02-05` 已有明确交付物并完成留档
- 当前未关闭问题已被显式记录到风险与缺陷清单，而不是被忽略

因此，项目当前可以从 Sprint 2 转入 Sprint 3，但必须带着以下事实继续推进：设备矩阵尚未完全闭合，micro:bit 烧录问题仍未关闭，主机检查脚本也还需要后续修正。