import { cn } from "@/shared/lib/cn";
import { ConsoleFormField } from "@/shared/ui/console/ConsoleFormField";
import { tfcFields, tfcInput, tfcTextarea } from "@/shared/ui/console/form-styles";
import type { TemplateFormBindings } from "../types";

export function TemplateBasicSection({
  form,
  patch,
  saving,
  errors,
  clearError,
  editingId,
}: TemplateFormBindings) {
  return (
    <div className={tfcFields}>
      <ConsoleFormField
        label="模板 ID"
        hint={editingId ? undefined : "可自行填写，留空则保存时自动生成。"}
        error={errors.createId}
      >
        <input
          className={cn(tfcInput, errors.createId && "border-console-danger")}
          value={editingId ?? form.createId}
          disabled={Boolean(editingId) || saving}
          maxLength={48}
          placeholder="可填写，或保存时自动生成"
          onChange={(e) => {
            clearError("createId");
            patch({ createId: e.target.value });
          }}
        />
      </ConsoleFormField>
      <ConsoleFormField label="显示名称" required error={errors.name}>
        <input
          className={cn(tfcInput, errors.name && "border-console-danger")}
          value={form.name}
          disabled={saving}
          maxLength={64}
          placeholder="请输入显示名称"
          onChange={(e) => {
            clearError("name");
            patch({ name: e.target.value });
          }}
        />
      </ConsoleFormField>
      <ConsoleFormField label="描述">
        <textarea
          className={tfcTextarea}
          value={form.description}
          disabled={saving}
          maxLength={200}
          rows={4}
          placeholder="说明这个模板的用途"
          onChange={(e) => patch({ description: e.target.value })}
        />
      </ConsoleFormField>
    </div>
  );
}