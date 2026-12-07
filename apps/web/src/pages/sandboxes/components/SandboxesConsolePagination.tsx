function buildPageItems(current: number, totalPages: number) {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const items: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);

  if (start > 2) items.push('ellipsis');
  for (let page = start; page <= end; page += 1) items.push(page);
  if (end < totalPages - 1) items.push('ellipsis');
  items.push(totalPages);
  return items;
}

export function SandboxesConsolePagination({
  current,
  pageSize,
  total,
  onChange,
}: {
  current: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const items = buildPageItems(current, totalPages);

  return (
    <div className="sandboxes-console-pagination">
      <div className="sandboxes-console-pagination-total">共 {total} 条</div>
      <div className="sandboxes-console-pagination-controls">
        <button
          type="button"
          className="sandboxes-console-page-btn"
          aria-label="上一页"
          disabled={current <= 1}
          onClick={() => onChange(current - 1)}
        >
          ‹
        </button>
        {items.map((item, index) =>
          item === 'ellipsis' ? (
            <span key={`e-${index}`} className="sandboxes-console-page-ellipsis">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              className={`sandboxes-console-page-btn${
                item === current ? ' sandboxes-console-page-btn-active' : ''
              }`}
              onClick={() => onChange(item)}
            >
              {item}
            </button>
          ),
        )}
        <button
          type="button"
          className="sandboxes-console-page-btn"
          aria-label="下一页"
          disabled={current >= totalPages}
          onClick={() => onChange(current + 1)}
        >
          ›
        </button>
      </div>
      <div className="sandboxes-console-pagination-size">每页 {pageSize} 条</div>
    </div>
  );
}
