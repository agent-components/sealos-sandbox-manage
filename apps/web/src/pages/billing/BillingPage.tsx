import { useCallback, useEffect, useState } from "react";
import dayjs, { type Dayjs } from "dayjs";
import { trpc } from "@/api/trpc";
import { consoleSurface } from "@/shared/ui/console/control";
import { cn } from "@/shared/lib/cn";
import type { BillingReport } from "@/api/types";
import { BillingRangeFilter } from "./BillingRangeFilter";
import { BillingSummarySection } from "./BillingSummarySection";
import { BillingRegionsPanel } from "./BillingRegionsPanel";

export function BillingPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [range, setRange] = useState<[Dayjs, Dayjs]>([
    dayjs().startOf("month"),
    dayjs(),
  ]);
  const [report, setReport] = useState<BillingReport | null>(null);
  const [openIds, setOpenIds] = useState<string[] | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const next = await trpc.billing.get.query({
        from: range[0].toISOString(),
        to: range[1].toISOString(),
      });
      setReport(next);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "加载失败");
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    void load();
  }, [load]);

  const regions = report?.regions ?? [];
  const total = report?.total ?? null;
  const sandboxCount = regions.reduce(
    (count, region) => count + region.sandboxes.length,
    0,
  );
  const expanded = openIds ?? (regions[0] ? [regions[0].regionId] : []);

  const toggleRegion = (regionId: string) => {
    setOpenIds((current) => {
      const base = current ?? (regions[0] ? [regions[0].regionId] : []);
      return base.includes(regionId)
        ? base.filter((id) => id !== regionId)
        : [...base, regionId];
    });
  };

  return (
    <div
      className="flex min-h-full flex-col gap-[22px] text-console-text"
      aria-busy={loading}
    >
      <header className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 max-[1100px]:flex-col max-[1100px]:items-stretch">
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="m-0 text-[28px] font-semibold leading-8 tracking-[-0.03em] text-console-text">
              用量账单
            </h1>
            <p className="m-0 text-[13px] leading-5 text-console-muted">
              按统计区间查看各区域与沙箱的资源用量。
            </p>
          </div>
          <BillingRangeFilter range={range} onRangeChange={setRange} />
        </div>
      </header>

      {error ? (
        <p className="m-0 text-[13px] leading-[1.55] text-console-danger">
          {error}
        </p>
      ) : null}

      {!report && loading ? (
        <div
          className={cn(
            consoleSurface,
            "px-4 py-7 text-center text-[13px] text-console-muted",
          )}
        >
          加载中…
        </div>
      ) : null}

      {total ? (
        <BillingSummarySection
          total={total}
          sandboxCount={sandboxCount}
          regionCount={regions.length}
        />
      ) : null}

      {report ? (
        <BillingRegionsPanel
          regions={regions}
          expandedRegionIds={expanded}
          onToggleRegion={toggleRegion}
        />
      ) : null}
    </div>
  );
}