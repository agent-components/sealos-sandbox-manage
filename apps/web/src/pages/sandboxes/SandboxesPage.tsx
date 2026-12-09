import { useCallback, useEffect, useMemo, useState } from "react";
import { trpc } from "@/api/trpc";
import { ConsoleSelect } from "@/shared/ui/console/ConsoleSelect";
import { ConsoleTagInput } from "@/shared/ui/console/ConsoleTagInput";
import {
  consoleControl,
  consoleHairline,
  consolePrimaryButton,
  consoleRow,
  consoleSurface,
  consoleTableHead,
} from "@/shared/ui/console/control";
import { ConsoleEmptyState } from "@/shared/ui/console/ConsoleEmptyState";
import { cn } from "@/shared/lib/cn";
import type { Sandbox, SandboxState } from "@/domains/sandbox/schema";
import { CreateSandboxForm } from "./CreateSandboxForm";
import { SandboxDetail } from "./SandboxDetail";
import { ConsolePagination } from "@/shared/ui/console/ConsolePagination";
import { SandboxStatusPill } from "./SandboxStatusPill";

const SANDBOX_TABLE_GRID =
  "grid grid-cols-[minmax(148px,1.15fr)_96px_minmax(110px,0.8fr)_minmax(140px,0.95fr)_124px_124px_88px] items-center gap-3 px-4 max-[1280px]:grid-cols-[minmax(100px,1.15fr)_76px_minmax(52px,0.5fr)_minmax(88px,0.85fr)_108px_72px] max-[1280px]:gap-2.5 max-[900px]:grid-cols-[minmax(120px,1fr)_96px_120px] max-[900px]:gap-2";

const PAGE_SIZE = 10;
const REFRESH_MS = 5000;
const BANNER_MS = 8000;
const NAME_SEARCH_MS = 300;

const STATE_OPTIONS: Array<{ value: "" | SandboxState; label: string }> = [
  { value: "", label: "全部状态" },
  { value: "running", label: "运行中" },
  { value: "stopped", label: "已停止" },
  { value: "error", label: "异常" },
  { value: "starting", label: "创建中" },
];

function formatCreatedAt(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${month}月${day}日 ${hh}:${mm}`;
}

export function SandboxesPage({
  initialViewSandboxId = null,
  initialCreate = null,
  onConsumedInitialView,
  onConsumedInitialCreate,
  onNavigateTemplates,
}: {
  initialViewSandboxId?: string | null;
  initialCreate?: { templateId: string | null } | null;
  onConsumedInitialView?: () => void;
  onConsumedInitialCreate?: () => void;
  onNavigateTemplates?: () => void;
}) {
  const [list, setList] = useState<Sandbox[]>([]);
  const [total, setTotal] = useState(0);
  const [current, setCurrent] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [templates, setTemplates] = useState<
    Array<{ id: string; name: string }>
  >([]);
  const [templateId, setTemplateId] = useState("");
  const [filterTags, setFilterTags] = useState<string[]>([]);
  const [stateFilter, setStateFilter] = useState<"" | SandboxState>("");
  const [nameInput, setNameInput] = useState("");
  const [nameKeyword, setNameKeyword] = useState("");
  const [mode, setMode] = useState<"list" | "create" | "detail">("list");
  const [createTemplateId, setCreateTemplateId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [detailSection, setDetailSection] = useState<
    "basic" | "diagnose" | undefined
  >(undefined);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const load = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!opts?.silent) setLoading(true);
      setError("");
      try {
        const [sandboxesRes, templatesRes] = await Promise.all([
          trpc.sandboxes.list.query({
            current,
            pageSize: PAGE_SIZE,
            ...(templateId ? { templateId } : {}),
            ...(filterTags.length > 0 ? { tag: filterTags } : {}),
            ...(stateFilter ? { state: stateFilter } : {}),
            ...(nameKeyword ? { name: nameKeyword } : {}),
          }),
          trpc.templates.list.query(),
        ]);
        setList(sandboxesRes.list);
        setTotal(sandboxesRes.total);
        setTemplates(
          templatesRes.list.map((item) => ({
            id: item.id,
            name: item.name || item.id,
          })),
        );
      } catch (caught) {
        if (!opts?.silent) {
          setError(caught instanceof Error ? caught.message : "加载沙箱失败");
          setList([]);
          setTotal(0);
        }
      } finally {
        if (!opts?.silent) setLoading(false);
      }
    },
    [current, filterTags, nameKeyword, stateFilter, templateId],
  );

  useEffect(() => {
    const next = nameInput.trim();
    if (next === nameKeyword) return;
    const timer = window.setTimeout(() => {
      setNameKeyword(next);
      setCurrent(1);
    }, NAME_SEARCH_MS);
    return () => window.clearTimeout(timer);
  }, [nameInput, nameKeyword]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (mode !== "list") return;
    const timer = window.setInterval(() => {
      void load({ silent: true });
    }, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [load, mode]);

  useEffect(() => {
    if (!successBanner) return;
    const timer = window.setTimeout(() => setSuccessBanner(null), BANNER_MS);
    return () => window.clearTimeout(timer);
  }, [successBanner]);

  useEffect(() => {
    if (!initialViewSandboxId) return;
    setDetailId(initialViewSandboxId);
    setMode("detail");
    onConsumedInitialView?.();
  }, [initialViewSandboxId, onConsumedInitialView]);

  useEffect(() => {
    if (!initialCreate) return;
    setCreateTemplateId(initialCreate.templateId);
    setMode("create");
    onConsumedInitialCreate?.();
  }, [initialCreate, onConsumedInitialCreate]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  useEffect(() => {
    if (current > totalPages) setCurrent(totalPages);
  }, [current, totalPages]);

  const rows = useMemo(() => list, [list]);
  const filtering =
    Boolean(templateId) ||
    filterTags.length > 0 ||
    Boolean(stateFilter) ||
    Boolean(nameKeyword);

  function clearFilters() {
    setNameInput("");
    setNameKeyword("");
    setTemplateId("");
    setFilterTags([]);
    setStateFilter("");
    setCurrent(1);
  }
  const templateNames = useMemo(
    () => Object.fromEntries(templates.map((item) => [item.id, item.name])),
    [templates],
  );
  const templateOptions = useMemo(
    () => [
      { value: "", label: "全部模板" },
      ...templates.map((item) => ({ value: item.id, label: item.name })),
    ],
    [templates],
  );

  function openCreate(templateId?: string | null) {
    setCreateTemplateId(templateId ?? null);
    setMode("create");
  }

  function closeCreate() {
    setMode("list");
    setCreateTemplateId(null);
  }

  function openDetail(id: string, section?: "basic" | "diagnose") {
    setDetailId(id);
    setDetailSection(section);
    setMode("detail");
  }

  function closeDetail() {
    setDetailId(null);
    setDetailSection(undefined);
    setMode("list");
  }

  if (mode === "create") {
    return (
      <CreateSandboxForm
        key={createTemplateId ?? "create"}
        initialTemplateId={createTemplateId}
        onCancel={closeCreate}
        onSaved={(created) => {
          setSuccessBanner(`沙箱 ${created.name} 已开始创建。`);
          closeCreate();
          setCurrent(1);
          void load();
        }}
        onNavigateTemplates={onNavigateTemplates}
      />
    );
  }

  if (mode === "detail" && detailId) {
    return (
      <SandboxDetail
        key={`${detailId}-${detailSection ?? "basic"}`}
        sandboxId={detailId}
        initialSection={detailSection}
        onBack={closeDetail}
        onChanged={() => void load({ silent: true })}
      />
    );
  }

  return (
    <div className="flex min-h-full flex-col gap-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="m-0 text-[28px] font-semibold leading-8 tracking-[-0.03em] text-console-text">
            沙箱
          </h1>
          <p className="m-0 text-[13px] leading-5 text-console-muted">
            创建、查看和排查运行中的沙箱。
          </p>
        </div>
        <button
          type="button"
          className={consolePrimaryButton}
          onClick={() => openCreate()}
        >
          创建沙箱
        </button>
      </header>

      {successBanner ? (
        <div
          className="flex min-h-10 shrink-0 items-center gap-2.5 rounded-console-sm bg-[rgba(18,183,106,0.08)] px-3.5 text-[13px] text-console-success-text [&_svg]:shrink-0"
          role="status"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden
          >
            <path
              d="M13.33 4L6 11.33L2.67 8"
              stroke="currentColor"
              strokeWidth="1.33"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>{successBanner}</span>
        </div>
      ) : null}

      <section
        className={cn(
          consoleSurface,
          "flex min-h-[260px] max-h-[calc(100dvh-250px)] flex-col overflow-hidden",
        )}
        aria-label="沙箱列表"
      >
        <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-3 border-b border-console-line px-4 py-3">
          <label className="flex min-w-0 items-center gap-2 text-[12px] leading-none text-console-muted [&>span]:shrink-0">
            <span>名称</span>
            <input
              className={cn(
                consoleControl,
                "w-[180px] font-console-mono placeholder:font-console placeholder:text-console-placeholder",
              )}
              value={nameInput}
              placeholder="搜索名称"
              onChange={(event) => setNameInput(event.target.value)}
            />
          </label>
          <label className="flex min-w-0 items-center gap-2 text-[12px] leading-none text-console-muted [&>span]:shrink-0">
            <span>状态</span>
            <ConsoleSelect
              className="w-[140px]"
              value={stateFilter}
              options={STATE_OPTIONS}
              placeholder="全部状态"
              onChange={(value) => {
                setStateFilter(value);
                setCurrent(1);
              }}
            />
          </label>
          <label className="flex min-w-0 items-center gap-2 text-[12px] leading-none text-console-muted [&>span]:shrink-0">
            <span>模板</span>
            <ConsoleSelect
              className="w-[190px]"
              value={templateId}
              options={templateOptions}
              placeholder="全部模板"
              onChange={(value) => {
                setTemplateId(value);
                setCurrent(1);
              }}
            />
          </label>
          <label className="flex min-w-0 flex-[1_1_240px] items-center gap-2 text-[12px] leading-none text-console-muted [&>span]:shrink-0">
            <span>标签</span>
            <ConsoleTagInput
              className="min-w-[200px] w-full flex-[1_1_auto]"
              value={filterTags}
              placeholder="输入标签后回车"
              onChange={(next) => {
                setFilterTags(next);
                setCurrent(1);
              }}
            />
          </label>
          {filtering ? (
            <button
              type="button"
              className="ml-auto cursor-pointer border-0 bg-transparent px-2 py-1 text-[12px] text-console-muted hover:text-console-text"
              onClick={clearFilters}
            >
              清除筛选
            </button>
          ) : null}
        </div>

        <div className="console-scroll flex min-h-0 flex-1 flex-col overflow-auto">
          <div
            className={cn(
              "sticky top-0 z-[1] h-10 shrink-0",
              consoleTableHead,
              consoleHairline,
              SANDBOX_TABLE_GRID,
            )}
          >
            <span>名称</span>
            <span>状态</span>
            <span className="max-[900px]:hidden">标签</span>
            <span className="max-[900px]:hidden">模板</span>
            <span className="max-[1280px]:hidden">创建时间</span>
            <span className="max-[900px]:hidden">上次活跃</span>
            <span className="flex items-center justify-end gap-3 max-[1280px]:gap-2">
              操作
            </span>
          </div>

          {loading && rows.length === 0 ? (
            <div className="flex flex-1 items-center justify-center text-[13px] text-console-muted">
              加载中…
            </div>
          ) : error && rows.length === 0 ? (
            <ConsoleEmptyState
              className="flex-1"
              title="加载沙箱失败"
              description={error}
              actionLabel="重试"
              onAction={() => void load()}
            />
          ) : rows.length === 0 ? (
            <ConsoleEmptyState
              className="flex-1"
              title={filtering ? "没有符合筛选条件的沙箱" : "还没有沙箱"}
              description={
                filtering
                  ? "换一个名称、状态或标签再试试。"
                  : "从模板创建一个沙箱，几分钟内即可开始调用。"
              }
              actionLabel={filtering ? "清除筛选" : "创建沙箱"}
              onAction={filtering ? clearFilters : () => openCreate()}
            />
          ) : (
            rows.map((item) => {
              const title = item.name?.trim() || item.id;
              const templateId = item.templateId || "";
              const templateName = templateId
                ? templateNames[templateId] || templateId
                : "—";
              return (
                <div
                  key={item.id}
                  className={cn(
                    "min-h-[60px] py-2",
                    consoleRow,
                    consoleHairline,
                    SANDBOX_TABLE_GRID,
                  )}
                >
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="overflow-hidden text-[14px] leading-5 font-medium text-ellipsis whitespace-nowrap text-console-text">
                      {title}
                    </span>
                    <span className="overflow-hidden font-console-mono text-[12px] leading-4 text-ellipsis whitespace-nowrap text-console-muted">
                      {item.id}
                    </span>
                  </div>
                  <div>
                    <SandboxStatusPill state={item.state} />
                  </div>
                  <div className="flex min-w-0 flex-wrap gap-1 max-[900px]:hidden">
                    {item.tags.length > 0 ? (
                      item.tags.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex h-6 items-center rounded-console-sm bg-[#f2f4f7] px-2 text-[12px] whitespace-nowrap text-console-muted dark:bg-white/[0.06]"
                        >
                          {tag}
                        </span>
                      ))
                    ) : (
                      <span className="text-[12px] text-console-muted">—</span>
                    )}
                  </div>
                  <div className="flex min-w-0 flex-col gap-0.5 max-[900px]:hidden">
                    <span className="overflow-hidden text-[13px] text-ellipsis whitespace-nowrap text-console-text">
                      {templateName}
                    </span>
                    <span className="overflow-hidden font-console-mono text-[12px] text-ellipsis whitespace-nowrap text-console-muted">
                      {templateId || "—"}
                    </span>
                  </div>
                  <div className="text-[12px] whitespace-nowrap text-console-muted max-[1280px]:hidden">
                    {formatCreatedAt(item.createdAt)}
                  </div>
                  <div className="text-[12px] whitespace-nowrap text-console-muted max-[900px]:hidden">
                    {formatCreatedAt(item.lastActivityAt)}
                  </div>
                  <div className="flex items-center justify-end gap-1 max-[1280px]:gap-1">
                    <button
                      type="button"
                      className="cursor-pointer rounded-console-sm border-0 bg-transparent px-2 py-1 text-[13px] text-console-muted hover:bg-[#f2f4f7] hover:text-console-text dark:hover:bg-white/[0.06]"
                      onClick={() => openDetail(item.id, "diagnose")}
                    >
                      排查
                    </button>
                    <button
                      type="button"
                      className="cursor-pointer rounded-console-sm border-0 bg-transparent px-2 py-1 text-[13px] font-medium text-console-accent hover:bg-console-accent-muted"
                      onClick={() => openDetail(item.id)}
                    >
                      进入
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
    </div>
  );
}
