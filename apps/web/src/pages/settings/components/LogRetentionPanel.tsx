import {
  settingsBtnGhost,
  settingsBtnPrimary,
  settingsError,
  settingsField,
  settingsInputInner,
  settingsInputWrap,
  settingsLabel,
  settingsSuffix,
  settingsSwitch,
  settingsSwitchRow,
} from "../settings-styles";

type LogRetentionPanelProps = {
  enabled: boolean;
  days: string;
  logsInvalid: boolean;
  logsBusy: boolean;
  onEnabledChange: (updater: (value: boolean) => boolean) => void;
  onDaysChange: (value: string) => void;
  onCancel: () => void;
  onSave: () => void;
};

export function LogRetentionPanel({
  enabled,
  days,
  logsInvalid,
  logsBusy,
  onEnabledChange,
  onDaysChange,
  onCancel,
  onSave,
}: LogRetentionPanelProps) {
  return (
    <div className="max-w-[520px]">
      <div className={settingsSwitchRow}>
        <span>自动清理调用日志</span>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="自动清理调用日志"
          className={settingsSwitch(enabled)}
          disabled={logsBusy}
          onClick={() => onEnabledChange((value) => !value)}
        />
      </div>
      <div className={settingsField}>
        <span className={settingsLabel}>保留天数</span>
        <div className={settingsInputWrap(logsInvalid)}>
          <input
            className={settingsInputInner}
            inputMode="numeric"
            placeholder="请输入天数"
            aria-invalid={logsInvalid}
            value={days}
            disabled={!enabled || logsBusy}
            onChange={(event) => {
              onDaysChange(event.target.value.replace(/\D/g, "").slice(0, 4));
            }}
          />
          <span className={settingsSuffix}>天</span>
        </div>
        {logsInvalid ? (
          <p className={settingsError}>请输入大于 0 的整数天数</p>
        ) : null}
      </div>
      <div className="mt-7 flex justify-end gap-2.5">
        <button
          type="button"
          className={settingsBtnGhost}
          disabled={logsBusy}
          onClick={onCancel}
        >
          取消
        </button>
        <button
          type="button"
          className={settingsBtnPrimary}
          disabled={logsBusy || logsInvalid}
          onClick={() => void onSave()}
        >
          保存
        </button>
      </div>
    </div>
  );
}