import { cn } from "@/shared/lib/cn";
import { consoleHairline, consoleSurface } from "@/shared/ui/console/control";
import { consoleNavItem, type ConsoleMenuKey } from "./nav";

function OverviewSkeleton() {
  return (
    <div className="flex flex-col gap-8" aria-hidden>
      <div className="grid grid-cols-4 gap-4 max-[1100px]:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className={cn(consoleSurface, "min-h-[128px] p-5")}>
            <div className="mb-8 h-3 w-12 rounded-full bg-black/[0.06] dark:bg-white/[0.08]" />
            <div className="mb-6 h-8 w-16 rounded-console-sm bg-black/[0.06] dark:bg-white/[0.08]" />
            <div className="h-3 w-24 rounded-full bg-black/[0.04] dark:bg-white/[0.06]" />
          </div>
        ))}
      </div>
      <div className="grid min-h-[280px] grid-cols-2 gap-5 max-[1100px]:grid-cols-1">
        {Array.from({ length: 2 }, (_, panelIndex) => (
          <div
            key={panelIndex}
            className={cn(
              consoleSurface,
              "flex min-h-[280px] flex-col gap-4 p-5",
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="h-4 w-20 rounded-full bg-black/[0.06] dark:bg-white/[0.08]" />
              <div className="h-3 w-14 rounded-full bg-black/[0.04] dark:bg-white/[0.06]" />
            </div>
            {Array.from({ length: panelIndex === 0 ? 3 : 4 }, (_, rowIndex) => (
              <div
                key={rowIndex}
                className={cn(
                  "flex items-center justify-between gap-3 py-3",
                  consoleHairline,
                )}
              >
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="h-3.5 w-[88px] rounded-full bg-black/[0.06] dark:bg-white/[0.08]" />
                  <div className="h-3 w-[160px] rounded-full bg-black/[0.04] dark:bg-white/[0.06]" />
                </div>
                <div className="h-8 w-16 shrink-0 rounded-console-sm bg-black/[0.04] dark:bg-white/[0.06]" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ConsolePlaceholder({
  activeKey,
}: {
  activeKey: ConsoleMenuKey;
}) {
  const item = consoleNavItem(activeKey);

  return (
    <div className="mx-auto flex w-full max-w-[1120px] min-h-full flex-col gap-8">
      <header>
        <h1 className="m-0 text-[34px] leading-10 font-semibold tracking-[-0.03em] text-console-text">
          {item.label}
        </h1>
      </header>

      {activeKey === "overview" ? (
        <OverviewSkeleton />
      ) : (
        <section
          className={cn(consoleSurface, "min-h-[280px]")}
          aria-label={item.label}
        />
      )}
    </div>
  );
}
