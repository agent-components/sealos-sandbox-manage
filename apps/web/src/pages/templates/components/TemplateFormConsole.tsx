import { useState } from "react";
import { App as AntdApp } from "antd";
import {
  tfcActions,
  tfcBody,
  tfcBtnGhost,
  tfcBtnPrimary,
  tfcHeader,
  tfcHeaderCopy,
  tfcHeaderDesc,
  tfcHeaderTitle,
  tfcNav,
  tfcNavItem,
  tfcPanel,
  tfcRoot,
} from "@/shared/ui/console/form-styles";
import { parseEnvText } from "@/domains/env-text";
import type { Template } from "@/domains/template/schema";
import { trpc } from "@/api/trpc";
import {
  TEMPLATE_FORM_SECTIONS,
  emptyTemplateForm,
  templateFormFromTemplate,
  templateFormToPayload,
  type TemplateFormSectionKey,
  type TemplateFormState,
} from "../template-form-model";
import type { FieldErrors } from "./template-form/types";
import { TemplateBasicSection } from "./template-form/sections/TemplateBasicSection";
import { TemplateImageSection } from "./template-form/sections/TemplateImageSection";
import { TemplateCommandSection } from "./template-form/sections/TemplateCommandSection";
import { TemplateResourcesSection } from "./template-form/sections/TemplateResourcesSection";
import { TemplateNetworkSection } from "./template-form/sections/TemplateNetworkSection";
import { TemplateStorageSection } from "./template-form/sections/TemplateStorageSection";
import { TemplateConfigMapSection } from "./template-form/sections/TemplateConfigMapSection";
import { TemplateEnvSection } from "./template-form/sections/TemplateEnvSection";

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
  const [section, setSection] = useState<TemplateFormSectionKey>("basic");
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
    if (!form.name.trim()) nextErrors.name = "请填写显示名称";
    if (!form.image.trim()) nextErrors.image = "请填写镜像名";
    if (form.privateImage) {
      if (!form.registryServer.trim())
        nextErrors.registryServer = "请填写仓库地址";
      if (!form.registryUsername.trim())
        nextErrors.registryUsername = "请填写用户名";
      if (!form.registryPassword)
        nextErrors.registryPassword = "请填写密码或 Token";
    }
    if (!editingId && form.createId.trim()) {
      if (
        !/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(form.createId.trim()) ||
        form.createId.trim().length > 48
      ) {
        nextErrors.createId =
          "ID 只能包含小写字母、数字和连字符，且首尾为字母或数字";
      }
    }

    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      if (nextErrors.name || nextErrors.createId) setSection("basic");
      else if (
        nextErrors.image ||
        nextErrors.registryServer ||
        nextErrors.registryUsername ||
        nextErrors.registryPassword
      ) {
        setSection("image");
      }
      return;
    }

    if (!form.ports.length) {
      setSection("network");
      message.error("至少配置一个网络端口");
      return;
    }

    const parsedEnv = parseEnvText(form.envText);
    if (!parsedEnv.ok) {
      setSection("env");
      message.error(parsedEnv.error);
      return;
    }

    setSaving(true);
    setErrors({});
    try {
      const payload = { ...templateFormToPayload(form), env: parsedEnv.env };
      if (editingId) {
        await trpc.templates.update.mutate({ id: editingId, patch: payload });
        message.success("模板已更新");
      } else {
        const createId = form.createId.trim();
        await trpc.templates.create.mutate({
          ...payload,
          ...(createId ? { id: createId } : {}),
        });
        message.success("模板已创建");
      }
      onSaved();
    } catch (err) {
      message.error(err instanceof Error ? err.message : "保存失败");
    } finally {
      setSaving(false);
    }
  }

  const bindings = {
    form,
    patch,
    saving,
    errors,
    clearError,
    editingId,
  };

  return (
    <div className={tfcRoot}>
      <header className={tfcHeader}>
        <div className={tfcHeaderCopy}>
          <h1 className={tfcHeaderTitle}>
            {editingId ? "编辑模板" : "创建模板"}
          </h1>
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
            {saving ? "保存中…" : "保存"}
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
          {section === "basic" ? <TemplateBasicSection {...bindings} /> : null}
          {section === "image" ? <TemplateImageSection {...bindings} /> : null}
          {section === "command" ? (
            <TemplateCommandSection form={form} patch={patch} saving={saving} />
          ) : null}
          {section === "resources" ? (
            <TemplateResourcesSection
              form={form}
              patch={patch}
              saving={saving}
            />
          ) : null}
          {section === "network" ? (
            <TemplateNetworkSection form={form} patch={patch} saving={saving} />
          ) : null}
          {section === "storage" ? (
            <TemplateStorageSection form={form} patch={patch} saving={saving} />
          ) : null}
          {section === "configMap" ? (
            <TemplateConfigMapSection
              form={form}
              patch={patch}
              saving={saving}
            />
          ) : null}
          {section === "env" ? (
            <TemplateEnvSection form={form} patch={patch} saving={saving} />
          ) : null}
        </div>
      </div>
    </div>
  );
}