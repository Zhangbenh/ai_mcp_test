# 缺陷清单

| ID | 日期 | 级别 | 问题描述 | 影响范围 | 当前状态 | 后续动作 |
| --- | --- | --- | --- | --- | --- | --- |
| D-001 | 2026-05-07 | M | 当前开发机已接入 Arduino 基准板并新增 `/dev/cu.usbmodem1101` 串口，但 ESP32、STM32 基准板卡仍未完成真实接入与识别验收 | Sprint 2 设备准备、Sprint 4 `/local/devices` 真机验证 | 打开 | 继续接入 ESP32、STM32 板卡并重跑 `pnpm check:host`，把结果回写设备基线文档；`SB-S02-01` 已按当前执行口径标记为“已接入” |
| D-002 | 2026-05-07 | L | PlatformIO 在当前 macOS Python 3.9 + LibreSSL 组合下输出 `NotOpenSSLWarning`，不影响当前安装和版本检查，但会污染日志输出 | Sprint 2 工具链检查、后续 PlatformIO 网络访问 | 打开 | 后续评估将仓库 Python 升级到基于 OpenSSL 的更新版本，或在脚本层过滤非阻断警告 |
| D-003 | 2026-05-07 | M | micro:bit 已被主机识别为 `MICROBIT` 挂载卷和 `/dev/cu.usbmodem1102` 串口，普通小文件、2 MB 普通二进制文件以及改名为非 `.hex` 的固件文件都可正常写入，但进入 DAPLink 特殊处理路径后会失败：以 `.hex` 名义复制固件时先前持续卡住，随后用 `uflash` 生成的最小 `micropython.hex` 复测时又直接返回 `cp: Device not configured`；更换一块全新板子后现象仍可复现 | Sprint 2 micro:bit 最小烧录验收、后续设备烧录主线 | 打开 | 暂不执行接口固件升级；D-003 继续作为 Sprint 2 未关闭风险保留，同时跟踪 ARMmbed/DAPLink `#1083` / `#1092` 与 microbit-foundation/DAPLink `#22` / `#23` 的后续进展 |
| D-004 | 2026-05-07 | L | `scripts/check-host-baseline.sh` 在当前 macOS 上能够输出主机与工具链信息，但执行 `screen -v` 后返回退出码 1，导致 `pnpm check:host` 不能作为严格返回 0 的自动化门禁 | Sprint 2 主机基线检查、后续设备健康检查与构建前检查 | 打开 | 后续调整脚本中的 `screen` 检查方式，例如只保留版本输出并忽略该命令退出码，或改为更稳定的可用性检查 |
