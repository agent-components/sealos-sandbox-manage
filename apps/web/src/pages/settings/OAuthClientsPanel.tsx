import { useCallback, useEffect, useMemo, useState } from "react";
import { App } from "antd";
import { trpc } from "@/api/trpc";
import { cn } from "@/shared/lib/cn";
import { consoleHairline } from "@/shared/ui/console/control";
import {
  OAuthClientDeleteDialog,
  OAuthClientDialog,
  type OAuthClientInput,
  type OAuthScopeCatalog,
} from "./OAuthClientDialog";
import {
  settingsEmpty,
  settingsLink,
  settingsLinkDanger,
  settingsStatusOn,
  settingsTable,
} from "./styles";

type ClientRow = Awaited<
  ReturnType<typeof trpc.oauthClients.list.query>
>["list"][number];

const TABLE_GRID =
  "grid grid-cols-[minmax(150px,1.3fr)_minmax(170px,1.6fr)_minmax(120px,1fr)_88px_148px_112px] items-center gap-3 px-4 max-[1100px]:grid-cols-[minmax(140px,1.2fr)_minmax(130px,1fr)_88px_112px]";

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("zh-CN", { hour12: false });
}

export function OAuthClientsPanel() {
  const { message } = App.useApp();
  const [list, setList] = useState<ClientRow[]>([]);
  const [catalog, setCatalog] = useState<OAuthScopeCatalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState<
    { mode: "create" } | { mode: "edit"; row: ClientRow } | null
  >(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<ClientRow | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [result, nextCatalog] = await Promise.all([
        trpc.oauthClients.list.query(),
        trpc.oauthClients.scopes.query(),
      ]);
      setList(result.list);
      setCatalog(nextCatalog);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "加载应用失败");
      setList([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const scopeLabels = useMemo(() => {
    const labels = new Map<string, string>();
    for (const group of catalog?.groups ?? []) {
      for (const item of group.scopes) labels.set(item.scope, item.label);
    }
    return labels;
  }, [catalog]);

  async function submit(input: OAuthClientInput) {
    setSaving(true);
    try {
      await trpc.oauthClients.upsert.mutate(input);
      message.success(dialog?.mode === "edit" ? "已保存" : "已创建");
      setDialog(null);
      await load();
    } catch {
      // 错误提示由 tRPC 链路弹出。
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setDeletingBusy(true);
    try {
      await trpc.oauthClients.remove.mutate({ id: deleting.id });
      message.success("已删除");
      setDeleting(null);
      await load();
    } catch {
      // 错误提示由 tRPC 链路弹出。
    } finally {
      setDeletingBusy(false);
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex items-center justify-end">
        <button
          type="button"
          className="h-11 shrink-0 cursor-pointer rounded-console-sm border-0 bg-console-accent px-4 text-[13px] font-semibold leading-none text-console-on-accent transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-55"
          disabled={!catalog}
          onClick={() => setDialog({ mode: "create" })}
        >
          新建应用
        </button>
      </div>

      <div className={settingsTable}>
        <div
          className={cn(
            "h-11 bg-console-panel text-[11px] text-console-muted",
            consoleHairline,
            TABLE_GRID
          )}
          role="row"
        >
          <span>应用</span>
          <span>回调地址</span>
          <span className="max-[1100px]:hidden">授权范围</span>
          <span>状态</span>
          <span className="max-[1100px]:hidden">更新时间</span>
          <span className="justify-self-end">操作</span>
        </div>

        {loading && list.length === 0 ? (
          <p className={cn(settingsEmpty, "px-4 py-6")}>加载中…</p>
        ) : error && list.length === 0 ? (
          <p className={cn(settingsEmpty, "px-4 py-6")}>{error}</p>
        ) : list.length === 0 ? (
          <p className={cn(settingsEmpty, "px-4 py-6")}>
            暂无应用，点击右上角新建。
          </p>
        ) : (
          list.map((row) => {
            const scopes = row.allowedScopes
              .map((scope) => scopeLabels.get(scope) ?? scope)
              .join("、");
            return (
              <div
                key={row.id}
                className={cn(
                  "min-h-[52px] transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.04]",
                  consoleHairline,
                  TABLE_GRID
                )}
                role="row"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <span
                    className="overflow-hidden text-[13px] font-semibold text-ellipsis whitespace-nowrap text-console-text"
                    title={row.name}
                  >
                    {row.name}
                  </span>
                  <span className="truncate font-console-mono text-[11px] text-console-muted">
                    {row.clientId}
                  </span>
                </div>
                <span
                  className="overflow-hidden text-xs text-ellipsis whitespace-nowrap text-console-muted"
                  title={row.redirectUris.join("\n")}
                >
                  {row.redirectUris[0] ?? "—"}
                  {row.redirectUris.length > 1
                    ? ` 等 ${row.redirectUris.length} 个`
                    : ""}
                </span>
                <span
                  className="overflow-hidden text-xs text-ellipsis whitespace-nowrap text-console-muted max-[1100px]:hidden"
                  title={scopes}
                >
                  {row.allowedScopes.length > 0
                    ? `${row.allowedScopes.length} 项`
                    : "—"}
                </span>
                <span>
                  <span className={settingsStatusOn(row.enabled)}>
                    {row.enabled ? "已启用" : "已停用"}
                  </span>
                </span>
                <span className="text-xs whitespace-nowrap text-console-muted max-[1100px]:hidden">
                  {formatTime(row.updatedAt)}
                </span>
                <div className="flex items-center justify-self-end gap-3">
                  <button
                    type="button"
                    className={settingsLink}
                    disabled={saving || deletingBusy}
                    onClick={() => setDialog({ mode: "edit", row })}
                  >
                    编辑
                  </button>
                  <button
                    type="button"
                    className={cn(settingsLink, settingsLinkDanger)}
                    disabled={saving || deletingBusy}
                    onClick={() => setDeleting(row)}
                  >
                    删除
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {dialog ? (
        <OAuthClientDialog
          key={dialog.mode === "edit" ? dialog.row.id : "create"}
          client={dialog.mode === "edit" ? dialog.row : undefined}
          catalog={catalog ?? { scopes: [], groups: [] }}
          busy={saving}
          onDismiss={() => {
            if (!saving) setDialog(null);
          }}
          onSubmit={(input) => void submit(input)}
        />
      ) : null}

      {deleting ? (
        <OAuthClientDeleteDialog
          client={deleting}
          busy={deletingBusy}
          onDismiss={() => {
            if (!deletingBusy) setDeleting(null);
          }}
          onConfirm={() => void confirmDelete()}
        />
      ) : null}
    </div>
  );
}
