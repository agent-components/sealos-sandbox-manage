import type { ReactNode } from 'react';
import { ConsolePlaceholder } from './ConsolePlaceholder';
import { ConsoleSidebar } from './ConsoleSidebar';
import { ConsoleTopbar, type ConsoleProfileItem } from './ConsoleTopbar';
import type { ConsoleMenuKey } from './nav';

type ConsoleLayoutProps = {
  activeKey: ConsoleMenuKey;
  username: string;
  displayName?: string;
  profileItems?: ConsoleProfileItem[];
  onOpenSystemSettings?: () => void;
  onNavigate: (key: ConsoleMenuKey) => void;
  onLogout: () => void;
  children?: ReactNode;
};

export function ConsoleLayout({
  activeKey,
  username,
  displayName,
  profileItems,
  onOpenSystemSettings,
  onNavigate,
  onLogout,
  children,
}: ConsoleLayoutProps) {
  return (
    <div className="console-layout grid h-full min-h-0 w-full flex-1 grid-cols-[224px_minmax(0,1fr)] bg-console-bg font-console text-console-text scheme-dark [&_button]:font-[inherit]">
      <ConsoleSidebar
        activeKey={activeKey}
        username={displayName || username}
        onNavigate={onNavigate}
      />
      <div className="relative flex min-h-0 min-w-0 flex-col bg-console-bg">
        <div
          className="pointer-events-none absolute inset-[56px_0_0_0] overflow-hidden"
          aria-hidden
        >
          <div className="absolute inset-0 bg-[linear-gradient(rgba(69,214,197,0.055)_1px,transparent_1px),linear-gradient(90deg,rgba(69,214,197,0.055)_1px,transparent_1px)] bg-[size:40px_40px] opacity-85 [mask-image:linear-gradient(180deg,rgba(0,0,0,0.4),transparent_68%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(243,248,250,0.03)_1px,transparent_1px)] bg-[size:100%_16px] opacity-35" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_45%_at_100%_0%,rgba(69,214,197,0.1),transparent_60%),linear-gradient(180deg,rgba(20,34,46,0.28)_0%,transparent_28%)]" />
        </div>
        <ConsoleTopbar
          activeKey={activeKey}
          username={displayName || username}
          profileItems={profileItems}
          onOpenSystemSettings={onOpenSystemSettings}
          onLogout={onLogout}
        />
        <main className="relative z-[1] min-h-0 flex-1 overflow-auto px-7 pt-6 pb-7">
          {children ?? <ConsolePlaceholder activeKey={activeKey} />}
        </main>
      </div>
    </div>
  );
}