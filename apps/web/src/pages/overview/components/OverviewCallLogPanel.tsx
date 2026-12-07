import { operationLabel } from '@/modules/operations';
import { cn } from '@/lib/cn';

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

export function OverviewCallLogPanel({ calls }: { calls: OverviewCall[] }) {
  return (
    <section
      className="flex min-h-[360px] flex-col rounded-[2px] border border-console-line bg-console-panel p-4"
      aria-label="近期调用"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="m-0 text-[13px] font-medium text-console-text">近期调用</h2>
        <span className="text-xs leading-none text-console-muted">详情见各沙箱</span>
      </div>
      <div className="flex min-h-0 flex-auto flex-col">
        {calls.length === 0 ? (
          <div className="flex min-h-[160px] flex-auto items-center justify-center text-xs text-console-muted">
            暂无调用记录
          </div>
        ) : (
          calls.map((item) => (
            <div
              key={item.id}
              className="grid min-h-[44px] grid-cols-[72px_minmax(0,1.1fr)_minmax(0,1fr)_48px] items-center gap-3 py-2 max-[720px]:grid-cols-[64px_minmax(0,1fr)_40px]"
            >
              <span className="font-console-mono text-[11px] text-console-muted">
                {formatClock(item.startedAt)}
              </span>
              <span
                className="truncate font-console-mono text-xs text-console-text"
                title={item.sandboxId || undefined}
              >
                {item.sandboxId || '—'}
              </span>
              <span className="truncate text-xs text-console-muted max-[720px]:hidden">
                {operationLabel(item.operation)}
              </span>
              <span
                className={cn(
                  'text-right font-console-mono text-[11px] text-console-muted',
                  item.ok ? 'text-console-accent' : 'text-console-danger',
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