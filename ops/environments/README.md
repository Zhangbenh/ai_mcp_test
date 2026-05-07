# 环境骨架说明

本目录用于承载 dev / staging 的最小部署骨架与配置模板。

## 当前结构

- `dev/compose.yaml`：本地联调用的基础编排骨架
- `dev/stack.env.example`：dev 环境变量模板
- `staging/compose.yaml`：staging 骨架模板
- `staging/stack.env.example`：staging 环境变量模板
- `staging/real-device-checklist.md`：staging 真实 Companion / 真实设备接入清单

## 当前边界

- Sprint 2 只提供配置模板和目录承载面，不代表已经完成正式部署。
- staging 约束保持与技术方案一致：必须包含真实 Companion 与至少一块真实设备。
- 真实对象存储、Redis、数据库和域名证书仍使用占位值，后续 Sprint 再替换为正式配置。
