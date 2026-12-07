import { cn } from "@/shared/lib/cn";
import type { Sandbox } from "@/domains/sandbox/schema";
import { formatStorageUsedPercent } from "../helpers";
import {
  sdcHint,
  sdcTableHead,
  sdcTableRow,
  sdcTableWrap,
  sdcValue,
} from "../styles";

type SandboxView = {
  image: Sandbox["image"];
  imageRegistry: Sandbox["imageRegistry"];
  launchCommand: Sandbox["launchCommand"];
  storage: NonNullable<Sandbox["storage"]>;
  configMap: NonNullable<Sandbox["configMap"]>;
};

export function SandboxDetailStorageSection({
  view,
  storageUsedByPath,
  storageUsageLoading,
  storageUsageHint,
}: {
  view: SandboxView;
  storageUsedByPath: Record<
    string,
    { usedBytes: number | null; totalBytes: number | null }
  >;
  storageUsageLoading: boolean;
  storageUsageHint: string;
}) {
  if (view.storage.length === 0) {
    return <div className="text-console-muted">暂无目录映射</div>;
  }

  return (
    <div className={sdcTableWrap}>
      <div
        className={cn(sdcTableHead, "grid grid-cols-[1fr_120px_140px]")}
      >
        <span>挂载路径</span>
        <span>容量</span>
        <span>已占用</span>
      </div>
      {view.storage.map((item, index) => (
        <div
          key={`${item.path}-${index}`}
          className={cn(sdcTableRow, "grid grid-cols-[1fr_120px_140px]")}
        >
          <span className={cn(sdcValue, "font-console-mono")}>{item.path}</span>
          <span>{item.size || "—"}</span>
          <span>
            {storageUsageLoading && !(item.path in storageUsedByPath)
              ? "读取中…"
              : formatStorageUsedPercent(
                  storageUsedByPath[item.path]?.usedBytes,
                  storageUsedByPath[item.path]?.totalBytes,
                )}
          </span>
        </div>
      ))}
      {storageUsageHint ? (
        <div className={sdcHint}>{storageUsageHint}</div>
      ) : null}
    </div>
  );
}