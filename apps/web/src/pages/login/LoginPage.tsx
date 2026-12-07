import { PRODUCT_VERSION } from '@/modules/product';
import { LoginForm } from './components/LoginForm';
import './login.css';

type LoginPageProps = {
  error: string;
  pending: boolean;
  succeeded: boolean;
  onLogin: (input: { username: string; password: string }) => Promise<void>;
};

export function LoginPage({ error, pending, succeeded, onLogin }: LoginPageProps) {
  return (
    <div className="login-page">
      <aside className="login-brand-panel" aria-label="产品介绍">
        <div className="login-grid" aria-hidden />
        <div className="login-scan" aria-hidden />
        <LoginArtwork />
        <div className="login-fade" aria-hidden />

        <header className="login-logo">
          <LogoMark />
          <div className="login-logo-copy">
            <span className="login-logo-kicker">SANDBOX</span>
            <span className="login-logo-name">沙箱管理系统</span>
          </div>
        </header>

        <div className="login-brand-main">
          <h1>管理沙箱</h1>
          <p>创建、运行和观察隔离实例，完成后在此回收。</p>
          <ul className="login-status">
            <li>
              <span className="login-status-key">ISOLATION</span>
              <span className="login-status-value">
                <i className="login-status-dot" aria-hidden />
                已启用
              </span>
            </li>
            <li>
              <span className="login-status-key">RUNTIME</span>
              <span className="login-status-value">
                <i className="login-status-dot" aria-hidden />
                就绪
              </span>
            </li>
            <li>
              <span className="login-status-key">POLICY</span>
              <span className="login-status-value login-status-value-mono">CORE / v3.2</span>
            </li>
          </ul>
        </div>

        <p className="login-brand-foot">内部系统</p>
      </aside>

      <div className="login-split" aria-hidden />

      <main className="login-form-panel">
        <div className="login-form-frame">
          <header className="login-console-bar">
            <span className="login-console-label">控制台</span>
            <span className="login-console-version">{PRODUCT_VERSION}</span>
          </header>

          <div className="login-form-main">
            <div className="login-form-heading">
              <h1>登录控制台</h1>
              <p>使用用户名和密码登录，进入沙箱控制台。</p>
            </div>
            <LoginForm error={error} pending={pending} succeeded={succeeded} onSubmit={onLogin} />
          </div>

          <p className="login-form-foot">登录后，会话将在 8 小时后过期。</p>
        </div>
      </main>
    </div>
  );
}

function LogoMark() {
  return (
    <svg className="login-logo-mark" width="28" height="28" viewBox="0 0 28 28" aria-hidden>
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
    <svg className="login-artwork" viewBox="0 0 300 300" aria-hidden>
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
