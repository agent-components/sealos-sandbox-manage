import { ConsoleFormField } from "@/shared/ui/console/ConsoleFormField";
import { tfcFields, tfcTextarea } from "@/shared/ui/console/form-styles";
import type { TemplateFormBindings } from "../types";

export function TemplateEnvSection({
  form,
  patch,
  saving,
}: Pick<TemplateFormBindings, "form" | "patch" | "saving">) {
  return (
    <div className={tfcFields}>
      <ConsoleFormField
        label="环境变量"
        hint="每行一个 KEY=VALUE，以 # 开头的行为注释。"
      >
        <textarea
          className={tfcTextarea}
          value={form.envText}
          disabled={saving}
          placeholder={"KEY=value\n# comment"}
          rows={14}
          onChange={(e) => patch({ envText: e.target.value })}
        />
      </ConsoleFormField>
    </div>
  );
}