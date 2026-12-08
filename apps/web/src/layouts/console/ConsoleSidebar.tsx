import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/shared/lib/cn";
import { consoleMenu } from "@/shared/ui/console/control";
import {
  getSessionDurationParts,
  readSessionStartedAt,
} from "@/domains/auth/session-started";
import { ConsoleBrandMark } from "./ConsoleBrandMark";
import { ConsoleNavIcon } from "./nav-icons";
import { CONSOLE_NAV, type ConsoleMenuKey } from "./nav";
import { PRODUCT_NAME, PRODUCT_VERSION } from "@/domains/product";

export type ConsoleProfileItem = {
  key: string;
  label: string;
  onClick?: () => void;
};

type ConsoleSidebarProps = {
  activeKey: ConsoleMenuKey;
  username: string;
  profileItems?: ConsoleProfileItem[];
  onOpenSystemSettings?: () => void;
  onNavigate: (key: ConsoleMenuKey) => void;
  onLogout: () => void;
};

type DurationParts = { hours: number; minutes: number };

function avatarInitials(username: string) {
  const trimmed = username.trim();
  if (!trimmed) return "U";
  return trimmed.slice(0, 1).toUpperCase();
}

function readDuration(): DurationParts {
  const startedAt = readSessionStartedAt();
  return startedAt
    ? getSessionDurationParts(startedAt)
    : { hours: 0, minutes: 0 };
}

const spring = "duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]";

export function ConsoleSidebar({
  activeKey,
  username,
  profileItems = [],
  onOpenSystemSettings,
  onNavigate,
  onLogout,
}: ConsoleSidebarProps) {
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
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const menuItems: ConsoleProfileItem[] = [
    ...(onOpenSystemSettings
      ? [
        {
          key: "system-settings",
          label: "系统设置",
          onClick: onOpenSystemSettings,
        },
      ]
      : []),
    ...profileItems,
  ];

  return (
    <aside
      className="relative z-[2] flex min-h-0 min-w-0 flex-col bg-console-rail text-console-rail-text shadow-[inset_-0.5px_0_0_0_var(--color-console-hairline)]"
      aria-label="控制台导航"
    >
      <div className="flex shrink-0 items-center gap-2.5 px-5 pt-6 pb-4">
        <ConsoleBrandMark size={24} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] leading-5 font-semibold tracking-[-0.02em]">
            {PRODUCT_NAME}
          </span>
          <span className="mt-0.5 block truncate text-[11px] leading-3.5 text-console-muted tabular-nums">
            {PRODUCT_VERSION}
          </span>
        </span>
      </div>

      <nav className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-auto px-3 pb-3">
        {CONSOLE_NAV.map((item) => {
          const active = item.key === activeKey;
          return (
            <button
              key={item.key}
              type="button"
              className={cn(
                "flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-console-sm border-0 px-3 text-left text-[15px] leading-5",
                "transition-[background-color,color,transform]",
                spring,
                "active:scale-[0.99]",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-console-accent",
                active
                  ? "bg-console-accent-muted font-semibold text-console-accent"
                  : "bg-transparent font-normal text-console-muted hover:bg-black/[0.04] hover:text-console-rail-text dark:hover:bg-white/[0.06]",
              )}
              aria-current={active ? "page" : undefined}
              onClick={() => onNavigate(item.key)}
            >
              <span
                className={cn(
                  "inline-flex",
                  active ? "text-console-accent" : "text-console-muted",
                )}
              >
                <ConsoleNavIcon menuKey={item.key} />
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="relative shrink-0 px-3 pb-4" ref={rootRef}>
        <button
          type="button"
          className={cn(
            "flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-console-sm border-0 bg-transparent px-2.5 py-2 text-left",
            "transition-[background-color,transform]",
            spring,
            "hover:bg-black/[0.04] dark:hover:bg-white/[0.06]",
            "active:scale-[0.99]",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-console-accent",
            open && "bg-black/[0.04] dark:bg-white/[0.08]",
          )}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen((value) => !value)}
        >
          <span
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-console-accent text-[13px] font-semibold text-console-on-accent"
            aria-hidden
          >
            {avatarInitials(username)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] leading-4 font-medium text-console-rail-text">
              {username}
            </span>
            <span
              className="mt-0.5 block truncate text-[11px] leading-3.5 text-console-muted tabular-nums"
              aria-live="polite"
            >
              会话 {duration.hours} 小时 {duration.minutes} 分
            </span>
          </span>
          <ChevronIcon open={open} />
        </button>

        {open ? (
          <div
            className={cn(
              consoleMenu,
              "absolute right-3 bottom-[calc(100%+8px)] left-3 z-40 flex flex-col gap-0.5",
              "origin-bottom animate-console-popover-in-up",
            )}
            id={menuId}
            role="menu"
          >
            {menuItems.map((item) => (
              <button
                key={item.key}
                type="button"
                role="menuitem"
                className={cn(
                  "block min-h-11 w-full cursor-pointer rounded-console-sm border-0 bg-transparent px-3 text-left text-[15px] leading-5 text-console-text",
                  "transition-[background-color]",
                  spring,
                  "hover:bg-black/[0.04] dark:hover:bg-white/[0.06]",
                )}
                onClick={() => {
                  setOpen(false);
                  item.onClick?.();
                }}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              role="menuitem"
              className={cn(
                "block min-h-11 w-full cursor-pointer rounded-console-sm border-0 bg-transparent px-3 text-left text-[15px] leading-5 text-console-danger",
                "transition-[background-color]",
                spring,
                "hover:bg-[rgba(255,59,48,0.06)] dark:hover:bg-[rgba(255,69,58,0.12)]",
              )}
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
            >
              退出
            </button>
          </div>
        ) : null}
      </div>
    </aside>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      className={cn(
        "size-4 shrink-0 text-console-muted transition-transform",
        spring,
        open && "rotate-180",
      )}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden
    >
      <path
        d="M4 6.5 8 10.5 12 6.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
