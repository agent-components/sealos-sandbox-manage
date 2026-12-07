import { useCallback, useEffect, useState } from 'react';
import { trpc } from '@/api/trpc';
import type { ConsoleMenuKey } from '@/layouts/console';
import { cn } from '@/lib/cn';
import { OverviewCallLogPanel } from './components/OverviewCallLogPanel';
import { OverviewStatCards } from './components/OverviewStatCards';
import { OverviewTemplatePanel } from './components/OverviewTemplatePanel';

type OverviewData = Awaited<ReturnType<typeof trpc.overview.get.query>>;

export function OverviewPage({
  onNavigate,
  onCreateSandbox,
}: {
  onNavigate: (key: ConsoleMenuKey) => void;
  onCreateSandbox: (templateId: string) => void;
}) {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const next = await trpc.overview.get.query();
      setData(next);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '加载总览失败');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !data) {
    return (
      <div className="flex min-h-[240px] items-center justify-center text-[13px] text-console-muted">
        加载中…
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="flex min-h-[240px] items-center justify-center text-[13px] text-console-danger">
        {error}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-[240px] items-center justify-center text-[13px] text-console-muted">
        暂无数据
      </div>
    );
  }

  return (
    <div className="flex min-h-full flex-col gap-5">
      <header className="flex max-w-[720px] flex-col gap-2.5">
        <h1 className="m-0 text-[22px] font-semibold leading-[1.15] tracking-[-0.3px] text-console-text">
          总览
        </h1>
        <p className="m-0 text-[13px] leading-[1.55] text-console-muted">
          查看沙箱运行情况、可用模板和近期调用。
        </p>
      </header>

      <OverviewStatCards stats={data.stats} />

      <div className="grid min-h-[360px] flex-auto grid-cols-2 gap-3 max-[1100px]:grid-cols-1">
        <OverviewTemplatePanel
          templates={data.templates}
          onViewAll={() => onNavigate('templates')}
          onCreate={onCreateSandbox}
        />
        <OverviewCallLogPanel calls={data.recentCalls} />
      </div>
    </div>
  );
}