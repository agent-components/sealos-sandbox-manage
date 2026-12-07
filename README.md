# SealOS 沙箱管理

为 Agent 和开发者准备的云端沙箱控制台。技术栈对齐 [harness-admin](https://github.com/agent-components/harness-admin)：pnpm workspace、Vite + React、tRPC、Prisma 7。

```text
apps/web          Vite 控制台（开发端口 8080）
apps/server       tRPC + OpenAPI（开发端口 3000）
packages/prisma   Prisma schema 与 client（@sealos-sandbox-manage/prisma）
```

控制台走 tRPC，独立登录（账号密码）。对外沙箱接口在 `/api/openapi`（文档：`/api/openapi.json`）。公开全文文档：`GET /api/docs`（Markdown，无需鉴权，便于 AI 阅读）。登录会话写在 `public.users`。

可选对接 Harness（服务端能力，控制台不再作为 iframe 子应用）：

- 宿主主动调 OpenAPI：`POST {本组件}/api/auth/sso` 换短期会话，再带 `Authorization: Bearer` 调 `/api/openapi/*`
- 公开发现：`GET /api/harness/menus`、`GET /api/harness/tools`
- 配置项：`HARNESS_ORIGIN`、`HARNESS_COMPONENT_ID`（仅服务端校验需要时配置）

MCP 端点为 `POST /api/mcp`，随服务启动。工具与 `GET /api/harness/tools` 相同；文件类工具目标沙箱用参数 `sandbox_id`，认证为登录 token 或令牌页访问令牌的 `Authorization: Bearer`。请求头带 `x-sandbox-id` 时进入沙箱内形态：仅文件与命令工具，且 tools 定义中不含 `sandbox_id`。

## 环境要求

- Node.js 22.17+（或 24.22+）
- pnpm 10
- PostgreSQL（库名按 `DATABASE_URL`）

## 快速开始

在仓库根目录用 `bash entrypoint.sh` 启动；或进入本目录：

```bash
cd sealos-sandbox-manage
cp apps/server/.env.example apps/server/.env
cp packages/prisma/.env.example packages/prisma/.env
# 两个文件填同一个 DATABASE_URL；服务端还可填 MinIO（调用日志结果）

pnpm install
pnpm db:init      # 建表并写入初始管理员 admin / admin123
pnpm dev:server   # http://localhost:3000
pnpm dev:web      # http://localhost:8080
```

仅补管理员：`pnpm db:seed-admin`（脚本：`packages/prisma/sql/init-admin.sql`）。

生产：

```bash
cd sealos-sandbox-manage
pnpm build:dist
node dist/server/main.js
# 或在仓库根目录：bash entrypoint.sh production
```

## 控制台

| 菜单     | 作用                                                 |
| -------- | ---------------------------------------------------- |
| 总览     | 统计、模板快捷入口、最近调用                         |
| 沙箱     | 创建、启停、详情、桌面 / IDE、磁盘                   |
| 模板     | 镜像与默认规格                                       |
| 令牌     | 按接口授权的访问令牌，用于 OpenAPI 与 MCP            |
| 用量账单 | 左下角用户菜单                                       |
| 系统设置 | 仅 ADMIN：顶栏齿轮。集群区域凭证与单价、日志保留天数 |

## 对外 OpenAPI

前缀 `/api/openapi`，认证 `Authorization: Bearer <登录 token 或令牌页访问令牌>`。

常见路径：`/sandboxes`、`/sandboxes/{id}`、`/sandboxes/{id}/stop`、`/resume`、`/commands`、`/billing` 等，见 `GET /api/openapi.json`。

OpenAPI 调用会写入 `public.call_logs`；结果正文可选存到 MinIO。

## 数据库

```bash
pnpm db:generate
pnpm db:push
pnpm db:init      # generate + push
```

业务表在 `public` schema。登录账号是 `public.users`。
