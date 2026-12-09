import { operationLabel } from "@/domains/operations";
import { consoleHairline, consoleSurface } from "@/shared/ui/console/control";
import { ConsoleEmptyState } from "@/shared/ui/console/ConsoleEmptyState";
import { cn } from "@/shared/lib/cn";

type OverviewCall = {
  id: string;
  startedAt: string;
  sandboxId: string | null;
  operation: string;
  status: number;
  ok: boolean;
};

function formatClock(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString("zh-CN", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function OverviewCallLogPanel({ calls }: { calls: OverviewCall[] }) {
  return (
    <section
      className={cn(consoleSurface, "flex min-h-[280px] flex-col p-5")}
      aria-label="近期调用"
    >
      <div className="mb-3 flex min-h-9 items-center">
        <h2 className="m-0 text-[16px] font-semibold tracking-[-0.01em] text-console-text">
          近期调用
        </h2>
      </div>

      <div className="flex min-h-0 flex-auto flex-col">
        {calls.length === 0 ? (
          <ConsoleEmptyState
            className="flex-1 py-10"
            title="暂无调用记录"
            description="通过 OpenAPI 或 MCP 调用沙箱后，这里会显示最近的请求。"
          />
        ) : (
          calls.map((item) => (
            <div
              key={item.id}
              className={cn(
                "flex min-h-[60px] items-start gap-3 py-3",
                consoleHairline,
              )}
            >
              <i
                className={cn(
                  "mt-1.5 size-1.5 shrink-0 rounded-full",
                  item.ok ? "bg-console-success" : "bg-console-danger",
                )}
                aria-hidden
              />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-[13px] leading-5 font-medium text-console-text">
                    {operationLabel(item.operation)}
                  </span>
                  <span className="shrink-0 font-console-mono text-[11px] leading-4 text-console-muted tabular-nums">
                    {formatClock(item.startedAt)}
                  </span>
                </div>
                <div className="flex min-w-0 items-center gap-2 text-[12px] leading-4 text-console-muted">
                  <span
                    className="truncate font-console-mono"
                    title={item.sandboxId || undefined}
                  >
                    {item.sandboxId || "—"}
                  </span>
                  <span
                    className={cn(
                      "shrink-0 font-console-mono tabular-nums",
                      item.ok
                        ? "text-console-success-text"
                        : "text-console-danger",
                    )}
                  >
                    {item.status}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
