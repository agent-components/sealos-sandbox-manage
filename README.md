# SealOS 沙箱管理

为 Agent 和开发者准备的云端沙箱控制台。技术栈对齐 [harness-admin](https://github.com/agent-components/harness-admin)：pnpm workspace、Vite + React、tRPC、Prisma 7。

```text
apps/web          Vite 控制台（开发端口 8080）
apps/server       tRPC + OpenAPI（开发端口 3000）
packages/prisma   Prisma schema 与 client（@sealos-sandbox-manage/prisma）
```

控制台走 tRPC，独立登录（账号密码）。对外沙箱接口在 `/api/openapi`（文档：`/api/openapi.json`）。模型入口：`GET /api/llm.txt`（纯文本，无需鉴权），指向 `/api/openapi.json` 与 `/api/mcp.json`。登录会话写在 `public.users`。

MCP 端点为 `POST /api/mcp`，随服务启动。文件类工具目标沙箱用参数 `sandbox_id`，认证为令牌页访问令牌的 `Authorization: Bearer`。请求头带 `x-sandbox-id` 时进入沙箱内形态：仅文件与命令工具，且 tools 定义中不含 `sandbox_id`。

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
# 两个文件填同一个 DATABASE_URL
# 服务端 .env 里的 ADMIN_ACCOUNT / ADMIN_PASSWORD 用于首次创建管理员
# MinIO 可选；未配齐时调用日志只保留元数据

pnpm install
pnpm db:init      # 建表
pnpm dev:server   # http://localhost:3000；按 ADMIN_ACCOUNT / ADMIN_PASSWORD 创建管理员
pnpm dev:web      # http://localhost:8080
```

服务启动时创建管理员。账号已存在则不修改密码；两个变量都未设置则跳过。

生产镜像在容器内安装依赖。先组装产物与 lockfile：

```bash
pnpm build:dist
```

`dist/` 含编译结果和 `pnpm-lock.yaml`，不含 `node_modules`。镜像构建时执行 `pnpm install --prod --frozen-lockfile`。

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

前缀 `/api/openapi`，认证 `Authorization: Bearer <令牌页访问令牌>`。

常见路径：`/sandboxes`、`/sandboxes/{id}`、`/sandboxes/{id}/stop`、`/resume`、`/commands`、`/billing` 等，见 `GET /api/openapi.json`。

OpenAPI 调用会写入 `public.call_logs`；结果正文可选存到 MinIO。

## OAuth 授权

服务自身作为 OAuth 2.0 授权方，issuer 为 `PUBLIC_BASE_URL`，不绑定任何外部平台。桌面端/CLI 使用 Authorization Code + PKCE 接入，不需要手工复制令牌。

端点：

- `POST /api/oauth/consent`：控制台登录态下同意/拒绝授权，返回回调地址
- `POST /oauth/token`：授权码换取令牌、刷新令牌（轮换）
- `POST /oauth/revoke`：撤销令牌
- `GET /oauth/userinfo`：查询授权账号
- `GET /oauth/scopes`：授权范围分组（供授权页展示）
- `GET /.well-known/oauth-authorization-server`：元数据

客户端由管理员在控制台「系统设置 → 应用」中注册、启停和删除，不再通过环境变量初始化。访问令牌前缀 `sbo_`，刷新令牌前缀 `sbr_`，只存哈希。控制台「令牌」页的 PAT 在迁移期继续可用。

## 数据库

```bash
pnpm db:generate
pnpm db:push
pnpm db:init      # generate + push
```

业务表在 `public` schema。登录账号是 `public.users`。
