import {
  consoleHairline,
  consoleLinkButton,
  consoleSurface,
} from "@/shared/ui/console/control";
import { ConsoleEmptyState } from "@/shared/ui/console/ConsoleEmptyState";
import { cn } from "@/shared/lib/cn";

type OverviewTemplate = {
  id: string;
  name: string;
  image: string;
  sandboxCount: number;
};

export function OverviewTemplatePanel({
  templates,
  onViewAll,
  onCreate,
}: {
  templates: OverviewTemplate[];
  onViewAll: () => void;
  onCreate: (templateId: string) => void;
}) {
  return (
    <section
      className={cn(consoleSurface, "flex min-h-[280px] flex-col p-5")}
      aria-label="常用模板"
    >
      <div className="mb-3 flex min-h-9 items-center justify-between gap-3">
        <h2 className="m-0 text-[16px] font-semibold tracking-[-0.01em] text-console-text">
          常用模板
        </h2>
        <button type="button" className={consoleLinkButton} onClick={onViewAll}>
          全部模板
        </button>
      </div>

      <div className="flex min-h-0 flex-auto flex-col">
        {templates.length === 0 ? (
          <ConsoleEmptyState
            className="flex-1 py-10"
            title="还没有可用模板"
            description="先创建一个模板，之后就能用它快速启动沙箱。"
            actionLabel="去创建模板"
            onAction={onViewAll}
          />
        ) : (
          templates.map((item) => (
            <div
              key={item.id}
              className={cn(
                "flex min-h-[64px] items-center justify-between gap-4 py-3.5",
                consoleHairline,
              )}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className="w-4 shrink-0 text-center text-[13px] font-semibold text-console-placeholder"
                  aria-hidden
                >
                  {(item.name || item.id).slice(0, 1).toUpperCase()}
                </span>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-[14px] leading-5 font-medium text-console-text">
                    {item.name}
                  </span>
                  <span
                    className="truncate font-console-mono text-[12px] leading-4 text-console-muted"
                    title={`${item.id} · ${item.image}`}
                  >
                    {item.id} · {item.image}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className={cn(
                  "inline-flex h-9 shrink-0 cursor-pointer items-center rounded-console-sm border-0 bg-console-accent-muted px-3",
                  "text-[13px] font-medium text-console-accent transition-colors",
                  "hover:bg-[rgba(37,99,235,0.14)]",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-console-accent",
                )}
                onClick={() => onCreate(item.id)}
              >
                使用模板
              </button>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
