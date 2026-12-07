import { cn } from '@/lib/cn';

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
      key: 'running',
      label: '运行中',
      value: stats.running,
      valueClass: 'text-console-accent',
      foot: `共 ${stats.sandboxTotal} 个沙箱`,
    },
    {
      key: 'error',
      label: '异常',
      value: stats.error,
      valueClass: 'text-console-danger',
      foot:
        stats.error > 0
          ? `${stats.errorSampleName || '沙箱'} 需要处理`
          : '暂无异常沙箱',
    },
    {
      key: 'templates',
      label: '模板',
      value: stats.templateTotal,
      valueClass: '',
      foot: '可直接用来创建沙箱',
    },
    {
      key: 'calls',
      label: '今日调用',
      value: stats.todayCalls,
      valueClass: '',
      foot: `失败 ${stats.todayFailures} 条`,
    },
  ];

  return (
    <div className="grid grid-cols-4 gap-3 max-[1100px]:grid-cols-2 max-[720px]:grid-cols-1">
      {cards.map((card) => (
        <article
          key={card.key}
          className="min-h-[119px] rounded-[2px] border border-console-line bg-console-panel p-4"
        >
          <p className="m-0 mb-3 text-xs leading-none text-console-muted">{card.label}</p>
          <p
            className={cn(
              'm-0 mb-6 font-console-mono text-[28px] font-medium leading-none text-console-text',
              card.valueClass,
            )}
          >
            {card.value}
          </p>
          <p
            className="m-0 truncate text-[11px] leading-[1.3] text-console-muted"
            title={card.foot}
          >
            {card.foot}
          </p>
        </article>
      ))}
    </div>
  );
}