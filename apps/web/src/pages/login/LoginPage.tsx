import { PRODUCT_VERSION } from '@/modules/product';
import { LoginForm } from './components/LoginForm';

type LoginPageProps = {
  error: string;
  pending: boolean;
  succeeded: boolean;
  onLogin: (input: { username: string; password: string }) => Promise<void>;
};

export function LoginPage({ error, pending, succeeded, onLogin }: LoginPageProps) {
  return (
    <div className="login-page grid h-full min-h-0 w-full flex-1 grid-cols-[minmax(0,800fr)_1px_minmax(0,639fr)] bg-console-bg font-console text-console-text scheme-dark max-[960px]:flex max-[960px]:h-auto max-[960px]:min-h-dvh max-[960px]:flex-col max-[960px]:overflow-auto [&_button]:font-[inherit] [&_input]:font-[inherit]">
      <aside
        className="relative flex min-h-0 min-w-0 flex-col overflow-hidden bg-console-bg pt-14 pr-[72px] pb-[62px] pl-[72px] max-[1180px]:px-10 max-[760px]:pt-7 max-[760px]:pb-6 max-[960px]:flex-none max-[960px]:px-6 max-[960px]:pt-7 max-[960px]:pb-2 max-[640px]:px-5 max-[640px]:pt-6 max-[640px]:pb-1"
        aria-label="产品介绍"
      >
        <div
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(62,207,191,0.11)_1px,transparent_1px),linear-gradient(90deg,rgba(62,207,191,0.11)_1px,transparent_1px)] bg-[size:40px_40px]"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(232,240,243,0.04)_1px,transparent_1px)] bg-[size:100%_16px]"
          aria-hidden
        />
        <LoginArtwork />
        <div
          className="pointer-events-none absolute top-0 right-0 left-0 h-[220px] bg-[linear-gradient(180deg,#0d1822_0%,rgba(13,24,34,0)_100%)]"
          aria-hidden
        />

        <header className="relative z-[1] flex items-start gap-3.5">
          <LogoMark />
          <div className="flex min-w-0 flex-col gap-1">
            <span className="font-console-mono text-[11px] leading-[13px] tracking-[1.2px] text-console-accent">
              SANDBOX
            </span>
            <span className="text-[13px] leading-4 font-medium text-console-text">沙箱管理系统</span>
          </div>
        </header>

        <div className="relative z-[1] flex min-h-0 max-w-[460px] flex-1 flex-col justify-center max-[960px]:mt-7 max-[960px]:flex-none max-[960px]:justify-start">
          <h1 className="m-0 text-[44px] leading-[52px] font-semibold tracking-[-0.6px] text-console-text max-[760px]:text-4xl max-[760px]:leading-[44px] max-[960px]:text-[32px] max-[960px]:leading-10 max-[640px]:text-[28px] max-[640px]:leading-9">
            管理沙箱
          </h1>
          <p className="mt-6 mb-0 text-sm leading-[22px] text-console-muted max-[960px]:mt-3">
            创建、运行和观察隔离实例，完成后在此回收。
          </p>
          <ul className="mt-[22px] flex list-none flex-col gap-6 p-0 max-[960px]:hidden">
            <li className="grid min-h-4 grid-cols-[112px_minmax(0,1fr)] items-center">
              <span className="font-console-mono text-[11px] leading-4 text-console-muted">ISOLATION</span>
              <span className="flex items-center gap-4 text-xs leading-4 text-console-text">
                <i className="size-1.5 flex-none rounded-full bg-console-accent" aria-hidden />
                已启用
              </span>
            </li>
            <li className="grid min-h-4 grid-cols-[112px_minmax(0,1fr)] items-center">
              <span className="font-console-mono text-[11px] leading-4 text-console-muted">RUNTIME</span>
              <span className="flex items-center gap-4 text-xs leading-4 text-console-text">
                <i className="size-1.5 flex-none rounded-full bg-console-accent" aria-hidden />
                就绪
              </span>
            </li>
            <li className="grid min-h-4 grid-cols-[112px_minmax(0,1fr)] items-center">
              <span className="font-console-mono text-[11px] leading-4 text-console-muted">POLICY</span>
              <span className="font-console-mono text-[11px] leading-4 text-console-text">CORE / v3.2</span>
            </li>
          </ul>
        </div>

        <p className="relative z-[1] m-0 text-xs leading-4 text-console-muted opacity-85 max-[960px]:hidden">
          内部系统
        </p>
      </aside>

      <div
        className="relative bg-console-line max-[960px]:hidden after:absolute after:top-1/2 after:left-0 after:h-16 after:w-px after:-translate-y-1/2 after:bg-console-accent after:content-['']"
        aria-hidden
      />

      <main className="flex min-h-0 min-w-0 bg-console-panel py-12 pr-20 pb-[53px] pl-20 max-[1180px]:px-10 max-[760px]:pt-7 max-[760px]:pb-6 max-[960px]:flex-1 max-[960px]:px-6 max-[960px]:pt-3 max-[960px]:pb-7 max-[640px]:px-5 max-[640px]:pt-2 max-[640px]:pb-6">
        <div className="flex min-h-0 w-full max-w-[479px] flex-1 flex-col">
          <header className="flex items-center justify-between gap-4">
            <span className="text-[13px] leading-4 font-medium text-console-accent">控制台</span>
            <span className="font-console-mono text-[11px] leading-[13px] text-console-muted">
              {PRODUCT_VERSION}
            </span>
          </header>

          <div className="flex min-h-0 flex-1 flex-col justify-center py-7 max-[760px]:py-4 max-[960px]:justify-start max-[960px]:pt-5 max-[960px]:pb-7">
            <div>
              <h1 className="m-0 text-[28px] leading-[34px] font-semibold tracking-[-0.3px] text-console-text max-[640px]:text-2xl max-[640px]:leading-8">
                登录控制台
              </h1>
              <p className="mt-[15px] mb-0 text-[13px] leading-4 text-console-muted">
                使用用户名和密码登录，进入沙箱控制台。
              </p>
            </div>
            <LoginForm error={error} pending={pending} succeeded={succeeded} onSubmit={onLogin} />
          </div>

          <p className="m-0 text-[11px] leading-4 text-console-muted opacity-85">
            登录后，会话将在 8 小时后过期。
          </p>
        </div>
      </main>
    </div>
  );
}

function LogoMark() {
  return (
    <svg className="mt-1 block flex-none" width="28" height="28" viewBox="0 0 28 28" aria-hidden>
      <path d="M0 10V0H10" fill="none" stroke="#3ECFBF" strokeWidth="1.5" strokeLinecap="square" />
      <path d="M18 0H28V10" fill="none" stroke="#3ECFBF" strokeWidth="1.5" strokeLinecap="square" />
      <path d="M0 18V28H10" fill="none" stroke="#3ECFBF" strokeWidth="1.5" strokeLinecap="square" />
      <path d="M28 18V28H18" fill="none" stroke="#3ECFBF" strokeWidth="1.5" strokeLinecap="square" />
      <rect x="9" y="9" width="10" height="10" fill="#3ECFBF" />
    </svg>
  );
}

function LoginArtwork() {
  return (
    <svg
      className="pointer-events-none absolute right-[72px] bottom-[130px] size-[300px] max-[1180px]:hidden max-[760px]:hidden"
      viewBox="0 0 300 300"
      aria-hidden
    >
      <defs>
        <filter id="login-artwork-glow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="20" />
        </filter>
      </defs>
      <ellipse
        cx="150"
        cy="150"
        rx="120"
        ry="120"
        fill="#3ECFBF"
        opacity="0.07"
        filter="url(#login-artwork-glow)"
      />
      <path d="M0 28V0H28" fill="none" stroke="#3ECFBF" strokeWidth="1.5" strokeLinecap="square" />
      <path d="M272 0H300V28" fill="none" stroke="#3ECFBF" strokeWidth="1.5" strokeLinecap="square" />
      <path d="M0 272V300H28" fill="none" stroke="#3ECFBF" strokeWidth="1.5" strokeLinecap="square" />
      <path d="M300 272V300H272" fill="none" stroke="#3ECFBF" strokeWidth="1.5" strokeLinecap="square" />
      <rect x="16" y="16" width="268" height="268" fill="none" stroke="#3ECFBF" strokeWidth="2" opacity="0.45" />
      <rect x="36" y="36" width="228" height="228" fill="none" stroke="#3ECFBF" strokeWidth="2" opacity="0.35" />
      <rect x="68" y="68" width="164" height="164" fill="#3ECFBF" opacity="0.06" />
      <rect x="68" y="68" width="164" height="164" fill="none" stroke="#3ECFBF" strokeWidth="2" opacity="0.4" />
      <rect x="134" y="134" width="32" height="32" fill="#3ECFBF" opacity="0.2" />
      <rect x="142" y="142" width="16" height="16" fill="#3ECFBF" />
      <text x="24" y="31.4" fill="#3ECFBF" opacity="0.5" fontSize="9" fontFamily="IBM Plex Mono, ui-monospace, monospace">
        0,0
      </text>
      <text x="218" y="271.4" fill="#3ECFBF" opacity="0.5" fontSize="9" fontFamily="IBM Plex Mono, ui-monospace, monospace">
        280,280
      </text>
    </svg>
  );
}