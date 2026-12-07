import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/shared/lib/cn";
import {
  consoleControl,
  consoleControlInvalid,
  consoleControlOpen,
  consoleMenu,
} from "./control";

export type ConsoleSelectOption<T extends string | number = string> = {
  value: T;
  label: string;
};

type MenuPosition = {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  openUp: boolean;
};

export function ConsoleSelect<T extends string | number = string>({
  value,
  options,
  disabled,
  invalid,
  placeholder = "请选择",
  className,
  triggerClassName,
  onChange,
}: {
  value: T | "";
  options: ConsoleSelectOption<T>[];
  disabled?: boolean;
  invalid?: boolean;
  placeholder?: string;
  className?: string;
  triggerClassName?: string;
  onChange: (value: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<MenuPosition | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const listId = useId();
  const selected = options.find((item) => item.value === value);

  function updatePosition() {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const gap = 4;
    const preferredMax = 260;
    const spaceBelow = window.innerHeight - rect.bottom - gap - 8;
    const spaceAbove = rect.top - gap - 8;
    const openUp = spaceBelow < 160 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(
      120,
      Math.min(preferredMax, openUp ? spaceAbove : spaceBelow),
    );
    setPosition({
      top: openUp ? rect.top - gap : rect.bottom + gap,
      left: rect.left,
      width: rect.width,
      maxHeight,
      openUp,
    });
  }

  useLayoutEffect(() => {
    if (!open) {
      setPosition(null);
      return;
    }
    updatePosition();
  }, [open]);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (
        rootRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    function onReposition() {
      updatePosition();
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
    };
  }, [open]);

  return (
    <div className={cn("relative shrink-0", className)} ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className={cn(
          consoleControl,
          "flex w-full cursor-pointer items-center justify-between gap-2 text-left font-console-mono",
          open && consoleControlOpen,
          invalid && consoleControlInvalid,
          !selected && "font-console text-console-placeholder",
          triggerClassName,
        )}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => {
          if (!disabled) setOpen((current) => !current);
        }}
      >
        <span className="min-w-0 flex-1 truncate">
          {selected?.label ?? placeholder}
        </span>
        <svg
          className={cn(
            "shrink-0 text-console-muted transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
            open && "rotate-180 text-console-accent",
          )}
          width="12"
          height="12"
          viewBox="0 0 12 12"
          aria-hidden
        >
          <path
            d="M2.5 4.5L6 8L9.5 4.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open && position
        ? createPortal(
          <div
            className="fixed z-[1000]"
            style={{
              top: position.top,
              left: position.left,
              width: position.width,
              transform: position.openUp ? "translateY(-100%)" : undefined,
            }}
          >
            <ul
              ref={menuRef}
              id={listId}
              className={cn(
                consoleMenu,
                "m-0 box-border max-h-[260px] list-none overflow-auto",
                position.openUp
                  ? "origin-bottom animate-console-popover-in-up"
                  : "origin-top animate-console-popover-in",
              )}
              role="listbox"
              style={{ maxHeight: position.maxHeight }}
            >
              {options.map((item) => {
                const active = item.value === value;
                return (
                  <li
                    key={String(item.value)}
                    role="option"
                    aria-selected={active}
                  >
                    <button
                      type="button"
                      className={cn(
                        "flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-console-sm border-0 bg-transparent px-3 text-left font-console-mono text-[13px] whitespace-nowrap text-console-text",
                        "hover:bg-black/[0.04] dark:hover:bg-white/[0.08]",
                        active &&
                        "bg-console-accent-muted text-console-accent",
                      )}
                      onClick={() => {
                        onChange(item.value);
                        setOpen(false);
                      }}
                    >
                      <span>{item.label}</span>
                      {active ? (
                        <svg
                          width="12"
                          height="12"
                          viewBox="0 0 12 12"
                          aria-hidden
                        >
                          <path
                            d="M2.5 6.2L4.8 8.5L9.5 3.5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>,
          document.body,
        )
        : null}
    </div>
  );
}
