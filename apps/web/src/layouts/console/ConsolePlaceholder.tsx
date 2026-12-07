import { cn } from '@/lib/cn';
import { consoleNavItem, type ConsoleMenuKey } from './nav';

const skeletonValueByIndex = [
  'mb-7 h-[22px] w-9 bg-[rgba(62,207,191,0.22)]',
  'mb-7 h-[22px] w-9 bg-[rgba(224,112,90,0.28)]',
  'mb-7 h-[22px] w-[52px] bg-[rgba(232,240,243,0.16)]',
  'mb-7 h-[22px] w-[52px] bg-[rgba(232,240,243,0.16)]',
];

function OverviewSkeleton() {
  return (
    <>
      <div
        className="mb-3 grid grid-cols-4 gap-3 max-[1100px]:grid-cols-2"
        aria-hidden
      >
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="min-h-[119px] rounded-[2px] border border-console-line bg-console-panel p-4"
          >
            <div className="mb-4 h-2.5 w-12 bg-[rgba(138,154,164,0.28)]" />
            <div className={skeletonValueByIndex[index]} />
            <div className="h-2 w-[88px] bg-[rgba(138,154,164,0.2)]" />
          </div>
        ))}
      </div>
      <div
        className="grid min-h-[280px] grid-cols-2 gap-3 max-[1100px]:grid-cols-1"
        aria-hidden
      >
        {Array.from({ length: 2 }, (_, panelIndex) => (
          <div
            key={panelIndex}
            className="flex min-h-[280px] flex-col gap-3.5 rounded-[2px] border border-console-line bg-console-panel p-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="h-2.5 w-16 bg-[rgba(232,240,243,0.22)]" />
              <div className="h-2 w-12 bg-[rgba(62,207,191,0.28)]" />
            </div>
            {Array.from({ length: panelIndex === 0 ? 3 : 4 }, (_, rowIndex) => (
              <div
                key={rowIndex}
                className="flex items-center justify-between gap-3 border-b border-[rgba(28,51,64,0.7)] py-2.5 last:border-b-0"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="h-2.5 w-[72px] bg-[rgba(232,240,243,0.18)]" />
                  <div className="h-2 w-[140px] bg-[rgba(138,154,164,0.2)]" />
                </div>
                <div className="h-2 w-14 shrink-0 bg-[rgba(62,207,191,0.22)]" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

export function ConsolePlaceholder({ activeKey }: { activeKey: ConsoleMenuKey }) {
  const item = consoleNavItem(activeKey);
  const routeCode = `/${item.key}`;

  return (
    <div className="flex min-h-full flex-col gap-5">
      <header className="flex max-w-[720px] flex-col gap-2.5">
        <span className="inline-flex items-center gap-2 font-console-mono text-[11px] tracking-[0.8px] text-console-muted before:size-2 before:border before:border-console-accent before:bg-console-faint before:content-['']">
          控制台 / {item.label}
        </span>
        <h1 className="m-0 text-[22px] leading-[1.15] font-semibold tracking-[-0.3px] text-console-text">
          {item.label}
        </h1>
        <p className="m-0 text-[13px] leading-[1.55] text-console-muted">{item.description}</p>
      </header>

      <section
        className={cn(
          'relative min-h-[360px] flex-1 rounded-[2px] border border-console-line p-[18px]',
          'bg-[linear-gradient(180deg,rgba(21,37,49,0.95),rgba(13,24,34,0.72))]',
          'before:pointer-events-none before:absolute before:top-[-1px] before:left-[-1px] before:size-3.5 before:border-t-[1.5px] before:border-l-[1.5px] before:border-console-accent before:content-[""]',
          'after:pointer-events-none after:absolute after:right-[-1px] after:bottom-[-1px] after:size-3.5 after:border-r-[1.5px] after:border-b-[1.5px] after:border-console-accent after:content-[""]',
        )}
        aria-label={`${item.label} 内容区`}
      >
        <span
          className="pointer-events-none absolute top-[-1px] right-[-1px] size-3.5 border-t-[1.5px] border-r-[1.5px] border-console-accent"
          aria-hidden
        />
        <span
          className="pointer-events-none absolute bottom-[-1px] left-[-1px] size-3.5 border-b-[1.5px] border-l-[1.5px] border-console-accent"
          aria-hidden
        />
        <div className="mb-4 flex items-center justify-between gap-4 font-console-mono text-[10px] tracking-[0.6px] text-console-muted">
          <span>
            路径 <span className="text-console-accent">{routeCode}</span>
          </span>
          <span>状态 · 占位</span>
        </div>

        {activeKey === 'overview' ? (
          <OverviewSkeleton />
        ) : (
          <div className="flex min-h-[220px] flex-col items-start justify-center gap-2 px-1 py-2">
            <strong className="text-sm font-medium text-console-text">页面骨架已就位</strong>
            <span className="text-xs leading-[1.6] text-console-muted">
              业务列表会迁入此区，样式与登录页、总览壳层保持同一套深色控制台语言。
            </span>
            <code className="font-console-mono text-[11px] text-console-accent">{routeCode}</code>
          </div>
        )}
      </section>
    </div>
  );
}