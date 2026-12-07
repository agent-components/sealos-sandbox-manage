import {
  consoleHairline,
  consoleLinkButton,
  consoleSurface,
} from "@/shared/ui/console/control";
import { cn } from "@/shared/lib/cn";

type OverviewTemplate = {
  id: string;
  name: string;
  image: string;
  sandboxCount: number;
};

const spring = "duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]";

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
      className={cn(consoleSurface, "flex flex-col p-5")}
      aria-label="常用模板"
    >
      <div className="mb-2 flex min-h-11 items-center justify-between gap-3">
        <h2 className="m-0 text-[17px] font-semibold tracking-[-0.02em] text-console-text">
          常用模板
        </h2>
        <button type="button" className={consoleLinkButton} onClick={onViewAll}>
          全部模板
        </button>
      </div>

      <div className="flex min-h-0 flex-auto flex-col">
        {templates.length === 0 ? (
          <div className="flex min-h-[180px] flex-auto items-center justify-center text-[15px] text-console-muted">
            暂无可用模板
          </div>
        ) : (
          templates.map((item) => (
            <div
              key={item.id}
              className={cn(
                "flex min-h-14 items-center justify-between gap-4 py-3",
                consoleHairline,
              )}
            >
              <div className="flex min-w-0 flex-col gap-1">
                <span className="truncate text-[15px] leading-5 font-medium text-console-text">
                  {item.name}
                </span>
                <span className="truncate font-console-mono text-[12px] leading-4 text-console-muted">
                  {item.id} · {item.image}
                </span>
              </div>
              <button
                type="button"
                className={cn(
                  "inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-console-sm border-0 bg-console-accent-muted px-3.5",
                  "text-[14px] font-medium text-console-accent transition-[opacity,transform]",
                  spring,
                  "hover:opacity-85 active:scale-[0.98]",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-console-accent",
                )}
                onClick={() => onCreate(item.id)}
              >
                用此创建
              </button>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
