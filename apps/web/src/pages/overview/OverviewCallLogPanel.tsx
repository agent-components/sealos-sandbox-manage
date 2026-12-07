import { operationLabel } from "@/domains/operations";
import { consoleHairline, consoleSurface } from "@/shared/ui/console/control";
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
      className={cn(consoleSurface, "flex flex-col p-5")}
      aria-label="近期调用"
    >
      <div className="mb-2 flex min-h-11 items-center">
        <h2 className="m-0 text-[17px] font-semibold tracking-[-0.02em] text-console-text">
          近期调用
        </h2>
      </div>

      <div className="flex min-h-0 flex-auto flex-col">
        {calls.length === 0 ? (
          <div className="flex min-h-[180px] flex-auto items-center justify-center text-[15px] text-console-muted">
            暂无调用记录
          </div>
        ) : (
          calls.map((item) => (
            <div
              key={item.id}
              className={cn(
                "grid min-h-11 grid-cols-[80px_minmax(0,1.1fr)_minmax(0,1fr)_52px] items-center gap-3 py-2.5 max-[720px]:grid-cols-[72px_minmax(0,1fr)_48px]",
                consoleHairline,
              )}
            >
              <span className="font-console-mono text-[13px] tabular-nums text-console-muted">
                {formatClock(item.startedAt)}
              </span>
              <span
                className="truncate font-console-mono text-[13px] text-console-text"
                title={item.sandboxId || undefined}
              >
                {item.sandboxId || "—"}
              </span>
              <span className="truncate text-[13px] text-console-muted max-[720px]:hidden">
                {operationLabel(item.operation)}
              </span>
              <span
                className={cn(
                  "text-right font-console-mono text-[13px] tabular-nums text-console-muted",
                  item.ok ? "text-console-accent" : "text-console-danger",
                )}
              >
                {item.status}
              </span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
