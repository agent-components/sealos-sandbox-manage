import { useEffect, useState, type KeyboardEvent, type ReactNode } from 'react';
import { App as AntdApp } from 'antd';
import { ConsoleSelect } from '@/components/console/ConsoleSelect';
import { trpc } from '@/api/trpc';
import type { RegionPublic } from '@/modules/api/types';
import { formatEnvText, parseEnvText } from '@/modules/env-text';
import { TagsSchema } from '@/modules/sandbox/schema';
import {
  CPU_OPTIONS,
  DEFAULT_RESOURCES,
  MEMORY_OPTIONS,
  nearestCpu,
  nearestMemoryGi,
  type ResourceSpec,
} from '@/modules/sealos/resources';
import type { Template } from '@/modules/template/schema';
import { primaryDiskGi } from '@/modules/template/schema';
import '@/pages/templates/template-form-console.css';
import '../create-sandbox-console.css';

const SECTIONS = [
  { key: 'basic', label: '基本信息' },
  { key: 'advanced', label: '高级配置' },
] as const;

type SectionKey = (typeof SECTIONS)[number]['key'];

type FieldErrors = Partial<Record<'regionId' | 'templateId' | 'name' | 'tags', string>>;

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

function TagInput({
  value,
  disabled,
  invalid,
  onChange,
}: {
  value: string[];
  disabled?: boolean;
  invalid?: boolean;
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState('');

  function commit(raw: string) {
    const parts = raw
      .split(/[,\n]/)
      .map((item) => item.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    const merged = [...value];
    for (const part of parts) {
      if (!merged.includes(part)) merged.push(part);
    }
    onChange(merged);
    setDraft('');
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      commit(draft);
      return;
    }
    if (event.key === 'Backspace' && !draft && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  }

  return (
    <div className={`sandbox-form-console-tags${invalid ? ' is-invalid' : ''}`}>
      {value.map((tag) => (
        <span key={tag} className="sandbox-form-console-tag">
          {tag}
          <button
            type="button"
            aria-label={`移除 ${tag}`}
            disabled={disabled}
            onClick={() => onChange(value.filter((item) => item !== tag))}
          >
            ×
          </button>
        </span>
      ))}
      <input
        value={draft}
        disabled={disabled}
        placeholder={value.length ? '继续添加' : '输入后回车，可添加多个'}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={() => commit(draft)}
      />
    </div>
  );
}

export function CreateSandboxConsole({
  initialTemplateId = null,
  onCancel,
  onSaved,
  onNavigateTemplates,
}: {
  initialTemplateId?: string | null;
  onCancel: () => void;
  onSaved: (created: { id: string; name: string }) => void;
  onNavigateTemplates?: () => void;
}) {
  const { message } = AntdApp.useApp();
  const [section, setSection] = useState<SectionKey>('basic');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [regions, setRegions] = useState<RegionPublic[]>([]);
  const [regionId, setRegionId] = useState<RegionPublic['id'] | ''>('');
  const [templateId, setTemplateId] = useState('');
  const [name, setName] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [envText, setEnvText] = useState('');
  const [resources, setResources] = useState<ResourceSpec>({ ...DEFAULT_RESOURCES });
  const [autoShutdown, setAutoShutdown] = useState(false);
  const [idleMinutes, setIdleMinutes] = useState(5);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [bootError, setBootError] = useState('');

  function applyTemplate(tpl: Template) {
    setTemplateId(tpl.id);
    setResources({
      cpu: nearestCpu(tpl.cpu),
      memoryGi: nearestMemoryGi(tpl.memoryGi),
      diskGi: primaryDiskGi(tpl.storage),
    });
    setEnvText(formatEnvText(tpl.env ?? []));
    setAutoShutdown(tpl.autoShutdown ?? false);
    setIdleMinutes(tpl.idleMinutes ?? 5);
  }

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setBootError('');
    void Promise.all([trpc.templates.list.query(), trpc.regions.list.query()])
      .then(([tplRes, regionRes]) => {
        if (cancelled) return;
        if (tplRes.list.length === 0) {
          message.warning('请先创建模板，再创建沙箱');
          onNavigateTemplates?.();
          onCancel();
          return;
        }
        if (regionRes.list.length === 0) {
          setBootError('尚未配置 Sealos 区域，请联系管理员在「集群设置」中填写');
          setLoading(false);
          return;
        }
        setTemplates(tplRes.list);
        setRegions(regionRes.list);
        const preferredRegion =
          regionRes.list.find((item) => item.isDefault) ?? regionRes.list[0]!;
        setRegionId(preferredRegion.id);
        const preferredTemplate =
          (initialTemplateId
            ? tplRes.list.find((item) => item.id === initialTemplateId)
            : undefined) ?? tplRes.list[0]!;
        applyTemplate(preferredTemplate);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setBootError(err instanceof Error ? err.message : '加载失败');
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // 挂载时加载一次；回调由父组件控制，不进入依赖以免重复请求。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTemplateId]);

  function clearError(key: keyof FieldErrors) {
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  async function create() {
    const nextErrors: FieldErrors = {};
    if (!regionId) nextErrors.regionId = '请选择区域';
    if (!templateId) nextErrors.templateId = '请选择模板';
    const trimmedName = name.trim();
    if (trimmedName) {
      if (trimmedName.length > 48 || !/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(trimmedName)) {
        nextErrors.name = 'ID 只能包含小写字母、数字和连字符，长度 1–48，且首尾为字母或数字';
      }
    }
    const parsedTags = TagsSchema.safeParse(tags);
    if (!parsedTags.success) {
      nextErrors.tags = parsedTags.error.issues[0]?.message ?? '标签无效';
    }
    const parsedEnv = parseEnvText(envText);
    if (!parsedEnv.ok) {
      setSection('advanced');
      message.error(parsedEnv.error);
      return;
    }
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      if (nextErrors.regionId || nextErrors.templateId || nextErrors.name || nextErrors.tags) {
        setSection('basic');
      }
      return;
    }

    setCreating(true);
    setErrors({});
    try {
      const created = await trpc.sandboxes.create.mutate({
        templateId,
        regionId: regionId as RegionPublic['id'],
        cpu: resources.cpu,
        memoryGi: resources.memoryGi,
        diskGi: resources.diskGi,
        env: parsedEnv.env,
        tags: parsedTags.success ? parsedTags.data : [],
        autoShutdown,
        idleMinutes,
        ...(trimmedName ? { name: trimmedName } : {}),
      });
      const sandbox = created.sandbox;
      onSaved({
        id: sandbox.id,
        name: sandbox.name?.trim() || sandbox.id,
      });
    } catch (err) {
      message.error(err instanceof Error ? err.message : '创建失败');
    } finally {
      setCreating(false);
    }
  }

  if (loading) {
    return <div className="sandbox-form-console-loading">加载中…</div>;
  }

  if (bootError) {
    return (
      <div className="template-form-console">
        <header className="template-form-console-header">
          <div className="template-form-console-header-copy">
            <h1>创建沙箱</h1>
            <p>{bootError}</p>
          </div>
          <div className="template-form-console-actions">
            <button
              type="button"
              className="template-form-console-btn template-form-console-btn-ghost"
              onClick={onCancel}
            >
              返回
            </button>
          </div>
        </header>
      </div>
    );
  }

  return (
    <div className="template-form-console">
      <header className="template-form-console-header">
        <div className="template-form-console-header-copy">
          <h1>创建沙箱</h1>
          <p>选择模板与区域，创建后即可进入沙箱。</p>
        </div>
        <div className="template-form-console-actions">
          <button
            type="button"
            className="template-form-console-btn template-form-console-btn-ghost"
            disabled={creating}
            onClick={onCancel}
          >
            取消
          </button>
          <button
            type="button"
            className="template-form-console-btn template-form-console-btn-primary"
            disabled={creating || !templateId || !regionId}
            onClick={() => void create()}
          >
            {creating ? '创建中…' : '创建'}
          </button>
        </div>
      </header>

      <div className="template-form-console-body">
        <nav className="template-form-console-nav" aria-label="沙箱配置分区">
          {SECTIONS.map((item) => (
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
              <Field label="区域" required error={errors.regionId}>
                <ConsoleSelect
                  value={regionId}
                  disabled={creating}
                  invalid={Boolean(errors.regionId)}
                  options={regions.map((region) => ({
                    value: region.id,
                    label: region.isDefault ? `${region.name}（默认）` : region.name,
                  }))}
                  onChange={(next) => {
                    clearError('regionId');
                    setRegionId(next);
                  }}
                />
              </Field>
              <Field label="模板" required error={errors.templateId}>
                <ConsoleSelect
                  value={templateId}
                  disabled={creating}
                  invalid={Boolean(errors.templateId)}
                  options={templates.map((tpl) => ({
                    value: tpl.id,
                    label: `${tpl.name}（${tpl.id}）`,
                  }))}
                  onChange={(next) => {
                    clearError('templateId');
                    const tpl = templates.find((item) => item.id === next);
                    if (tpl) applyTemplate(tpl);
                  }}
                />
              </Field>
              <Field
                label="沙箱 ID"
                hint="可自行填写，留空则创建时自动生成。"
                error={errors.name}
              >
                <input
                  className={`template-form-console-input${errors.name ? ' is-invalid' : ''}`}
                  value={name}
                  disabled={creating}
                  maxLength={48}
                  placeholder="留空则自动生成"
                  onChange={(e) => {
                    clearError('name');
                    setName(e.target.value.toLowerCase());
                  }}
                />
              </Field>
              <Field label="标签" hint="输入后回车添加，可用逗号分隔。" error={errors.tags}>
                <TagInput
                  value={tags}
                  disabled={creating}
                  invalid={Boolean(errors.tags)}
                  onChange={(next) => {
                    clearError('tags');
                    setTags(next);
                  }}
                />
              </Field>
            </div>
          ) : null}

          {section === 'advanced' ? (
            <div className="template-form-console-fields">
              <Field label="环境变量" hint="每行一个 KEY=VALUE，以 # 开头的行为注释。">
                <textarea
                  className="template-form-console-textarea"
                  value={envText}
                  disabled={creating}
                  rows={10}
                  placeholder={'KEY=value\n# comment'}
                  onChange={(e) => setEnvText(e.target.value)}
                />
              </Field>
              <Field label="CPU">
                <ConsoleSelect
                  value={resources.cpu}
                  disabled={creating}
                  options={CPU_OPTIONS.map((cpu) => ({
                    value: cpu,
                    label: `${cpu} 核`,
                  }))}
                  onChange={(cpu) =>
                    setResources((current) => ({
                      ...current,
                      cpu,
                    }))
                  }
                />
              </Field>
              <Field label="内存">
                <ConsoleSelect
                  value={resources.memoryGi}
                  disabled={creating}
                  options={MEMORY_OPTIONS.map((item) => ({
                    value: item.gi,
                    label: item.label,
                  }))}
                  onChange={(memoryGi) =>
                    setResources((current) => ({
                      ...current,
                      memoryGi,
                    }))
                  }
                />
              </Field>
              <Field label="空闲关机">
                <div className="template-form-console-switch-row">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={autoShutdown}
                    className={`template-form-console-switch${autoShutdown ? ' is-on' : ''}`}
                    disabled={creating}
                    onClick={() => setAutoShutdown((value) => !value)}
                  />
                  <span className="template-form-console-switch-hint">启用空闲自动关机</span>
                </div>
                {autoShutdown ? (
                  <div className="template-form-console-inline" style={{ marginTop: 10 }}>
                    <span>空闲超过</span>
                    <input
                      className="template-form-console-input"
                      type="number"
                      min={5}
                      max={10080}
                      value={idleMinutes}
                      disabled={creating}
                      onChange={(e) =>
                        setIdleMinutes(
                          Math.min(10080, Math.max(5, Number(e.target.value) || 5)),
                        )
                      }
                    />
                    <span>分钟后关机</span>
                  </div>
                ) : null}
              </Field>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
