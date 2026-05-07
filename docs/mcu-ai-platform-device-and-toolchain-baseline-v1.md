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
| Arduino | Arduino Uno Rev3 | `uno` | USB Type-A to USB-B | macOS 内置 CDC 串口识别；应出现对应 `/dev/cu.*` 设备 | PlatformIO Core | 基线已定义，当前主机未检测到设备 |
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
- `/dev/cu.usbmodem1102`
- `/dev/cu.debug-console`

当前已检测到 micro:bit 挂载卷 `MICROBIT`，但仍未检测到 Arduino、ESP32、STM32 相关基准设备。

### 4.3 micro:bit 真机测试结果

本次新增真机测试结果如下：

- 主机已识别 micro:bit 挂载卷 `MICROBIT`
- 主机已识别串口 `/dev/cu.usbmodem1102`
- `DETAILS.TXT` 可正常读取，DAPLink 接口固件版本为 `0257`
- `uflash` 可在本地成功生成 `micropython.hex`
- 普通小文件可写入 `MICROBIT` 卷
- 约 2 MB 的普通二进制文件也可正常写入 `MICROBIT` 卷
- 同一份 1.8 MB 固件内容改名为非 `.hex` 文件后可正常写入 `MICROBIT` 卷
- 将生成的 `micropython.hex` 以 `.hex` 名义复制到 `MICROBIT` 卷时持续卡住，目标文件未落到卷内

### 4.4 当前判断

- `SB-S02-02` 的“工具链版本可记录且可调用”已具备基础条件。
- `SB-S02-01` 对 micro:bit 的“主机可识别”已满足，但“主机可完成最小烧录”尚未满足。
- 当前问题已收敛为 DAPLink `.hex` 烧录触发路径异常，而不是一般 USB 卷读写异常。
- Arduino、ESP32、STM32 的真实设备识别仍依赖后续实物接入。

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

1. 在实物板卡到位后复跑 `pnpm check:host` 并把结果写回本文件。
2. 对当前 micro:bit 的 DAPLink 固件、板卡模式与 `.hex` 烧录触发路径做进一步排查，再复测最小烧录。
3. 在 staging 环境接入至少一台真实 Companion 和至少一块真实设备。
4. 在 Sprint 4 前，将设备识别结果映射为 `/local/devices` 的统一 DTO 草案。
