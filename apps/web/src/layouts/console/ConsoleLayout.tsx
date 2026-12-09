import { useEffect, useRef, type ReactNode } from "react";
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
  children: ReactNode;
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
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    mainRef.current?.scrollTo(0, 0);
  }, [activeKey]);

  return (
    <div className="console-layout grid h-full min-h-0 w-full flex-1 grid-cols-[208px_minmax(0,1fr)] bg-console-rail font-apple text-console-text antialiased [&_button]:font-[inherit]">
      <ConsoleSidebar
        activeKey={activeKey}
        username={displayName || username}
        profileItems={profileItems}
        onOpenSystemSettings={onOpenSystemSettings}
        onNavigate={onNavigate}
        onLogout={onLogout}
      />
      <main
        ref={mainRef}
        className="console-scroll relative z-[1] flex h-full min-h-0 min-w-0 flex-col overflow-auto bg-console-bg px-6 pt-6 pb-8 [scrollbar-gutter:stable] lg:px-8"
      >
        {children}
      </main>
    </div>
  );
}
