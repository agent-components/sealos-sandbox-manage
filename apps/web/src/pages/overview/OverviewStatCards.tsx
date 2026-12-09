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
      hint: `共 ${stats.sandboxTotal} 个沙箱`,
      valueClass: "",
    },
    {
      key: "error",
      label: "异常",
      value: stats.error,
      hint: stats.error > 0 ? stats.errorSampleName || "需要处理" : "全部正常",
      valueClass: stats.error > 0 ? "text-console-danger" : "",
    },
    {
      key: "templates",
      label: "模板",
      value: stats.templateTotal,
      hint: "可用于创建沙箱",
      valueClass: "",
    },
    {
      key: "calls",
      label: "今日调用",
      value: stats.todayCalls,
      hint: stats.todayFailures > 0 ? `${stats.todayFailures} 次失败` : "全部成功",
      valueClass: "",
    },
  ];

  return (
    <section
      className={cn(
        consoleSurface,
        "grid grid-cols-4 gap-px overflow-hidden bg-console-line max-[900px]:grid-cols-2 max-[560px]:grid-cols-1",
      )}
      aria-label="运行指标"
    >
      {cards.map((card) => (
        <article
          key={card.key}
          className="flex min-h-[132px] flex-col justify-between gap-3 bg-console-panel p-5"
        >
          <p className="m-0 text-[12px] leading-4 font-medium text-console-muted">
            {card.label}
          </p>
          <p
            className={cn(
              "m-0 text-[32px] font-semibold leading-none tracking-[-0.03em] text-console-text tabular-nums",
              card.valueClass,
            )}
          >
            {card.value}
          </p>
          <p
            className="m-0 truncate text-[12px] leading-4 text-console-muted tabular-nums"
            title={card.hint}
          >
            {card.hint}
          </p>
        </article>
      ))}
    </section>
  );
}
