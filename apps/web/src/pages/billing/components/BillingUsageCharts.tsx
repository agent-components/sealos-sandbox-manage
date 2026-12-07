import type { BillingUsage } from "@/api/types";
import { BILLING_METRICS } from "../billingMetrics";
import { yuan } from "../billingFormat";

export function BillingShareBar({ usage }: { usage: BillingUsage }) {
  return (
    <div
      className="my-[18px] flex h-1.5 overflow-hidden bg-console-bg"
      aria-hidden
    >
      {usage.totalCost > 0
        ? BILLING_METRICS.map((metric) => {
            const value = usage[metric.costKey];
            if (value <= 0) return null;
            return (
              <span
                key={metric.label}
                className="h-full min-w-0.5"
                style={{
                  width: `${(value / usage.totalCost) * 100}%`,
                  background: metric.color,
                }}
              />
            );
          })
        : null}
    </div>
  );
}

export function BillingLegend() {
  return (
    <div className="mb-4 flex flex-wrap gap-x-[18px] gap-y-2">
      {BILLING_METRICS.map((metric) => (
        <span
          key={metric.label}
          className="inline-flex items-center gap-1.5 text-xs leading-none text-console-muted"
        >
          <i
            className="h-2 w-2 shrink-0"
            style={{ background: metric.color }}
          />
          {metric.label}
        </span>
      ))}
    </div>
  );
}

export function BillingBreakdown({ usage }: { usage: BillingUsage }) {
  return (
    <div className="flex flex-wrap gap-x-3.5 gap-y-1 text-xs leading-snug text-console-muted">
      {BILLING_METRICS.map((metric) => (
        <span key={metric.label}>
          {metric.label} {yuan(usage[metric.costKey])}
        </span>
      ))}
    </div>
  );
}