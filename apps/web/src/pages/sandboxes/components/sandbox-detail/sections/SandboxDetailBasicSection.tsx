import type { MutableRefObject } from "react";
import { ConsoleTagInput } from "@/shared/ui/console/ConsoleTagInput";
import { cn } from "@/shared/lib/cn";
import type { Sandbox } from "@/domains/sandbox/schema";
import {
  formatCreatedAt,
  formatRunningDuration,
} from "../helpers";
import { consoleSurface } from "../styles";

export function SandboxDetailBasicSection({
  sandbox,
  templateName,
  templateDescription,
  tags,
  logs,
  nowMs,
  actionsDisabled,
  tagsDirtyRef,
  onTagsChange,
  onClearFormError,
}: {
  sandbox: Sandbox;
  templateName: string;
  templateDescription: string;
  tags: string[];
  logs: string;
  nowMs: number;
  actionsDisabled: boolean;
  tagsDirtyRef: MutableRefObject<boolean>;
  onTagsChange: (next: string[]) => void;
  onClearFormError: () => void;
}) {
  return (
    <>
      <div className="mb-[22px] grid grid-cols-4 gap-x-6 gap-y-5 max-[1100px]:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-2">
          <div className="text-[11px] text-console-muted">模板</div>
          <div className="text-[13px] break-words text-console-text">
            {templateName || sandbox.templateId || "—"}
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <div className="text-[11px] text-console-muted">模板 ID</div>
          <div className="font-console-mono text-[13px] break-words text-console-text">
            {sandbox.templateId || "—"}
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <div className="text-[11px] text-console-muted">创建时间</div>
          <div className="text-[13px] break-words text-console-text">
            {formatCreatedAt(sandbox.createdAt)}
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <div className="text-[11px] text-console-muted">运行时长</div>
          <div className="font-console-mono text-[13px] break-words text-console-text">
            {sandbox.state === "running"
              ? formatRunningDuration(sandbox.runningStartedAt, nowMs)
              : "—"}
          </div>
        </div>
      </div>

      <div className="mb-[22px] flex flex-col gap-2">
        <div className="text-[11px] text-console-muted">标签</div>
        <ConsoleTagInput
          value={tags}
          disabled={actionsDisabled}
          onChange={(next) => {
            tagsDirtyRef.current = true;
            onTagsChange(next);
            onClearFormError();
          }}
        />
      </div>

      <div className="flex flex-col gap-2">
        <div className="text-[11px] text-console-muted">描述</div>
        <div className="text-[13px] break-words text-console-text">
          {templateDescription || "—"}
        </div>
      </div>

      <div className="mt-[22px] flex flex-col gap-2.5">
        <div className="text-xs font-medium text-console-muted">输出</div>
        <pre
          className={cn(
            cn(
              consoleSurface,
              "max-h-80 min-h-[140px] overflow-auto rounded-console-md p-3 font-console-mono text-xs leading-[1.7] break-words whitespace-pre-wrap",
            ),
            logs ? "text-console-accent" : "text-console-muted",
          )}
        >
          {logs || "暂无输出"}
        </pre>
      </div>
    </>
  );
}