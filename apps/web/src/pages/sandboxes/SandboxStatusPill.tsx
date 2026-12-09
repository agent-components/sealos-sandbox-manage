import type { SandboxState } from "@/domains/sandbox/schema";
import { cn } from "@/shared/lib/cn";

const STATUS_UI: Record<
  SandboxState,
  { label: string; dotClass: string; className: string }
> = {
  running: {
    label: "运行中",
    dotClass: "bg-console-success",
    className: "bg-[rgba(18,183,106,0.1)] text-console-success-text",
  },
  stopped: {
    label: "已停止",
    dotClass: "bg-[#98a2b3]",
    className:
      "bg-[#f2f4f7] text-console-muted dark:bg-white/[0.06] dark:text-console-muted",
  },
  error: {
    label: "异常",
    dotClass: "bg-console-danger",
    className: "bg-[rgba(217,45,32,0.08)] text-console-danger",
  },
  starting: {
    label: "创建中",
    dotClass: "bg-console-warning",
    className: "bg-[rgba(247,144,9,0.12)] text-console-warning-text",
  },
};

export function SandboxStatusPill({ state }: { state: SandboxState }) {
  const item = STATUS_UI[state];
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-[6px] px-2.5 text-[12px] leading-none font-medium whitespace-nowrap",
        item.className,
      )}
    >
      <i className={cn("size-1.5 shrink-0 rounded-full", item.dotClass)} aria-hidden />
      {item.label}
    </span>
  );
}
