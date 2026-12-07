# SealOS 沙箱管理

为 Agent 和开发者准备的云端沙箱控制台。技术栈对齐 [harness-admin](https://github.com/agent-components/harness-admin)：pnpm workspace、Vite + React、tRPC、Prisma 7。

```text
apps/web          Vite 控制台（开发端口 8080）
apps/server       tRPC + OpenAPI（开发端口 3000）
packages/prisma   Prisma schema 与 client（@sealos-sandbox-manage/prisma）
```

控制台走 tRPC。对外沙箱接口在 `/api/openapi`（文档：`/api/openapi.json`）。登录会话写在 `public.users`。

作为 Harness 子应用时需配置 `HARNESS_ORIGIN` 与 `HARNESS_COMPONENT_ID`：

- 嵌入页：iframe 带 `harness_sso` / `theme`，组件向宿主 `POST /api/sso/exchange` 兑票，并校验返回的 `componentId` 与本组件一致
- 宿主主动调 OpenAPI：宿主 `POST {本组件}/api/auth/sso` 换短期会话，再带 `Authorization: Bearer` 调 `/api/openapi/*`
- 公开发现：`GET /api/harness/menus`、`GET /api/harness/tools`

独立运行可不配 `HARNESS_ORIGIN`，仍用账号密码登录。需要本服务自己对外提供 MCP 时，设置 `MCP_ENABLED=true`（默认关闭），端点为 `POST /api/mcp`。工具与 `GET /api/harness/tools` 相同；文件类工具的目标沙箱统一用普通参数 `sandbox_id` 指定（不使用请求头），认证为该用户 `public.users.token` 的 `Authorization: Bearer`。控制台的“接入 MCP”入口同样跟随该开关，嵌入与独立模式都会显示。嵌入 Harness 时由宿主调用工具，同样传参数 `sandbox_id`，并保持 `MCP_ENABLED` 关闭。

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
# 嵌入 Harness 时再配 HARNESS_ORIGIN / HARNESS_COMPONENT_ID；独立运行可不配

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
| 沙箱列表 | 创建、启停、详情、日志、磁盘                         |
| 模板管理 | 镜像与默认规格                                       |
| 调用日志 | OpenAPI 调用记录                                     |
| 用量账单 | 左下角用户菜单                                       |
| 系统设置 | 仅 ADMIN：顶栏齿轮。集群区域凭证与单价、日志保留天数 |

## 对外 OpenAPI

前缀 `/api/openapi`，认证 `Authorization: Bearer <登录 token>`。

常见路径：`/sandboxes`、`/sandboxes/{id}`、`/sandboxes/{id}/stop`、`/resume`、`/commands`、`/billing` 等，见 `GET /api/openapi.json`。

OpenAPI 调用会写入 `public.call_logs`；结果正文可选存到 MinIO。

## 数据库

```bash
pnpm db:generate
pnpm db:push
pnpm db:init      # generate + push
```

业务表在 `public` schema。登录账号是 `public.users`。
