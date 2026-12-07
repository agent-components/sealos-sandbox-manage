import type { Sandbox } from "@/domains/sandbox/schema";
import { SandboxStatusPill } from "../SandboxStatusPill";
import {
  sdcBtnDanger,
  sdcBtnGhost,
  sdcBtnPrimary,
} from "./styles";
import type { BusyKind } from "./types";

export function SandboxDetailToolbar({
  sandbox,
  title,
  dirty,
  busy,
  actionsDisabled,
  canStop,
  canResume,
  onSyncFromTemplate,
  onStop,
  onResume,
  onSave,
  onConfirmDelete,
}: {
  sandbox: Sandbox;
  title: string;
  dirty: boolean;
  busy: BusyKind;
  actionsDisabled: boolean;
  canStop: boolean;
  canResume: boolean;
  onSyncFromTemplate: () => void;
  onStop: () => void;
  onResume: () => void;
  onSave: () => void;
  onConfirmDelete: () => void;
}) {
  const saving = busy === "update";

  return (
    <div className="mb-6 flex items-start justify-between gap-4 max-[960px]:flex-col">
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-console-mono text-lg leading-snug text-console-text">
            {title}
          </span>
          <SandboxStatusPill state={sandbox.state} />
        </div>
        <div className="font-console-mono text-xs text-console-muted">
          {sandbox.id}
        </div>
      </div>
      <div className="flex shrink-0 gap-2.5">
        {sandbox.templateId ? (
          <button
            type="button"
            className={sdcBtnGhost}
            disabled={actionsDisabled}
            onClick={onSyncFromTemplate}
          >
            {busy === "sync" ? "同步中…" : "应用最新模板"}
          </button>
        ) : null}
        {canStop ? (
          <button
            type="button"
            className={sdcBtnGhost}
            disabled={actionsDisabled}
            onClick={onStop}
          >
            {busy === "stop" ? "停止中…" : "停止"}
          </button>
        ) : null}
        {canResume ? (
          <button
            type="button"
            className={dirty ? sdcBtnGhost : sdcBtnPrimary}
            disabled={actionsDisabled}
            onClick={onResume}
          >
            {busy === "resume" ? "启动中…" : "启动"}
          </button>
        ) : null}
        {dirty ? (
          <button
            type="button"
            className={sdcBtnPrimary}
            disabled={actionsDisabled}
            onClick={onSave}
          >
            {saving ? "保存中…" : "保存"}
          </button>
        ) : null}
        <button
          type="button"
          className={sdcBtnDanger}
          disabled={actionsDisabled}
          onClick={onConfirmDelete}
        >
          回收
        </button>
      </div>
    </div>
  );
}