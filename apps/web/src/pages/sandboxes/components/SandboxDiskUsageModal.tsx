import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { trpc } from "@/api/trpc";
import {
  consoleGhostButton,
  consoleHairline,
  consoleSurface,
} from "@/shared/ui/console/control";
import { cn } from "@/shared/lib/cn";
import type { EphemeralDiskReport } from "@/api/types";

const POLL_MS = 8_000;

const DISK_TABLE_GRID =
  "grid grid-cols-[minmax(0,1fr)_110px_100px_88px] items-center gap-2 px-3";

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes < 0) return "—";
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("zh-CN", { hour12: false });
}

function formatDelta(delta: number) {
  if (delta === 0) return "持平";
  const sign = delta > 0 ? "+" : "−";
  return `${sign}${formatBytes(Math.abs(delta))}`;
}

function deltaClass(delta: number) {
  if (delta > 0) return "text-console-danger";
  if (delta < 0) return "text-console-accent";
  return "text-console-muted";
}

type DirectoryRow = {
  path: string;
  bytes: number;
  delta: number | null;
};

function directoryRows(
  report: EphemeralDiskReport,
  previous: EphemeralDiskReport | null,
): DirectoryRow[] {
  const before = new Map(
    previous?.directories.map((item) => [item.path, item.bytes]) ?? [],
  );
  const seen = new Set<string>();
  const rows: DirectoryRow[] = report.directories.map((item) => {
    seen.add(item.path);
    const last = before.get(item.path);
    return {
      path: item.path,
      bytes: item.bytes,
      delta: previous ? item.bytes - (last ?? 0) : null,
    };
  });
  if (previous) {
    for (const item of previous.directories) {
      if (seen.has(item.path) || item.bytes === 0) continue;
      rows.push({ path: item.path, bytes: 0, delta: -item.bytes });
    }
  }
  rows.sort(
    (a, b) =>
      b.bytes - a.bytes || Math.abs(b.delta ?? 0) - Math.abs(a.delta ?? 0),
  );
  return rows;
}

export function SandboxDiskUsageModal({
  sandboxId,
  open,
  onClose,
}: {
  sandboxId: string;
  open: boolean;
  onClose: () => void;
}) {
  const [report, setReport] = useState<EphemeralDiskReport | null>(null);
  const [previous, setPrevious] = useState<EphemeralDiskReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const reportRef = useRef<EphemeralDiskReport | null>(null);

  useEffect(() => {
    if (!open || !sandboxId) return;
    let cancelled = false;
    let timer = 0;

    async function tick() {
      setLoading(true);
      try {
        const next = await trpc.sandboxes.ephemeralDisk.query({
          id: sandboxId,
        });
        if (cancelled) return;
        setPrevious(reportRef.current);
        reportRef.current = next;
        setReport(next);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "检查失败");
      } finally {
        if (!cancelled) {
          setLoading(false);
          timer = window.setTimeout(() => void tick(), POLL_MS);
        }
      }
    }

    reportRef.current = null;
    setReport(null);
    setPrevious(null);
    setError(null);
    void tick();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, sandboxId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const limit = report?.limitBytes ?? 100 * 1024 * 1024;
  const used = report?.usedBytes ?? 0;
  const over = Boolean(report && used > limit);
  const percent = report ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const usedDelta = previous ? used - previous.usedBytes : null;
  const rows = report ? directoryRows(report, previous) : [];

  return createPortal(
    <div
      className="fixed inset-0 z-[1100] flex items-center justify-center bg-[rgba(7,14,20,0.72)] p-6 box-border"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          consoleSurface,
          "flex max-h-[min(820px,calc(100dvh-48px))] w-[min(720px,100%)] flex-col overflow-hidden rounded-console-lg font-apple text-console-text",
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sandbox-disk-usage-title"
      >
        <header
          className={cn(
            "flex min-h-[52px] shrink-0 items-center justify-between gap-3 py-0 px-4",
            consoleHairline,
          )}
        >
          <h2
            id="sandbox-disk-usage-title"
            className="m-0 text-[15px] font-semibold text-console-text"
          >
            可写层占用 · {sandboxId}
          </h2>
          <button
            type="button"
            className={cn(
              consoleGhostButton,
              "size-11 min-h-11 px-0 text-lg leading-none",
            )}
            aria-label="关闭"
            onClick={onClose}
          >
            ×
          </button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-auto p-4">
          <p className="m-0 text-xs leading-[1.6] text-console-muted">
            只看镜像之上的可写层（不是目录映射 PVC）。Sealos 不允许这层超过 100
            MB，超出后容器可能被清掉。适合容器异常且怀疑装包撑爆临时盘时排查。打开后每
            8 秒检查一次，关闭即停止。
          </p>

          {error ? (
            <div className="rounded-console-sm border-0 bg-[rgba(255,59,48,0.1)] py-2.5 px-3 text-xs leading-normal text-console-danger">
              {error}
            </div>
          ) : null}

          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-2">
            <span className="font-console-mono text-base font-semibold text-console-text">
              {report
                ? `${formatBytes(used)} / ${formatBytes(limit)}`
                : error
                  ? "检查失败"
                  : "检查中…"}
            </span>
            {usedDelta !== null ? (
              <span
                className={cn(
                  "font-console-mono text-xs",
                  deltaClass(usedDelta),
                )}
              >
                {formatDelta(usedDelta)}
              </span>
            ) : null}
            {report ? (
              <span
                className={cn(
                  "text-xs text-console-muted",
                  over && "text-console-danger",
                )}
              >
                {over ? "已超出上限" : "未超出"}
                {report.checkedAt ? ` · ${formatTime(report.checkedAt)}` : ""}
                {loading ? " · 正在刷新" : ""}
              </span>
            ) : null}
          </div>

          <div
            className="h-1.5 overflow-hidden rounded-full bg-[rgba(169,184,193,0.16)]"
            aria-hidden
          >
            <div
              className={cn(
                "h-full rounded-[inherit] bg-console-accent transition-[width] duration-200 ease-in-out",
                over && "bg-console-danger",
              )}
              style={{ width: `${report ? percent : 0}%` }}
            />
          </div>

          {report && report.usageSource === "kubelet" ? (
            <p className="m-0 text-[11px] leading-[1.55] text-console-placeholder">
              可写层 {formatBytes(report.writableBytes ?? 0)}
              {report.logBytes
                ? `，容器日志 ${formatBytes(report.logBytes)}`
                : ""}
              。目录是 overlay 上层从 entrypoint
              启动后新增的磁盘占用，不含镜像原有内容和挂载卷。
            </p>
          ) : report ? (
            <p className="m-0 text-[11px] leading-[1.55] text-console-placeholder">
              节点没有返回可写层统计。上面的数字是 overlay 上层从 entrypoint
              启动后的磁盘占用，不含镜像原有内容和挂载卷。
            </p>
          ) : null}

          {report?.detail ? (
            <div className="rounded-console-sm border-0 bg-[rgba(255,159,10,0.12)] py-2.5 px-3 text-xs leading-normal text-[#c77d0a] dark:text-[#ffd60a]">
              {report.detail}
            </div>
          ) : null}

          <div
            className={cn(
              consoleSurface,
              "flex min-h-0 flex-1 flex-col overflow-hidden rounded-console-md",
            )}
          >
            <div
              className={cn(
                "h-11 shrink-0 text-xs text-console-muted",
                consoleHairline,
                DISK_TABLE_GRID,
              )}
            >
              <span>目录</span>
              <span className="text-right font-console-mono">大小</span>
              <span className="text-right font-console-mono">较上次</span>
              <span className="text-right font-console-mono">占上限</span>
            </div>
            <div className="min-h-0 flex-1 overflow-auto">
              {loading && !report ? (
                <div className="flex min-h-[140px] items-center justify-center text-[13px] text-console-muted">
                  检查中…
                </div>
              ) : rows.length === 0 ? (
                <div className="flex min-h-[140px] items-center justify-center text-[13px] text-console-muted">
                  {report ? "overlay 上层还没有新增占用" : "检查中…"}
                </div>
              ) : (
                rows.map((row) => (
                  <div
                    key={row.path}
                    className={cn(
                      "min-h-11 text-xs text-console-text",
                      consoleHairline,
                      DISK_TABLE_GRID,
                    )}
                  >
                    <span
                      className="overflow-hidden font-console-mono text-ellipsis whitespace-nowrap text-console-text"
                      title={row.path}
                    >
                      {row.path}
                    </span>
                    <span className="text-right font-console-mono text-console-muted">
                      {formatBytes(row.bytes)}
                    </span>
                    <span className="text-right font-console-mono text-console-muted">
                      {row.delta === null ? (
                        "—"
                      ) : (
                        <span
                          className={cn(
                            "font-console-mono text-xs",
                            deltaClass(row.delta),
                          )}
                        >
                          {formatDelta(row.delta)}
                        </span>
                      )}
                    </span>
                    <span className="text-right font-console-mono text-console-muted">
                      {`${Math.round((row.bytes / limit) * 1000) / 10}%`}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
