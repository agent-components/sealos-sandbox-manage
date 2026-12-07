import { PRODUCT_VERSION } from '@/modules/product';
import { ConsoleBrandMark } from './ConsoleBrandMark';
import { ConsoleNavIcon } from './nav-icons';
import { CONSOLE_NAV, type ConsoleMenuKey } from './nav';

type ConsoleSidebarProps = {
  activeKey: ConsoleMenuKey;
  username: string;
  roleLabel?: string;
  onNavigate: (key: ConsoleMenuKey) => void;
};

function avatarInitials(username: string) {
  const trimmed = username.trim();
  if (!trimmed) return 'U';
  return trimmed.slice(0, 2).toUpperCase();
}

export function ConsoleSidebar({
  activeKey,
  username,
  roleLabel = '内部系统',
  onNavigate,
}: ConsoleSidebarProps) {
  return (
    <aside className="console-sidebar" aria-label="控制台导航">
      <div className="console-sidebar-brand">
        <ConsoleBrandMark />
        <div className="console-sidebar-brand-copy">
          <span className="console-sidebar-kicker">SANDBOX</span>
          <span className="console-sidebar-name">沙箱管理系统</span>
        </div>
      </div>

      <nav className="console-sidebar-nav">
        <div className="console-nav-label">导航</div>
        {CONSOLE_NAV.map((item) => {
          const active = item.key === activeKey;
          return (
            <button
              key={item.key}
              type="button"
              className={`console-nav-item${active ? ' console-nav-item-active' : ''}`}
              aria-current={active ? 'page' : undefined}
              onClick={() => onNavigate(item.key)}
            >
              <ConsoleNavIcon menuKey={item.key} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="console-sidebar-foot">
        <div className="console-sidebar-foot-rule" />
        <div className="console-sidebar-user">
          <span className="console-sidebar-avatar" aria-hidden>
            {avatarInitials(username)}
          </span>
          <div className="console-sidebar-user-meta">
            <span className="console-sidebar-username">{username}</span>
            <span className="console-sidebar-role">{roleLabel}</span>
          </div>
          <span className="console-sidebar-version">{PRODUCT_VERSION}</span>
        </div>
      </div>
    </aside>
  );
}
