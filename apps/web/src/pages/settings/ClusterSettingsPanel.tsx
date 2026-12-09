import type { RegionAdmin } from "@/api/types";
import { cn } from "@/shared/lib/cn";
import { formatTime } from "./helpers";
import {
  settingsActions,
  settingsEmpty,
  settingsLink,
  settingsLinkDanger,
  settingsMono,
  settingsRegion,
  settingsRegionId,
  settingsRegionName,
  settingsRow,
  settingsStatusOn,
  settingsTable,
  settingsTag,
  settingsThead,
  settingsTime,
} from "./styles";

type ClusterSettingsPanelProps = {
  loadingRegions: boolean;
  list: RegionAdmin[];
  rowBusyId: string | null;
  onOpenEdit: (region: RegionAdmin) => void;
  onSetDefault: (region: RegionAdmin) => void;
  onRequestClear: (region: RegionAdmin) => void;
};

export function ClusterSettingsPanel({
  loadingRegions,
  list,
  rowBusyId,
  onOpenEdit,
  onSetDefault,
  onRequestClear,
}: ClusterSettingsPanelProps) {
  if (loadingRegions) {
    return <p className={settingsEmpty}>加载中…</p>;
  }
  if (list.length === 0) {
    return <p className={settingsEmpty}>暂无区域</p>;
  }

  return (
    <div className={settingsTable}>
      <div className={settingsThead} role="row">
        <span>区域</span>
        <span>凭证</span>
        <span className="max-[1100px]:hidden">CPU 单价</span>
        <span className="max-[1100px]:hidden">更新时间</span>
        <span className="is-end">操作</span>
      </div>
      {list.map((row) => {
        const busy = rowBusyId != null;
        return (
          <div key={row.id} className={settingsRow} role="row">
            <div className={settingsRegion}>
              <div className={settingsRegionName}>
                <span>{row.name}</span>
                {row.isDefault ? (
                  <span className={settingsTag}>默认</span>
                ) : null}
              </div>
              <span className={settingsRegionId}>{row.id}</span>
            </div>
            <span>
              <span className={settingsStatusOn(row.configured)}>
                {row.configured ? "已配置" : "未配置"}
              </span>
            </span>
            <span className={cn(settingsMono, "max-[1100px]:hidden")}>
              {row.prices.cpu}
            </span>
            <span className={cn(settingsTime, "max-[1100px]:hidden")}>
              {formatTime(row.updatedAt)}
            </span>
            <div className={settingsActions}>
              <button
                type="button"
                className={settingsLink}
                disabled={busy}
                onClick={() => onOpenEdit(row)}
              >
                配置
              </button>
              <button
                type="button"
                className={settingsLink}
                disabled={busy || !row.configured || row.isDefault}
                title={
                  !row.configured
                    ? "请先配置凭证"
                    : row.isDefault
                      ? "当前已是默认区域"
                      : undefined
                }
                onClick={() => void onSetDefault(row)}
              >
                设为默认
              </button>
              <button
                type="button"
                className={cn(settingsLink, settingsLinkDanger)}
                disabled={busy || !row.configured}
                onClick={() => onRequestClear(row)}
              >
                清空
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}