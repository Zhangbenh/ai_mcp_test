# 变更记录

| 日期 | 范围 | 变更内容 | 影响 |
| --- | --- | --- | --- |
| 2026-05-07 | Sprint 1 / WP-01 | 建立 monorepo 目录骨架，初始化前端、云端、Companion 与共享契约，占位 CI、环境模板和治理文档 | 为 Sprint 2 起的项目主线、Companion 配对与事件骨架提供承载面 |
| 2026-05-07 | Sprint 2 / WP-01 | 补充主机与设备基线脚本、PlatformIO 与 micro:bit 工具链安装入口、设备矩阵、dev/staging 配置模板、统一日志字段规范与 Companion 发布骨架 | 为 Sprint 3-4 的项目主线、设备发现、staging 联调与后续发布流程提供基础承载面 |
| 2026-05-07 | Sprint 2 / WP-01 | 完成 Arduino 基准板接入验证，当前主机新增 `/dev/cu.usbmodem1101`；按当前执行口径将 `SB-S02-01` 标记为“已接入”，同时保留 D-003 作为未关闭风险 | 为 Sprint 2 当前收口与后续 ESP32 / STM32 设备矩阵补齐提供新的执行基线 |
| 2026-05-07 | Sprint 2 / WP-01 | 形成 Sprint 2 阶段总结文档，明确 Sprint 2 可按当前执行口径暂时完成；同时新增 `check-host` 退出码问题留档 | 为 Sprint 3 切换和 Sprint 2 风险持续跟踪提供正式阶段留档 |
| 2026-05-07 | Sprint 3 / WP-02 | 在 cloud 中落地 users、projects、project_versions、task_events 的文件持久化模型与轻量迁移，并提供项目创建、列表、详情 API | 为 Sprint 3 项目主线、Sprint 5 事件投影和后续工作流推进提供最小数据承载位 |
| 2026-05-07 | Sprint 3 / WP-02 | 将 web 首页升级为 Sprint 3 项目工作台，接入项目列表、项目创建和当前项目详情摘要 | 前端已从 Sprint 1 占位页切换到可消费 cloud 项目域的最小 UI 主线 |
| 2026-05-07 | 基础设施 / Workspace | 仓库从 npm workspaces 迁移回 pnpm workspaces，恢复 `pnpm-workspace.yaml` 并切换根脚本、CI、开发文档与 dev compose 命令 | 统一本地与 CI 的包管理行为，避免 npm / pnpm 混用导致的锁文件与脚本漂移 |
