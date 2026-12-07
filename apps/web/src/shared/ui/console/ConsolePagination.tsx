import { cn } from "@/shared/lib/cn";
import { consoleGhostButton } from "@/shared/ui/console/control";

function buildPageItems(current: number, totalPages: number) {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const items: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);

  if (start > 2) items.push("ellipsis");
  for (let page = start; page <= end; page += 1) items.push(page);
  if (end < totalPages - 1) items.push("ellipsis");
  items.push(totalPages);
  return items;
}

const pageBtnClass = cn(
  consoleGhostButton,
  "size-11 min-h-11 px-0 font-console-mono text-xs text-console-muted",
);

export function ConsolePagination({
  current,
  pageSize,
  total,
  onChange,
}: {
  current: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const items = buildPageItems(current, totalPages);

  return (
    <div className="grid min-h-11 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-4">
      <div className="text-xs text-console-muted">共 {total} 条</div>
      <div className="inline-flex items-center gap-1.5">
        <button
          type="button"
          className={pageBtnClass}
          aria-label="上一页"
          disabled={current <= 1}
          onClick={() => onChange(current - 1)}
        >
          ‹
        </button>
        {items.map((item, index) =>
          item === "ellipsis" ? (
            <span
              key={`e-${index}`}
              className="w-11 text-center font-console-mono text-xs text-console-muted"
            >
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              className={cn(
                pageBtnClass,
                item === current &&
                  "bg-console-accent-muted text-console-accent hover:bg-console-accent-muted",
              )}
              onClick={() => onChange(item)}
            >
              {item}
            </button>
          ),
        )}
        <button
          type="button"
          className={pageBtnClass}
          aria-label="下一页"
          disabled={current >= totalPages}
          onClick={() => onChange(current + 1)}
        >
          ›
        </button>
      </div>
      <div className="text-right text-xs text-console-muted">
        每页 {pageSize} 条
      </div>
    </div>
  );
}
