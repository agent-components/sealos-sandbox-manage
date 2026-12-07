import { useCallback, useEffect, useState } from 'react';
import { trpc } from '@/api/trpc';
import type { Template } from '@/modules/template/schema';
import { SandboxesConsolePagination } from '@/pages/sandboxes/components/SandboxesConsolePagination';
import '@/pages/sandboxes/sandboxes-console.css';
import { TemplateFormConsole } from './components/TemplateFormConsole';
import './templates-console.css';

const PAGE_SIZE = 10;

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
    <div className="templates-console">
      <header className="templates-console-header">
        <div className="templates-console-header-copy">
          <h1>模板</h1>
          <p>模板决定沙箱的镜像、资源和运行配置。</p>
        </div>
        <button type="button" className="templates-console-create" onClick={openCreate}>
          创建模板
        </button>
      </header>

      <section className="templates-console-table" aria-label="模板列表">
        <div className="templates-console-thead">
          <span>显示名称</span>
          <span>模板 ID</span>
          <span>镜像名</span>
          <span className="templates-console-col-count">沙箱数</span>
          <span className="templates-console-col-time">更新时间</span>
          <span className="templates-console-col-actions">操作</span>
        </div>

        {loading && list.length === 0 ? (
          <div className="templates-console-loading">加载中…</div>
        ) : error && list.length === 0 ? (
          <div className="templates-console-empty">{error}</div>
        ) : list.length === 0 ? (
          <div className="templates-console-empty">暂无模板，点击右上角创建。</div>
        ) : (
          list.map((item) => {
            const mine = Boolean(username) && item.owner === username;
            return (
              <div key={item.id} className="templates-console-row">
                <span className="templates-console-name" title={item.name}>
                  {item.name}
                </span>
                <span className="templates-console-id" title={item.id}>
                  {item.id}
                </span>
                <span className="templates-console-image" title={item.image}>
                  {item.image}
                </span>
                <span className="templates-console-count templates-console-col-count">
                  {item.sandboxCount ?? 0}
                </span>
                <span className="templates-console-time templates-console-col-time">
                  {formatUpdatedAt(item.updatedAt)}
                </span>
                <div className="templates-console-col-actions">
                  {mine ? (
                    <button
                      type="button"
                      className="templates-console-edit"
                      onClick={() => openEdit(item)}
                    >
                      编辑
                    </button>
                  ) : (
                    <span className="templates-console-edit-disabled">—</span>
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
