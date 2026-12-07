import { operationLabel } from '@/modules/operations';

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
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString('zh-CN', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function OverviewCallLogPanel({
  calls,
  onViewAll,
}: {
  calls: OverviewCall[];
  onViewAll: () => void;
}) {
  return (
    <section className="overview-panel" aria-label="近期调用">
      <div className="overview-panel-head">
        <h2 className="overview-panel-title">近期调用</h2>
        <button type="button" className="overview-panel-link" onClick={onViewAll}>
          全部日志
        </button>
      </div>
      <div className="overview-panel-body">
        {calls.length === 0 ? (
          <div className="overview-empty">暂无调用记录</div>
        ) : (
          calls.map((item) => (
            <div key={item.id} className="overview-call-row">
              <span className="overview-call-time">{formatClock(item.startedAt)}</span>
              <span className="overview-call-sandbox" title={item.sandboxId || undefined}>
                {item.sandboxId || '—'}
              </span>
              <span className="overview-call-operation">{operationLabel(item.operation)}</span>
              <span
                className={`overview-call-status ${
                  item.ok ? 'overview-call-status-ok' : 'overview-call-status-fail'
                }`}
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
