import { useCallback, useEffect, useState } from "react";
import { App, Modal } from "antd";
import { trpc } from "@/api/trpc";
import type { BillingPrices, RegionAdmin } from "@/modules/api/types";
import { cn } from "@/lib/cn";

const settingsModalClass = cn(
  "font-console",
  "[&_.ant-modal-container]:border",
  "[&_.ant-modal-container]:border-console-line",
  "[&_.ant-modal-container]:bg-console-bg",
  "[&_.ant-modal-container]:rounded-[2px]",
  "[&_.ant-modal-container]:px-6",
  "[&_.ant-modal-container]:py-[22px]",
  "[&_.ant-modal-container]:pb-5",
  "[&_.ant-modal-container]:text-console-text",
  "[&_.ant-modal-container]:shadow-[0_16px_40px_rgba(0,0,0,0.45)]",
  "[&_.ant-modal-body]:text-console-text",
  "[&_.ant-modal-close]:end-4",
  "[&_.ant-modal-close]:top-4",
  "[&_.ant-modal-close]:text-console-muted",
  "[&_.ant-modal-close]:hover:bg-transparent",
  "[&_.ant-modal-close]:hover:text-console-text",
  "[&_.ant-modal-header]:mb-[18px]",
  "[&_.ant-modal-header]:bg-transparent",
  "[&_.ant-modal-title]:text-base",
  "[&_.ant-modal-title]:font-semibold",
  "[&_.ant-modal-title]:leading-[1.3]",
  "[&_.ant-modal-title]:text-console-text",
);

const settingsTabs =
  "mb-[18px] -mt-1.5 flex gap-1 border-b border-console-line";

function settingsTab(active: boolean) {
  return cn(
    "relative -mb-px h-9 cursor-pointer border-0 bg-transparent px-1 font-inherit text-[13px] text-console-muted outline-none hover:text-console-text [&+&]:ml-[18px]",
    active &&
      "font-semibold text-console-text after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-console-accent after:content-['']",
  );
}

const settingsDesc =
  "mb-[18px] text-[13px] leading-[1.65] text-console-muted";

const settingsLogs = "max-w-[520px]";

const settingsEmpty = "my-2 mb-1 text-[13px] text-console-muted";

const settingsTable =
  "overflow-hidden rounded-[2px] border border-console-line";

const settingsThead = cn(
  "grid h-8 grid-cols-[minmax(160px,1.5fr)_84px_100px_156px_148px] items-center gap-3 px-4 text-[11px] text-console-muted",
  "[&_.is-end]:justify-self-end",
);

const settingsRow =
  "grid min-h-14 grid-cols-[minmax(160px,1.5fr)_84px_100px_156px_148px] items-center gap-3 border-b border-console-line px-4 last:border-b-0 hover:bg-console-panel";

const settingsRegion = "flex min-w-0 flex-col gap-1";

const settingsRegionName =
  "flex min-w-0 items-center gap-2 text-[13px] font-semibold text-console-text";

const settingsRegionId =
  "font-console-mono text-[11px] text-console-muted";

const settingsMono = "font-console-mono text-xs text-console-muted";

const settingsTime = "font-console-mono text-xs text-console-muted";

const settingsTag =
  "inline-flex h-5 items-center whitespace-nowrap rounded-[2px] border border-console-accent px-1.5 text-[11px] font-medium leading-none text-console-accent";

const settingsStatus =
  "inline-flex h-5 items-center whitespace-nowrap rounded-[2px] border border-console-line px-1.5 text-[11px] font-medium leading-none text-console-muted";

function settingsStatusOn(configured: boolean) {
  return cn(
    settingsStatus,
    configured && "border-console-accent text-console-accent",
  );
}

const settingsActions = "flex items-center justify-self-end gap-3";

const settingsLink =
  "cursor-pointer border-0 bg-transparent p-0 font-inherit text-xs text-console-accent outline-none hover:enabled:brightness-105 disabled:cursor-not-allowed disabled:text-console-placeholder disabled:brightness-100";

const settingsLinkDanger = "text-console-danger";

const settingsBack = cn(
  settingsLink,
  "self-start text-[13px]",
);

const settingsForm = "flex flex-col gap-4";

const settingsEditTitle =
  "mb-2 text-[15px] font-semibold leading-[1.3] text-console-text";

const settingsSwitchRow =
  "mb-[18px] flex items-center justify-between gap-4 text-sm font-medium leading-snug text-console-text";

function settingsSwitch(on: boolean) {
  return cn(
    "relative box-border h-6 w-11 shrink-0 cursor-pointer rounded-xl border-2 border-console-placeholder bg-console-line p-0 outline-none transition-[background,border-color] duration-150 ease-in-out after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow-[0_1px_3px_rgba(0,0,0,0.45)] after:transition-transform after:duration-150 after:ease-in-out after:content-[''] disabled:cursor-not-allowed disabled:opacity-[0.55]",
    on &&
      "border-console-accent bg-console-accent after:translate-x-5",
  );
}

const settingsField = "flex flex-col gap-2";

const settingsLabel =
  "text-[13px] font-medium leading-snug text-console-muted";

const settingsRequired = "text-console-danger";

function settingsInputWrap(invalid: boolean) {
  return cn(
    "flex h-10 items-center gap-3 rounded-[2px] border border-console-line bg-console-bg px-3 focus-within:border-console-accent has-[input:disabled]:opacity-[0.55]",
    invalid && "border-console-danger [&_input::placeholder]:text-console-danger",
  );
}

const settingsInputInner =
  "h-full min-w-0 flex-1 border-0 bg-transparent p-0 font-inherit text-sm text-console-text outline-none placeholder:text-console-placeholder disabled:cursor-not-allowed";

function settingsTextarea(invalid: boolean) {
  return cn(
    "box-border min-h-[168px] w-full resize-y rounded-[2px] border border-console-line bg-console-bg px-3 py-2.5 font-console-mono text-xs leading-[1.55] text-console-text outline-none focus:border-console-accent disabled:cursor-not-allowed disabled:opacity-[0.55] placeholder:text-console-placeholder",
    invalid && "border-console-danger placeholder:text-console-danger",
  );
}

const settingsSuffix = "shrink-0 text-sm text-console-text";

const settingsPriceGrid = "grid grid-cols-2 gap-x-4 gap-y-3.5";

const settingsError = "m-0 text-[13px] leading-normal text-console-danger";

const settingsHint = "m-0 text-[13px] leading-normal text-console-muted";

const settingsHintInvalid = "text-console-danger";

function settingsFooter(tight?: boolean) {
  return cn(
    "mt-7 flex justify-end gap-2.5",
    tight && "mt-1",
  );
}

const settingsBtn =
  "h-8 cursor-pointer rounded-[2px] px-4 font-inherit text-[13px] leading-none outline-none disabled:cursor-not-allowed disabled:opacity-[0.55]";

const settingsBtnGhost = cn(
  settingsBtn,
  "border border-console-line bg-transparent font-medium text-console-text hover:enabled:border-console-muted",
);

const settingsBtnPrimary = cn(
  settingsBtn,
  "border-0 bg-console-accent font-semibold text-console-bg hover:enabled:brightness-105",
);

const settingsBtnDanger = cn(
  settingsBtn,
  "border-0 bg-console-danger font-semibold text-[#1a1010] hover:enabled:brightness-105",
);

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
