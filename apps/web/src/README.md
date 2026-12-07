# `apps/web/src` 工程结构

前端按「开源控制台常见分层」组织：上层依赖下层，领域层不反向依赖页面。

```
src/
├── main.tsx                 # 入口
├── app/                     # 应用壳：Provider、鉴权门控、模式路由
├── api/                     # 网络层：tRPC client、错误链路、DTO
├── domains/                 # 领域层：schema、纯函数、auth/runtime hooks
├── shared/                  # 共享层：lib + 跨页面 UI（含 console 设计系统）
├── layouts/                 # 布局壳（侧栏、导航）
├── pages/                   # 路由级页面（按业务特性分子目录）
└── styles/                  # 全局样式 / Design Token
```

## 分层约定

| 层         | 职责                                   | 可依赖                                   |
| ---------- | -------------------------------------- | ---------------------------------------- |
| `app/`     | 组装 Provider、Shell、全局浮层         | 任意下层                                 |
| `pages/`   | 页面编排、页面私有组件与 listpage 配置 | `api` / `domains` / `shared` / `layouts` |
| `layouts/` | 控制台框架与导航                       | `shared` / `domains`（轻量）             |
| `shared/`  | 无业务归属的 UI 与工具                 | `domains`（仅类型/纯函数时）             |
| `domains/` | 业务规则、Zod schema、会话             | `api`（仅 auth 等基础设施）              |
| `api/`     | 传输与契约类型                         | `domains`（DTO 引用 schema）             |

禁止：

- `domains/` 引用 `pages/` 或 `layouts/`
- `shared/ui` 引用具体页面路径
- 把页面业务备注直接渲染到 DOM（见仓库 UI 规则）

## 路径别名

统一使用 `@/` → `src/`，例如：

```ts
import { trpc } from "@/api/trpc";
import { cn } from "@/shared/lib/cn";
import type { Sandbox } from "@/domains/sandbox/schema";
import { ConsoleSelect } from "@/shared/ui/console/ConsoleSelect";
```

优先从子路径导入；各层 `index.ts` 仅作公共 API 聚合，避免循环依赖。

## 页面目录习惯

```
pages/<feature>/
├── <Feature>Page.tsx           # 路由入口（Console 或 Embedded）
├── components/                 # 仅本页使用的 UI
├── config/                     # listpage 列 / 筛选 / request（embedded）
└── *.ts                        # 页面私有 model
```

双模式说明：

- `*ConsolePage`：standalone 控制台视觉
- `*ListPage`：Harness embedded（listpage-components）

跨页复用的控件上移到 `shared/ui`，跨页纯逻辑上移到 `domains/`。

## 新增代码指引

1. **新页面**：在 `pages/<feature>/` 增加入口，再挂到 `app/Shell.tsx`。
2. **新 schema / 规则**：放 `domains/<bounded-context>/`。
3. **新 API DTO**：放 `api/types.ts`（或后续按资源拆分）。
4. **新 Console 控件**：放 `shared/ui/console/`，样式 token 走 `control.ts` / CSS variables。
5. **全局 Provider**：放 `app/providers/`。
