import { useCallback, useEffect, useMemo, useState } from 'react';
import { trpc } from '@/api/trpc';
import type { Sandbox } from '@/modules/sandbox/schema';
import { CreateSandboxConsole } from './components/CreateSandboxConsole';
import { SandboxDetailModal } from './components/SandboxDetailModal';
import { SandboxesConsolePagination } from './components/SandboxesConsolePagination';
import { SandboxStatusPill } from './components/SandboxStatusPill';
import './sandboxes-console.css';

const PAGE_SIZE = 10;
const REFRESH_MS = 5000;

function formatCreatedAt(value?: string) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${month}月${day}日 ${hh}:${mm}`;
}

export function SandboxesConsolePage({
  initialViewSandboxId = null,
  initialCreate = null,
  onConsumedInitialView,
  onConsumedInitialCreate,
  onNavigateTemplates,
}: {
  initialViewSandboxId?: string | null;
  initialCreate?: { templateId: string | null } | null;
  onConsumedInitialView?: () => void;
  onConsumedInitialCreate?: () => void;
  onNavigateTemplates?: () => void;
}) {
  const [list, setList] = useState<Sandbox[]>([]);
  const [total, setTotal] = useState(0);
  const [current, setCurrent] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [templateNames, setTemplateNames] = useState<Record<string, string>>({});
  const [mode, setMode] = useState<'list' | 'create'>('list');
  const [createTemplateId, setCreateTemplateId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);

  const load = useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) setLoading(true);
    setError('');
    try {
      const [sandboxesRes, templatesRes] = await Promise.all([
        trpc.sandboxes.list.query({
          current,
          pageSize: PAGE_SIZE,
        }),
        trpc.templates.list.query(),
      ]);
      setList(sandboxesRes.list);
      setTotal(sandboxesRes.total);
      const names: Record<string, string> = {};
      for (const item of templatesRes.list) {
        names[item.id] = item.name;
      }
      setTemplateNames(names);
    } catch (caught) {
      if (!opts?.silent) {
        setError(caught instanceof Error ? caught.message : '加载沙箱失败');
        setList([]);
        setTotal(0);
      }
    } finally {
      if (!opts?.silent) setLoading(false);
    }
  }, [current]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (mode !== 'list') return;
    const timer = window.setInterval(() => {
      void load({ silent: true });
    }, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [load, mode]);

  useEffect(() => {
    if (!initialViewSandboxId) return;
    setDetailId(initialViewSandboxId);
    onConsumedInitialView?.();
  }, [initialViewSandboxId, onConsumedInitialView]);

  useEffect(() => {
    if (!initialCreate) return;
    setCreateTemplateId(initialCreate.templateId);
    setMode('create');
    onConsumedInitialCreate?.();
  }, [initialCreate, onConsumedInitialCreate]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  useEffect(() => {
    if (current > totalPages) setCurrent(totalPages);
  }, [current, totalPages]);

  const rows = useMemo(() => list, [list]);

  function openCreate(templateId?: string | null) {
    setCreateTemplateId(templateId ?? null);
    setMode('create');
  }

  function closeCreate() {
    setMode('list');
    setCreateTemplateId(null);
  }

  if (mode === 'create') {
    return (
      <CreateSandboxConsole
        key={createTemplateId ?? 'create'}
        initialTemplateId={createTemplateId}
        onCancel={closeCreate}
        onSaved={() => {
          closeCreate();
          void load();
        }}
        onNavigateTemplates={onNavigateTemplates}
      />
    );
  }

  return (
    <div className="sandboxes-console">
      <header className="sandboxes-console-header">
        <div className="sandboxes-console-header-copy">
          <h1>沙箱</h1>
          <p>根据模板创建和管理沙箱。</p>
        </div>
        <button
          type="button"
          className="sandboxes-console-create"
          onClick={() => openCreate()}
        >
          创建沙箱
        </button>
      </header>

      <section className="sandboxes-console-table" aria-label="沙箱列表">
        <div className="sandboxes-console-thead">
          <span>名称</span>
          <span>状态</span>
          <span>标签</span>
          <span>模板</span>
          <span className="sandboxes-console-col-time">创建时间</span>
          <span className="sandboxes-console-col-actions">操作</span>
        </div>

        {loading && rows.length === 0 ? (
          <div className="sandboxes-console-loading">加载中…</div>
        ) : error && rows.length === 0 ? (
          <div className="sandboxes-console-empty">{error}</div>
        ) : rows.length === 0 ? (
          <div className="sandboxes-console-empty">暂无沙箱，点击右上角创建。</div>
        ) : (
          rows.map((item) => {
            const title = item.name?.trim() || item.id;
            const templateId = item.templateId || '';
            const templateName = templateId
              ? templateNames[templateId] || templateId
              : '—';
            return (
              <div key={item.id} className="sandboxes-console-row">
                <div className="sandboxes-console-name">
                  <span className="sandboxes-console-name-primary">{title}</span>
                  <span className="sandboxes-console-name-secondary">{item.id}</span>
                </div>
                <div>
                  <SandboxStatusPill state={item.state} />
                </div>
                <div className="sandboxes-console-tags">
                  {item.tags.length > 0 ? (
                    item.tags.map((tag) => (
                      <span key={tag} className="sandboxes-console-tag">
                        {tag}
                      </span>
                    ))
                  ) : (
                    <span className="sandboxes-console-tag-empty">—</span>
                  )}
                </div>
                <div className="sandboxes-console-template">
                  <span className="sandboxes-console-template-name">{templateName}</span>
                  <span className="sandboxes-console-template-id">
                    {templateId || '—'}
                  </span>
                </div>
                <div className="sandboxes-console-time sandboxes-console-col-time">
                  {formatCreatedAt(item.createdAt)}
                </div>
                <div className="sandboxes-console-col-actions">
                  <button
                    type="button"
                    className="sandboxes-console-enter"
                    onClick={() => setDetailId(item.id)}
                  >
                    进入
                  </button>
                </div>
              </div>
            );
          })
        )}
      </section>

      <SandboxesConsolePagination
        current={current}
        pageSize={PAGE_SIZE}
        total={total}
        onChange={setCurrent}
      />

      {detailId ? (
        <SandboxDetailModal
          sandboxId={detailId}
          open
          onClose={() => setDetailId(null)}
          onChanged={() => void load({ silent: true })}
        />
      ) : null}
    </div>
  );
}
