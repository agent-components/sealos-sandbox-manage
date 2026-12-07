import { useCallback, useEffect, useState } from 'react';
import { App as AntdApp } from 'antd';
import { trpc } from '@/api/trpc';
import { memoryLabel } from '@/modules/sealos/resources';
import type { Sandbox } from '@/modules/sandbox/schema';
import { SandboxStatusPill } from './SandboxStatusPill';
import '../sandbox-detail-console.css';

const SECTIONS = [
  { key: 'basic', label: '基本信息' },
  { key: 'image', label: '镜像配置' },
  { key: 'command', label: '运行命令' },
  { key: 'resources', label: '资源配置' },
  { key: 'network', label: '网络配置' },
  { key: 'storage', label: '目录映射' },
  { key: 'configMap', label: '文件映射' },
  { key: 'env', label: '环境变量' },
] as const;

type SectionKey = (typeof SECTIONS)[number]['key'];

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

function formatUpTime(value?: string) {
  if (!value?.trim()) return '—';
  return value.trim();
}

export function SandboxDetailConsole({
  sandboxId,
  onBack,
  onChanged,
}: {
  sandboxId: string;
  onBack: () => void;
  onChanged: () => void;
}) {
  const { message, modal } = AntdApp.useApp();
  const [section, setSection] = useState<SectionKey>('basic');
  const [sandbox, setSandbox] = useState<Sandbox | null>(null);
  const [templateName, setTemplateName] = useState('');
  const [templateDescription, setTemplateDescription] = useState('');
  const [logs, setLogs] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<'stop' | 'resume' | 'delete' | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await trpc.sandboxes.get.query({ id: sandboxId });
      setSandbox(res.sandbox);
      setError('');
      const templateId = res.sandbox.templateId;
      if (templateId) {
        void trpc.templates.get
          .query({ id: templateId })
          .then((tplRes) => {
            setTemplateName(tplRes.template.name || templateId);
            setTemplateDescription(tplRes.template.description ?? '');
          })
          .catch(() => {
            setTemplateName(templateId);
            setTemplateDescription('');
          });
      } else {
        setTemplateName('');
        setTemplateDescription('');
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, [sandboxId]);

  const loadLogs = useCallback(async () => {
    try {
      const res = await trpc.sandboxes.logs.query({
        id: sandboxId,
        tailLines: 200,
      });
      setLogs(res.logs?.trim() || '');
    } catch {
      setLogs('');
    }
  }, [sandboxId]);

  useEffect(() => {
    setLoading(true);
    void load();
    void loadLogs();
    const timer = window.setInterval(() => {
      void load();
      void loadLogs();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [load, loadLogs]);

  async function stopSandbox() {
    setBusy('stop');
    try {
      await trpc.sandboxes.stop.mutate({ id: sandboxId });
      message.success('已停止');
      await load();
      onChanged();
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '停止失败');
    } finally {
      setBusy(null);
    }
  }

  async function resumeSandbox() {
    setBusy('resume');
    try {
      await trpc.sandboxes.resume.mutate({ id: sandboxId });
      message.success('已启动');
      await load();
      onChanged();
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '启动失败');
    } finally {
      setBusy(null);
    }
  }

  function confirmDelete() {
    modal.confirm({
      title: '回收沙箱？',
      content: '回收后不可恢复，请确认。',
      okText: '回收',
      okButtonProps: { danger: true },
      cancelText: '取消',
      onOk: async () => {
        setBusy('delete');
        try {
          await trpc.sandboxes.delete.mutate({ id: sandboxId });
          message.success('已回收');
          onChanged();
          onBack();
        } catch (caught) {
          message.error(caught instanceof Error ? caught.message : '回收失败');
          throw caught;
        } finally {
          setBusy(null);
        }
      },
    });
  }

  if (loading && !sandbox) {
    return <div className="sandbox-detail-console-loading">加载中…</div>;
  }

  if (error && !sandbox) {
    return (
      <div className="sandbox-detail-console">
        <header className="sandbox-detail-console-header">
          <div className="sandbox-detail-console-header-copy">
            <h1>沙箱详情</h1>
            <p className="sandbox-detail-console-error">{error}</p>
          </div>
          <button type="button" className="sandbox-detail-console-back" onClick={onBack}>
            返回
          </button>
        </header>
      </div>
    );
  }

  if (!sandbox) return null;

  const title = sandbox.name?.trim() || sandbox.id;
  const canStop = sandbox.state === 'running' || sandbox.state === 'starting';
  const canResume = sandbox.state === 'stopped' || sandbox.state === 'error';
  const envLines = (sandbox.env ?? [])
    .map((item) => `${item.name}=${item.value ?? ''}`)
    .join('\n');

  return (
    <div className="sandbox-detail-console">
      <header className="sandbox-detail-console-header">
        <div className="sandbox-detail-console-header-copy">
          <h1>沙箱详情</h1>
          <p>查看完整配置、输出，并执行停止、启动或回收。</p>
        </div>
        <button type="button" className="sandbox-detail-console-back" onClick={onBack}>
          返回列表
        </button>
      </header>

      <div className="sandbox-detail-console-body">
        <nav className="sandbox-detail-console-nav" aria-label="沙箱详情分区">
          {SECTIONS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`sandbox-detail-console-nav-item${section === item.key ? ' is-active' : ''}`}
              onClick={() => setSection(item.key)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sandbox-detail-console-panel">
          {section === 'basic' ? (
            <>
              <div className="sandbox-detail-console-title-row">
                <div className="sandbox-detail-console-title">
                  <div className="sandbox-detail-console-name-row">
                    <span className="sandbox-detail-console-name">{title}</span>
                    <SandboxStatusPill state={sandbox.state} />
                  </div>
                  <div className="sandbox-detail-console-id">{sandbox.id}</div>
                </div>
                <div className="sandbox-detail-console-actions">
                  {canStop ? (
                    <button
                      type="button"
                      className="sandbox-detail-console-btn sandbox-detail-console-btn-ghost"
                      disabled={busy !== null}
                      onClick={() => void stopSandbox()}
                    >
                      {busy === 'stop' ? '停止中…' : '停止'}
                    </button>
                  ) : null}
                  {canResume ? (
                    <button
                      type="button"
                      className="sandbox-detail-console-btn sandbox-detail-console-btn-ghost"
                      disabled={busy !== null}
                      onClick={() => void resumeSandbox()}
                    >
                      {busy === 'resume' ? '启动中…' : '启动'}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="sandbox-detail-console-btn sandbox-detail-console-btn-danger"
                    disabled={busy !== null}
                    onClick={confirmDelete}
                  >
                    回收
                  </button>
                </div>
              </div>

              <div className="sandbox-detail-console-meta">
                <div className="sandbox-detail-console-field">
                  <div className="sandbox-detail-console-label">模板</div>
                  <div className="sandbox-detail-console-value">
                    {templateName || sandbox.templateId || '—'}
                  </div>
                </div>
                <div className="sandbox-detail-console-field">
                  <div className="sandbox-detail-console-label">模板 ID</div>
                  <div className="sandbox-detail-console-value sandbox-detail-console-value-mono">
                    {sandbox.templateId || '—'}
                  </div>
                </div>
                <div className="sandbox-detail-console-field">
                  <div className="sandbox-detail-console-label">创建时间</div>
                  <div className="sandbox-detail-console-value">
                    {formatCreatedAt(sandbox.createdAt)}
                  </div>
                </div>
                <div className="sandbox-detail-console-field">
                  <div className="sandbox-detail-console-label">运行时长</div>
                  <div className="sandbox-detail-console-value sandbox-detail-console-value-mono">
                    {formatUpTime(sandbox.upTime)}
                  </div>
                </div>
              </div>

              <div className="sandbox-detail-console-field" style={{ marginBottom: 22 }}>
                <div className="sandbox-detail-console-label">标签</div>
                <div className="sandbox-detail-console-tags">
                  {sandbox.tags.length > 0 ? (
                    sandbox.tags.map((tag) => (
                      <span key={tag} className="sandbox-detail-console-tag">
                        {tag}
                      </span>
                    ))
                  ) : (
                    <span className="sandbox-detail-console-empty">—</span>
                  )}
                </div>
              </div>

              <div className="sandbox-detail-console-field">
                <div className="sandbox-detail-console-label">描述</div>
                <div className="sandbox-detail-console-value">
                  {templateDescription || '—'}
                </div>
              </div>

              <div className="sandbox-detail-console-block">
                <div className="sandbox-detail-console-block-title">输出</div>
                <pre
                  className={`sandbox-detail-console-output${logs ? '' : ' is-empty'}`}
                >
                  {logs || '暂无输出'}
                </pre>
              </div>
            </>
          ) : null}

          {section === 'image' ? (
            <div className="sandbox-detail-console-kv">
              <div className="sandbox-detail-console-kv-item">
                <div className="sandbox-detail-console-label">镜像名</div>
                <div className="sandbox-detail-console-value sandbox-detail-console-value-mono">
                  {sandbox.image || '—'}
                </div>
              </div>
              <div className="sandbox-detail-console-kv-item">
                <div className="sandbox-detail-console-label">私有镜像仓库</div>
                <div className="sandbox-detail-console-value">
                  {sandbox.imageRegistry ? (
                    <>
                      <div className="sandbox-detail-console-value-mono">
                        {sandbox.imageRegistry.serverAddress || '已配置'}
                      </div>
                      {sandbox.imageRegistry.username ? (
                        <div className="sandbox-detail-console-empty" style={{ marginTop: 4 }}>
                          用户 {sandbox.imageRegistry.username}
                        </div>
                      ) : null}
                    </>
                  ) : (
                    '—'
                  )}
                </div>
              </div>
            </div>
          ) : null}

          {section === 'command' ? (
            <div className="sandbox-detail-console-kv">
              <div className="sandbox-detail-console-kv-item">
                <div className="sandbox-detail-console-label">Command</div>
                <div className="sandbox-detail-console-value sandbox-detail-console-value-mono">
                  {sandbox.launchCommand?.command?.trim() || '—'}
                </div>
              </div>
              <div className="sandbox-detail-console-kv-item">
                <div className="sandbox-detail-console-label">Args</div>
                <div className="sandbox-detail-console-value sandbox-detail-console-value-mono">
                  {(sandbox.launchCommand?.args ?? []).join(' ') || '—'}
                </div>
              </div>
            </div>
          ) : null}

          {section === 'resources' ? (
            <div className="sandbox-detail-console-kv">
              <div className="sandbox-detail-console-kv-item">
                <div className="sandbox-detail-console-label">CPU</div>
                <div className="sandbox-detail-console-value">{sandbox.cpu} 核</div>
              </div>
              <div className="sandbox-detail-console-kv-item">
                <div className="sandbox-detail-console-label">内存</div>
                <div className="sandbox-detail-console-value">
                  {memoryLabel(sandbox.memoryGi)}
                </div>
              </div>
              <div className="sandbox-detail-console-kv-item">
                <div className="sandbox-detail-console-label">实例数</div>
                <div className="sandbox-detail-console-value">{sandbox.replicas}</div>
              </div>
              <div className="sandbox-detail-console-kv-item">
                <div className="sandbox-detail-console-label">空闲关机</div>
                <div className="sandbox-detail-console-value">
                  {sandbox.autoShutdown
                    ? `空闲超过 ${sandbox.idleMinutes} 分钟后关机`
                    : '未启用'}
                </div>
              </div>
            </div>
          ) : null}

          {section === 'network' ? (
            (sandbox.ports ?? []).length === 0 ? (
              <div className="sandbox-detail-console-empty">暂无网络配置</div>
            ) : (
              <div className="sandbox-detail-console-table">
                <div className="sandbox-detail-console-thead sandbox-detail-console-ports">
                  <span>端口</span>
                  <span>协议</span>
                  <span>公网地址</span>
                  <span>内网地址</span>
                </div>
                {(sandbox.ports ?? []).map((port, index) => (
                  <div
                    key={`${port.number}-${index}`}
                    className="sandbox-detail-console-row sandbox-detail-console-ports"
                  >
                    <span>{port.number}</span>
                    <span>{(port.protocol || 'http').toUpperCase()}</span>
                    <span className="sandbox-detail-console-value-mono">
                      {port.publicAddress || '—'}
                    </span>
                    <span className="sandbox-detail-console-value-mono">
                      {port.privateAddress || '—'}
                    </span>
                  </div>
                ))}
              </div>
            )
          ) : null}

          {section === 'storage' ? (
            (sandbox.storage ?? []).length === 0 ? (
              <div className="sandbox-detail-console-empty">暂无目录映射</div>
            ) : (
              <div className="sandbox-detail-console-table">
                <div className="sandbox-detail-console-thead sandbox-detail-console-storage">
                  <span>挂载路径</span>
                  <span>容量</span>
                </div>
                {(sandbox.storage ?? []).map((item, index) => (
                  <div
                    key={`${item.path}-${index}`}
                    className="sandbox-detail-console-row sandbox-detail-console-storage"
                  >
                    <span className="sandbox-detail-console-value-mono">{item.path}</span>
                    <span>{item.size || '—'}</span>
                  </div>
                ))}
              </div>
            )
          ) : null}

          {section === 'configMap' ? (
            (sandbox.configMap ?? []).length === 0 ? (
              <div className="sandbox-detail-console-empty">暂无文件映射</div>
            ) : (
              <div className="sandbox-detail-console-kv">
                {(sandbox.configMap ?? []).map((item, index) => (
                  <div key={`${item.path}-${index}`} className="sandbox-detail-console-kv-item">
                    <div className="sandbox-detail-console-label">{item.path || '未命名路径'}</div>
                    <pre className="sandbox-detail-console-output">
                      {item.value || '（空）'}
                    </pre>
                  </div>
                ))}
              </div>
            )
          ) : null}

          {section === 'env' ? (
            <pre
              className={`sandbox-detail-console-output${envLines ? '' : ' is-empty'}`}
            >
              {envLines || '暂无环境变量'}
            </pre>
          ) : null}
        </div>
      </div>
    </div>
  );
}
