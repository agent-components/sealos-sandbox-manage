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
      valueClass: 'overview-stat-value-accent',
      foot: `共 ${stats.sandboxTotal} 个沙箱`,
    },
    {
      key: 'error',
      label: '异常',
      value: stats.error,
      valueClass: 'overview-stat-value-danger',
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
    <div className="overview-stats">
      {cards.map((card) => (
        <article key={card.key} className="overview-stat-card">
          <p className="overview-stat-label">{card.label}</p>
          <p className={`overview-stat-value ${card.valueClass}`.trim()}>{card.value}</p>
          <p className="overview-stat-foot" title={card.foot}>
            {card.foot}
          </p>
        </article>
      ))}
    </div>
  );
}
