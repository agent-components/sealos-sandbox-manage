import { useCallback, useEffect, useState } from "react";
import { trpc } from "@/api/trpc";
import type { Template } from "@/domains/template/schema";
import { ConsolePagination } from "@/shared/ui/console/ConsolePagination";
import { ConsoleEmptyState } from "@/shared/ui/console/ConsoleEmptyState";
import {
  consoleHairline,
  consolePrimaryButton,
  consoleRow,
  consoleSurface,
  consoleTableHead,
} from "@/shared/ui/console/control";
import { cn } from "@/shared/lib/cn";
import { TemplateForm } from "./TemplateForm";

const PAGE_SIZE = 10;

const TEMPLATE_TABLE_GRID =
  "grid grid-cols-[minmax(140px,200px)_minmax(140px,180px)_minmax(160px,1fr)_72px_148px_108px] items-center gap-3 px-4 max-[1200px]:grid-cols-[minmax(120px,1fr)_minmax(120px,0.8fr)_minmax(140px,1fr)_64px_108px] max-[900px]:grid-cols-[minmax(120px,1fr)_minmax(100px,0.8fr)_108px] max-[900px]:gap-2";

function formatUpdatedAt(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${month}月${day}日 ${hh}:${mm}`;
}

export function TemplatesPage() {
  const [list, setList] = useState<Template[]>([]);
  const [total, setTotal] = useState(0);
  const [current, setCurrent] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [username, setUsername] = useState("");
  const [mode, setMode] = useState<"list" | "form">("list");
  const [editing, setEditing] = useState<Template | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Template | null>(null);
  const [deleteBlocked, setDeleteBlocked] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [templatesRes, me] = await Promise.all([
        trpc.templates.list.query({
          current,
          pageSize: PAGE_SIZE,
        }),
        trpc.auth.me
          .query(undefined, { context: { silent: true } })
          .catch(() => null),
      ]);
      setList(templatesRes.list);
      setTotal(templatesRes.total);
      if (me?.username) setUsername(me.username);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "加载模板失败");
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

  function openCreate() {
    setEditing(null);
    setMode("form");
  }

  function openEdit(template: Template) {
    setEditing(template);
    setMode("form");
  }

  function closeForm() {
    setMode("list");
    setEditing(null);
  }

  function askDelete(template: Template) {
    setPendingDelete(template);
    setDeleteBlocked((template.sandboxCount ?? 0) > 0);
  }

  function closeDelete() {
    if (deleting) return;
    setPendingDelete(null);
    setDeleteBlocked(false);
  }

  async function confirmDelete() {
    if (!pendingDelete || deleteBlocked) return;
    setDeleting(true);
    setError("");
    try {
      await trpc.templates.delete.mutate({ id: pendingDelete.id });
      setPendingDelete(null);
      await load();
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "删除失败";
      if (message.includes("关联的沙箱")) {
        setDeleteBlocked(true);
        return;
      }
      setError(message);
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  if (mode === "form") {
    return (
      <TemplateForm
        key={editing?.id ?? "create"}
        template={editing}
        onCancel={closeForm}
        onSaved={() => {
          closeForm();
          void load();
        }}
      />
    );
  }

  return (
    <div className="flex min-h-full flex-col gap-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="m-0 text-[28px] font-semibold leading-8 tracking-[-0.03em] text-console-text">
            模板
          </h1>
          <p className="m-0 text-[13px] leading-5 text-console-muted">
            管理沙箱镜像与默认规格。
          </p>
        </div>
        <button
          type="button"
          className={consolePrimaryButton}
          onClick={openCreate}
        >
          创建模板
        </button>
      </header>

      <section
        className={cn(
          consoleSurface,
          "flex min-h-[260px] max-h-[calc(100dvh-250px)] flex-col overflow-hidden",
        )}
        aria-label="模板列表"
      >
        <div className="console-scroll flex min-h-0 flex-1 flex-col overflow-auto">
          <div
            className={cn(
              "sticky top-0 z-[1] h-10 shrink-0",
              consoleTableHead,
              consoleHairline,
              TEMPLATE_TABLE_GRID,
            )}
          >
            <span>显示名称</span>
            <span>模板 ID</span>
            <span className="max-[900px]:hidden">镜像名</span>
            <span className="max-[900px]:hidden">沙箱数</span>
            <span className="max-[1200px]:hidden">更新时间</span>
            <span className="text-right">操作</span>
          </div>

          {loading && list.length === 0 ? (
            <div className="flex flex-1 items-center justify-center text-[13px] text-console-muted">
              加载中…
            </div>
          ) : error && list.length === 0 ? (
            <ConsoleEmptyState
              className="flex-1"
              title="加载模板失败"
              description={error}
              actionLabel="重试"
              onAction={() => void load()}
            />
          ) : list.length === 0 ? (
            <ConsoleEmptyState
              className="flex-1"
              title="还没有模板"
              description="模板决定沙箱的镜像和默认规格，创建后即可用它启动沙箱。"
              actionLabel="创建模板"
              onAction={openCreate}
            />
          ) : (
            list.map((item) => {
              const mine = Boolean(username) && item.owner === username;
              return (
                <div
                  key={item.id}
                  className={cn(
                    "min-h-[60px] py-2",
                    consoleRow,
                    consoleHairline,
                    TEMPLATE_TABLE_GRID,
                  )}
                >
                  <span
                    className="overflow-hidden text-[14px] leading-5 font-medium text-ellipsis whitespace-nowrap text-console-text"
                    title={item.name}
                  >
                    {item.name}
                  </span>
                  <span
                    className="overflow-hidden font-console-mono text-[12px] text-ellipsis whitespace-nowrap text-console-muted"
                    title={item.id}
                  >
                    {item.id}
                  </span>
                  <span
                    className="overflow-hidden font-console-mono text-[12px] text-ellipsis whitespace-nowrap text-console-muted max-[900px]:hidden"
                    title={item.image}
                  >
                    {item.image}
                  </span>
                  <span className="font-console-mono text-[13px] text-console-text max-[900px]:hidden">
                    {item.sandboxCount ?? 0}
                  </span>
                  <span className="text-[12px] whitespace-nowrap text-console-muted max-[1200px]:hidden">
                    {formatUpdatedAt(item.updatedAt)}
                  </span>
                  <div className="flex items-center justify-end gap-1">
                    {mine ? (
                      <>
                        <button
                          type="button"
                          className="cursor-pointer rounded-console-sm border-0 bg-transparent px-2 py-1 text-[13px] text-console-accent hover:bg-console-accent-muted"
                          onClick={() => openEdit(item)}
                        >
                          编辑
                        </button>
                        <button
                          type="button"
                          className="cursor-pointer rounded-console-sm border-0 bg-transparent px-2 py-1 text-[13px] text-console-danger hover:bg-[rgba(217,45,32,0.08)]"
                          onClick={() => askDelete(item)}
                        >
                          删除
                        </button>
                      </>
                    ) : (
                      <span className="cursor-default text-console-muted">—</span>
                    )}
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

      {pendingDelete ? (
        <div
          className="fixed inset-0 z-[1100] flex items-center justify-center bg-[rgba(16,24,40,0.32)] p-6 backdrop-blur-[2px]"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDelete();
          }}
        >
          <div
            className={cn(
              consoleSurface,
              "flex w-full max-w-[400px] flex-col gap-5 p-6",
            )}
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-template-title"
          >
            <h2
              id="delete-template-title"
              className="m-0 text-[16px] font-semibold tracking-[-0.01em] text-console-text"
            >
              {deleteBlocked ? "无法删除模板" : `删除「${pendingDelete.name}」`}
            </h2>
            {deleteBlocked ? (
              <p className="m-0 text-[13px] leading-6 text-console-muted">
                请先删除所有关联的沙箱，才能删除模板
              </p>
            ) : null}
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                className="inline-flex min-h-10 cursor-pointer items-center rounded-console-sm border border-console-line bg-transparent px-4 text-[13px] font-medium text-console-text hover:bg-[#f9fafb] disabled:cursor-not-allowed disabled:opacity-55 dark:border-white/10 dark:hover:bg-white/[0.06]"
                disabled={deleting}
                onClick={closeDelete}
              >
                {deleteBlocked ? "关闭" : "取消"}
              </button>
              {deleteBlocked ? null : (
                <button
                  type="button"
                  className="inline-flex min-h-10 cursor-pointer items-center rounded-console-sm border-0 bg-console-danger px-4 text-[13px] font-semibold leading-none text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-[0.55]"
                  disabled={deleting}
                  onClick={() => void confirmDelete()}
                >
                  删除
                </button>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
