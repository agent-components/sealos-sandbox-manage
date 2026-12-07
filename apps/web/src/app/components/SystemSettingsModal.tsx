import { useEffect, useState } from "react";
import { App, Modal } from "antd";
import { trpc } from '@/api/trpc';
import "./system-settings-modal.css";

const MAX_RETENTION_DAYS = 3650;

function parseRetentionDays(raw: string) {
  if (!/^[1-9]\d*$/.test(raw)) return null;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1 || value > MAX_RETENTION_DAYS) return null;
  return value;
}

export function SystemSettingsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [days, setDays] = useState("");

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    trpc.settings
      .get.query()
      .then((res) => {
        if (cancelled) return;
        const value = res.settings.logRetentionDays;
        setEnabled(value != null);
        setDays(value != null ? String(value) : "");
      })
      .catch((err) => {
        if (!cancelled) {
          message.error(err instanceof Error ? err.message : "加载失败");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, message]);

  const invalid = !loading && enabled && parseRetentionDays(days) == null;
  const busy = loading || saving;

  async function save() {
    if (enabled && parseRetentionDays(days) == null) return;
    setSaving(true);
    try {
      await trpc.settings.update.mutate({
        logRetentionDays: enabled ? parseRetentionDays(days) : null,
      });
      message.success("已保存");
      onClose();
    } catch (err) {
      message.error(err instanceof Error ? err.message : "保存失败");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      className="system-settings-modal"
      title="系统设置"
      open={open}
      onCancel={() => {
        if (!saving) onClose();
      }}
      footer={null}
      width={560}
      centered
      destroyOnHidden
      styles={{
        container: {
          background: "var(--console-bg, #0d1822)",
          border: "1px solid var(--console-line, #314d5e)",
          borderRadius: 2,
          boxShadow: "0 16px 40px rgba(0, 0, 0, 0.45)",
          padding: "22px 24px 20px",
          color: "var(--console-text, #f3f8fa)",
        },
        header: {
          background: "transparent",
          marginBottom: 18,
        },
        title: {
          color: "var(--console-text, #f3f8fa)",
        },
        body: {
          color: "var(--console-text, #f3f8fa)",
        },
      }}
    >
      <p className="system-settings-desc">
        调用日志保留策略对所有用户生效。开启后每天自动删除超出保留天数的记录，以及对象存储中的调用结果。
      </p>
      <div className="system-settings-switch-row">
        <span>自动清理调用日志</span>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="自动清理调用日志"
          className={`system-settings-switch${enabled ? " is-on" : ""}`}
          disabled={busy}
          onClick={() => setEnabled((value) => !value)}
        />
      </div>
      <div className="system-settings-field">
        <span className="system-settings-label">保留天数</span>
        <div className={`system-settings-input${invalid ? " is-invalid" : ""}`}>
          <input
            inputMode="numeric"
            placeholder="请输入天数"
            aria-invalid={invalid}
            value={days}
            disabled={!enabled || busy}
            onChange={(event) => {
              setDays(event.target.value.replace(/\D/g, "").slice(0, 4));
            }}
          />
          <span className="system-settings-suffix">天</span>
        </div>
        {invalid ? <p className="system-settings-error">请输入大于 0 的整数天数</p> : null}
        <p className={`system-settings-hint${invalid ? " is-invalid" : ""}`}>
          早于该天数的日志会在每天一次的定时任务中删除。
        </p>
      </div>
      <div className="system-settings-footer">
        <button
          type="button"
          className="system-settings-btn system-settings-btn-ghost"
          disabled={saving}
          onClick={onClose}
        >
          取消
        </button>
        <button
          type="button"
          className="system-settings-btn system-settings-btn-primary"
          disabled={busy || invalid}
          onClick={() => void save()}
        >
          保存
        </button>
      </div>
    </Modal>
  );
}
