import { useCallback, useEffect, useState } from 'react';
import { trpc } from '@/api/trpc';
import type { ConsoleMenuKey } from '@/layouts/console';
import { CreateSandboxModal } from '@/pages/sandboxes/components/CreateSandboxModal';
import { OverviewCallLogPanel } from './components/OverviewCallLogPanel';
import { OverviewStatCards } from './components/OverviewStatCards';
import { OverviewTemplatePanel } from './components/OverviewTemplatePanel';
import './overview.css';

type OverviewData = Awaited<ReturnType<typeof trpc.overview.get.query>>;

export function OverviewPage({
  onNavigate,
}: {
  onNavigate: (key: ConsoleMenuKey) => void;
}) {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [initialTemplateId, setInitialTemplateId] = useState<string | null>(null);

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

  function openCreate(templateId: string) {
    setInitialTemplateId(templateId);
    setCreateOpen(true);
  }

  function closeCreate() {
    setCreateOpen(false);
    setInitialTemplateId(null);
  }

  if (loading && !data) {
    return <div className="overview-state">加载中…</div>;
  }

  if (error && !data) {
    return <div className="overview-state overview-state-error">{error}</div>;
  }

  if (!data) {
    return <div className="overview-state">暂无数据</div>;
  }

  return (
    <div className="overview-page">
      <header className="overview-header">
        <h1>总览</h1>
        <p>查看沙箱运行情况、可用模板和近期调用。</p>
      </header>

      <OverviewStatCards stats={data.stats} />

      <div className="overview-panels">
        <OverviewTemplatePanel
          templates={data.templates}
          onViewAll={() => onNavigate('templates')}
          onCreate={openCreate}
        />
        <OverviewCallLogPanel
          calls={data.recentCalls}
          onViewAll={() => onNavigate('call-logs')}
        />
      </div>

      <CreateSandboxModal
        open={createOpen}
        initialTemplateId={initialTemplateId}
        onClose={closeCreate}
        onSaved={() => {
          closeCreate();
          void load();
        }}
        onNavigateTemplates={() => {
          closeCreate();
          onNavigate('templates');
        }}
      />
    </div>
  );
}
