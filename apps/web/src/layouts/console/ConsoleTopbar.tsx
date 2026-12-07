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
  onLogout: () => void;
};

type DurationParts = { hours: number; minutes: number };

function readDuration(): DurationParts {
  const startedAt = readSessionStartedAt();
  return startedAt ? getSessionDurationParts(startedAt) : { hours: 0, minutes: 0 };
}

export function ConsoleTopbar({
  activeKey,
  username,
  profileItems = [],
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
