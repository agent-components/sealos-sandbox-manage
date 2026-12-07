import type { BillingPrices, RegionAdmin } from "@/api/types";
import { cn } from "@/shared/lib/cn";
import { PRICE_FIELDS, sanitizePrice } from "../settings-helpers";
import {
  settingsBtnGhost,
  settingsBtnPrimary,
  settingsEditTitle,
  settingsError,
  settingsField,
  settingsForm,
  settingsInputInner,
  settingsInputWrap,
  settingsLabel,
  settingsLink,
  settingsPriceGrid,
  settingsRequired,
  settingsSuffix,
  settingsTextarea,
} from "../settings-styles";

type RegionEditFormProps = {
  editing: RegionAdmin;
  savingRegion: boolean;
  regionBusy: boolean;
  launchpadBase: string;
  kubeconfig: string;
  prices: Record<keyof BillingPrices, string>;
  launchpadInvalid: boolean;
  kubeconfigInvalid: boolean;
  priceInvalid: (key: keyof BillingPrices) => boolean;
  onLaunchpadBaseChange: (value: string) => void;
  onKubeconfigChange: (value: string) => void;
  onPricesChange: (
    updater: (
      prev: Record<keyof BillingPrices, string>,
    ) => Record<keyof BillingPrices, string>,
  ) => void;
  onCancel: () => void;
  onSave: () => void;
};

export function RegionEditForm({
  editing,
  savingRegion,
  regionBusy,
  launchpadBase,
  kubeconfig,
  prices,
  launchpadInvalid,
  kubeconfigInvalid,
  priceInvalid,
  onLaunchpadBaseChange,
  onKubeconfigChange,
  onPricesChange,
  onCancel,
  onSave,
}: RegionEditFormProps) {
  return (
    <div className={settingsForm}>
      <button
        type="button"
        className={cn(settingsLink, "self-start text-[13px]")}
        disabled={savingRegion}
        onClick={onCancel}
      >
        返回区域列表
      </button>
      <h2 className={settingsEditTitle}>配置区域 · {editing.name}</h2>
      <label className={settingsField}>
        <span className={settingsLabel}>
          Launchpad 地址<span className={settingsRequired}> *</span>
        </span>
        <div className={settingsInputWrap(launchpadInvalid)}>
          <input
            className={settingsInputInner}
            value={launchpadBase}
            placeholder="https://applaunchpad.gzg.sealos.run"
            disabled={savingRegion}
            aria-invalid={launchpadInvalid}
            onChange={(event) => onLaunchpadBaseChange(event.target.value)}
          />
        </div>
        {launchpadInvalid ? (
          <p className={settingsError}>请填写 Launchpad 地址</p>
        ) : null}
      </label>
      <label className={settingsField}>
        <span className={settingsLabel}>
          kubeconfig
          {editing.configured ? null : (
            <span className={settingsRequired}> *</span>
          )}
        </span>
        <textarea
          className={settingsTextarea(kubeconfigInvalid)}
          value={kubeconfig}
          rows={8}
          placeholder={
            editing.configured
              ? "留空则保留原凭证"
              : "apiVersion: v1\nclusters: ..."
          }
          disabled={savingRegion}
          aria-invalid={kubeconfigInvalid}
          onChange={(event) => onKubeconfigChange(event.target.value)}
        />
        {kubeconfigInvalid ? (
          <p className={settingsError}>请粘贴完整 kubeconfig</p>
        ) : null}
      </label>
      <div className={settingsField}>
        <span className={settingsLabel}>用量单价</span>
        <div className={settingsPriceGrid}>
          {PRICE_FIELDS.map((field) => {
            const invalid = priceInvalid(field.key);
            return (
              <label key={field.key} className={settingsField}>
                <span className={settingsLabel}>{field.label}</span>
                <div className={settingsInputWrap(invalid)}>
                  <input
                    className={settingsInputInner}
                    inputMode="decimal"
                    value={prices[field.key]}
                    disabled={savingRegion}
                    aria-invalid={invalid}
                    onChange={(event) => {
                      const next = sanitizePrice(event.target.value);
                      onPricesChange((prev) => ({
                        ...prev,
                        [field.key]: next,
                      }));
                    }}
                  />
                  <span className={settingsSuffix}>元</span>
                </div>
                {invalid ? (
                  <p className={settingsError}>请输入大于或等于 0 的数字</p>
                ) : null}
              </label>
            );
          })}
        </div>
      </div>
      <div className="mt-2 flex justify-end gap-2.5">
        <button
          type="button"
          className={settingsBtnGhost}
          disabled={savingRegion}
          onClick={onCancel}
        >
          取消
        </button>
        <button
          type="button"
          className={settingsBtnPrimary}
          disabled={
            regionBusy ||
            launchpadInvalid ||
            kubeconfigInvalid ||
            PRICE_FIELDS.some((field) => priceInvalid(field.key))
          }
          onClick={() => void onSave()}
        >
          保存
        </button>
      </div>
    </div>
  );
}