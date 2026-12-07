# `apps/web/src`

```
src/
├── app/        # Provider、Shell、路由
├── api/        # tRPC、错误链路、DTO
├── domains/    # schema / 纯函数 / auth
├── shared/     # lib + 通用 UI
├── layouts/    # 侧栏布局
├── pages/      # 按路由特性平铺（不套 components/）
└── styles/
```

## 命名

| 类型  | 规则              | 示例                          |
| ----- | ----------------- | ----------------------------- |
| 目录  | kebab-case        | `sandbox-detail/`             |
| 组件  | PascalCase.tsx    | `BillingPage.tsx`             |
| hooks | useXxx.ts(x)      | `useSandboxDetail.tsx`        |
| 其它  | kebab-case / 短名 | `error-link.ts`、`helpers.ts` |

## 页面目录

同一特性的文件直接放在特性目录下，**不要再套 `components/`**：

```
pages/billing/
├── BillingPage.tsx
├── BillingSummarySection.tsx
├── format.ts
└── styles.ts
```

只有大块拆分才建子目录（目前仅）：

- `pages/sandboxes/sandbox-detail/`
- `pages/templates/template-form/`

## 分层

`pages` → `layouts` / `shared` / `domains` / `api`  
禁止 `domains` 依赖 `pages`；业务备注不进 DOM。

`@/` → `src/`，直达具体文件。

## 加代码

1. 新页：`pages/<feature>/<Feature>Page.tsx` → 挂 `app/Shell.tsx`
2. 领域逻辑：`domains/<x>/`
3. 通用控件：`shared/ui/`
