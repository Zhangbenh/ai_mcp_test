# 单片机 AI 开发平台 设备与工具链基线 v1.0

版本状态：基于 Sprint 2（第 3-4 周）设备与工具链准备目标形成的执行基线。当前版本用于板卡采购、主机识别验收、工具链安装验证和后续 staging 真实链路准备。

## 1. 文档目标

本文档用于明确 Sprint 2 需要达成的设备与工具链准备结果，覆盖以下内容：

- 4 类基准板卡的统一基线选择
- 数据线、驱动和串口工具的最小要求
- 当前开发机的实际检测结果
- 复用到后续 Sprint 的验收命令与记录口径

## 2. 工具链路径基线

根据技术方案，当前工具链路径固定为：

- Arduino：PlatformIO Core + Arduino Framework
- ESP32：PlatformIO Core + Arduino Framework for ESP32
- STM32：PlatformIO Core + STM32 Platform
- micro:bit：官方 MicroPython 路径

当前仓库的工具链安装与检查入口如下：

- `pnpm setup:toolchains`
- `pnpm check:host`

## 3. 基准设备矩阵

| 生态 | 基准板卡 | 目标板卡标识 | 线材基线 | 驱动 / 识别要求 | 工具链路径 | 当前状态 |
| --- | --- | --- | --- | --- | --- | --- |
| Arduino | Arduino Uno Rev3 | `uno` | USB Type-A to USB-B | macOS 内置 CDC 串口识别；应出现对应 `/dev/cu.*` 设备 | PlatformIO Core | 已识别 `/dev/cu.usbmodem1101`，按当前执行口径可将 `SB-S02-01` 标记为“已接入” |
| ESP32 | ESP32 DevKitC | `esp32dev` | Micro-USB 数据线 | 建议统一使用 CP210x 方案，需出现可用串口设备 | PlatformIO Core | 基线已定义，当前主机未检测到设备 |
| STM32 | STM32 Nucleo-F401RE | `nucleo_f401re` | Micro-USB 数据线 | 通过 ST-LINK USB 接口被识别，需出现调试或串口设备 | PlatformIO Core | 基线已定义，当前主机未检测到设备 |
| micro:bit | BBC micro:bit 基准板 | `microbit` | Micro-USB 数据线 | 应显示为可移动存储 + 串口设备 | 官方 MicroPython 路径 | 已识别 `MICROBIT` 挂载卷与 `/dev/cu.usbmodem1102`，普通文件写入正常，但 `.hex` 烧录路径卡住 |

## 4. 当前开发机检测结果

检测日期：2026-05-07。

### 4.1 主机工具链状态

| 项目 | 当前结果 | 结论 |
| --- | --- | --- |
| Node.js | `v24.15.0` | 可用 |
| npm | `11.12.1` | 可用 |
| pnpm | `11.0.7` | 可用，当前仓库已切换到 pnpm workspaces |
| Go | `go1.26.2` | 可用 |
| Python | `3.9.6` | 可用 |
| PlatformIO Core | `6.1.19`（仓库 `.venv`） | 已安装，可调用 |
| micro:bit helper | `uflash 2.0.0`（仓库 `.venv`） | 已安装，可调用 |
| 串口工具 | `screen 4.00.03` | 可用 |

### 4.2 当前串口状态

当前机器检测到以下串口设备：

- `/dev/cu.Bluetooth-Incoming-Port`
- `/dev/cu.usbmodem1101`
- `/dev/cu.debug-console`

当前已检测到 Arduino 基准板对应的串口 `/dev/cu.usbmodem1101`。本次 `system_profiler SPUSBDataType` 关键字过滤未直接打印出 Arduino 文本，但按当前执行口径，新增 USB CDC 串口已足以视为 Arduino“已接入”。ESP32、STM32 相关基准设备仍未检测到。

### 4.3 micro:bit 真机测试结果

本次新增真机测试结果如下：

- 主机已识别 micro:bit 挂载卷 `MICROBIT`
- 主机已识别串口 `/dev/cu.usbmodem1102`
- `DETAILS.TXT` 可正常读取，DAPLink 接口固件版本为 `0257`
- `uflash` 可在本地成功生成 `micropython.hex`
- 普通小文件可写入 `MICROBIT` 卷
- 约 2 MB 的普通二进制文件也可正常写入 `MICROBIT` 卷
- 同一份 1.8 MB 固件内容改名为非 `.hex` 文件后可正常写入 `MICROBIT` 卷
- 更换一块全新的 micro:bit 后复跑同一最小烧录步骤，现象完全一致
- 将生成的 `micropython.hex` 以 `.hex` 名义复制到 `MICROBIT` 卷时，既出现过持续卡住、目标文件未落到卷内，也在一次最小复测中直接返回 `cp: /Volumes/MICROBIT/micropython.hex: Device not configured`

### 4.4 当前判断

- `SB-S02-02` 的“工具链版本可记录且可调用”已具备基础条件。
- `SB-S02-01` 已按当前执行口径标记为“已接入”：Arduino 已新增 `/dev/cu.usbmodem1101` 串口，micro:bit 也已完成主机识别；ESP32、STM32 的真实接入仍待后续设备矩阵补齐。
- 当前问题已收敛为 DAPLink 特殊 MSD 写入路径异常，而不是一般 USB 卷读写异常；失败表现既可能是复制挂起，也可能是主机直接返回 `Device not configured`。
- 截至当前检索，公开可下载的 micro:bit / DAPLink 接口固件最高仍是 `v0258`（含 `v0258-beta1/2/3`），未发现专门面向 macOS `26.4.1` 的公开 beta 或补丁。
- 与该类问题最相关的上游修复仍停留在开放状态，包括 ARMmbed/DAPLink `#1092`（处理 out-of-order / non-continuous VFS 扇区）和 microbit-foundation/DAPLink `#22`（通过额外文件抑制 OS 索引写入）。
- ESP32、STM32 的真实设备识别仍依赖后续实物接入；这部分不影响当前执行口径下的 `SB-S02-01`“已接入”状态，但会继续影响后续设备矩阵完整性。

## 5. 最小验收命令

### 5.1 工具链检查

```bash
pnpm setup:toolchains
pnpm check:host
```

### 5.2 设备识别检查

```bash
ls /dev/cu.*
system_profiler SPUSBDataType | grep -E 'Arduino|Espressif|STMicro|BBC micro:bit|USB Serial|CP210|CH340|ST-LINK'
```

## 6. 采购与接入清单

| 类别 | 最小数量 | 验收要求 |
| --- | --- | --- |
| Arduino 基准板卡 | 1 | 可在 macOS 上出现稳定串口设备 |
| ESP32 基准板卡 | 1 | 可在 macOS 上出现稳定串口设备 |
| STM32 基准板卡 | 1 | 可被 ST-LINK 或串口接口识别 |
| micro:bit 基准板卡 | 1 | 可出现可移动存储与串口接口 |
| 数据线 | 每类至少 1 根 | 必须为数据线，不接受仅供电线 |

## 7. 后续动作

1. 继续补齐 ESP32、STM32 基准板接入，并复跑 `pnpm check:host`、`ls /dev/cu.*` 与 USB 识别检查，把结果写回本文件。
2. D-003 暂不通过刷写接口固件推进，继续作为 Sprint 2 未关闭风险保留，先跟踪 ARMmbed/DAPLink `#1083`、`#1092` 与 microbit-foundation/DAPLink `#22`、`#23` 的后续进展。
3. 在 staging 环境接入至少一台真实 Companion 和至少一块真实设备。
4. 在 Sprint 4 前，将设备识别结果映射为 `/local/devices` 的统一 DTO 草案。
