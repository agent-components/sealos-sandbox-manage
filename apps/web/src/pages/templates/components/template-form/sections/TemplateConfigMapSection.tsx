import {
  tfcAdd,
  tfcConfigCard,
  tfcConfigHead,
  tfcEmpty,
  tfcFields,
  tfcInput,
  tfcLink,
  tfcTextarea,
} from "@/shared/ui/console/form-styles";
import type { TemplateFormBindings } from "../types";

export function TemplateConfigMapSection({
  form,
  patch,
  saving,
}: Pick<TemplateFormBindings, "form" | "patch" | "saving">) {
  return (
    <div className={tfcFields}>
      {form.configMap.length === 0 ? (
        <div className={tfcEmpty}>暂无文件映射</div>
      ) : (
        form.configMap.map((item, index) => (
          <div key={index} className={tfcConfigCard}>
            <div className={tfcConfigHead}>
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
            configMap: [...form.configMap, { path: "", value: "" }],
          })
        }
      >
        添加文件映射
      </button>
    </div>
  );
}