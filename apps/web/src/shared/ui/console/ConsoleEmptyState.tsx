import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { consolePrimaryButton } from "./control";

function DefaultIcon() {
  return (
    <svg
      className="size-5"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden
    >
      <path
        d="M3 6.5 10 3l7 3.5v7L10 17l-7-3.5v-7Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M3 6.5 10 10l7-3.5M10 10v7"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ConsoleEmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon,
  className,
}: {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-1.5 px-6 py-14 text-center",
        className,
      )}
    >
      <div className="mb-2 text-console-placeholder [&_svg]:size-6">
        {icon ?? <DefaultIcon />}
      </div>
      <p className="m-0 text-[14px] font-medium text-console-text">{title}</p>
      {description ? (
        <p className="m-0 max-w-[380px] text-[13px] leading-5 text-console-muted">
          {description}
        </p>
      ) : null}
      {actionLabel && onAction ? (
        <button
          type="button"
          className={cn(consolePrimaryButton, "mt-3")}
          onClick={onAction}
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}
