import type { TemplateDiffItem } from '@/modules/sandbox/template-apply-diff';

export function TemplateDiffList({ items }: { items: TemplateDiffItem[] }) {
  return (
    <div className="mt-3 flex max-h-[360px] flex-col gap-3 overflow-auto pt-1 pr-0.5">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-lg border border-[#f0f0f0] bg-[#fafafa] px-3 py-2.5"
        >
          <div className="mb-2 font-medium text-[rgba(0,0,0,0.88)]">{item.label}</div>
          <div className="mt-1 flex items-start gap-2 text-[13px] leading-normal">
            <span className="min-w-9 shrink-0 text-xs leading-5 text-[rgba(0,0,0,0.45)]">
              当前
            </span>
            <span className="min-w-0 break-all font-mono text-xs text-[rgba(0,0,0,0.88)]">
              {item.before}
            </span>
          </div>
          <div className="mt-1 flex items-start gap-2 text-[13px] leading-normal">
            <span className="min-w-9 shrink-0 text-xs leading-5 text-[#1677ff]">模板</span>
            <span className="min-w-0 break-all font-mono text-xs text-[rgba(0,0,0,0.88)]">
              {item.after}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}