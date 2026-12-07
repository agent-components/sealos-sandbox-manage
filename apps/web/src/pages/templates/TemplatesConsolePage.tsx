import { useCallback, useEffect, useState } from 'react';
import { trpc } from '@/api/trpc';
import type { Template } from '@/modules/template/schema';
import { SandboxesConsolePagination } from '@/pages/sandboxes/components/SandboxesConsolePagination';
import { TemplateFormConsole } from './components/TemplateFormConsole';

const PAGE_SIZE = 10;

const TEMPLATE_TABLE_GRID =
  'grid grid-cols-[minmax(140px,200px)_minmax(140px,180px)_minmax(160px,1fr)_72px_148px_72px] items-center gap-3 px-4 max-[1100px]:grid-cols-[minmax(120px,1fr)_minmax(120px,0.8fr)_minmax(140px,1fr)_64px_72px]';

function formatUpdatedAt(value?: string) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${month}月${day}日 ${hh}:${mm}`;
}

export function TemplatesConsolePage() {
  const [list, setList] = useState<Template[]>([]);
  const [total, setTotal] = useState(0);
  const [current, setCurrent] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [username, setUsername] = useState('');
  const [mode, setMode] = useState<'list' | 'form'>('list');
  const [editing, setEditing] = useState<Template | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [templatesRes, me] = await Promise.all([
        trpc.templates.list.query({
          current,
          pageSize: PAGE_SIZE,
        }),
        trpc.auth.me.query(undefined, { context: { silent: true } }).catch(() => null),
      ]);
      setList(templatesRes.list);
      setTotal(templatesRes.total);
      if (me?.username) setUsername(me.username);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '加载模板失败');
      setList([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [current]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  useEffect(() => {
    if (current > totalPages) setCurrent(totalPages);
  }, [current, totalPages]);

  function openCreate() {
    setEditing(null);
    setMode('form');
  }

  function openEdit(template: Template) {
    setEditing(template);
    setMode('form');
  }

  function closeForm() {
    setMode('list');
    setEditing(null);
  }

  if (mode === 'form') {
    return (
      <TemplateFormConsole
        key={editing?.id ?? 'create'}
        template={editing}
        onCancel={closeForm}
        onSaved={() => {
          closeForm();
          void load();
        }}
      />
    );
  }

  return (
    <div className="flex min-h-full flex-col gap-5">
      <header className="flex items-start justify-between gap-6">
        <div className="flex min-w-0 flex-col gap-2.5">
          <h1 className="m-0 text-[22px] font-semibold tracking-[-0.3px] leading-[1.15] text-console-text">
            模板
          </h1>
          <p className="m-0 text-[13px] leading-[1.55] text-console-muted">
            模板决定沙箱的镜像、资源和运行配置。
          </p>
        </div>
        <button
          type="button"
          className="h-9 shrink-0 cursor-pointer border-0 bg-console-accent px-4 text-[13px] font-semibold leading-none text-console-bg rounded-[2px] hover:brightness-105"
          onClick={openCreate}
        >
          创建模板
        </button>
      </header>

      <section
        className="flex flex-col overflow-hidden border border-console-line rounded-[2px]"
        aria-label="模板列表"
      >
        <div
          className={`h-8 border-b border-console-line text-[11px] text-console-muted ${TEMPLATE_TABLE_GRID}`}
        >
          <span>显示名称</span>
          <span>模板 ID</span>
          <span>镜像名</span>
          <span>沙箱数</span>
          <span className="max-[1100px]:hidden">更新时间</span>
          <span className="text-right">操作</span>
        </div>

        {loading && list.length === 0 ? (
          <div className="flex min-h-[180px] items-center justify-center text-[13px] text-console-muted">
            加载中…
          </div>
        ) : error && list.length === 0 ? (
          <div className="flex min-h-[180px] items-center justify-center text-[13px] text-console-muted">
            {error}
          </div>
        ) : list.length === 0 ? (
          <div className="flex min-h-[180px] items-center justify-center text-[13px] text-console-muted">
            暂无模板，点击右上角创建。
          </div>
        ) : (
          list.map((item) => {
            const mine = Boolean(username) && item.owner === username;
            return (
              <div
                key={item.id}
                className={`min-h-[52px] border-b border-console-line last:border-b-0 ${TEMPLATE_TABLE_GRID}`}
              >
                <span
                  className="overflow-hidden text-[13px] text-ellipsis whitespace-nowrap text-console-text"
                  title={item.name}
                >
                  {item.name}
                </span>
                <span
                  className="overflow-hidden font-console-mono text-xs text-ellipsis whitespace-nowrap text-console-muted"
                  title={item.id}
                >
                  {item.id}
                </span>
                <span
                  className="overflow-hidden font-console-mono text-xs text-ellipsis whitespace-nowrap text-console-muted"
                  title={item.image}
                >
                  {item.image}
                </span>
                <span className="font-console-mono text-[13px] text-console-text">
                  {item.sandboxCount ?? 0}
                </span>
                <span className="text-xs whitespace-nowrap text-console-muted max-[1100px]:hidden">
                  {formatUpdatedAt(item.updatedAt)}
                </span>
                <div className="text-right">
                  {mine ? (
                    <button
                      type="button"
                      className="cursor-pointer border-0 bg-transparent p-0 text-xs text-console-accent hover:text-console-text"
                      onClick={() => openEdit(item)}
                    >
                      编辑
                    </button>
                  ) : (
                    <span className="cursor-default text-console-muted">—</span>
                  )}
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