import { cn } from "@/shared/lib/cn";
import {
  tfcAdd,
  tfcEmpty,
  tfcFields,
  tfcInput,
  tfcLink,
  tfcRow,
  tfcStorageGrid,
  tfcTable,
  tfcThead,
} from "@/shared/ui/console/form-styles";
import { sealosStorageName } from "@/domains/sealos/storage-name";
import { formatSizeGi, parseSizeToGi } from "@/domains/template/schema";
import {
  freshStorageDraft,
  nextStoragePath,
} from "../../../template-form-model";
import type { TemplateFormBindings } from "../types";

export function TemplateStorageSection({
  form,
  patch,
  saving,
}: Pick<TemplateFormBindings, "form" | "patch" | "saving">) {
  return (
    <div className={tfcFields}>
      <div className={tfcTable}>
        <div className={cn(tfcThead, tfcStorageGrid)}>
          <span>挂载路径</span>
          <span>容量 (Gi)</span>
          <span />
        </div>
        {form.storage.length === 0 ? (
          <div className={cn(tfcRow, "min-h-16")}>
            <span className={tfcEmpty}>暂无目录映射</span>
          </div>
        ) : (
          form.storage.map((item, index) => (
            <div key={item.key} className={cn(tfcRow, tfcStorageGrid)}>
              <input
                className={cn(tfcInput, "h-9")}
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
                className={cn(tfcInput, "h-9")}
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
                size: "1Gi",
                name: sealosStorageName(path),
              }),
            ],
          });
        }}
      >
        添加存储
      </button>
    </div>
  );
}