# Companion 发布骨架

本目录用于承载 Companion 的安装包、签名、升级和版本发布元数据。

## 当前结构

- `installers/macos/`：macOS 安装包输出位置
- `installers/windows/`：Windows 安装包输出位置
- `signing/`：签名证书、摘要与签名流程说明骨架
- `upgrade/`：升级包、回滚与版本兼容说明骨架
- `manifests/`：发布元数据模板与版本清单

## 发布约束基线

- 安装包必须签名。
- 升级过程必须保留回滚能力。
- 版本发布必须能被云端最小兼容版本校验消费。

当前 Sprint 2 仅建立目录和模板，不包含正式签名材料。
