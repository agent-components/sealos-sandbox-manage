import { useState, type ReactNode } from 'react';
import { App as AntdApp } from 'antd';
import { parseEnvText } from '@/modules/env-text';
import {
  CPU_OPTIONS,
  MEMORY_OPTIONS,
} from '@/modules/sealos/resources';
import { sealosStorageName } from '@/modules/sealos/storage-name';
import type { Template } from '@/modules/template/schema';
import {
  formatSizeGi,
  parseSizeToGi,
} from '@/modules/template/schema';
import { trpc } from '@/api/trpc';
import {
  TEMPLATE_FORM_SECTIONS,
  emptyTemplateForm,
  freshPortDraft,
  freshStorageDraft,
  nextStoragePath,
  templateFormFromTemplate,
  templateFormToPayload,
  type TemplateFormSectionKey,
  type TemplateFormState,
} from '../template-form-model';
import '../template-form-console.css';

const PORT_PROTOCOLS = [
  { value: 'http', label: 'HTTP' },
  { value: 'grpc', label: 'GRPC' },
  { value: 'ws', label: 'WS' },
  { value: 'tcp', label: 'TCP' },
  { value: 'udp', label: 'UDP' },
  { value: 'sctp', label: 'SCTP' },
] as const;

type FieldErrors = Partial<
  Record<
    'name' | 'image' | 'registryServer' | 'registryUsername' | 'registryPassword' | 'createId',
    string
  >
>;

function Field({
  label,
  required,
  hint,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="template-form-console-field">
      <div className="template-form-console-label">
        {label}
        {required ? <span className="is-required"> *</span> : null}
      </div>
      {children}
      {error ? <div className="template-form-console-error">{error}</div> : null}
      {!error && hint ? <div className="template-form-console-hint">{hint}</div> : null}
    </div>
  );
}

export function TemplateFormConsole({
  template,
  onCancel,
  onSaved,
}: {
  template?: Template | null;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const { message } = AntdApp.useApp();
  const editingId = template?.id ?? null;
  const [section, setSection] = useState<TemplateFormSectionKey>('basic');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<TemplateFormState>(() =>
    template ? templateFormFromTemplate(template) : emptyTemplateForm(),
  );
  const [errors, setErrors] = useState<FieldErrors>({});

  function patch(partial: Partial<TemplateFormState>) {
    setForm((current) => ({ ...current, ...partial }));
  }

  function clearError(key: keyof FieldErrors) {
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  async function save() {
    const nextErrors: FieldErrors = {};
    if (!form.name.trim()) nextErrors.name = '请填写显示名称';
    if (!form.image.trim()) nextErrors.image = '请填写镜像名';
    if (form.privateImage) {
      if (!form.registryServer.trim()) nextErrors.registryServer = '请填写仓库地址';
      if (!form.registryUsername.trim()) nextErrors.registryUsername = '请填写用户名';
      if (!form.registryPassword) nextErrors.registryPassword = '请填写密码或 Token';
    }
    if (!editingId && form.createId.trim()) {
      if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(form.createId.trim()) || form.createId.trim().length > 48) {
        nextErrors.createId = 'ID 只能包含小写字母、数字和连字符，且首尾为字母或数字';
      }
    }

    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      if (nextErrors.name || nextErrors.createId) setSection('basic');
      else if (
        nextErrors.image ||
        nextErrors.registryServer ||
        nextErrors.registryUsername ||
        nextErrors.registryPassword
      ) {
        setSection('image');
      }
      return;
    }

    if (!form.ports.length) {
      setSection('network');
      message.error('至少配置一个网络端口');
      return;
    }

    const parsedEnv = parseEnvText(form.envText);
    if (!parsedEnv.ok) {
      setSection('env');
      message.error(parsedEnv.error);
      return;
    }

    setSaving(true);
    setErrors({});
    try {
      const payload = { ...templateFormToPayload(form), env: parsedEnv.env };
      if (editingId) {
        await trpc.templates.update.mutate({ id: editingId, patch: payload });
        message.success('模板已更新');
      } else {
        const createId = form.createId.trim();
        await trpc.templates.create.mutate({
          ...payload,
          ...(createId ? { id: createId } : {}),
          isPublic: form.isPublic,
        });
        message.success('模板已创建');
      }
      onSaved();
    } catch (err) {
      message.error(err instanceof Error ? err.message : '保存失败');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="template-form-console">
      <header className="template-form-console-header">
        <div className="template-form-console-header-copy">
          <h1>{editingId ? '编辑模板' : '创建模板'}</h1>
          <p>填写模板配置，保存后可用于创建沙箱。</p>
        </div>
        <div className="template-form-console-actions">
          <button
            type="button"
            className="template-form-console-btn template-form-console-btn-ghost"
            disabled={saving}
            onClick={onCancel}
          >
            取消
          </button>
          <button
            type="button"
            className="template-form-console-btn template-form-console-btn-primary"
            disabled={saving}
            onClick={() => void save()}
          >
            {saving ? '保存中…' : '保存'}
          </button>
        </div>
      </header>

      <div className="template-form-console-body">
        <nav className="template-form-console-nav" aria-label="模板配置分区">
          {TEMPLATE_FORM_SECTIONS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`template-form-console-nav-item${section === item.key ? ' is-active' : ''}`}
              onClick={() => setSection(item.key)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="template-form-console-panel">
          {section === 'basic' ? (
            <div className="template-form-console-fields">
              <Field
                label="模板 ID"
                hint={editingId ? undefined : '可自行填写，留空则保存时自动生成。'}
                error={errors.createId}
              >
                <input
                  className={`template-form-console-input${errors.createId ? ' is-invalid' : ''}`}
                  value={editingId ?? form.createId}
                  disabled={Boolean(editingId) || saving}
                  maxLength={48}
                  placeholder="可填写，或保存时自动生成"
                  onChange={(e) => {
                    clearError('createId');
                    patch({ createId: e.target.value });
                  }}
                />
              </Field>
              <Field label="显示名称" required error={errors.name}>
                <input
                  className={`template-form-console-input${errors.name ? ' is-invalid' : ''}`}
                  value={form.name}
                  disabled={saving}
                  maxLength={64}
                  placeholder="请输入显示名称"
                  onChange={(e) => {
                    clearError('name');
                    patch({ name: e.target.value });
                  }}
                />
              </Field>
              <Field label="描述">
                <input
                  className="template-form-console-input"
                  value={form.description}
                  disabled={saving}
                  maxLength={200}
                  placeholder="说明这个模板的用途"
                  onChange={(e) => patch({ description: e.target.value })}
                />
              </Field>
            </div>
          ) : null}

          {section === 'image' ? (
            <div className="template-form-console-fields">
              <Field label="镜像名" required error={errors.image}>
                <input
                  className={`template-form-console-input${errors.image ? ' is-invalid' : ''}`}
                  value={form.image}
                  disabled={saving}
                  maxLength={256}
                  placeholder="例如 python:3.12-slim"
                  onChange={(e) => {
                    clearError('image');
                    patch({ image: e.target.value });
                  }}
                />
              </Field>
              <Field label="私有镜像">
                <div className="template-form-console-switch-row">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.privateImage}
                    className={`template-form-console-switch${form.privateImage ? ' is-on' : ''}`}
                    disabled={saving}
                    onClick={() => patch({ privateImage: !form.privateImage })}
                  />
                  <span className="template-form-console-switch-hint">
                    开启后需填写仓库地址、用户名和密码或 Token
                  </span>
                </div>
              </Field>
              {form.privateImage ? (
                <>
                  <Field label="仓库地址" required error={errors.registryServer}>
                    <input
                      className={`template-form-console-input${errors.registryServer ? ' is-invalid' : ''}`}
                      value={form.registryServer}
                      disabled={saving}
                      placeholder="请输入仓库地址"
                      onChange={(e) => {
                        clearError('registryServer');
                        patch({ registryServer: e.target.value });
                      }}
                    />
                  </Field>
                  <Field label="用户名" required error={errors.registryUsername}>
                    <input
                      className={`template-form-console-input${errors.registryUsername ? ' is-invalid' : ''}`}
                      value={form.registryUsername}
                      disabled={saving}
                      placeholder="请输入用户名"
                      onChange={(e) => {
                        clearError('registryUsername');
                        patch({ registryUsername: e.target.value });
                      }}
                    />
                  </Field>
                  <Field label="密码 / Token" required error={errors.registryPassword}>
                    <input
                      type="password"
                      className={`template-form-console-input${errors.registryPassword ? ' is-invalid' : ''}`}
                      value={form.registryPassword}
                      disabled={saving}
                      placeholder="请输入密码或 Token"
                      onChange={(e) => {
                        clearError('registryPassword');
                        patch({ registryPassword: e.target.value });
                      }}
                    />
                  </Field>
                </>
              ) : null}
            </div>
          ) : null}

          {section === 'command' ? (
            <div className="template-form-console-fields">
              <Field label="Command">
                <input
                  className="template-form-console-input"
                  value={form.command}
                  disabled={saving}
                  placeholder="node（可留空）"
                  onChange={(e) => patch({ command: e.target.value })}
                />
              </Field>
              <Field label="Args">
                <input
                  className="template-form-console-input"
                  value={form.argsText}
                  disabled={saving}
                  placeholder="server.js --port 3000"
                  onChange={(e) => patch({ argsText: e.target.value })}
                />
              </Field>
            </div>
          ) : null}

          {section === 'resources' ? (
            <div className="template-form-console-fields">
              <Field label="实例数">
                <div className="template-form-console-stepper">
                  <button
                    type="button"
                    disabled={saving || form.replicas <= 1}
                    onClick={() => patch({ replicas: Math.max(1, form.replicas - 1) })}
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={form.replicas}
                    disabled={saving}
                    onChange={(e) =>
                      patch({
                        replicas: Math.min(20, Math.max(1, Number(e.target.value) || 1)),
                      })
                    }
                  />
                  <button
                    type="button"
                    disabled={saving || form.replicas >= 20}
                    onClick={() => patch({ replicas: Math.min(20, form.replicas + 1) })}
                  >
                    +
                  </button>
                </div>
              </Field>
              <Field label="CPU">
                <select
                  className="template-form-console-select"
                  value={form.resources.cpu}
                  disabled={saving}
                  onChange={(e) =>
                    patch({
                      resources: {
                        ...form.resources,
                        cpu: Number(e.target.value),
                      },
                    })
                  }
                >
                  {CPU_OPTIONS.map((cpu) => (
                    <option key={cpu} value={cpu}>
                      {cpu} 核
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="内存">
                <select
                  className="template-form-console-select"
                  value={form.resources.memoryGi}
                  disabled={saving}
                  onChange={(e) =>
                    patch({
                      resources: {
                        ...form.resources,
                        memoryGi: Number(e.target.value),
                      },
                    })
                  }
                >
                  {MEMORY_OPTIONS.map((item) => (
                    <option key={item.gi} value={item.gi}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="空闲关机">
                <div className="template-form-console-switch-row">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.autoShutdown}
                    className={`template-form-console-switch${form.autoShutdown ? ' is-on' : ''}`}
                    disabled={saving}
                    onClick={() => patch({ autoShutdown: !form.autoShutdown })}
                  />
                  <span className="template-form-console-switch-hint">启用空闲自动关机</span>
                </div>
                {form.autoShutdown ? (
                  <div className="template-form-console-inline" style={{ marginTop: 10 }}>
                    <span>空闲超过</span>
                    <input
                      className="template-form-console-input"
                      type="number"
                      min={5}
                      max={10080}
                      value={form.idleMinutes}
                      disabled={saving}
                      onChange={(e) =>
                        patch({
                          idleMinutes: Math.min(
                            10080,
                            Math.max(5, Number(e.target.value) || 5),
                          ),
                        })
                      }
                    />
                    <span>分钟后关机</span>
                  </div>
                ) : null}
              </Field>
            </div>
          ) : null}

          {section === 'network' ? (
            <div className="template-form-console-fields">
              <div className="template-form-console-table">
                <div className="template-form-console-thead template-form-console-ports">
                  <span>端口号</span>
                  <span>协议</span>
                  <span>公网访问</span>
                  <span />
                </div>
                {form.ports.map((port, index) => (
                  <div key={port.key} className="template-form-console-row template-form-console-ports">
                    <input
                      className="template-form-console-input"
                      type="number"
                      min={1}
                      max={65535}
                      value={port.number}
                      disabled={saving}
                      onChange={(e) => {
                        const ports = [...form.ports];
                        ports[index] = {
                          ...ports[index]!,
                          number: Number(e.target.value) || 80,
                        };
                        patch({ ports });
                      }}
                    />
                    <select
                      className="template-form-console-select"
                      value={port.protocol}
                      disabled={saving}
                      onChange={(e) => {
                        const ports = [...form.ports];
                        ports[index] = {
                          ...ports[index]!,
                          protocol: e.target.value as typeof port.protocol,
                        };
                        patch({ ports });
                      }}
                    >
                      {PORT_PROTOCOLS.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={port.isPublic}
                      className={`template-form-console-switch${port.isPublic ? ' is-on' : ''}`}
                      disabled={saving}
                      onClick={() => {
                        const ports = [...form.ports];
                        ports[index] = {
                          ...ports[index]!,
                          isPublic: !ports[index]!.isPublic,
                        };
                        patch({ ports });
                      }}
                    />
                    <button
                      type="button"
                      className="template-form-console-link"
                      disabled={saving || form.ports.length <= 1}
                      onClick={() =>
                        patch({ ports: form.ports.filter((_, i) => i !== index) })
                      }
                    >
                      删除
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="template-form-console-add"
                disabled={saving}
                onClick={() =>
                  patch({
                    ports: [
                      ...form.ports,
                      freshPortDraft({
                        number: 80,
                        protocol: 'http',
                        isPublic: true,
                      }),
                    ],
                  })
                }
              >
                添加端口
              </button>
            </div>
          ) : null}

          {section === 'storage' ? (
            <div className="template-form-console-fields">
              <div className="template-form-console-table">
                <div className="template-form-console-thead template-form-console-storage">
                  <span>挂载路径</span>
                  <span>容量 (Gi)</span>
                  <span />
                </div>
                {form.storage.length === 0 ? (
                  <div className="template-form-console-row" style={{ minHeight: 64 }}>
                    <span className="template-form-console-empty">暂无目录映射</span>
                  </div>
                ) : (
                  form.storage.map((item, index) => (
                    <div
                      key={item.key}
                      className="template-form-console-row template-form-console-storage"
                    >
                      <input
                        className="template-form-console-input"
                        value={item.path}
                        disabled={saving}
                        placeholder="/data"
                        onChange={(e) => {
                          const storage = [...form.storage];
                          storage[index] = {
                            ...storage[index]!,
                            path: e.target.value,
                            name: sealosStorageName(e.target.value),
                          };
                          patch({ storage });
                        }}
                      />
                      <input
                        className="template-form-console-input"
                        type="number"
                        min={1}
                        max={1000}
                        value={parseSizeToGi(item.size)}
                        disabled={saving}
                        onChange={(e) => {
                          const storage = [...form.storage];
                          storage[index] = {
                            ...storage[index]!,
                            size: formatSizeGi(Number(e.target.value) || 1),
                          };
                          patch({ storage });
                        }}
                      />
                      <button
                        type="button"
                        className="template-form-console-link"
                        disabled={saving}
                        onClick={() =>
                          patch({
                            storage: form.storage.filter((_, i) => i !== index),
                          })
                        }
                      >
                        删除
                      </button>
                    </div>
                  ))
                )}
              </div>
              <button
                type="button"
                className="template-form-console-add"
                disabled={saving}
                onClick={() => {
                  const path = nextStoragePath(form.storage.length);
                  patch({
                    storage: [
                      ...form.storage,
                      freshStorageDraft({
                        path,
                        size: '1Gi',
                        name: sealosStorageName(path),
                      }),
                    ],
                  });
                }}
              >
                添加存储
              </button>
            </div>
          ) : null}

          {section === 'configMap' ? (
            <div className="template-form-console-fields">
              {form.configMap.length === 0 ? (
                <div className="template-form-console-empty">暂无文件映射</div>
              ) : (
                form.configMap.map((item, index) => (
                  <div key={index} className="template-form-console-config-card">
                    <div className="template-form-console-config-head">
                      <input
                        className="template-form-console-input"
                        value={item.path}
                        disabled={saving}
                        placeholder="挂载路径，如 /etc/nginx/nginx.conf"
                        onChange={(e) => {
                          const configMap = [...form.configMap];
                          configMap[index] = {
                            ...configMap[index]!,
                            path: e.target.value,
                          };
                          patch({ configMap });
                        }}
                      />
                      <button
                        type="button"
                        className="template-form-console-link"
                        disabled={saving}
                        onClick={() =>
                          patch({
                            configMap: form.configMap.filter((_, i) => i !== index),
                          })
                        }
                      >
                        删除
                      </button>
                    </div>
                    <textarea
                      className="template-form-console-textarea"
                      value={item.value}
                      disabled={saving}
                      placeholder="文件内容"
                      onChange={(e) => {
                        const configMap = [...form.configMap];
                        configMap[index] = {
                          ...configMap[index]!,
                          value: e.target.value,
                        };
                        patch({ configMap });
                      }}
                    />
                  </div>
                ))
              )}
              <button
                type="button"
                className="template-form-console-add"
                disabled={saving}
                onClick={() =>
                  patch({
                    configMap: [...form.configMap, { path: '', value: '' }],
                  })
                }
              >
                添加文件映射
              </button>
            </div>
          ) : null}

          {section === 'env' ? (
            <div className="template-form-console-fields">
              <Field
                label="环境变量"
                hint="每行一个 KEY=VALUE，以 # 开头的行为注释。"
              >
                <textarea
                  className="template-form-console-textarea"
                  value={form.envText}
                  disabled={saving}
                  placeholder={'KEY=value\n# comment'}
                  rows={14}
                  onChange={(e) => patch({ envText: e.target.value })}
                />
              </Field>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
