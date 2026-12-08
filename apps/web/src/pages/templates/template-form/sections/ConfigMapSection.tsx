import { useEffect, useId, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/shared/lib/cn";
import { consoleSurface } from "@/shared/ui/console/control";
import {
  tfcAdd,
  tfcBtnGhost,
  tfcBtnPrimary,
  tfcConfigCard,
  tfcConfigHead,
  tfcEmpty,
  tfcFields,
  tfcInput,
  tfcLink,
  tfcTextarea,
} from "@/shared/ui/console/form-styles";
import type { TemplateFormBindings } from "../types";

const configAction = "shrink-0 whitespace-nowrap";
const expandAction =
  "shrink-0 cursor-pointer whitespace-nowrap border-0 bg-transparent p-0 text-xs text-console-accent outline-none disabled:cursor-not-allowed disabled:opacity-40";

export function ConfigMapSection({
  form,
  patch,
  saving,
}: Pick<TemplateFormBindings, "form" | "patch" | "saving">) {
  const [editorIndex, setEditorIndex] = useState<number | null>(null);
  const editing = editorIndex == null ? null : form.configMap[editorIndex] ?? null;

  return (
    <div className={tfcFields}>
      {form.configMap.length === 0 ? (
        <div className={tfcEmpty}>暂无文件映射</div>
      ) : (
        form.configMap.map((item, index) => (
          <div key={index} className={tfcConfigCard}>
            <div className={tfcConfigHead}>
              <input
                className={cn(tfcInput, "min-w-0 flex-1")}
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
                className={expandAction}
                disabled={saving}
                onClick={() => setEditorIndex(index)}
              >
                展开
              </button>
              <button
                type="button"
                className={cn(tfcLink, configAction)}
                disabled={saving}
                onClick={() => {
                  if (editorIndex === index) setEditorIndex(null);
                  patch({
                    configMap: form.configMap.filter((_, i) => i !== index),
                  });
                }}
              >
                删除
              </button>
            </div>
            <textarea
              className={cn(tfcTextarea, "max-h-[220px]")}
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
      {editing && editorIndex != null ? (
        <ConfigFileEditor
          path={editing.path}
          value={editing.value}
          onCancel={() => setEditorIndex(null)}
          onApply={(value) => {
            const configMap = [...form.configMap];
            const current = configMap[editorIndex];
            if (!current) {
              setEditorIndex(null);
              return;
            }
            configMap[editorIndex] = { ...current, value };
            patch({ configMap });
            setEditorIndex(null);
          }}
        />
      ) : null}
    </div>
  );
}

function ConfigFileEditor({
  path,
  value,
  onCancel,
  onApply,
}: {
  path: string;
  value: string;
  onCancel: () => void;
  onApply: (value: string) => void;
}) {
  const titleId = useId();
  const [draft, setDraft] = useState(value);
  const title = path.trim() || "文件内容";

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onCancel]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onApply(draft);
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/20 p-6"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <form
        className={cn(
          consoleSurface,
          "flex h-[min(820px,calc(100vh-48px))] w-full max-w-[920px] flex-col gap-4 p-6",
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onSubmit={submit}
      >
        <h2
          id={titleId}
          className="m-0 truncate text-[17px] font-semibold tracking-[-0.02em]"
          title={title}
        >
          {title}
        </h2>
        <textarea
          className={cn(tfcTextarea, "min-h-0 flex-1 resize-none")}
          value={draft}
          placeholder="文件内容"
          autoFocus
          onChange={(event) => setDraft(event.target.value)}
        />
        <div className="flex justify-end gap-2.5">
          <button type="button" className={tfcBtnGhost} onClick={onCancel}>
            取消
          </button>
          <button type="submit" className={tfcBtnPrimary}>
            完成
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
