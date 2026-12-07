import { useState, type ReactNode } from 'react';
import { App as AntdApp } from 'antd';
import { cn } from '@/lib/cn';
import { ConsoleSelect } from '@/components/console/ConsoleSelect';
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

export const tfcRoot =
  'flex min-h-full flex-col gap-5 text-console-text';

export const tfcHeader =
  'flex items-start justify-between gap-6';

export const tfcHeaderCopy = 'flex min-w-0 flex-col gap-2.5';

export const tfcHeaderTitle =
  'm-0 text-[22px] font-semibold leading-[1.15] tracking-[-0.3px] text-console-text';

export const tfcHeaderDesc =
  'm-0 text-[13px] leading-[1.55] text-console-muted';

export const tfcActions = 'flex shrink-0 gap-2.5';

const tfcBtn =
  'h-9 cursor-pointer rounded-[2px] px-4 text-[13px] leading-none outline-none disabled:cursor-not-allowed disabled:opacity-[0.55]';

export const tfcBtnGhost = cn(
  tfcBtn,
  'border border-console-line bg-console-panel font-medium text-console-text hover:enabled:border-console-muted',
);

export const tfcBtnPrimary = cn(
  tfcBtn,
  'border-0 bg-console-accent font-semibold text-console-bg hover:enabled:brightness-105',
);

export const tfcBody =
  'grid min-h-0 flex-1 grid-cols-[180px_minmax(0,1fr)] items-start gap-4 max-[960px]:grid-cols-1';

export const tfcNav = cn(
  'flex min-h-[480px] flex-col gap-0.5 border border-console-line rounded-[2px] py-1',
  'max-[960px]:min-h-0 max-[960px]:flex-row max-[960px]:flex-wrap max-[960px]:gap-1 max-[960px]:p-2',
);

export function tfcNavItem(active: boolean) {
  return cn(
    'relative mx-1 flex h-9 cursor-pointer items-center rounded-[2px] border-0 bg-transparent px-3 text-left text-[13px] text-console-muted outline-none hover:text-console-text max-[960px]:m-0',
    active &&
      "bg-console-panel font-medium text-console-text before:absolute before:left-0 before:top-2 before:h-5 before:w-0.5 before:bg-console-accent before:content-[''] max-[960px]:before:hidden",
  );
}

export const tfcPanel = 'min-w-0 py-1 pb-6';

export const tfcFields = 'flex max-w-[964px] flex-col gap-[22px]';

export const tfcField = 'flex flex-col gap-2';

export const tfcLabel = 'text-xs font-medium text-console-muted';

export const tfcRequired = 'text-console-danger';

export const tfcHint = 'text-[11px] text-console-muted';

export const tfcError = 'text-xs text-console-danger';

export const tfcInput = cn(
  'box-border h-10 w-full rounded-[2px] border border-console-line bg-console-panel px-3 font-console-mono text-[13px] text-console-text outline-none',
  'placeholder:font-console placeholder:text-console-placeholder',
  'focus:border-console-accent disabled:cursor-not-allowed disabled:opacity-70',
);

export const tfcTextarea = cn(
  'box-border min-h-[120px] w-full resize-y rounded-[2px] border border-console-line bg-console-panel px-3 py-2.5 font-console-mono text-[13px] leading-normal text-console-text outline-none',
  'placeholder:font-console placeholder:text-console-placeholder',
  'focus:border-console-accent disabled:cursor-not-allowed disabled:opacity-70',
);

export const tfcSwitchRow = 'flex items-center gap-3';

export function tfcSwitch(on: boolean) {
  return cn(
    "relative box-border h-6 w-11 shrink-0 cursor-pointer rounded-xl border-2 border-console-placeholder bg-console-line p-0 outline-none transition-[background,border-color] duration-150 ease-in-out after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow-[0_1px_3px_rgba(0,0,0,0.45)] after:transition-transform after:duration-150 after:ease-in-out after:content-['']",
    on &&
      'border-console-accent bg-console-accent after:translate-x-5',
  );
}

export const tfcSwitchHint = 'text-[13px] text-console-text';

export const tfcStepper =
  'inline-flex items-stretch overflow-hidden rounded-[2px] border border-console-line';

export const tfcStepperBtn =
  'w-9 cursor-pointer border-0 bg-console-panel text-console-text outline-none disabled:cursor-not-allowed disabled:opacity-40';

export const tfcStepperInput =
  'h-9 w-16 border-0 border-x border-console-line bg-console-panel text-center font-console-mono text-[13px] text-console-text outline-none';

export const tfcInline =
  'flex flex-wrap items-center gap-2 text-[13px] text-console-muted';

export const tfcInlineInput = cn(tfcInput, 'h-9 w-[88px]');

export const tfcTable =
  'flex flex-col overflow-hidden rounded-[2px] border border-console-line';

export const tfcThead =
  'grid h-9 items-center gap-3 border-b border-console-line px-3 text-[11px] text-console-muted';

export const tfcRow =
  'grid min-h-[52px] items-center gap-3 border-b border-console-line px-3 last:border-b-0';

export const tfcPortsGrid =
  'grid-cols-[120px_140px_100px_64px] max-[960px]:grid-cols-[1fr_1fr_80px_56px]';

export const tfcStorageGrid = 'grid-cols-[1fr_140px_64px]';

export const tfcLink =
  'cursor-pointer border-0 bg-transparent p-0 text-xs text-console-danger outline-none disabled:cursor-not-allowed disabled:opacity-40';

export const tfcAdd =
  'mt-3 h-9 w-full cursor-pointer rounded-[2px] border border-dashed border-console-line bg-transparent text-[13px] text-console-muted outline-none hover:enabled:border-console-accent hover:enabled:text-console-accent';

export const tfcConfigCard =
  'flex flex-col gap-2.5 rounded-[2px] border border-console-line bg-console-panel p-3';

export const tfcConfigHead = 'flex items-center gap-3';

export const tfcEmpty = 'text-[13px] text-console-muted';

export const sandboxLoading =
  'flex min-h-[240px] items-center justify-center text-[13px] text-console-muted';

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
    <div className={tfcField}>
      <div className={tfcLabel}>
        {label}
        {required ? <span className={tfcRequired}> *</span> : null}
      </div>
      {children}
      {error ? <div className={tfcError}>{error}</div> : null}
      {!error && hint ? <div className={tfcHint}>{hint}</div> : null}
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
    <div className={tfcRoot}>
      <header className={tfcHeader}>
        <div className={tfcHeaderCopy}>
          <h1 className={tfcHeaderTitle}>{editingId ? '编辑模板' : '创建模板'}</h1>
          <p className={tfcHeaderDesc}>填写模板配置，保存后可用于创建沙箱。</p>
        </div>
        <div className={tfcActions}>
          <button
            type="button"
            className={tfcBtnGhost}
            disabled={saving}
            onClick={onCancel}
          >
            取消
          </button>
          <button
            type="button"
            className={tfcBtnPrimary}
            disabled={saving}
            onClick={() => void save()}
          >
            {saving ? '保存中…' : '保存'}
          </button>
        </div>
      </header>

      <div className={tfcBody}>
        <nav className={tfcNav} aria-label="模板配置分区">
          {TEMPLATE_FORM_SECTIONS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={tfcNavItem(section === item.key)}
              onClick={() => setSection(item.key)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className={tfcPanel}>
          {section === 'basic' ? (
            <div className={tfcFields}>
              <Field
                label="模板 ID"
                hint={editingId ? undefined : '可自行填写，留空则保存时自动生成。'}
                error={errors.createId}
              >
                <input
                  className={cn(tfcInput, errors.createId && 'border-console-danger')}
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
                  className={cn(tfcInput, errors.name && 'border-console-danger')}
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
                  className={tfcInput}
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
            <div className={tfcFields}>
              <Field label="镜像名" required error={errors.image}>
                <input
                  className={cn(tfcInput, errors.image && 'border-console-danger')}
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
                <div className={tfcSwitchRow}>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.privateImage}
                    className={tfcSwitch(form.privateImage)}
                    disabled={saving}
                    onClick={() => patch({ privateImage: !form.privateImage })}
                  />
                  <span className={tfcSwitchHint}>
                    开启后需填写仓库地址、用户名和密码或 Token
                  </span>
                </div>
              </Field>
              {form.privateImage ? (
                <>
                  <Field label="仓库地址" required error={errors.registryServer}>
                    <input
                      className={cn(tfcInput, errors.registryServer && 'border-console-danger')}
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
                      className={cn(tfcInput, errors.registryUsername && 'border-console-danger')}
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
                      className={cn(tfcInput, errors.registryPassword && 'border-console-danger')}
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
            <div className={tfcFields}>
              <Field label="Command">
                <input
                  className={tfcInput}
                  value={form.command}
                  disabled={saving}
                  placeholder="node（可留空）"
                  onChange={(e) => patch({ command: e.target.value })}
                />
              </Field>
              <Field label="Args">
                <input
                  className={tfcInput}
                  value={form.argsText}
                  disabled={saving}
                  placeholder="server.js --port 3000"
                  onChange={(e) => patch({ argsText: e.target.value })}
                />
              </Field>
            </div>
          ) : null}

          {section === 'resources' ? (
            <div className={tfcFields}>
              <Field label="实例数">
                <div className={tfcStepper}>
                  <button
                    type="button"
                    className={tfcStepperBtn}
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
                    className={tfcStepperInput}
                    onChange={(e) =>
                      patch({
                        replicas: Math.min(20, Math.max(1, Number(e.target.value) || 1)),
                      })
                    }
                  />
                  <button
                    type="button"
                    className={tfcStepperBtn}
                    disabled={saving || form.replicas >= 20}
                    onClick={() => patch({ replicas: Math.min(20, form.replicas + 1) })}
                  >
                    +
                  </button>
                </div>
              </Field>
              <Field label="CPU">
                <ConsoleSelect
                  value={form.resources.cpu}
                  disabled={saving}
                  options={CPU_OPTIONS.map((cpu) => ({
                    value: cpu,
                    label: `${cpu} 核`,
                  }))}
                  onChange={(cpu) =>
                    patch({
                      resources: {
                        ...form.resources,
                        cpu,
                      },
                    })
                  }
                />
              </Field>
              <Field label="内存">
                <ConsoleSelect
                  value={form.resources.memoryGi}
                  disabled={saving}
                  options={MEMORY_OPTIONS.map((item) => ({
                    value: item.gi,
                    label: item.label,
                  }))}
                  onChange={(memoryGi) =>
                    patch({
                      resources: {
                        ...form.resources,
                        memoryGi,
                      },
                    })
                  }
                />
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
                      className={tfcInput}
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
            <div className={tfcFields}>
              <div className={tfcTable}>
                <div className={cn(tfcThead, tfcPortsGrid)}>
                  <span>端口号</span>
                  <span>协议</span>
                  <span>公网访问</span>
                  <span />
                </div>
                {form.ports.map((port, index) => (
                  <div key={port.key} className="template-form-console-row template-form-console-ports">
                    <input
                      className={tfcInput}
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
                    <ConsoleSelect
                      value={port.protocol}
                      disabled={saving}
                      options={PORT_PROTOCOLS.map((item) => ({
                        value: item.value,
                        label: item.label,
                      }))}
                      onChange={(protocol) => {
                        const ports = [...form.ports];
                        ports[index] = {
                          ...ports[index]!,
                          protocol,
                        };
                        patch({ ports });
                      }}
                    />
                    <button
                      type="button"
                      role="switch"
                      aria-checked={port.isPublic}
                      className={tfcSwitch(port.isPublic)}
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
                      className={tfcLink}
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
                className={tfcAdd}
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
            <div className={tfcFields}>
              <div className={tfcTable}>
                <div className={cn(tfcThead, tfcStorageGrid)}>
                  <span>挂载路径</span>
                  <span>容量 (Gi)</span>
                  <span />
                </div>
                {form.storage.length === 0 ? (
                  <div className={cn(tfcRow, 'min-h-16')}>
                    <span className={tfcEmpty}>暂无目录映射</span>
                  </div>
                ) : (
                  form.storage.map((item, index) => (
                    <div
                      key={item.key}
                      className="template-form-console-row template-form-console-storage"
                    >
                      <input
                        className={tfcInput}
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
                        className={tfcInput}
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
                        className={tfcLink}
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
                className={tfcAdd}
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
            <div className={tfcFields}>
              {form.configMap.length === 0 ? (
                <div className={tfcEmpty}>暂无文件映射</div>
              ) : (
                form.configMap.map((item, index) => (
                  <div key={index} className="template-form-console-config-card">
                    <div className="template-form-console-config-head">
                      <input
                        className={tfcInput}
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
                        className={tfcLink}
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
                      className={tfcTextarea}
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
                className={tfcAdd}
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
            <div className={tfcFields}>
              <Field
                label="环境变量"
                hint="每行一个 KEY=VALUE，以 # 开头的行为注释。"
              >
                <textarea
                  className={tfcTextarea}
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
