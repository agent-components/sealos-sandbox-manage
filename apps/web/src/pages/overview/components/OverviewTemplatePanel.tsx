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
    <section className="overview-panel" aria-label="常用模板">
      <div className="overview-panel-head">
        <h2 className="overview-panel-title">常用模板</h2>
        <button type="button" className="overview-panel-link" onClick={onViewAll}>
          全部模板
        </button>
      </div>
      <div className="overview-panel-body">
        {templates.length === 0 ? (
          <div className="overview-empty">暂无可用模板</div>
        ) : (
          templates.map((item) => (
            <div key={item.id} className="overview-template-row">
              <div className="overview-template-main">
                <span className="overview-template-name">{item.name}</span>
                <span className="overview-template-meta">
                  {item.id} · {item.image}
                </span>
              </div>
              <button
                type="button"
                className="overview-template-action"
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
