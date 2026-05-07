# 变更记录

| 日期 | 范围 | 变更内容 | 影响 |
| --- | --- | --- | --- |
| 2026-05-07 | Sprint 1 / WP-01 | 建立 monorepo 目录骨架，初始化前端、云端、Companion 与共享契约，占位 CI、环境模板和治理文档 | 为 Sprint 2 起的项目主线、Companion 配对与事件骨架提供承载面 |
| 2026-05-07 | Sprint 2 / WP-01 | 补充主机与设备基线脚本、PlatformIO 与 micro:bit 工具链安装入口、设备矩阵、dev/staging 配置模板、统一日志字段规范与 Companion 发布骨架 | 为 Sprint 3-4 的项目主线、设备发现、staging 联调与后续发布流程提供基础承载面 |
| 2026-05-07 | 基础设施 / Workspace | 仓库从 npm workspaces 迁移到 pnpm workspaces，新增 `pnpm-workspace.yaml`、`pnpm-lock.yaml` 并切换 CI 与开发命令 | 统一本地与 CI 的包管理行为，避免 npm / pnpm 混用导致的锁文件和脚本漂移 |
