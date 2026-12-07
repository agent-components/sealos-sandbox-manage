import type { ReactNode } from "react";
import { ConsolePlaceholder } from "./ConsolePlaceholder";
import { ConsoleSidebar, type ConsoleProfileItem } from "./ConsoleSidebar";
import type { ConsoleMenuKey } from "./nav";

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
    <div className="console-layout grid h-full min-h-0 w-full flex-1 grid-cols-[232px_minmax(0,1fr)] bg-console-rail font-apple text-console-text antialiased [&_button]:font-[inherit]">
      <ConsoleSidebar
        activeKey={activeKey}
        username={displayName || username}
        profileItems={profileItems}
        onOpenSystemSettings={onOpenSystemSettings}
        onNavigate={onNavigate}
        onLogout={onLogout}
      />
      <main className="relative z-[1] min-h-0 min-w-0 overflow-auto bg-console-bg px-8 pt-8 pb-10">
        {children ?? <ConsolePlaceholder activeKey={activeKey} />}
      </main>
    </div>
  );
}
