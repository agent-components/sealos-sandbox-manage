import type { ReactNode } from 'react';
import { ConsolePlaceholder } from './ConsolePlaceholder';
import { ConsoleSidebar } from './ConsoleSidebar';
import { ConsoleTopbar, type ConsoleProfileItem } from './ConsoleTopbar';
import type { ConsoleMenuKey } from './nav';
import './console.css';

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
    <div className="console-layout">
      <ConsoleSidebar
        activeKey={activeKey}
        username={displayName || username}
        onNavigate={onNavigate}
      />
      <div className="console-main">
        <div className="console-main-atmosphere" aria-hidden>
          <div className="console-main-grid" />
          <div className="console-main-scan" />
          <div className="console-main-fade" />
        </div>
        <ConsoleTopbar
          activeKey={activeKey}
          username={displayName || username}
          profileItems={profileItems}
          onOpenSystemSettings={onOpenSystemSettings}
          onLogout={onLogout}
        />
        <main className="console-content">
          {children ?? <ConsolePlaceholder activeKey={activeKey} />}
        </main>
      </div>
    </div>
  );
}
