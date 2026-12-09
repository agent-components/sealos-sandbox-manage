import type { RegionBillingGroup } from "@/api/types";
import { cn } from "@/shared/lib/cn";
import { consoleSurface } from "@/shared/ui/console/control";
import { ConsoleEmptyState } from "@/shared/ui/console/ConsoleEmptyState";
import { yuan } from "./format";
import { BillingChevron } from "./BillingChevron";
import { BillingBreakdown } from "./BillingUsageCharts";
import { BillingSandboxUsageTable } from "./BillingSandboxUsageTable";

type BillingRegionsPanelProps = {
  regions: RegionBillingGroup[];
  expandedRegionIds: string[];
  onToggleRegion: (regionId: string) => void;
};

export function BillingRegionsPanel({
  regions,
  expandedRegionIds,
  onToggleRegion,
}: BillingRegionsPanelProps) {
  return (
    <section aria-label="按区域">
      <h2 className="m-0 mb-3 text-[16px] font-semibold leading-snug tracking-[-0.01em] text-console-text">
        按区域
      </h2>
      {regions.length === 0 ? (
        <div className={cn(consoleSurface, "overflow-hidden")}>
          <ConsoleEmptyState
            title="该区间暂无用量"
            description="调整统计区间，或先创建并运行沙箱。"
          />
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {regions.map((region) => {
            const open = expandedRegionIds.includes(region.regionId);
            return (
              <article
                key={region.regionId}
                className={cn(consoleSurface, "overflow-hidden")}
              >
                <button
                  type="button"
                  className="flex w-full cursor-pointer items-center gap-2.5 border-0 bg-transparent px-4 py-3.5 text-left text-inherit hover:bg-console-faint focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-console-accent"
                  aria-expanded={open}
                  onClick={() => onToggleRegion(region.regionId)}
                >
                  <BillingChevron open={open} />
                  <div className="flex min-w-0 flex-auto flex-col gap-1.5">
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-2">
                      <span className="text-sm font-medium leading-snug text-console-text">
                        {region.regionName}
                      </span>
                      <span className="font-console-mono text-xs text-console-muted">
                        {region.regionId}
                      </span>
                      <span className="text-[13px] text-console-muted">
                        {region.sandboxes.length} 台沙箱
                      </span>
                    </div>
                    <BillingBreakdown usage={region} />
                  </div>
                  <span className="shrink-0 font-console-mono text-base font-semibold leading-none text-console-accent">
                    {yuan(region.totalCost)}
                  </span>
                </button>
                {open ? (
                  <BillingSandboxUsageTable
                    regionName={region.regionName}
                    sandboxes={region.sandboxes}
                  />
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}