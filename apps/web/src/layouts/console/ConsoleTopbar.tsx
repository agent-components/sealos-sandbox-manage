import { useEffect, useId, useRef, useState } from 'react';
import {
  getSessionDurationParts,
  readSessionStartedAt,
} from '@/modules/auth/session-started';
import { consoleNavItem, type ConsoleMenuKey } from './nav';

export type ConsoleProfileItem = {
  key: string;
  label: string;
  onClick?: () => void;
};

type ConsoleTopbarProps = {
  activeKey: ConsoleMenuKey;
  username: string;
  profileItems?: ConsoleProfileItem[];
  onOpenSystemSettings?: () => void;
  onLogout: () => void;
};

type DurationParts = { hours: number; minutes: number };

function readDuration(): DurationParts {
  const startedAt = readSessionStartedAt();
  return startedAt ? getSessionDurationParts(startedAt) : { hours: 0, minutes: 0 };
}

function GearIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export function ConsoleTopbar({
  activeKey,
  username,
  profileItems = [],
  onOpenSystemSettings,
  onLogout,
}: ConsoleTopbarProps) {
  const current = consoleNavItem(activeKey);
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [duration, setDuration] = useState<DurationParts>(readDuration);

  useEffect(() => {
    const tick = () => setDuration(readDuration());
    tick();
    const timer = window.setInterval(tick, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <header className="console-topbar">
      <div className="console-breadcrumb" aria-label="面包屑">
        <span className="console-breadcrumb-root">控制台</span>
        <span className="console-breadcrumb-sep" aria-hidden>
          /
        </span>
        <span className="console-breadcrumb-current">{current.label}</span>
      </div>

      <div className="console-topbar-actions" ref={rootRef}>
        {onOpenSystemSettings ? (
          <button
            type="button"
            className="console-topbar-gear"
            aria-label="系统设置"
            title="系统设置"
            onClick={onOpenSystemSettings}
          >
            <GearIcon />
          </button>
        ) : null}
        <div className="console-topbar-chip console-topbar-chip-session" aria-live="polite">
          <span className="console-chip-label">会话</span>
          <span className="console-chip-num">{duration.hours}</span>
          <span className="console-chip-label">小时</span>
          <span className="console-chip-num">{duration.minutes}</span>
          <span className="console-chip-label">分</span>
        </div>

        {profileItems.length > 0 ? (
          <>
            <button
              type="button"
              className="console-topbar-chip console-topbar-chip-user"
              aria-haspopup="menu"
              aria-expanded={open}
              aria-controls={menuId}
              onClick={() => setOpen((value) => !value)}
            >
              {username}
            </button>
            {open ? (
              <div className="console-user-menu" id={menuId} role="menu">
                {profileItems.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    role="menuitem"
                    className="console-user-menu-item"
                    onClick={() => {
                      setOpen(false);
                      item.onClick?.();
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            ) : null}
          </>
        ) : (
          <span className="console-topbar-chip console-topbar-chip-user console-topbar-chip-static">
            {username}
          </span>
        )}

        <button type="button" className="console-topbar-logout" onClick={onLogout}>
          退出
        </button>
      </div>
    </header>
  );
}
