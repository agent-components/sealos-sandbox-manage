import { cn } from "@/shared/lib/cn";
import { ConsoleFormField } from "@/shared/ui/console/ConsoleFormField";
import { ConsoleSelect } from "@/shared/ui/console/ConsoleSelect";
import {
  tfcFields,
  tfcInline,
  tfcInlineInput,
  tfcStepper,
  tfcStepperBtn,
  tfcStepperInput,
  tfcSwitch,
  tfcSwitchHint,
  tfcSwitchRow,
} from "@/shared/ui/console/form-styles";
import { CPU_OPTIONS, MEMORY_OPTIONS } from "@/domains/sealos/resources";
import type { TemplateFormBindings } from "../types";

export function TemplateResourcesSection({
  form,
  patch,
  saving,
}: Pick<TemplateFormBindings, "form" | "patch" | "saving">) {
  return (
    <div className={tfcFields}>
      <ConsoleFormField label="实例数">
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
                replicas: Math.min(
                  20,
                  Math.max(1, Number(e.target.value) || 1),
                ),
              })
            }
          />
          <button
            type="button"
            className={tfcStepperBtn}
            disabled={saving || form.replicas >= 20}
            onClick={() =>
              patch({ replicas: Math.min(20, form.replicas + 1) })
            }
          >
            +
          </button>
        </div>
      </ConsoleFormField>
      <ConsoleFormField label="CPU">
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
      </ConsoleFormField>
      <ConsoleFormField label="内存">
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
      </ConsoleFormField>
      <ConsoleFormField label="空闲关机">
        <div className={tfcSwitchRow}>
          <button
            type="button"
            role="switch"
            aria-checked={form.autoShutdown}
            className={tfcSwitch(form.autoShutdown)}
            disabled={saving}
            onClick={() => patch({ autoShutdown: !form.autoShutdown })}
          />
          <span className={tfcSwitchHint}>启用空闲自动关机</span>
        </div>
        {form.autoShutdown ? (
          <div className={cn(tfcInline, "mt-2.5")}>
            <span>空闲超过</span>
            <input
              className={tfcInlineInput}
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
      </ConsoleFormField>
    </div>
  );
}