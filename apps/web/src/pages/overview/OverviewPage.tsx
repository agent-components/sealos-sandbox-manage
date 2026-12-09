import { useCallback, useEffect, useState } from "react";
import { trpc } from "@/api/trpc";
import type { ConsoleMenuKey } from "@/layouts/console";
import {
  consoleGhostButton,
  consolePrimaryButton,
  consoleSurface,
} from "@/shared/ui/console/control";
import { ConsoleEmptyState } from "@/shared/ui/console/ConsoleEmptyState";
import { cn } from "@/shared/lib/cn";
import { OverviewCallLogPanel } from "./OverviewCallLogPanel";
import { OverviewStatCards } from "./OverviewStatCards";
import { OverviewTemplatePanel } from "./OverviewTemplatePanel";

type OverviewData = Awaited<ReturnType<typeof trpc.overview.get.query>>;

export function OverviewPage({
  onNavigate,
  onCreateSandbox,
}: {
  onNavigate: (key: ConsoleMenuKey) => void;
  onCreateSandbox: (templateId: string) => void;
}) {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const next = await trpc.overview.get.query();
      setData(next);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "加载总览失败");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !data) {
    return (
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-5">
        <div className="h-10 w-40 animate-pulse rounded-console-sm bg-black/[0.05] dark:bg-white/[0.06]" />
        <div className={cn(consoleSurface, "h-[132px] animate-pulse")} />
        <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-5 max-[1100px]:grid-cols-1">
          <div className={cn(consoleSurface, "h-[360px] animate-pulse")} />
          <div className={cn(consoleSurface, "h-[360px] animate-pulse")} />
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className={cn(consoleSurface, "mx-auto w-full max-w-[1200px]")}>
        <ConsoleEmptyState
          title="加载总览失败"
          description={error}
          actionLabel="重试"
          onAction={() => void load()}
        />
      </div>
    );
  }

  if (!data) {
    return (
      <div className={cn(consoleSurface, "mx-auto w-full max-w-[1200px]")}>
        <ConsoleEmptyState title="暂无数据" />
      </div>
    );
  }

  const primaryTemplateId = data.templates[0]?.id;

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="m-0 text-[28px] font-semibold leading-8 tracking-[-0.03em] text-console-text">
            总览
          </h1>
          <p className="m-0 text-[13px] leading-5 text-console-muted">
            沙箱运行状态与最近的接口调用。
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            className={consoleGhostButton}
            disabled={loading}
            onClick={() => void load()}
          >
            {loading ? "刷新中…" : "刷新"}
          </button>
          <button
            type="button"
            className={consolePrimaryButton}
            onClick={() =>
              primaryTemplateId
                ? onCreateSandbox(primaryTemplateId)
                : onNavigate("templates")
            }
          >
            创建沙箱
          </button>
        </div>
      </header>

      {data.stats.sandboxTotal === 0 ? (
        <section
          className={cn(
            consoleSurface,
            "flex flex-wrap items-center justify-between gap-4 px-5 py-4",
          )}
          aria-label="快速开始"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="inline-flex shrink-0 text-console-accent" aria-hidden>
              <svg viewBox="0 0 20 20" className="size-5" fill="none">
                <path
                  d="M10 4v12M4 10h12"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="m-0 text-[14px] leading-5 font-medium text-console-text">
                创建第一个沙箱
              </p>
              <p className="m-0 text-[13px] leading-5 text-console-muted">
                选择模板后即可启动，运行状态和调用会显示在这里。
              </p>
            </div>
          </div>
          <button
            type="button"
            className={consolePrimaryButton}
            onClick={() =>
              primaryTemplateId
                ? onCreateSandbox(primaryTemplateId)
                : onNavigate("templates")
            }
          >
            {primaryTemplateId ? "从模板创建" : "先创建模板"}
          </button>
        </section>
      ) : null}

      <OverviewStatCards stats={data.stats} />

      <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] items-stretch gap-5 max-[1100px]:grid-cols-1">
        <OverviewTemplatePanel
          templates={data.templates}
          onViewAll={() => onNavigate("templates")}
          onCreate={onCreateSandbox}
        />
        <OverviewCallLogPanel calls={data.recentCalls} />
      </div>
    </div>
  );
}
