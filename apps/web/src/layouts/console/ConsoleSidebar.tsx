import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/shared/lib/cn";
import { consoleMenu } from "@/shared/ui/console/control";
import {
  getSessionDurationParts,
  readSessionStartedAt,
} from "@/domains/auth/session-started";
import { ConsoleBrandMark } from "./ConsoleBrandMark";
import { ConsoleNavIcon } from "./nav-icons";
import {
  CONSOLE_NAV_GROUPS,
  type ConsoleMenuKey,
  type ConsoleNavItem,
} from "./nav";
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

function versionLabel(value: string) {
  if (value.length !== 8) return `v${value}`;
  return `v${value.slice(0, 4)}.${value.slice(4, 6)}.${value.slice(6, 8)}`;
}

const spring = "duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]";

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

  const groups = CONSOLE_NAV_GROUPS.map((group) => {
    if (group.id !== "platform") return group;
    const items: ConsoleNavItem[] = [...group.items];
    if (onOpenSystemSettings) {
      items.push({ key: "settings", label: "系统设置" });
    }
    return { ...group, items };
  });

  return (
    <aside
      className="relative z-[2] flex min-h-0 min-w-0 flex-col bg-console-rail text-console-rail-text shadow-[inset_-1px_0_0_0_var(--color-console-rail-line)]"
      aria-label="控制台导航"
    >
      <div className="flex shrink-0 items-center gap-2.5 px-4 pt-5 pb-4">
        <span
          className="grid size-8 shrink-0 place-items-center rounded-[6px] bg-console-accent text-console-on-accent"
          aria-hidden
        >
          <ConsoleBrandMark size={18} className="text-console-on-accent" />
        </span>
        <span className="min-w-0 flex-1 truncate text-[13px] leading-4 font-semibold tracking-[-0.01em]">
          {PRODUCT_NAME}
        </span>
      </div>

      <nav className="console-scroll flex min-h-0 flex-1 flex-col gap-5 overflow-auto px-3 pb-4">
        {groups.map((group) => (
          <div key={group.id} className="flex flex-col gap-0.5">
            <div className="px-2.5 pb-1.5 pt-1 text-[11px] leading-4 font-medium text-console-rail-muted/75">
              {group.label}
            </div>
            {group.items.map((item) => {
              const active = item.key === activeKey;
              return (
                <button
                  key={item.key}
                  type="button"
                  className={cn(
                    "flex min-h-10 w-full cursor-pointer items-center gap-3 rounded-console-sm border-0 px-3 text-left text-[14px] leading-5",
                    "transition-[background-color,color]",
                    spring,
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-console-accent",
                    active
                      ? "bg-white/[0.06] font-medium text-console-rail-text"
                      : "bg-transparent font-normal text-console-rail-muted hover:bg-white/[0.04] hover:text-console-rail-text",
                  )}
                  aria-current={active ? "page" : undefined}
                  onClick={() => onNavigate(item.key)}
                >
                  <span className="inline-flex text-current">
                    <ConsoleNavIcon menuKey={item.key} />
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="relative shrink-0 border-t border-console-rail-line px-3 py-2" ref={rootRef}>
        <button
          type="button"
          className={cn(
            "flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-console-sm border-0 bg-transparent px-2 py-1.5 text-left",
            "transition-[background-color]",
            spring,
            "hover:bg-white/[0.05]",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-console-accent",
            open && "bg-white/[0.07]",
          )}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen((value) => !value)}
        >
          <span
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-console-accent text-[12px] font-semibold text-console-on-accent"
            aria-hidden
          >
            {avatarInitials(username)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12px] leading-4 font-medium text-console-rail-text">
              {username}
            </span>
            <span
              className="block truncate text-[10px] leading-3.5 text-console-rail-muted tabular-nums"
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
            {profileItems.map((item) => (
              <button
                key={item.key}
                type="button"
                role="menuitem"
                className={cn(
                  "block min-h-10 w-full cursor-pointer rounded-console-sm border-0 bg-transparent px-3 text-left text-[14px] leading-5 text-console-text",
                  "transition-[background-color]",
                  spring,
                  "hover:bg-[#f2f4f7] dark:hover:bg-white/[0.06]",
                )}
                onClick={() => {
                  setOpen(false);
                  item.onClick?.();
                }}
              >
                {item.label}
              </button>
            ))}
            <div className="my-1 h-px bg-console-line" />
            <div
              className="flex items-center justify-between px-3 py-1.5 text-[11px] text-console-muted"
              role="presentation"
            >
              <span>版本</span>
              <span className="font-console-mono tabular-nums">
                {versionLabel(PRODUCT_VERSION)}
              </span>
            </div>
            <div className="my-1 h-px bg-console-line" />
            <button
              type="button"
              role="menuitem"
              className={cn(
                "block min-h-10 w-full cursor-pointer rounded-console-sm border-0 bg-transparent px-3 text-left text-[14px] leading-5 text-console-danger",
                "transition-[background-color]",
                spring,
                "hover:bg-[rgba(217,45,32,0.08)]",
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
        "size-4 shrink-0 text-console-rail-muted transition-transform",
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
