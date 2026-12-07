import { App } from "antd";
import { useCallback, useEffect, useState } from "react";
import { trpc } from "@/api/trpc";
import { cn } from "@/shared/lib/cn";
import { ConsolePagination } from "@/shared/ui/console/ConsolePagination";
import { consoleHairline, consoleSurface } from "@/shared/ui/console/control";
import {
  CreateTokenDialog,
  DeleteTokenDialog,
  EditTokenDialog,
  type TokenPermissionOption,
} from "./TokenDialogs";

const PAGE_SIZE = 10;

const TOKEN_TABLE_GRID =
  "grid grid-cols-[minmax(120px,1fr)_112px_minmax(120px,1.1fr)_148px_148px_132px] items-center gap-3 px-4 max-[1100px]:grid-cols-[minmax(100px,1fr)_100px_minmax(88px,0.8fr)_120px]";

type TokenRow = Awaited<
  ReturnType<typeof trpc.tokens.list.query>
>["list"][number];

function formatTime(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${month}月${day}日 ${hh}:${mm}`;
}

function permissionText(keys: string[], catalog: TokenPermissionOption[]) {
  if (keys.length === 0) return "—";
  const labels = catalog
    .filter((item) => keys.includes(item.key))
    .map((item) => item.label);
  return (labels.length > 0 ? labels : keys).join("、");
}

export function TokensPage() {
  const { message } = App.useApp();
  const [catalog, setCatalog] = useState<TokenPermissionOption[]>([]);
  const [list, setList] = useState<TokenRow[]>([]);
  const [total, setTotal] = useState(0);
  const [current, setCurrent] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [copyingId, setCopyingId] = useState<string | null>(null);
  const [editing, setEditing] = useState<TokenRow | null>(null);
  const [editingBusy, setEditingBusy] = useState(false);
  const [deleting, setDeleting] = useState<TokenRow | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [result, nextCatalog] = await Promise.all([
        trpc.tokens.list.query({
          current,
          pageSize: PAGE_SIZE,
        }),
        trpc.tokens.catalog.query(),
      ]);
      setList(result.list);
      setTotal(result.total);
      setCatalog(nextCatalog);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "加载令牌失败");
      setList([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [current]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  useEffect(() => {
    if (current > totalPages) setCurrent(totalPages);
  }, [current, totalPages]);

  async function createToken(name: string, permissions: string[]) {
    setCreating(true);
    try {
      await trpc.tokens.create.mutate({ name, permissions });
      setCreateOpen(false);
      if (current !== 1) setCurrent(1);
      else await load();
    } catch {
      // 错误提示由 tRPC 链路弹出。
    } finally {
      setCreating(false);
    }
  }

  async function copyToken(id: string) {
    setCopyingId(id);
    let token = "";
    try {
      const result = await trpc.tokens.copy.mutate({ id });
      token = result.token;
    } catch {
      setCopyingId(null);
      return;
    }
    try {
      await navigator.clipboard.writeText(token);
      message.success("已复制");
    } catch {
      message.error("复制失败");
    } finally {
      setCopyingId(null);
    }
  }

  async function savePermissions(permissions: string[]) {
    if (!editing) return;
    setEditingBusy(true);
    try {
      await trpc.tokens.updatePermissions.mutate({ id: editing.id, permissions });
      setEditing(null);
      await load();
    } catch {
      // 错误提示由 tRPC 链路弹出。
    } finally {
      setEditingBusy(false);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setDeletingBusy(true);
    try {
      await trpc.tokens.delete.mutate({ id: deleting.id });
      setDeleting(null);
      await load();
    } catch {
      // 错误提示由 tRPC 链路弹出。
    } finally {
      setDeletingBusy(false);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-5">
      <header className="flex min-h-11 shrink-0 items-center justify-between gap-6">
        <h1 className="m-0 text-[28px] font-semibold leading-8 tracking-[-0.03em] text-console-text">
          令牌
        </h1>
        <button
          type="button"
          className="h-11 shrink-0 cursor-pointer rounded-console-sm border-0 bg-console-accent px-4 text-[13px] font-semibold leading-none text-console-on-accent transition-opacity hover:opacity-90"
          onClick={() => setCreateOpen(true)}
        >
          创建令牌
        </button>
      </header>

      <section
        className={`${consoleSurface} flex min-h-0 flex-1 flex-col overflow-hidden`}
        aria-label="令牌列表"
      >
        <div className="flex min-h-0 flex-1 flex-col overflow-auto [scrollbar-gutter:stable]">
          <div
            className={cn(
              "sticky top-0 z-[1] h-11 shrink-0 bg-console-panel text-[11px] text-console-muted",
              consoleHairline,
              TOKEN_TABLE_GRID,
            )}
          >
            <span>名称</span>
            <span>令牌</span>
            <span>权限</span>
            <span className="max-[1100px]:hidden">创建时间</span>
            <span className="max-[1100px]:hidden">最近使用</span>
            <span className="text-right">操作</span>
          </div>

          {loading && list.length === 0 ? (
            <div className="flex flex-1 items-center justify-center text-[13px] text-console-muted">
              加载中…
            </div>
          ) : error && list.length === 0 ? (
            <div className="flex flex-1 items-center justify-center text-[13px] text-console-muted">
              {error}
            </div>
          ) : list.length === 0 ? (
            <div className="flex flex-1 items-center justify-center text-[13px] text-console-muted">
              暂无令牌，点击右上角创建。
            </div>
          ) : (
            list.map((item) => {
              const permissions = permissionText(item.permissions, catalog);
              return (
                <div
                  key={item.id}
                  className={cn(
                    "min-h-[52px] transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.04]",
                    consoleHairline,
                    TOKEN_TABLE_GRID,
                  )}
                >
                  <span
                    className="overflow-hidden text-[13px] text-ellipsis whitespace-nowrap text-console-text"
                    title={item.name}
                  >
                    {item.name}
                  </span>
                  <span className="font-console-mono text-xs text-console-muted">
                    {item.prefix}…
                  </span>
                  <span
                    className="overflow-hidden text-xs text-ellipsis whitespace-nowrap text-console-muted"
                    title={permissions}
                  >
                    {permissions}
                  </span>
                  <span className="text-xs whitespace-nowrap text-console-muted max-[1100px]:hidden">
                    {formatTime(item.createdAt)}
                  </span>
                  <span className="text-xs whitespace-nowrap text-console-muted max-[1100px]:hidden">
                    {formatTime(item.lastUsedAt)}
                  </span>
                  <div className="flex items-center justify-end gap-3">
                    <button
                      type="button"
                      className="cursor-pointer border-0 bg-transparent p-0 text-xs text-console-accent hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40"
                      disabled={copyingId === item.id}
                      onClick={() => void copyToken(item.id)}
                    >
                      复制
                    </button>
                    <button
                      type="button"
                      className="cursor-pointer border-0 bg-transparent p-0 text-xs text-console-accent hover:opacity-80"
                      onClick={() => setEditing(item)}
                    >
                      编辑
                    </button>
                    <button
                      type="button"
                      className="cursor-pointer border-0 bg-transparent p-0 text-xs text-console-danger hover:opacity-80"
                      onClick={() => setDeleting(item)}
                    >
                      删除
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      <ConsolePagination
        current={current}
        pageSize={PAGE_SIZE}
        total={total}
        onChange={setCurrent}
      />

      {createOpen ? (
        <CreateTokenDialog
          catalog={catalog}
          busy={creating}
          onDismiss={() => {
            if (!creating) setCreateOpen(false);
          }}
          onSubmit={(name, permissions) => void createToken(name, permissions)}
        />
      ) : null}
      {editing ? (
        <EditTokenDialog
          key={editing.id}
          name={editing.name}
          catalog={catalog}
          permissions={editing.permissions}
          busy={editingBusy}
          onDismiss={() => {
            if (!editingBusy) setEditing(null);
          }}
          onSubmit={(permissions) => void savePermissions(permissions)}
        />
      ) : null}
      {deleting ? (
        <DeleteTokenDialog
          name={deleting.name}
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
