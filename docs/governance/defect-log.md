# 缺陷清单

| ID | 日期 | 级别 | 问题描述 | 影响范围 | 当前状态 | 后续动作 |
| --- | --- | --- | --- | --- | --- | --- |
| D-001 | 2026-05-07 | M | 当前开发机尚未接入 Arduino、ESP32、STM32 基准板卡，无法完成这三类设备的真实识别验收 | Sprint 2 设备准备、Sprint 4 `/local/devices` 真机验证 | 打开 | 板卡接入后重跑 `pnpm check:host`，并把结果回写设备基线文档 |
| D-002 | 2026-05-07 | L | PlatformIO 在当前 macOS Python 3.9 + LibreSSL 组合下输出 `NotOpenSSLWarning`，不影响当前安装和版本检查，但会污染日志输出 | Sprint 2 工具链检查、后续 PlatformIO 网络访问 | 打开 | 后续评估将仓库 Python 升级到基于 OpenSSL 的更新版本，或在脚本层过滤非阻断警告 |
| D-003 | 2026-05-07 | M | micro:bit 已被主机识别为 `MICROBIT` 挂载卷和 `/dev/cu.usbmodem1102` 串口，普通小文件、2 MB 普通二进制文件以及改名为非 `.hex` 的固件文件都可正常写入，但把同一份固件以 `.hex` 名义复制到挂载卷时持续卡住，目标文件未成功写入 | Sprint 2 micro:bit 最小烧录验收、后续设备烧录主线 | 打开 | 优先检查 DAPLink 固件与板卡模式，必要时更新接口固件并在重新插拔后重试 `.hex` 最小烧录 |
