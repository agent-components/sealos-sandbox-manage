import { useEffect, useState, type ReactNode } from "react";
import { App as AntdApp } from "antd";
import { ConsoleSelect } from "@/shared/ui/console/ConsoleSelect";
import { ConsoleTagInput } from "@/shared/ui/console/ConsoleTagInput";
import { trpc } from "@/api/trpc";
import type { RegionPublic } from "@/api/types";
import { formatEnvText, parseEnvText } from "@/domains/env-text";
import { TagsSchema } from "@/domains/sandbox/schema";
import {
  CPU_OPTIONS,
  DEFAULT_RESOURCES,
  MEMORY_OPTIONS,
  nearestCpu,
  nearestMemoryGi,
  type ResourceSpec,
} from "@/domains/sealos/resources";
import type { Template } from "@/domains/template/schema";
import { primaryDiskGi } from "@/domains/template/schema";
import { cn } from "@/shared/lib/cn";
import {
  sandboxLoading,
  tfcActions,
  tfcBody,
  tfcBtnGhost,
  tfcBtnPrimary,
  tfcError,
  tfcField,
  tfcFields,
  tfcHeader,
  tfcHeaderCopy,
  tfcHeaderDesc,
  tfcHeaderTitle,
  tfcHint,
  tfcInline,
  tfcInlineInput,
  tfcInput,
  tfcLabel,
  tfcNav,
  tfcNavItem,
  tfcPanel,
  tfcRequired,
  tfcRoot,
  tfcSwitch,
  tfcSwitchHint,
  tfcSwitchRow,
  tfcTextarea,
} from "@/pages/templates/components/TemplateFormConsole";

const SECTIONS = [
  { key: "basic", label: "基本信息" },
  { key: "advanced", label: "高级配置" },
] as const;

type SectionKey = (typeof SECTIONS)[number]["key"];

type FieldErrors = Partial<
  Record<"regionId" | "templateId" | "name" | "tags", string>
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
  const [section, setSection] = useState<SectionKey>("basic");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [regions, setRegions] = useState<RegionPublic[]>([]);
  const [regionId, setRegionId] = useState<RegionPublic["id"] | "">("");
  const [templateId, setTemplateId] = useState("");
  const [name, setName] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [envText, setEnvText] = useState("");
  const [resources, setResources] = useState<ResourceSpec>({
    ...DEFAULT_RESOURCES,
  });
  const [autoShutdown, setAutoShutdown] = useState(false);
  const [idleMinutes, setIdleMinutes] = useState(5);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [bootError, setBootError] = useState("");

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
    setBootError("");
    void Promise.all([trpc.templates.list.query(), trpc.regions.list.query()])
      .then(([tplRes, regionRes]) => {
        if (cancelled) return;
        if (tplRes.list.length === 0) {
          message.warning("请先创建模板，再创建沙箱");
          onNavigateTemplates?.();
          onCancel();
          return;
        }
        if (regionRes.list.length === 0) {
          setBootError(
            "尚未配置 Sealos 区域，请联系管理员在「系统设置」中填写",
          );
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
        setBootError(err instanceof Error ? err.message : "加载失败");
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
    if (!regionId) nextErrors.regionId = "请选择区域";
    if (!templateId) nextErrors.templateId = "请选择模板";
    const trimmedName = name.trim();
    if (trimmedName) {
      if (
        trimmedName.length > 48 ||
        !/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(trimmedName)
      ) {
        nextErrors.name =
          "ID 只能包含小写字母、数字和连字符，长度 1–48，且首尾为字母或数字";
      }
    }
    const parsedTags = TagsSchema.safeParse(tags);
    if (!parsedTags.success) {
      nextErrors.tags = parsedTags.error.issues[0]?.message ?? "标签无效";
    }
    const parsedEnv = parseEnvText(envText);
    if (!parsedEnv.ok) {
      setSection("advanced");
      message.error(parsedEnv.error);
      return;
    }
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      if (
        nextErrors.regionId ||
        nextErrors.templateId ||
        nextErrors.name ||
        nextErrors.tags
      ) {
        setSection("basic");
      }
      return;
    }

    setCreating(true);
    setErrors({});
    try {
      const created = await trpc.sandboxes.create.mutate({
        templateId,
        regionId: regionId as RegionPublic["id"],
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
      message.error(err instanceof Error ? err.message : "创建失败");
    } finally {
      setCreating(false);
    }
  }

  if (loading) {
    return <div className={sandboxLoading}>加载中…</div>;
  }

  if (bootError) {
    return (
      <div className={tfcRoot}>
        <header className={tfcHeader}>
          <div className={tfcHeaderCopy}>
            <h1 className={tfcHeaderTitle}>创建沙箱</h1>
            <p className={tfcHeaderDesc}>{bootError}</p>
          </div>
          <div className={tfcActions}>
            <button type="button" className={tfcBtnGhost} onClick={onCancel}>
              返回
            </button>
          </div>
        </header>
      </div>
    );
  }

  return (
    <div className={tfcRoot}>
      <header className={tfcHeader}>
        <div className={tfcHeaderCopy}>
          <h1 className={tfcHeaderTitle}>创建沙箱</h1>
          <p className={tfcHeaderDesc}>选择模板与区域，创建后即可进入沙箱。</p>
        </div>
        <div className={tfcActions}>
          <button
            type="button"
            className={tfcBtnGhost}
            disabled={creating}
            onClick={onCancel}
          >
            取消
          </button>
          <button
            type="button"
            className={tfcBtnPrimary}
            disabled={creating || !templateId || !regionId}
            onClick={() => void create()}
          >
            {creating ? "创建中…" : "创建"}
          </button>
        </div>
      </header>

      <div className={tfcBody}>
        <nav className={tfcNav} aria-label="沙箱配置分区">
          {SECTIONS.map((item) => (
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
          {section === "basic" ? (
            <div className={tfcFields}>
              <Field label="区域" required error={errors.regionId}>
                <ConsoleSelect
                  value={regionId}
                  disabled={creating}
                  invalid={Boolean(errors.regionId)}
                  options={regions.map((region) => ({
                    value: region.id,
                    label: region.isDefault
                      ? `${region.name}（默认）`
                      : region.name,
                  }))}
                  onChange={(next) => {
                    clearError("regionId");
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
                    clearError("templateId");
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
                  className={cn(
                    tfcInput,
                    errors.name &&
                    "shadow-[inset_0_0_0_1px_var(--color-console-danger)] focus:shadow-[inset_0_0_0_1px_var(--color-console-danger),var(--shadow-console-focus-danger)]",
                  )}
                  value={name}
                  disabled={creating}
                  maxLength={48}
                  placeholder="留空则自动生成"
                  onChange={(e) => {
                    clearError("name");
                    setName(e.target.value.toLowerCase());
                  }}
                />
              </Field>
              <Field
                label="标签"
                hint="输入后回车添加，可用逗号分隔。"
                error={errors.tags}
              >
                <ConsoleTagInput
                  value={tags}
                  disabled={creating}
                  invalid={Boolean(errors.tags)}
                  onChange={(next) => {
                    clearError("tags");
                    setTags(next);
                  }}
                />
              </Field>
            </div>
          ) : null}

          {section === "advanced" ? (
            <div className={tfcFields}>
              <Field
                label="环境变量"
                hint="每行一个 KEY=VALUE，以 # 开头的行为注释。"
              >
                <textarea
                  className={tfcTextarea}
                  value={envText}
                  disabled={creating}
                  rows={10}
                  placeholder={"KEY=value\n# comment"}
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
                <div className={tfcSwitchRow}>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={autoShutdown}
                    className={tfcSwitch(autoShutdown)}
                    disabled={creating}
                    onClick={() => setAutoShutdown((value) => !value)}
                  />
                  <span className={tfcSwitchHint}>启用空闲自动关机</span>
                </div>
                {autoShutdown ? (
                  <div className={cn(tfcInline, "mt-2.5")}>
                    <span>空闲超过</span>
                    <input
                      className={tfcInlineInput}
                      type="number"
                      min={5}
                      max={10080}
                      value={idleMinutes}
                      disabled={creating}
                      onChange={(e) =>
                        setIdleMinutes(
                          Math.min(
                            10080,
                            Math.max(5, Number(e.target.value) || 5),
                          ),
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
