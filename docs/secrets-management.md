# Secrets 与环境变量说明

## 1. 目标

本文档定义 Sprint 1 阶段的环境变量边界、存放方式和处理要求，避免后续把真实密钥直接写入仓库。

## 2. 基本规则

- `.env.example` 只保留占位值，不写入真实凭证。
- 本地开发使用未提交的 `.env.local` 或模块级 `.env` 文件。
- CI / GitHub Actions 使用仓库级 Secrets 或环境级 Secrets 注入。
- 真实数据库、对象存储、模型密钥和签名证书禁止进入 Git 历史。

## 3. 当前变量清单

| 变量名 | 所属模块 | 用途 | 是否敏感 | 建议来源 |
| --- | --- | --- | --- | --- |
| `NEXT_PUBLIC_CLOUD_API_BASE_URL` | 前端 | 访问云端 API | 否 | 本地 `.env` |
| `NEXT_PUBLIC_COMPANION_BASE_URL` | 前端 | 访问本地 Companion | 否 | 本地 `.env` |
| `DATABASE_URL` | 云端 | PostgreSQL 连接串 | 是 | 本地 `.env` / CI Secrets |
| `REDIS_URL` | 云端 | Redis 连接串 | 是 | 本地 `.env` / CI Secrets |
| `S3_ENDPOINT` | 云端 | 对象存储地址 | 视部署而定 | 本地 `.env` / CI Secrets |
| `S3_BUCKET` | 云端 | 对象存储桶名 | 否 | 本地 `.env` / CI Secrets |
| `DEEPSEEK_API_KEY` | 云端 | Sprint 6 AI runtime 调用 DeepSeek Chat API 的鉴权密钥 | 是 | 本地 `.env` / CI Secrets |
| `DEEPSEEK_BASE_URL` | 云端 | DeepSeek API 基础地址 | 否 | 本地 `.env` / CI Secrets |
| `DEEPSEEK_MODEL` | 云端 | DeepSeek 默认模型选择 | 否 | 本地 `.env` / CI Secrets |
| `COMPANION_CLOUD_WS_URL` | Companion | Companion 到云端 WS 地址 | 否 | 本地 `.env` |
| `COMPANION_INSTANCE_ID` | Companion | 本机实例标识 | 否 | 本地 `.env` |

## 4. 后续预留 Secrets

以下内容将在后续 Sprint 接入，但从 Sprint 1 起禁止硬编码：

- 第三方 MCP / 检索服务密钥
- Sentry DSN
- Companion 安装包签名证书
- 发布渠道凭证

当前 Sprint 6 的 LLM 提供商密钥具体指 `DEEPSEEK_API_KEY`。该值不得写入 `.env.example`、文档正文、测试样例或任何 Git 历史；只允许放在未提交的本地环境文件、部署 Secret 或 CI Secret 中。

## 5. 新增变量流程

1. 先补充 `.env.example`。
2. 再更新本说明文档。
3. 最后在 CI 或部署环境中注入真实值。
