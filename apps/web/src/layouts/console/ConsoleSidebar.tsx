import { PRODUCT_VERSION } from '@/modules/product';
import { cn } from '@/lib/cn';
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
    <aside
      className="relative z-[2] flex min-h-0 min-w-0 flex-col border-r border-console-line bg-console-bg"
      aria-label="控制台导航"
    >
      <div className="mx-3.5 flex shrink-0 items-center gap-3 border-b border-console-line px-1.5 pt-[22px] pb-5">
        <ConsoleBrandMark />
        <div className="flex min-w-0 flex-col gap-[3px]">
          <span className="font-console-mono text-[10px] leading-none tracking-[1.2px] text-console-accent">
            SANDBOX
          </span>
          <span className="text-xs leading-[1.2] font-medium text-console-text">沙箱管理系统</span>
        </div>
      </div>

      <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-auto px-3.5 pt-[18px] pb-3">
        <div className="mb-2.5 ml-0.5 font-console-mono text-[10px] tracking-[0.5px] text-console-muted">
          导航
        </div>
        {CONSOLE_NAV.map((item) => {
          const active = item.key === activeKey;
          return (
            <button
              key={item.key}
              type="button"
              className={cn(
                'relative flex h-9 w-full cursor-pointer items-center gap-3 rounded-[2px] border border-transparent bg-transparent px-3 text-left text-[13px] leading-none text-console-muted transition-[color,background-color,border-color] duration-150 ease-out',
                'hover:border-[rgba(49,77,94,0.85)] hover:bg-[rgba(21,37,49,0.9)] hover:text-console-text',
                active &&
                  'border-console-line bg-console-panel font-medium text-console-text before:absolute before:top-2 before:-left-px before:h-5 before:w-0.5 before:bg-console-accent before:shadow-[0_0_10px_rgba(69,214,197,0.4)] before:content-[""]',
              )}
              aria-current={active ? 'page' : undefined}
              onClick={() => onNavigate(item.key)}
            >
              <ConsoleNavIcon menuKey={item.key} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="shrink-0 px-3.5 pb-[18px]">
        <div className="mx-1.5 mb-3 h-px w-[calc(100%-12px)] bg-console-line" />
        <div className="flex min-w-0 items-center gap-2.5 rounded-[2px] border border-transparent px-1.5 py-2">
          <span
            className="inline-flex size-[22px] shrink-0 items-center justify-center rounded-[2px] border border-[rgba(69,214,197,0.35)] bg-console-avatar font-console-mono text-[9px] leading-none text-console-accent"
            aria-hidden
          >
            {avatarInitials(username)}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="truncate font-console-mono text-xs leading-[1.2] text-console-text">
              {username}
            </span>
            <span className="text-[10px] leading-[1.2] text-console-muted">{roleLabel}</span>
          </div>
          <span className="shrink-0 font-console-mono text-[10px] text-console-muted">
            {PRODUCT_VERSION}
          </span>
        </div>
      </div>
    </aside>
  );
}