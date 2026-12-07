import { useCallback, useEffect, useMemo, useState } from 'react';
import { trpc } from '@/api/trpc';
import type { Sandbox } from '@/modules/sandbox/schema';
import { CreateSandboxConsole } from './components/CreateSandboxConsole';
import { SandboxDetailConsole } from './components/SandboxDetailConsole';
import { SandboxesConsolePagination } from './components/SandboxesConsolePagination';
import { SandboxStatusPill } from './components/SandboxStatusPill';
import './sandboxes-console.css';

const PAGE_SIZE = 10;
const REFRESH_MS = 5000;
const BANNER_MS = 8000;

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
  const [mode, setMode] = useState<'list' | 'create' | 'detail'>('list');
  const [createTemplateId, setCreateTemplateId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [detailSection, setDetailSection] = useState<
    'basic' | 'diagnose' | undefined
  >(undefined);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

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
    if (!successBanner) return;
    const timer = window.setTimeout(() => setSuccessBanner(null), BANNER_MS);
    return () => window.clearTimeout(timer);
  }, [successBanner]);

  useEffect(() => {
    if (!initialViewSandboxId) return;
    setDetailId(initialViewSandboxId);
    setMode('detail');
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

  function openDetail(id: string, section?: 'basic' | 'diagnose') {
    setDetailId(id);
    setDetailSection(section);
    setMode('detail');
  }

  function closeDetail() {
    setDetailId(null);
    setDetailSection(undefined);
    setMode('list');
  }

  if (mode === 'create') {
    return (
      <CreateSandboxConsole
        key={createTemplateId ?? 'create'}
        initialTemplateId={createTemplateId}
        onCancel={closeCreate}
        onSaved={(created) => {
          setSuccessBanner(`沙箱 ${created.name} 已开始创建。`);
          closeCreate();
          setCurrent(1);
          void load();
        }}
        onNavigateTemplates={onNavigateTemplates}
      />
    );
  }

  if (mode === 'detail' && detailId) {
    return (
      <SandboxDetailConsole
        key={`${detailId}-${detailSection ?? 'basic'}`}
        sandboxId={detailId}
        initialSection={detailSection}
        onBack={closeDetail}
        onChanged={() => void load({ silent: true })}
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

      {successBanner ? (
        <div className="sandboxes-console-banner" role="status">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
            <path
              d="M13.33 4L6 11.33L2.67 8"
              stroke="currentColor"
              strokeWidth="1.33"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>{successBanner}</span>
        </div>
      ) : null}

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
                    className="sandboxes-console-link"
                    onClick={() => openDetail(item.id, 'diagnose')}
                  >
                    排查
                  </button>
                  <button
                    type="button"
                    className="sandboxes-console-enter"
                    onClick={() => openDetail(item.id)}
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
    </div>
  );
}
