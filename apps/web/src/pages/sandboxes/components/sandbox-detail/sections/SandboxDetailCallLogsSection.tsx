import type { CallLogRow } from "@/api/types";
import { formatDuration, formatTime } from "@/domains/call-log/format";
import { operationLabel } from "@/domains/operations";
import { cn } from "@/shared/lib/cn";
import {
  sdcAlert,
  sdcHint,
  sdcTableHead,
  sdcTableRow,
  sdcTableWrap,
  sdcValue,
} from "../styles";

export function SandboxDetailCallLogsSection({
  callLogs,
  callLogsTotal,
  callLogsLoading,
  callLogsError,
  onSelectCallLog,
}: {
  callLogs: CallLogRow[];
  callLogsTotal: number;
  callLogsLoading: boolean;
  callLogsError: string;
  onSelectCallLog: (id: string) => void;
}) {
  return (
    <div className="flex max-w-[960px] flex-col gap-3">
      <p className={sdcHint}>
        仅显示针对当前沙箱的调用记录
        {callLogsTotal > 0 ? ` · 共 ${callLogsTotal} 条` : ""}
        {callLogsLoading ? " · 刷新中" : ""}
      </p>
      {callLogsError ? <div className={sdcAlert}>{callLogsError}</div> : null}
      {callLogsLoading && callLogs.length === 0 ? (
        <div className="text-console-muted">加载中…</div>
      ) : callLogs.length === 0 ? (
        <div className="text-console-muted">暂无调用记录</div>
      ) : (
        <div className={sdcTableWrap}>
          <div
            className={cn(
              sdcTableHead,
              "grid grid-cols-[170px_minmax(0,1fr)_72px_100px]",
            )}
          >
            <span>时间</span>
            <span>操作</span>
            <span>状态</span>
            <span>耗时</span>
          </div>
          {callLogs.map((item) => (
            <button
              key={item.id}
              type="button"
              className={cn(
                sdcTableRow,
                "grid w-full cursor-pointer rounded-none border-0 bg-transparent text-left hover:bg-[rgba(69,214,197,0.06)]",
                "grid-cols-[170px_minmax(0,1fr)_72px_100px]",
              )}
              onClick={() => onSelectCallLog(item.id)}
            >
              <span className={cn(sdcValue, "font-console-mono")}>
                {formatTime(
                  item.startedAt || item.completedAt || item.createdAt,
                )}
              </span>
              <span>{operationLabel(item.operation)}</span>
              <span
                className={cn(
                  "font-console-mono text-xs",
                  item.ok ? "text-console-accent" : "text-console-danger",
                )}
              >
                {item.status}
              </span>
              <span className={cn(sdcValue, "font-console-mono")}>
                {formatDuration(item.durationMs)}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}