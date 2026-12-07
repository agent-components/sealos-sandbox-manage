import type { SandboxState } from "@/domains/sandbox/schema";
import { cn } from "@/shared/lib/cn";

const STATUS_UI: Record<SandboxState, { label: string; colorClass: string }> = {
  running: { label: "运行中", colorClass: "text-console-accent" },
  stopped: { label: "已停止", colorClass: "text-console-muted" },
  error: { label: "异常", colorClass: "text-console-danger" },
  starting: { label: "创建中", colorClass: "text-console-creating" },
};

export function SandboxStatusPill({ state }: { state: SandboxState }) {
  const item = STATUS_UI[state];
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-console-sm border-0 bg-black/[0.04] py-0 pl-2 pr-2 text-[11px] leading-none whitespace-nowrap dark:bg-white/[0.08]",
        item.colorClass,
      )}
    >
      <i className="size-1.5 shrink-0 rounded-full bg-current" aria-hidden />
      {item.label}
    </span>
  );
}
