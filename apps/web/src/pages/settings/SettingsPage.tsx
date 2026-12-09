import { useCallback, useEffect, useState } from "react";
import { App } from "antd";
import { trpc } from "@/api/trpc";
import type { BillingPrices, RegionAdmin } from "@/api/types";
import { ClearRegionDialog } from "./ClearRegionDialog";
import { ClusterSettingsPanel } from "./ClusterSettingsPanel";
import { LogRetentionPanel } from "./LogRetentionPanel";
import { OAuthClientsPanel } from "./OAuthClientsPanel";
import { RegionEditForm } from "./RegionEditForm";
import { SettingsSectionNav } from "./SettingsSectionNav";
import { parsePrice, parseRetentionDays, type SettingsSection } from "./helpers";

export function SettingsPage() {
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

  function dismissEdit() {
    setEditing(null);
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
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="m-0 text-[28px] font-semibold leading-8 tracking-[-0.03em] text-console-text">
            系统设置
          </h1>
          <p className="m-0 text-[13px] leading-5 text-console-muted">
            管理集群区域凭证、日志保留与 OAuth 应用。
          </p>
        </div>
      </header>

      {editing ? (
        <RegionEditForm
          editing={editing}
          savingRegion={savingRegion}
          regionBusy={regionBusy}
          launchpadBase={launchpadBase}
          kubeconfig={kubeconfig}
          prices={prices}
          launchpadInvalid={launchpadInvalid}
          kubeconfigInvalid={kubeconfigInvalid}
          priceInvalid={priceInvalid}
          onLaunchpadBaseChange={setLaunchpadBase}
          onKubeconfigChange={setKubeconfig}
          onPricesChange={setPrices}
          onCancel={dismissEdit}
          onSave={saveRegion}
        />
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-[180px_minmax(0,1fr)] content-start items-start gap-4 max-[960px]:grid-cols-1">
          <SettingsSectionNav section={section} onSectionChange={setSection} />

          <div className="min-w-0">
            {section === "cluster" ? (
              <ClusterSettingsPanel
                loadingRegions={loadingRegions}
                list={list}
                rowBusyId={rowBusyId}
                onOpenEdit={openEdit}
                onSetDefault={setDefault}
                onRequestClear={setClearing}
              />
            ) : section === "logs" ? (
              <LogRetentionPanel
                enabled={enabled}
                days={days}
                logsInvalid={logsInvalid}
                logsBusy={logsBusy}
                onEnabledChange={setEnabled}
                onDaysChange={setDays}
                onCancel={() => {
                  setEnabled(logsSnapshot.enabled);
                  setDays(logsSnapshot.days);
                }}
                onSave={saveLogs}
              />
            ) : (
              <OAuthClientsPanel />
            )}
          </div>
        </div>
      )}

      {clearing ? (
        <ClearRegionDialog
          clearing={clearing}
          clearingBusy={clearingBusy}
          onDismiss={() => setClearing(null)}
          onConfirm={confirmClear}
        />
      ) : null}
    </div>
  );
}