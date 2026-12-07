import { cn } from "@/shared/lib/cn";
import { consoleSurface } from "@/shared/ui/console/control";

type OverviewStats = {
  sandboxTotal: number;
  running: number;
  error: number;
  errorSampleName: string | null;
  templateTotal: number;
  todayCalls: number;
  todayFailures: number;
};

export function OverviewStatCards({ stats }: { stats: OverviewStats }) {
  const cards = [
    {
      key: "running",
      label: "运行中",
      value: stats.running,
      valueClass: "text-console-accent",
      foot: `${stats.sandboxTotal}`,
    },
    {
      key: "error",
      label: "异常",
      value: stats.error,
      valueClass: "text-console-danger",
      foot: stats.error > 0 ? stats.errorSampleName || undefined : undefined,
    },
    {
      key: "templates",
      label: "模板",
      value: stats.templateTotal,
      valueClass: "",
      foot: undefined,
    },
    {
      key: "calls",
      label: "今日调用",
      value: stats.todayCalls,
      valueClass: "",
      foot: `${stats.todayFailures}`,
    },
  ];

  return (
    <div className="grid grid-cols-4 gap-4 max-[1100px]:grid-cols-2 max-[720px]:grid-cols-1">
      {cards.map((card) => (
        <article
          key={card.key}
          className={cn(
            consoleSurface,
            "flex min-h-[128px] flex-col justify-between p-5",
          )}
        >
          <p className="m-0 text-[13px] leading-4 font-medium text-console-muted">
            {card.label}
          </p>
          <p
            className={cn(
              "m-0 text-[40px] font-semibold leading-none tracking-[-0.04em] text-console-text tabular-nums",
              card.valueClass,
            )}
          >
            {card.value}
          </p>
          {card.foot ? (
            <p
              className="m-0 truncate text-[13px] leading-4 text-console-muted tabular-nums"
              title={card.foot}
            >
              {card.foot}
            </p>
          ) : (
            <span className="h-4" aria-hidden />
          )}
        </article>
      ))}
    </div>
  );
}
