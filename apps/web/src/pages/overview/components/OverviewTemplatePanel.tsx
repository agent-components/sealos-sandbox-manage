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
      className="flex min-h-[360px] flex-col rounded-[2px] border border-console-line bg-console-panel p-4"
      aria-label="常用模板"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="m-0 text-[13px] font-medium text-console-text">常用模板</h2>
        <button
          type="button"
          className="cursor-pointer border-0 bg-transparent p-0 text-xs leading-none text-console-accent hover:text-console-text"
          onClick={onViewAll}
        >
          全部模板
        </button>
      </div>
      <div className="flex min-h-0 flex-auto flex-col">
        {templates.length === 0 ? (
          <div className="flex min-h-[160px] flex-auto items-center justify-center text-xs text-console-muted">
            暂无可用模板
          </div>
        ) : (
          templates.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-4 border-b border-[rgba(28,51,64,0.75)] px-1 py-3.5 last:border-b-0"
            >
              <div className="flex min-w-0 flex-col gap-1.5">
                <span className="text-[13px] text-console-text">{item.name}</span>
                <span className="truncate font-console-mono text-[10px] text-console-muted">
                  {item.id} · {item.image}
                </span>
              </div>
              <button
                type="button"
                className="shrink-0 cursor-pointer border-0 bg-transparent p-0 text-xs text-console-accent hover:text-console-text"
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