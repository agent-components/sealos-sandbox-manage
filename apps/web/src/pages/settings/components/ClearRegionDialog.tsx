import type { RegionAdmin } from "@/api/types";
import { consoleSurface } from "@/shared/ui/console/control";
import { cn } from "@/shared/lib/cn";
import {
  settingsBtnDanger,
  settingsBtnGhost,
  settingsHint,
} from "../settings-styles";

type ClearRegionDialogProps = {
  clearing: RegionAdmin;
  clearingBusy: boolean;
  onDismiss: () => void;
  onConfirm: () => void;
};

export function ClearRegionDialog({
  clearing,
  clearingBusy,
  onDismiss,
  onConfirm,
}: ClearRegionDialogProps) {
  return (
    <div
      className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/20 p-6"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !clearingBusy) {
          onDismiss();
        }
      }}
    >
      <div
        className={cn(
          consoleSurface,
          "flex w-full max-w-[400px] flex-col gap-5 p-6",
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby="clear-region-title"
      >
        <h2
          id="clear-region-title"
          className="m-0 text-[17px] font-semibold tracking-[-0.02em]"
        >
          清空凭证
        </h2>
        <p className={settingsHint}>
          清空「{clearing.name}」后该区域不能再创建沙箱。
        </p>
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            className={settingsBtnGhost}
            disabled={clearingBusy}
            onClick={onDismiss}
          >
            取消
          </button>
          <button
            type="button"
            className={settingsBtnDanger}
            disabled={clearingBusy}
            onClick={() => void onConfirm()}
          >
            清空
          </button>
        </div>
      </div>
    </div>
  );
}