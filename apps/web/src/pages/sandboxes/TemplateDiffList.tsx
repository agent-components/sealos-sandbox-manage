import type { TemplateDiffItem } from "@/domains/sandbox/template-apply-diff";
import { consoleSurface } from "@/shared/ui/console/control";
import { cn } from "@/shared/lib/cn";

export function TemplateDiffList({ items }: { items: TemplateDiffItem[] }) {
  return (
    <div className="mt-3 flex max-h-[360px] flex-col gap-3 overflow-auto pt-1 pr-0.5">
      {items.map((item) => (
        <div
          key={item.label}
          className={cn(consoleSurface, "rounded-console-md px-3.5 py-3")}
        >
          <div className="mb-2 text-[13px] font-medium text-console-text">
            {item.label}
          </div>
          <div className="mt-1 flex items-start gap-2 text-[13px] leading-normal">
            <span className="min-w-9 shrink-0 text-xs leading-5 text-console-muted">
              当前
            </span>
            <span className="min-w-0 break-all font-mono text-xs text-console-text">
              {item.before}
            </span>
          </div>
          <div className="mt-1 flex items-start gap-2 text-[13px] leading-normal">
            <span className="min-w-9 shrink-0 text-xs leading-5 text-console-accent">
              模板
            </span>
            <span className="min-w-0 break-all font-mono text-xs text-console-text">
              {item.after}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
