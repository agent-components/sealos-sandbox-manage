import { useCallback, useEffect, useState } from "react";
import { trpc } from "@/api/trpc";
import type { ConsoleMenuKey } from "@/layouts/console";
import { OverviewCallLogPanel } from "./components/OverviewCallLogPanel";
import { OverviewStatCards } from "./components/OverviewStatCards";
import { OverviewTemplatePanel } from "./components/OverviewTemplatePanel";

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
      <div className="flex min-h-[280px] items-center justify-center text-[15px] text-console-muted">
        加载中…
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="flex min-h-[280px] items-center justify-center text-[15px] text-console-danger">
        {error}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-[280px] items-center justify-center text-[15px] text-console-muted">
        暂无数据
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-8">
      <header>
        <h1 className="m-0 text-[34px] font-semibold leading-10 tracking-[-0.03em] text-console-text">
          总览
        </h1>
      </header>

      <OverviewStatCards stats={data.stats} />

      <div className="grid grid-cols-2 gap-5 max-[1100px]:grid-cols-1">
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
