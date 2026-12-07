import type { BillingUsage } from "@/api/types";
import { cn } from "@/shared/lib/cn";
import { consoleSurface } from "@/shared/ui/console/control";
import { BILLING_METRICS } from "../billingMetrics";
import { yuan } from "../billingFormat";
import { BillingLegend, BillingShareBar } from "./BillingUsageCharts";

type BillingSummarySectionProps = {
  total: BillingUsage;
  sandboxCount: number;
  regionCount: number;
};

export function BillingSummarySection({
  total,
  sandboxCount,
  regionCount,
}: BillingSummarySectionProps) {
  return (
    <section
      className={cn(consoleSurface, "px-5 pt-5 pb-4")}
      aria-label="全部区域合计"
    >
      <div className="flex items-end justify-between gap-4 max-[720px]:flex-col max-[720px]:items-stretch">
        <div>
          <div className="mb-2.5 text-xs leading-none text-console-muted">
            全部区域合计
          </div>
          <div className="font-console-mono text-[40px] font-semibold leading-none tracking-[-0.6px] text-console-accent">
            {yuan(total.totalCost)}
          </div>
        </div>
        <div className="mb-1 text-xs leading-none whitespace-nowrap text-console-muted max-[720px]:whitespace-normal">
          统计区间内 {sandboxCount} 台沙箱 · {regionCount} 个区域
        </div>
      </div>
      <BillingShareBar usage={total} />
      <BillingLegend />
      <div className="grid grid-cols-4 gap-3 max-[720px]:grid-cols-2">
        {BILLING_METRICS.map((metric) => (
          <div
            key={metric.label}
            className="flex min-h-[68px] flex-col gap-2 rounded-console-sm border-0 bg-black/[0.03] px-3.5 py-3 dark:bg-white/[0.05]"
          >
            <span className="text-xs leading-none text-console-muted">
              {metric.label}
            </span>
            <span className="font-console-mono text-base font-medium leading-snug text-console-text">
              {yuan(total[metric.costKey])}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}