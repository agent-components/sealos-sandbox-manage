import { useEffect, useId, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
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

  const chipBase =
    'inline-flex h-7 items-center gap-1.5 border border-console-line border-r-0 bg-console-panel text-xs leading-none whitespace-nowrap px-2.5';

  return (
    <header className="relative z-[2] flex h-14 shrink-0 items-center justify-between gap-6 overflow-visible border-b border-console-line bg-console-elevated px-7">
      <div className="flex min-w-0 items-center gap-2.5 text-[13px] leading-none" aria-label="面包屑">
        <span className="font-medium text-console-accent">控制台</span>
        <span className="font-console-mono text-xs text-console-line" aria-hidden>
          /
        </span>
        <span className="text-console-text">{current.label}</span>
      </div>

      <div className="relative flex shrink-0 items-center gap-0" ref={rootRef}>
        {onOpenSystemSettings ? (
          <button
            type="button"
            className="mr-2 inline-flex size-7 cursor-pointer items-center justify-center rounded-[2px] border border-console-line bg-console-panel p-0 text-console-muted transition-[color,border-color] duration-150 ease-out hover:border-[rgba(69,214,197,0.45)] hover:text-console-accent [&_svg]:size-3.5"
            aria-label="系统设置"
            title="系统设置"
            onClick={onOpenSystemSettings}
          >
            <GearIcon />
          </button>
        ) : null}
        <div className={cn(chipBase, 'rounded-l-[2px] text-console-muted font-console-mono')} aria-live="polite">
          <span className="font-console">会话</span>
          <span className="text-console-text">{duration.hours}</span>
          <span className="font-console">小时</span>
          <span className="text-console-text">{duration.minutes}</span>
          <span className="font-console">分</span>
        </div>

        {profileItems.length > 0 ? (
          <>
            <button
              type="button"
              className={cn(
                chipBase,
                'cursor-pointer font-console-mono text-console-text transition-[color,border-color] duration-150 ease-out hover:border-[rgba(69,214,197,0.45)] hover:text-console-accent aria-expanded:border-[rgba(69,214,197,0.45)] aria-expanded:text-console-accent',
              )}
              aria-haspopup="menu"
              aria-expanded={open}
              aria-controls={menuId}
              onClick={() => setOpen((value) => !value)}
            >
              {username}
            </button>
            {open ? (
              <div
                className="absolute top-[calc(100%+8px)] right-0 z-40 flex min-w-[168px] flex-col gap-0.5 rounded-[2px] border border-console-line bg-console-elevated p-1.5 shadow-[0_0_0_1px_rgba(69,214,197,0.06),0_16px_40px_rgba(0,0,0,0.4)]"
                id={menuId}
                role="menu"
              >
                {profileItems.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    role="menuitem"
                    className="block w-full cursor-pointer rounded-[2px] border-0 bg-transparent px-2.5 py-2 text-left text-[13px] leading-[1.2] text-console-text hover:bg-console-panel hover:text-console-accent"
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
          <span className={cn(chipBase, 'cursor-default font-console-mono text-console-text')}>
            {username}
          </span>
        )}

        <button
          type="button"
          className="h-7 cursor-pointer rounded-r-[2px] border border-console-line bg-transparent px-3 text-[13px] leading-none text-console-muted transition-[color,border-color,background-color] duration-150 ease-out hover:border-[rgba(224,112,90,0.55)] hover:bg-[rgba(224,112,90,0.08)] hover:text-console-text"
          onClick={onLogout}
        >
          退出
        </button>
      </div>
    </header>
  );
}