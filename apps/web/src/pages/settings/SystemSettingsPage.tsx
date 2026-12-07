import { useCallback, useEffect, useState } from "react";
import { App } from "antd";
import { trpc } from "@/api/trpc";
import type { BillingPrices, RegionAdmin } from "@/api/types";
import {
  consoleControlChrome,
  consoleControlInvalid,
  consoleGhostButton,
  consoleHairline,
  consoleSectionNavItem,
  consoleSurface,
} from "@/shared/ui/console/control";
import { cn } from "@/shared/lib/cn";

const settingsTable = cn(consoleSurface, "overflow-hidden rounded-console-md");

const settingsThead = cn(
  "grid h-11 grid-cols-[minmax(160px,1.5fr)_84px_100px_156px_148px] items-center gap-3 px-4 text-[11px] text-console-muted",
  "[&_.is-end]:justify-self-end",
  consoleHairline,
);

const settingsRow = cn(
  "grid min-h-14 grid-cols-[minmax(160px,1.5fr)_84px_100px_156px_148px] items-center gap-3 px-4 hover:bg-black/[0.02] dark:hover:bg-white/[0.04]",
  consoleHairline,
);

const settingsRegion = "flex min-w-0 flex-col gap-1";

const settingsRegionName =
  "flex min-w-0 items-center gap-2 text-[13px] font-semibold text-console-text";

const settingsRegionId = "font-console-mono text-[11px] text-console-muted";

const settingsMono = "font-console-mono text-xs text-console-muted";

const settingsTime = "font-console-mono text-xs text-console-muted";

const settingsTag =
  "inline-flex h-6 items-center whitespace-nowrap rounded-console-sm border-0 bg-console-accent-muted px-1.5 text-[11px] font-medium leading-none text-console-accent";

const settingsStatus =
  "inline-flex h-6 items-center whitespace-nowrap rounded-console-sm border-0 bg-black/[0.04] px-1.5 text-[11px] font-medium leading-none text-console-muted dark:bg-white/[0.08]";

function settingsStatusOn(configured: boolean) {
  return cn(
    settingsStatus,
    configured && "bg-console-accent-muted text-console-accent",
  );
}

const settingsActions = "flex items-center justify-self-end gap-3";

const settingsLink =
  "cursor-pointer border-0 bg-transparent p-0 font-inherit text-xs text-console-accent outline-none hover:enabled:opacity-90 disabled:cursor-not-allowed disabled:text-console-placeholder";

const settingsLinkDanger = "text-console-danger";

const settingsForm = "flex max-w-[720px] flex-col gap-4";

const settingsEditTitle =
  "m-0 text-[17px] font-semibold leading-[1.3] tracking-[-0.02em] text-console-text";

const settingsSwitchRow =
  "mb-[18px] flex max-w-[520px] items-center justify-between gap-4 text-sm font-medium leading-snug text-console-text";

function settingsSwitch(on: boolean) {
  return cn(
    "relative box-border h-7 w-12 shrink-0 cursor-pointer rounded-full border-0 bg-black/[0.12] p-0 outline-none transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] after:absolute after:left-0.5 after:top-0.5 after:h-6 after:w-6 after:rounded-full after:bg-white after:shadow-[0_1px_2px_rgba(0,0,0,0.06)] after:transition-transform after:duration-200 after:ease-[cubic-bezier(0.22,1,0.36,1)] after:content-[''] disabled:cursor-not-allowed disabled:opacity-[0.55] dark:bg-white/[0.18]",
    on && "bg-console-accent after:translate-x-5",
  );
}

const settingsField = "flex flex-col gap-2";

const settingsLabel = "text-[13px] font-medium leading-snug text-console-muted";

const settingsRequired = "text-console-danger";

function settingsInputWrap(invalid: boolean) {
  return cn(
    consoleControlChrome,
    "flex h-11 items-center gap-3 px-3.5 focus-within:bg-white focus-within:shadow-[var(--shadow-console-focus)] dark:focus-within:bg-[#2c2c2e] has-[input:disabled]:opacity-[0.55]",
    invalid && consoleControlInvalid,
    invalid && "[&_input::placeholder]:text-console-danger",
  );
}

const settingsInputInner =
  "h-full min-w-0 flex-1 border-0 bg-transparent p-0 font-inherit text-sm text-console-text outline-none placeholder:text-console-placeholder disabled:cursor-not-allowed";

function settingsTextarea(invalid: boolean) {
  return cn(
    consoleControlChrome,
    "box-border min-h-[168px] w-full resize-y px-3.5 py-2.5 font-console-mono text-xs leading-[1.55] outline-none focus:bg-white focus:shadow-[var(--shadow-console-focus)] dark:focus:bg-[#2c2c2e] disabled:cursor-not-allowed disabled:opacity-[0.55] placeholder:text-console-placeholder",
    invalid && consoleControlInvalid,
    invalid && "placeholder:text-console-danger",
  );
}

const settingsSuffix = "shrink-0 text-sm text-console-text";

const settingsPriceGrid = "grid grid-cols-2 gap-x-4 gap-y-3.5";

const settingsError = "m-0 text-[13px] leading-normal text-console-danger";

const settingsHint = "m-0 text-[13px] leading-normal text-console-muted";

const settingsEmpty = "my-2 mb-1 text-[13px] text-console-muted";

const settingsBtn =
  "inline-flex min-h-11 cursor-pointer items-center rounded-console-sm px-4 font-inherit text-[13px] leading-none outline-none disabled:cursor-not-allowed disabled:opacity-[0.55]";

const settingsBtnGhost = cn(settingsBtn, consoleGhostButton);

const settingsBtnPrimary = cn(
  settingsBtn,
  "border-0 bg-console-accent font-semibold text-console-on-accent hover:enabled:opacity-90",
);

const settingsBtnDanger = cn(
  settingsBtn,
  "border-0 bg-console-danger font-semibold text-white hover:enabled:opacity-90",
);

const MAX_RETENTION_DAYS = 3650;

type SettingsSection = "cluster" | "logs";

const SECTIONS: { key: SettingsSection; label: string }[] = [
  { key: "cluster", label: "集群" },
  { key: "logs", label: "日志保留" },
];

const PRICE_FIELDS: { key: keyof BillingPrices; label: string }[] = [
  { key: "cpu", label: "CPU（元/核·小时）" },
  { key: "memory", label: "内存（元/GB·小时）" },
  { key: "storage", label: "存储（元/GB·小时）" },
  { key: "port", label: "公网端口（元/个·小时）" },
];

function parseRetentionDays(raw: string) {
  if (!/^[1-9]\d*$/.test(raw)) return null;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1 || value > MAX_RETENTION_DAYS)
    return null;
  return value;
}

function sanitizePrice(raw: string) {
  const cleaned = raw.replace(/[^\d.]/g, "");
  const dot = cleaned.indexOf(".");
  if (dot < 0) return cleaned.slice(0, 8);
  return `${cleaned.slice(0, dot).slice(0, 8)}.${cleaned
    .slice(dot + 1)
    .replace(/\./g, "")
    .slice(0, 8)}`;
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

export function SystemSettingsPage() {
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
  const [logsSnapshot, setLogsSnapshot] = useState({
    enabled: false,
    days: "",
  });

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

  const loadLogs = useCallback(async () => {
    setLoadingLogs(true);
    try {
      const res = await trpc.settings.get.query();
      const value = res.settings.logRetentionDays;
      const next = {
        enabled: value != null,
        days: value != null ? String(value) : "",
      };
      setEnabled(next.enabled);
      setDays(next.days);
      setLogsSnapshot(next);
    } catch (err) {
      message.error(err instanceof Error ? err.message : "加载失败");
    } finally {
      setLoadingLogs(false);
    }
  }, [message]);

  useEffect(() => {
    void loadRegions();
    void loadLogs();
  }, [loadRegions, loadLogs]);

  const logsInvalid =
    !loadingLogs && enabled && parseRetentionDays(days) == null;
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
  const kubeconfigInvalid =
    regionTried && !editing?.configured && !kubeconfig.trim();
  const priceInvalid = (key: keyof BillingPrices) =>
    regionTried && parsePrice(prices[key]) == null;

  async function saveRegion() {
    if (!editing) return;
    setRegionTried(true);
    const base = launchpadBase.trim();
    const cpu = parsePrice(prices.cpu);
    const memory = parsePrice(prices.memory);
    const storage = parsePrice(prices.storage);
    const port = parsePrice(prices.port);
    if (!base || (!editing.configured && !kubeconfig.trim())) return;
    if (cpu == null || memory == null || storage == null || port == null)
      return;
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
      setLogsSnapshot({ enabled, days });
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

  return (
    <div className="flex min-h-full flex-col gap-5 text-console-text">
      <header className="flex min-h-11 items-center justify-between gap-6">
        <h1 className="m-0 text-[28px] font-semibold leading-8 tracking-[-0.03em] text-console-text">
          系统设置
        </h1>
      </header>

      {editing ? (
        <div className={settingsForm}>
          <button
            type="button"
            className={cn(settingsLink, "self-start text-[13px]")}
            disabled={savingRegion}
            onClick={() => {
              setEditing(null);
              setRegionTried(false);
            }}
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
                onChange={(event) => setLaunchpadBase(event.target.value)}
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
              onChange={(event) => setKubeconfig(event.target.value)}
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
                          setPrices((prev) => ({
                            ...prev,
                            [field.key]: next,
                          }));
                        }}
                      />
                      <span className={settingsSuffix}>元</span>
                    </div>
                    {invalid ? (
                      <p className={settingsError}>
                        请输入大于或等于 0 的数字
                      </p>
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
              onClick={() => {
                setEditing(null);
                setRegionTried(false);
              }}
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
              onClick={() => void saveRegion()}
            >
              保存
            </button>
          </div>
        </div>
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-[180px_minmax(0,1fr)] items-start gap-4 max-[960px]:grid-cols-1">
          <nav
            className={cn(consoleSurface, "flex flex-col gap-0.5 py-2")}
            aria-label="设置分区"
          >
            {SECTIONS.map((item) => (
              <button
                key={item.key}
                type="button"
                className={consoleSectionNavItem(section === item.key)}
                aria-current={section === item.key ? "page" : undefined}
                onClick={() => setSection(item.key)}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="min-w-0">
            {section === "cluster" ? (
              loadingRegions ? (
                <p className={settingsEmpty}>加载中…</p>
              ) : list.length === 0 ? (
                <p className={settingsEmpty}>暂无区域</p>
              ) : (
                <div className={settingsTable}>
                  <div className={settingsThead} role="row">
                    <span>区域</span>
                    <span>凭证</span>
                    <span>CPU 单价</span>
                    <span>更新时间</span>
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
                        <span className={settingsMono}>{row.prices.cpu}</span>
                        <span className={settingsTime}>
                          {formatTime(row.updatedAt)}
                        </span>
                        <div className={settingsActions}>
                          <button
                            type="button"
                            className={settingsLink}
                            disabled={busy}
                            onClick={() => openEdit(row)}
                          >
                            配置
                          </button>
                          <button
                            type="button"
                            className={settingsLink}
                            disabled={
                              busy || !row.configured || row.isDefault
                            }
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
                            className={cn(settingsLink, settingsLinkDanger)}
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
              )
            ) : (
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
                    onClick={() => setEnabled((value) => !value)}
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
                        setDays(
                          event.target.value.replace(/\D/g, "").slice(0, 4),
                        );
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
                    onClick={() => {
                      setEnabled(logsSnapshot.enabled);
                      setDays(logsSnapshot.days);
                    }}
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    className={settingsBtnPrimary}
                    disabled={logsBusy || logsInvalid}
                    onClick={() => void saveLogs()}
                  >
                    保存
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {clearing ? (
        <div
          className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/20 p-6"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !clearingBusy) {
              setClearing(null);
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
                onClick={() => setClearing(null)}
              >
                取消
              </button>
              <button
                type="button"
                className={settingsBtnDanger}
                disabled={clearingBusy}
                onClick={() => void confirmClear()}
              >
                清空
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
