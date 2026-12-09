import { PRODUCT_NAME, PRODUCT_VERSION } from "@/domains/product";
import { LoginForm } from "./LoginForm";

type LoginPageProps = {
  error: string;
  pending: boolean;
  succeeded: boolean;
  onLogin: (input: { username: string; password: string }) => Promise<void>;
};

export function LoginPage({
  error,
  pending,
  succeeded,
  onLogin,
}: LoginPageProps) {
  return (
    <div
      className={[
        "login-page relative flex h-full min-h-0 w-full flex-1 items-center justify-center overflow-auto px-6 py-10",
        "bg-console-bg text-console-text",
        "font-apple antialiased",
        "[&_button]:font-[inherit] [&_input]:font-[inherit]",
      ].join(" ")}
    >
      <div className="grid w-full max-w-[920px] overflow-hidden rounded-console-lg border border-console-line bg-console-panel shadow-console-card md:grid-cols-[1.05fr_1fr]">
        <aside className="hidden min-h-[560px] flex-col justify-between bg-console-rail p-9 text-console-rail-text md:flex">
          <div className="flex items-center gap-2.5">
            <BrandMark className="text-console-rail-text" size={26} />
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-[14px] leading-5 font-semibold">
                {PRODUCT_NAME}
              </span>
              <span className="text-[11px] leading-4 text-console-rail-muted tabular-nums">
                {PRODUCT_VERSION}
              </span>
            </span>
          </div>

          <div className="flex flex-col gap-5">
            <h1 className="m-0 text-[28px] leading-9 font-semibold tracking-[-0.03em]">
              为 Agent 准备的
              <br />
              云端沙箱控制台
            </h1>
            <p className="m-0 max-w-[300px] text-[13px] leading-6 text-console-rail-muted">
              创建、启停和排查沙箱，管理镜像模板与访问令牌，并通过 OpenAPI 或 MCP
              接入你的应用。
            </p>
            <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-[13px] leading-5 text-console-rail-muted">
              {["创建、启停与排查沙箱", "镜像模板与默认规格", "OpenAPI / MCP 接入"].map(
                (item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <span
                      className="inline-flex shrink-0 text-console-rail-text/70"
                      aria-hidden
                    >
                      <svg viewBox="0 0 12 12" className="size-3" fill="none">
                        <path
                          d="M2.5 6.2 4.8 8.5 9.5 3.5"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                    {item}
                  </li>
                ),
              )}
            </ul>
          </div>

          <p className="m-0 text-[11px] leading-4 text-console-rail-muted/70">
            SealOS Sandbox Manage
          </p>
        </aside>

        <main className="flex min-h-[520px] flex-col justify-center px-8 py-10 sm:px-10">
          <header className="mb-7 flex flex-col md:hidden">
            <div className="flex items-center gap-2.5">
              <BrandMark className="text-console-text" size={28} />
              <span className="text-[14px] font-semibold">{PRODUCT_NAME}</span>
            </div>
          </header>

          <div className="mb-7 flex flex-col gap-1">
            <h2 className="m-0 text-[24px] leading-8 font-semibold tracking-[-0.02em] text-console-text">
              登录控制台
            </h2>
            <p className="m-0 text-[13px] leading-5 text-console-muted">
              使用管理员或成员账号继续。
            </p>
          </div>

          <LoginForm
            error={error}
            pending={pending}
            succeeded={succeeded}
            onSubmit={onLogin}
          />

          <footer className="mt-8 text-[11px] leading-4 text-console-muted tabular-nums md:hidden">
            {PRODUCT_VERSION}
          </footer>
        </main>
      </div>
    </div>
  );
}

function BrandMark({
  className,
  size = 44,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      className={className ?? "block text-console-text"}
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden
    >
      <path
        d="M4 10V4h6M18 4h6v6M4 18v6h6M24 18v6h-6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="10"
        y="10"
        width="8"
        height="8"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
}
