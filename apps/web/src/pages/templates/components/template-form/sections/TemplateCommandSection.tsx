import { ConsoleFormField } from "@/shared/ui/console/ConsoleFormField";
import { tfcFields, tfcInput } from "@/shared/ui/console/form-styles";
import type { TemplateFormBindings } from "../types";

export function TemplateCommandSection({
  form,
  patch,
  saving,
}: Pick<TemplateFormBindings, "form" | "patch" | "saving">) {
  return (
    <div className={tfcFields}>
      <ConsoleFormField label="Command">
        <input
          className={tfcInput}
          value={form.command}
          disabled={saving}
          placeholder="node（可留空）"
          onChange={(e) => patch({ command: e.target.value })}
        />
      </ConsoleFormField>
      <ConsoleFormField label="Args">
        <input
          className={tfcInput}
          value={form.argsText}
          disabled={saving}
          placeholder="server.js --port 3000"
          onChange={(e) => patch({ argsText: e.target.value })}
        />
      </ConsoleFormField>
    </div>
  );
}