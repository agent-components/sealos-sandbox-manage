import { useCallback, useEffect, useState } from "react";
import { App, Modal } from "antd";
import { trpc } from "@/api/trpc";
import type { BillingPrices, RegionAdmin } from "@/modules/api/types";
import "./system-settings-modal.css";

const MAX_RETENTION_DAYS = 3650;

type SettingsSection = "cluster" | "logs";

const PRICE_FIELDS: { key: keyof BillingPrices; label: string }[] = [
  { key: "cpu", label: "CPU（元/核·小时）" },
  { key: "memory", label: "内存（元/GB·小时）" },
  { key: "storage", label: "存储（元/GB·小时）" },
  { key: "port", label: "公网端口（元/个·小时）" },
];

function parseRetentionDays(raw: string) {
  if (!/^[1-9]\d*$/.test(raw)) return null;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1 || value > MAX_RETENTION_DAYS) return null;
  return value;
}

function sanitizePrice(raw: string) {
  const cleaned = raw.replace(/[^\d.]/g, "");
  const dot = cleaned.indexOf(".");
  if (dot < 0) return cleaned.slice(0, 8);
  return `${cleaned.slice(0, dot).slice(0, 8)}.${cleaned.slice(dot + 1).replace(/\./g, "").slice(0, 8)}`;
}

function parsePrice(raw: string) {
  const text = raw.trim();
  if (!/^\d+(\.\d+)?$/.test(text)) return null;
  const value = Number(text);
  if (!Number.isFinite(value) || value < 0) return null;
  return value;
}

function formatTime(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("zh-CN", { hour12: false });
}

const modalStyles = {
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
};

export function SystemSettingsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { message } = App.useApp();
  const [section, setSection] = useState<SettingsSection>("cluster");
  const [list, setList] = useState<RegionAdmin[]>([]);
  const [loadingRegions, setLoadingRegions] = useState(false);
  const [editing, setEditing] = useState<RegionAdmin | null>(null);
  const [clearing, setClearing] = useState<RegionAdmin | null>(null);
  const [rowBusyId, setRowBusyId] = useState<string | null>(null);
  const [savingRegion, setSavingRegion] = useState(false);
  const [clearingBusy, setClearingBusy] = useState(false);
  const [launchpadBase, setLaunchpadBase] = useState("");
  const [kubeconfig, setKubeconfig] = useState("");
  const [prices, setPrices] = useState<Record<keyof BillingPrices, string>>({
    cpu: "",
    memory: "",
    storage: "",
    port: "",
  });
  const [regionTried, setRegionTried] = useState(false);

  const [loadingLogs, setLoadingLogs] = useState(false);
  const [savingLogs, setSavingLogs] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [days, setDays] = useState("");

  const loadRegions = useCallback(async () => {
    setLoadingRegions(true);
    try {
      const res = await trpc.admin.list.query();
      setList(res.list);
    } catch (err) {
      message.error(err instanceof Error ? err.message : "加载失败");
    } finally {
      setLoadingRegions(false);
    }
  }, [message]);

  useEffect(() => {
    if (open) return;
    setSection("cluster");
    setEditing(null);
    setClearing(null);
    setRegionTried(false);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void loadRegions();
    setLoadingLogs(true);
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
        if (!cancelled) setLoadingLogs(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, message, loadRegions]);

  const logsInvalid = !loadingLogs && enabled && parseRetentionDays(days) == null;
  const logsBusy = loadingLogs || savingLogs;

  function openEdit(region: RegionAdmin) {
    setEditing(region);
    setLaunchpadBase(region.launchpadBase ?? "");
    setKubeconfig("");
    setPrices({
      cpu: String(region.prices.cpu),
      memory: String(region.prices.memory),
      storage: String(region.prices.storage),
      port: String(region.prices.port),
    });
    setRegionTried(false);
  }

  const launchpadInvalid = regionTried && !launchpadBase.trim();
  const kubeconfigInvalid = regionTried && !editing?.configured && !kubeconfig.trim();
  const priceInvalid = (key: keyof BillingPrices) => regionTried && parsePrice(prices[key]) == null;

  async function saveRegion() {
    if (!editing) return;
    setRegionTried(true);
    const base = launchpadBase.trim();
    const cpu = parsePrice(prices.cpu);
    const memory = parsePrice(prices.memory);
    const storage = parsePrice(prices.storage);
    const port = parsePrice(prices.port);
    if (!base || (!editing.configured && !kubeconfig.trim())) return;
    if (cpu == null || memory == null || storage == null || port == null) return;
    setSavingRegion(true);
    try {
      await trpc.admin.upsert.mutate({
        id: editing.id,
        launchpadBase: base,
        kubeconfig: kubeconfig.trim() || null,
        prices: { cpu, memory, storage, port },
      });
      message.success("已保存");
      setEditing(null);
      setRegionTried(false);
      await loadRegions();
    } catch (err) {
      message.error(err instanceof Error ? err.message : "保存失败");
    } finally {
      setSavingRegion(false);
    }
  }

  async function saveLogs() {
    if (enabled && parseRetentionDays(days) == null) return;
    setSavingLogs(true);
    try {
      await trpc.settings.update.mutate({
        logRetentionDays: enabled ? parseRetentionDays(days) : null,
      });
      message.success("已保存");
      onClose();
    } catch (err) {
      message.error(err instanceof Error ? err.message : "保存失败");
    } finally {
      setSavingLogs(false);
    }
  }

  async function setDefault(region: RegionAdmin) {
    setRowBusyId(region.id);
    try {
      await trpc.admin.setDefault.mutate({ id: region.id });
      message.success(`已将「${region.name}」设为默认区域`);
      await loadRegions();
    } catch (err) {
      message.error(err instanceof Error ? err.message : "设置失败");
    } finally {
      setRowBusyId(null);
    }
  }

  async function confirmClear() {
    if (!clearing) return;
    setClearingBusy(true);
    try {
      await trpc.admin.clear.mutate({ id: clearing.id });
      message.success("已清空");
      setClearing(null);
      await loadRegions();
    } catch (err) {
      message.error(err instanceof Error ? err.message : "清空失败");
    } finally {
      setClearingBusy(false);
    }
  }

  const regionBusy = savingRegion || Boolean(rowBusyId);
  const showFooter = Boolean(editing) || section === "logs";

  return (
    <>
      <Modal
        className="system-settings-modal"
        title="系统设置"
        open={open}
        onCancel={() => {
          if (!savingRegion && !savingLogs) onClose();
        }}
        footer={null}
        width={880}
        centered
        destroyOnHidden
        styles={modalStyles}
      >
        {editing ? (
          <div className="system-settings-form">
            <button
              type="button"
              className="system-settings-back"
              disabled={savingRegion}
              onClick={() => {
                setEditing(null);
                setRegionTried(false);
              }}
            >
              返回区域列表
            </button>
            <div>
              <h3 className="system-settings-edit-title">配置区域 · {editing.name}</h3>
              <p className="system-settings-desc">
                凭证保存在服务端。已配置过的区域，kubeconfig 留空则保留原内容，粘贴新内容则覆盖。改价只影响之后写入的用量，不影响已发生费用。
              </p>
            </div>
            <label className="system-settings-field">
              <span className="system-settings-label">
                Launchpad 地址<span className="is-required"> *</span>
              </span>
              <div className={`system-settings-input${launchpadInvalid ? " is-invalid" : ""}`}>
                <input
                  value={launchpadBase}
                  placeholder="https://applaunchpad.gzg.sealos.run"
                  disabled={savingRegion}
                  aria-invalid={launchpadInvalid}
                  onChange={(event) => setLaunchpadBase(event.target.value)}
                />
              </div>
              {launchpadInvalid ? <p className="system-settings-error">请填写 Launchpad 地址</p> : null}
            </label>
            <label className="system-settings-field">
              <span className="system-settings-label">
                kubeconfig
                {editing.configured ? null : <span className="is-required"> *</span>}
              </span>
              <textarea
                className={`system-settings-textarea${kubeconfigInvalid ? " is-invalid" : ""}`}
                value={kubeconfig}
                rows={8}
                placeholder={
                  editing.configured ? "留空则保留原凭证" : "apiVersion: v1\nclusters: ..."
                }
                disabled={savingRegion}
                aria-invalid={kubeconfigInvalid}
                onChange={(event) => setKubeconfig(event.target.value)}
              />
              {kubeconfigInvalid ? (
                <p className="system-settings-error">请粘贴完整 kubeconfig</p>
              ) : (
                <p className="system-settings-hint">
                  {editing.configured ? "已配置凭证。留空则保留原内容。" : "粘贴完整 kubeconfig YAML。"}
                </p>
              )}
            </label>
            <div className="system-settings-field">
              <span className="system-settings-label">用量单价</span>
              <div className="system-settings-price-grid">
                {PRICE_FIELDS.map((field) => {
                  const invalid = priceInvalid(field.key);
                  return (
                    <label key={field.key} className="system-settings-field">
                      <span className="system-settings-label">{field.label}</span>
                      <div className={`system-settings-input${invalid ? " is-invalid" : ""}`}>
                        <input
                          inputMode="decimal"
                          value={prices[field.key]}
                          disabled={savingRegion}
                          aria-invalid={invalid}
                          onChange={(event) => {
                            const next = sanitizePrice(event.target.value);
                            setPrices((prev) => ({ ...prev, [field.key]: next }));
                          }}
                        />
                        <span className="system-settings-suffix">元</span>
                      </div>
                      {invalid ? <p className="system-settings-error">请输入大于或等于 0 的数字</p> : null}
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="system-settings-tabs" role="tablist" aria-label="系统设置">
              <button
                type="button"
                role="tab"
                id="system-settings-tab-cluster"
                aria-selected={section === "cluster"}
                aria-controls="system-settings-panel-cluster"
                className={`system-settings-tab${section === "cluster" ? " is-active" : ""}`}
                onClick={() => setSection("cluster")}
              >
                集群
              </button>
              <button
                type="button"
                role="tab"
                id="system-settings-tab-logs"
                aria-selected={section === "logs"}
                aria-controls="system-settings-panel-logs"
                className={`system-settings-tab${section === "logs" ? " is-active" : ""}`}
                onClick={() => setSection("logs")}
              >
                日志保留
              </button>
            </div>

            {section === "cluster" ? (
              <div
                role="tabpanel"
                id="system-settings-panel-cluster"
                aria-labelledby="system-settings-tab-cluster"
              >
                <p className="system-settings-desc">
                  配置 Sealos 区域的访问凭证和用量单价。未配置凭证的区域不能创建沙箱，默认区域会在创建时优先选中。
                </p>
                {loadingRegions ? (
                  <p className="system-settings-empty">加载中…</p>
                ) : list.length === 0 ? (
                  <p className="system-settings-empty">暂无区域</p>
                ) : (
                  <div className="system-settings-table">
                    <div className="system-settings-thead" role="row">
                      <span>区域</span>
                      <span>凭证</span>
                      <span>CPU 单价</span>
                      <span>更新时间</span>
                      <span className="is-end">操作</span>
                    </div>
                    {list.map((row) => {
                      const busy = rowBusyId != null;
                      return (
                        <div key={row.id} className="system-settings-row" role="row">
                          <div className="system-settings-region">
                            <div className="system-settings-region-name">
                              <span>{row.name}</span>
                              {row.isDefault ? <span className="system-settings-tag">默认</span> : null}
                            </div>
                            <span className="system-settings-region-id">{row.id}</span>
                          </div>
                          <span>
                            <span
                              className={`system-settings-status${row.configured ? " is-on" : ""}`}
                            >
                              {row.configured ? "已配置" : "未配置"}
                            </span>
                          </span>
                          <span className="system-settings-mono">{row.prices.cpu}</span>
                          <span className="system-settings-time">{formatTime(row.updatedAt)}</span>
                          <div className="system-settings-actions">
                            <button
                              type="button"
                              className="system-settings-link"
                              disabled={busy}
                              onClick={() => openEdit(row)}
                            >
                              配置
                            </button>
                            <button
                              type="button"
                              className="system-settings-link"
                              disabled={busy || !row.configured || row.isDefault}
                              title={
                                !row.configured
                                  ? "请先配置凭证"
                                  : row.isDefault
                                    ? "当前已是默认区域"
                                    : undefined
                              }
                              onClick={() => void setDefault(row)}
                            >
                              设为默认
                            </button>
                            <button
                              type="button"
                              className="system-settings-link is-danger"
                              disabled={busy || !row.configured}
                              onClick={() => setClearing(row)}
                            >
                              清空
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div
                className="system-settings-logs"
                role="tabpanel"
                id="system-settings-panel-logs"
                aria-labelledby="system-settings-tab-logs"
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
                    disabled={logsBusy}
                    onClick={() => setEnabled((value) => !value)}
                  />
                </div>
                <div className="system-settings-field">
                  <span className="system-settings-label">保留天数</span>
                  <div className={`system-settings-input${logsInvalid ? " is-invalid" : ""}`}>
                    <input
                      inputMode="numeric"
                      placeholder="请输入天数"
                      aria-invalid={logsInvalid}
                      value={days}
                      disabled={!enabled || logsBusy}
                      onChange={(event) => {
                        setDays(event.target.value.replace(/\D/g, "").slice(0, 4));
                      }}
                    />
                    <span className="system-settings-suffix">天</span>
                  </div>
                  {logsInvalid ? <p className="system-settings-error">请输入大于 0 的整数天数</p> : null}
                  <p className={`system-settings-hint${logsInvalid ? " is-invalid" : ""}`}>
                    早于该天数的日志会在每天一次的定时任务中删除。
                  </p>
                </div>
              </div>
            )}
          </>
        )}

        {showFooter ? (
          <div className="system-settings-footer">
            <button
              type="button"
              className="system-settings-btn system-settings-btn-ghost"
              disabled={savingRegion || savingLogs}
              onClick={() => {
                if (editing) {
                  setEditing(null);
                  setRegionTried(false);
                  return;
                }
                onClose();
              }}
            >
              取消
            </button>
            <button
              type="button"
              className="system-settings-btn system-settings-btn-primary"
              disabled={
                editing
                  ? regionBusy || launchpadInvalid || kubeconfigInvalid || PRICE_FIELDS.some((field) => priceInvalid(field.key))
                  : logsBusy || logsInvalid
              }
              onClick={() => void (editing ? saveRegion() : saveLogs())}
            >
              保存
            </button>
          </div>
        ) : null}
      </Modal>

      <Modal
        className="system-settings-modal"
        title="清空凭证"
        open={clearing != null}
        onCancel={() => {
          if (!clearingBusy) setClearing(null);
        }}
        footer={null}
        width={440}
        centered
        destroyOnHidden
        styles={modalStyles}
      >
        <p className="system-settings-desc">
          清空「{clearing?.name}」的 Launchpad 地址和 kubeconfig 后，该区域不能再创建沙箱。仍有沙箱占用时无法清空。用量单价会保留。
        </p>
        <div className="system-settings-footer is-tight">
          <button
            type="button"
            className="system-settings-btn system-settings-btn-ghost"
            disabled={clearingBusy}
            onClick={() => setClearing(null)}
          >
            取消
          </button>
          <button
            type="button"
            className="system-settings-btn system-settings-btn-danger"
            disabled={clearingBusy}
            onClick={() => void confirmClear()}
          >
            清空
          </button>
        </div>
      </Modal>
    </>
  );
}
