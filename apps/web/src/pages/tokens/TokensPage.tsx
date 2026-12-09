import { App } from "antd";
import { useCallback, useEffect, useState } from "react";
import { trpc } from "@/api/trpc";
import { cn } from "@/shared/lib/cn";
import { ConsolePagination } from "@/shared/ui/console/ConsolePagination";
import { ConsoleEmptyState } from "@/shared/ui/console/ConsoleEmptyState";
import {
  consoleHairline,
  consolePrimaryButton,
  consoleRow,
  consoleSurface,
  consoleTableHead,
} from "@/shared/ui/console/control";
import {
  CreateTokenDialog,
  DeleteTokenDialog,
  EditTokenDialog,
  type TokenPermissionOption,
} from "./TokenDialogs";

const PAGE_SIZE = 10;

const TOKEN_TABLE_GRID =
  "grid grid-cols-[minmax(120px,1fr)_112px_minmax(140px,1.1fr)_140px_140px_132px] items-center gap-3 px-4 max-[1200px]:grid-cols-[minmax(100px,1fr)_minmax(100px,1fr)_132px] max-[1200px]:gap-2";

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

function permissionLabels(keys: string[], catalog: TokenPermissionOption[]) {
  if (keys.length === 0) return [];
  const labels = catalog
    .filter((item) => keys.includes(item.key))
    .map((item) => item.label);
  return labels.length > 0 ? labels : keys;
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
    <div className="flex min-h-full flex-col gap-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="m-0 text-[28px] font-semibold leading-8 tracking-[-0.03em] text-console-text">
            令牌
          </h1>
          <p className="m-0 text-[13px] leading-5 text-console-muted">
            为 OpenAPI 与 MCP 调用创建访问令牌。
          </p>
        </div>
        <button
          type="button"
          className={consolePrimaryButton}
          onClick={() => setCreateOpen(true)}
        >
          创建令牌
        </button>
      </header>

      <section
        className={cn(
          consoleSurface,
          "flex min-h-[260px] max-h-[calc(100dvh-250px)] flex-col overflow-hidden",
        )}
        aria-label="令牌列表"
      >
        <div className="console-scroll flex min-h-0 flex-1 flex-col overflow-auto">
          <div
            className={cn(
              "sticky top-0 z-[1] h-10 shrink-0",
              consoleTableHead,
              consoleHairline,
              TOKEN_TABLE_GRID,
            )}
          >
            <span>名称</span>
            <span className="max-[1200px]:hidden">令牌</span>
            <span>权限</span>
            <span className="max-[1200px]:hidden">创建时间</span>
            <span className="max-[1200px]:hidden">最近使用</span>
            <span className="text-right">操作</span>
          </div>

          {loading && list.length === 0 ? (
            <div className="flex flex-1 items-center justify-center text-[13px] text-console-muted">
              加载中…
            </div>
          ) : error && list.length === 0 ? (
            <ConsoleEmptyState
              className="flex-1"
              title="加载令牌失败"
              description={error}
              actionLabel="重试"
              onAction={() => void load()}
            />
          ) : list.length === 0 ? (
            <ConsoleEmptyState
              className="flex-1"
              title="还没有访问令牌"
              description="创建令牌后，即可通过 OpenAPI 或 MCP 调用沙箱。"
              actionLabel="创建令牌"
              onAction={() => setCreateOpen(true)}
            />
          ) : (
            list.map((item) => {
              const labels = permissionLabels(item.permissions, catalog);
              const shown = labels.slice(0, 2);
              const rest = labels.length - shown.length;
              return (
                <div
                  key={item.id}
                  className={cn(
                    "min-h-[60px] py-2",
                    consoleRow,
                    consoleHairline,
                    TOKEN_TABLE_GRID,
                  )}
                >
                  <span
                    className="overflow-hidden text-[14px] leading-5 font-medium text-ellipsis whitespace-nowrap text-console-text"
                    title={item.name}
                  >
                    {item.name}
                  </span>
                  <span className="font-console-mono text-[12px] text-console-muted max-[1200px]:hidden">
                    {item.prefix}…
                  </span>
                  <div
                    className="flex min-w-0 items-center gap-1 overflow-hidden"
                    title={labels.join("、")}
                  >
                    {shown.length === 0 ? (
                      <span className="text-[12px] text-console-muted">—</span>
                    ) : (
                      <>
                        {shown.map((label, index) => (
                          <span
                            key={label}
                            className={cn(
                              "inline-flex h-6 shrink-0 items-center rounded-console-sm bg-[#f2f4f7] px-2 text-[12px] whitespace-nowrap text-console-muted dark:bg-white/[0.06]",
                              index > 0 && "max-[1200px]:hidden",
                            )}
                          >
                            {label}
                          </span>
                        ))}
                        {rest > 0 ? (
                          <span className="inline-flex h-6 shrink-0 items-center rounded-console-sm bg-[#f2f4f7] px-2 text-[12px] whitespace-nowrap text-console-muted max-[1200px]:hidden dark:bg-white/[0.06]">
                            +{rest}
                          </span>
                        ) : null}
                        {labels.length > 1 ? (
                          <span className="hidden h-6 shrink-0 items-center rounded-console-sm bg-[#f2f4f7] px-2 text-[12px] whitespace-nowrap text-console-muted max-[1200px]:inline-flex dark:bg-white/[0.06]">
                            +{labels.length - 1}
                          </span>
                        ) : null}
                      </>
                    )}
                  </div>
                  <span className="text-[12px] whitespace-nowrap text-console-muted max-[1200px]:hidden">
                    {formatTime(item.createdAt)}
                  </span>
                  <span className="text-[12px] whitespace-nowrap text-console-muted max-[1200px]:hidden">
                    {formatTime(item.lastUsedAt)}
                  </span>
                  <div className="flex items-center justify-end gap-0.5">
                    <button
                      type="button"
                      className="cursor-pointer rounded-console-sm border-0 bg-transparent px-1.5 py-1 text-[13px] text-console-accent hover:bg-console-accent-muted disabled:cursor-not-allowed disabled:opacity-40"
                      disabled={copyingId === item.id}
                      onClick={() => void copyToken(item.id)}
                    >
                      复制
                    </button>
                    <button
                      type="button"
                      className="cursor-pointer rounded-console-sm border-0 bg-transparent px-1.5 py-1 text-[13px] text-console-accent hover:bg-console-accent-muted"
                      onClick={() => setEditing(item)}
                    >
                      编辑
                    </button>
                    <button
                      type="button"
                      className="cursor-pointer rounded-console-sm border-0 bg-transparent px-1.5 py-1 text-[13px] text-console-danger hover:bg-[rgba(217,45,32,0.08)]"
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

        <div className="shrink-0 border-t border-console-line px-4 py-1.5">
          <ConsolePagination
            current={current}
            pageSize={PAGE_SIZE}
            total={total}
            onChange={setCurrent}
          />
        </div>
      </section>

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
