import { consoleNavItem, type ConsoleMenuKey } from './nav';

function OverviewSkeleton() {
  return (
    <>
      <div className="console-skeleton-stats" aria-hidden>
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="console-skeleton-card">
            <div className="console-skeleton-label" />
            <div className="console-skeleton-value" />
            <div className="console-skeleton-foot" />
          </div>
        ))}
      </div>
      <div className="console-skeleton-panels" aria-hidden>
        {Array.from({ length: 2 }, (_, panelIndex) => (
          <div key={panelIndex} className="console-skeleton-panel">
            <div className="console-skeleton-panel-head">
              <div className="console-skeleton-panel-title" />
              <div className="console-skeleton-panel-link" />
            </div>
            {Array.from({ length: panelIndex === 0 ? 3 : 4 }, (_, rowIndex) => (
              <div key={rowIndex} className="console-skeleton-row">
                <div className="console-skeleton-row-main">
                  <div className="console-skeleton-row-title" />
                  <div className="console-skeleton-row-sub" />
                </div>
                <div className="console-skeleton-row-action" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

export function ConsolePlaceholder({ activeKey }: { activeKey: ConsoleMenuKey }) {
  const item = consoleNavItem(activeKey);
  const routeCode = `/${item.key}`;

  return (
    <div className="console-page">
      <header className="console-page-header">
        <span className="console-page-kicker">控制台 / {item.label}</span>
        <h1>{item.label}</h1>
        <p>{item.description}</p>
      </header>

      <section className="console-page-frame" aria-label={`${item.label} 内容区`}>
        <span className="console-frame-corner-tr" aria-hidden />
        <span className="console-frame-corner-bl" aria-hidden />
        <div className="console-frame-meta">
          <span>
            路径 <span className="console-frame-meta-accent">{routeCode}</span>
          </span>
          <span>状态 · 占位</span>
        </div>

        {activeKey === 'overview' ? (
          <OverviewSkeleton />
        ) : (
          <div className="console-empty-note">
            <strong>页面骨架已就位</strong>
            <span>
              业务列表会迁入此区，样式与登录页、总览壳层保持同一套深色控制台语言。
            </span>
            <code>{routeCode}</code>
          </div>
        )}
      </section>
    </div>
  );
}
