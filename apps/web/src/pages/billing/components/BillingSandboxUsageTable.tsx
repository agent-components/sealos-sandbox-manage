import type { SandboxBillingRow } from "@/api/types";
import { cn } from "@/shared/lib/cn";
import { consoleHairline } from "@/shared/ui/console/control";
import { yuan } from "../billingFormat";
import { billingTableGrid } from "../billingStyles";

type BillingSandboxUsageTableProps = {
  regionName: string;
  sandboxes: SandboxBillingRow[];
};

export function BillingSandboxUsageTable({
  regionName,
  sandboxes,
}: BillingSandboxUsageTableProps) {
  return (
    <div role="table" aria-label={`${regionName} 沙箱费用`}>
      <div
        className={cn(
          billingTableGrid,
          "h-11 bg-black/[0.02] text-xs text-console-muted dark:bg-white/[0.03]",
          consoleHairline,
        )}
        role="row"
      >
        <span role="columnheader">沙箱</span>
        <span role="columnheader">CPU</span>
        <span role="columnheader">内存</span>
        <span role="columnheader">存储</span>
        <span role="columnheader">端口</span>
        <span className="text-right" role="columnheader">
          合计
        </span>
      </div>
      {sandboxes.map((row) => (
        <div
          key={row.sandboxId}
          className={cn(
            billingTableGrid,
            "min-h-11 font-console-mono text-[13px] text-console-muted max-[720px]:text-xs",
            consoleHairline,
          )}
          role="row"
        >
          <span className="truncate font-medium text-console-text" role="cell">
            {row.sandboxId}
          </span>
          <span role="cell">{yuan(row.cpuCost)}</span>
          <span role="cell">{yuan(row.memoryCost)}</span>
          <span role="cell">{yuan(row.storageCost)}</span>
          <span role="cell">{yuan(row.portCost)}</span>
          <span
            className="text-right text-[13px] font-semibold text-console-accent"
            role="cell"
          >
            {yuan(row.totalCost)}
          </span>
        </div>
      ))}
    </div>
  );
}