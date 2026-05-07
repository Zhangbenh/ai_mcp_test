# Staging 真实链路接入清单

根据技术方案，staging 环境必须接入至少一台真实 Companion 和至少一块真实设备。

## 最小检查项

- 已部署 staging 数据库、Redis、对象存储
- 已部署 cloud 与 web 的 staging 版本
- 已注册至少一台真实 Companion
- 已接入至少一块真实基准板卡
- Companion 与 cloud 的最低版本兼容校验已启用
- 至少完成一次 build / flash / serial 主路径联调

## 当前状态

- Sprint 2：仅建立清单和配置模板，尚未接入真实 Companion 与真实设备
