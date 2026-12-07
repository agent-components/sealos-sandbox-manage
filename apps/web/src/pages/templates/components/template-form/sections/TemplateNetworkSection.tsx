import { cn } from "@/shared/lib/cn";
import { ConsoleSelect } from "@/shared/ui/console/ConsoleSelect";
import {
  tfcAdd,
  tfcFields,
  tfcInput,
  tfcLink,
  tfcPortsGrid,
  tfcRow,
  tfcSwitch,
  tfcTable,
  tfcThead,
} from "@/shared/ui/console/form-styles";
import { freshPortDraft } from "../../../template-form-model";
import { PORT_PROTOCOLS } from "../constants";
import type { TemplateFormBindings } from "../types";

export function TemplateNetworkSection({
  form,
  patch,
  saving,
}: Pick<TemplateFormBindings, "form" | "patch" | "saving">) {
  return (
    <div className={tfcFields}>
      <div className={tfcTable}>
        <div className={cn(tfcThead, tfcPortsGrid)}>
          <span>端口号</span>
          <span>协议</span>
          <span>公网访问</span>
          <span />
        </div>
        {form.ports.map((port, index) => (
          <div key={port.key} className={cn(tfcRow, tfcPortsGrid)}>
            <input
              className={cn(tfcInput, "h-9")}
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
                patch({
                  ports: form.ports.filter((_, i) => i !== index),
                })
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
                protocol: "http",
                isPublic: true,
              }),
            ],
          })
        }
      >
        添加端口
      </button>
    </div>
  );
}