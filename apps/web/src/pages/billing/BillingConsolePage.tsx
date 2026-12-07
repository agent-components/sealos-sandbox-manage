import { useCallback, useEffect, useState } from "react";
import { ConfigProvider, DatePicker, theme } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { trpc } from "@/api/trpc";
import { consoleHairline, consoleSurface } from "@/shared/ui/console/control";
import { cn } from "@/shared/lib/cn";
import type { BillingReport, BillingUsage } from "@/api/types";

const METRICS: Array<{
  costKey: "cpuCost" | "memoryCost" | "storageCost" | "portCost";
  label: string;
  color: string;
}> = [
    { costKey: "cpuCost", label: "CPU", color: "#0e8f80" },
    { costKey: "memoryCost", label: "内存", color: "#3d7a9a" },
    { costKey: "storageCost", label: "存储", color: "#8aa0ae" },
    { costKey: "portCost", label: "端口", color: "#c47b4a" },
  ];

const PICKER_THEME = {
  algorithm: theme.defaultAlgorithm,
  token: {
    colorPrimary: "#007aff",
    colorBgElevated: "#ffffff",
    colorBgContainer: "#ffffff",
    colorBorder: "transparent",
    colorSplit: "rgba(0, 0, 0, 0.06)",
    colorText: "#1d1d1f",
    colorTextPlaceholder: "#aeaeb2",
    borderRadius: 12,
    fontSize: 13,
    controlHeight: 44,
    motion: false,
  },
  components: {
    DatePicker: {
      activeBorderColor: "transparent",
      hoverBorderColor: "transparent",
      cellActiveWithRangeBg: "rgba(0, 122, 255, 0.12)",
      cellHoverWithRangeBg: "rgba(0, 122, 255, 0.08)",
      cellRangeBorderColor: "transparent",
    },
  },
};

const billingRangePickerClass = cn(
  "h-11 w-full max-w-[430px] rounded-console-sm border-0 bg-black/[0.04] px-3.5",
  "shadow-none transition-[background-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
  "hover:bg-black/[0.06] focus-within:bg-white focus-within:shadow-[var(--shadow-console-focus)]",
  "dark:bg-white/[0.08] dark:hover:bg-white/[0.12] dark:focus-within:bg-[#2c2c2e]",
  "[&.ant-picker]:border-0 [&.ant-picker]:shadow-none",
  "[&.ant-picker-focused]:border-0 [&.ant-picker-focused]:shadow-none",
  "[&_.ant-picker-active-bar]:bg-console-accent",
  "[&_.ant-picker-input>input]:font-console-mono [&_.ant-picker-input>input]:text-[13px] [&_.ant-picker-input>input]:text-console-text",
  "[&_.ant-picker-separator]:text-console-muted",
  "[&_.ant-picker-suffix]:text-console-muted [&_.ant-picker-suffix_.anticon]:text-console-muted",
);

/* 外壳轻玻璃；内层面板保持实底。不加自定义入场动画，避免与 antd 动效叠闪 */
const billingRangePopupClass = cn(
  "!rounded-console-md !border-0 !bg-[rgba(255,255,255,0.96)] !p-0",
  "!shadow-[var(--shadow-console-glass)]",
  "backdrop-blur-[16px] backdrop-saturate-150",
  "[transform:translateZ(0)]",
  "[&_.ant-picker-panel-container]:border-0 [&_.ant-picker-panel-container]:bg-transparent [&_.ant-picker-panel-container]:shadow-none",
  "[&_.ant-picker-panels]:border-0",
  "[&_.ant-picker-panel]:border-0 [&_.ant-picker-panel]:bg-transparent",
  "[&_.ant-picker-datetime-panel]:border-0",
  "[&_.ant-picker-time-panel]:border-l [&_.ant-picker-time-panel]:border-[rgba(0,0,0,0.06)]",
  "[&_.ant-picker-presets]:border-r [&_.ant-picker-presets]:border-[rgba(0,0,0,0.06)]",
  "[&_.ant-picker-presets_ul_li]:rounded-console-sm [&_.ant-picker-presets_ul_li]:text-console-text",
  "[&_.ant-picker-presets_ul_li:hover]:!bg-black/[0.04]",
  "[&_.ant-picker-cell-in-view.ant-picker-cell-in-range]:before:!bg-console-accent-muted",
  "[&_.ant-picker-cell-in-view.ant-picker-cell-range-start:not(.ant-picker-cell-range-start-single)]:before:!bg-console-accent-muted",
  "[&_.ant-picker-cell-in-view.ant-picker-cell-range-end:not(.ant-picker-cell-range-end-single)]:before:!bg-console-accent-muted",
  "[&_.ant-picker-cell-in-view.ant-picker-cell-selected_.ant-picker-cell-inner]:!bg-console-accent",
  "[&_.ant-picker-time-panel-cell-selected_.ant-picker-time-panel-cell-inner]:!bg-console-accent-muted",
  "[&_.ant-picker-time-panel-cell-selected_.ant-picker-time-panel-cell-inner]:!text-console-accent",
  "[&_.ant-picker-footer]:border-t [&_.ant-picker-footer]:border-[rgba(0,0,0,0.06)]",
  "[&_.ant-picker-now-btn]:text-console-accent",
  "[&_.ant-picker-ok_button]:h-9 [&_.ant-picker-ok_button]:rounded-console-sm [&_.ant-picker-ok_button]:border-0",
);

const billingTableGrid =
  "grid grid-cols-[minmax(0,1.4fr)_repeat(4,minmax(0,1fr))_minmax(72px,0.9fr)] items-center gap-3 px-4 max-[720px]:gap-2 max-[720px]:text-xs";

function yuan(value: number) {
  return `¥${value.toFixed(4)}`;
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      className={cn(
        "shrink-0 text-console-muted transition-transform duration-150 ease-in-out",
        open && "rotate-90",
      )}
      width="12"
      height="12"
      viewBox="0 0 12 12"
      aria-hidden
    >
      <path
        d="M4.5 2.25L8 6L4.5 9.75"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ShareBar({ usage }: { usage: BillingUsage }) {
  return (
    <div
      className="my-[18px] flex h-1.5 overflow-hidden bg-console-bg"
      aria-hidden
    >
      {usage.totalCost > 0
        ? METRICS.map((metric) => {
          const value = usage[metric.costKey];
          if (value <= 0) return null;
          return (
            <span
              key={metric.label}
              className="h-full min-w-0.5"
              style={{
                width: `${(value / usage.totalCost) * 100}%`,
                background: metric.color,
              }}
            />
          );
        })
        : null}
    </div>
  );
}

function Legend() {
  return (
    <div className="mb-4 flex flex-wrap gap-x-[18px] gap-y-2">
      {METRICS.map((metric) => (
        <span
          key={metric.label}
          className="inline-flex items-center gap-1.5 text-xs leading-none text-console-muted"
        >
          <i
            className="h-2 w-2 shrink-0"
            style={{ background: metric.color }}
          />
          {metric.label}
        </span>
      ))}
    </div>
  );
}

function Breakdown({ usage }: { usage: BillingUsage }) {
  return (
    <div className="flex flex-wrap gap-x-3.5 gap-y-1 text-xs leading-snug text-console-muted">
      {METRICS.map((metric) => (
        <span key={metric.label}>
          {metric.label} {yuan(usage[metric.costKey])}
        </span>
      ))}
    </div>
  );
}

export function BillingConsolePage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [range, setRange] = useState<[Dayjs, Dayjs]>([
    dayjs().startOf("month"),
    dayjs(),
  ]);
  const [report, setReport] = useState<BillingReport | null>(null);
  const [openIds, setOpenIds] = useState<string[] | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const next = await trpc.billing.get.query({
        from: range[0].toISOString(),
        to: range[1].toISOString(),
      });
      setReport(next);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "加载失败");
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    void load();
  }, [load]);

  const regions = report?.regions ?? [];
  const total = report?.total ?? null;
  const sandboxCount = regions.reduce(
    (count, region) => count + region.sandboxes.length,
    0,
  );
  const expanded = openIds ?? (regions[0] ? [regions[0].regionId] : []);

  const toggleRegion = (regionId: string) => {
    setOpenIds((current) => {
      const base = current ?? (regions[0] ? [regions[0].regionId] : []);
      return base.includes(regionId)
        ? base.filter((id) => id !== regionId)
        : [...base, regionId];
    });
  };

  return (
    <div
      className="flex min-h-full flex-col gap-[22px] text-console-text"
      aria-busy={loading}
    >
      <header className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 max-[720px]:flex-col max-[720px]:items-stretch">
          <h1 className="m-0 text-[28px] font-semibold leading-8 tracking-[-0.03em] text-console-text">
            用量账单
          </h1>
          <div className="flex min-w-0 flex-[1_1_360px] items-center justify-end gap-3 text-[13px] leading-none text-console-muted max-[720px]:flex-wrap">
            <span>统计区间</span>
            <ConfigProvider theme={PICKER_THEME}>
              <DatePicker.RangePicker
                className={billingRangePickerClass}
                classNames={{ popup: { root: billingRangePopupClass } }}
                showTime
                allowClear={false}
                separator="至"
                format="YYYY-MM-DD HH:mm:ss"
                value={range}
                placeholder={["开始", "结束"]}
                presets={[
                  { label: "本月", value: [dayjs().startOf("month"), dayjs()] },
                  {
                    label: "近 7 天",
                    value: [dayjs().subtract(7, "day"), dayjs()],
                  },
                  {
                    label: "近 30 天",
                    value: [dayjs().subtract(30, "day"), dayjs()],
                  },
                ]}
                onChange={(value) => {
                  if (value?.[0] && value[1]) setRange([value[0], value[1]]);
                }}
              />
            </ConfigProvider>
          </div>
        </div>
      </header>

      {error ? (
        <p className="m-0 text-[13px] leading-[1.55] text-console-danger">
          {error}
        </p>
      ) : null}

      {!report && loading ? (
        <div
          className={cn(
            consoleSurface,
            "px-4 py-7 text-center text-[13px] text-console-muted",
          )}
        >
          加载中…
        </div>
      ) : null}

      {total ? (
        <section
          className={cn(consoleSurface, "px-5 pt-5 pb-4")}
          aria-label="全部区域合计"
        >
          <div className="flex items-end justify-between gap-4 max-[720px]:flex-col max-[720px]:items-stretch">
            <div>
              <div className="mb-2.5 text-xs leading-none text-console-muted">
                全部区域合计
              </div>
              <div className="font-console-mono text-[40px] font-semibold leading-none tracking-[-0.6px] text-console-accent">
                {yuan(total.totalCost)}
              </div>
            </div>
            <div className="mb-1 text-xs leading-none whitespace-nowrap text-console-muted max-[720px]:whitespace-normal">
              统计区间内 {sandboxCount} 台沙箱 · {regions.length} 个区域
            </div>
          </div>
          <ShareBar usage={total} />
          <Legend />
          <div className="grid grid-cols-4 gap-3 max-[720px]:grid-cols-2">
            {METRICS.map((metric) => (
              <div
                key={metric.label}
                className="flex min-h-[68px] flex-col gap-2 rounded-console-sm border-0 bg-black/[0.03] px-3.5 py-3 dark:bg-white/[0.05]"
              >
                <span className="text-xs leading-none text-console-muted">
                  {metric.label}
                </span>
                <span className="font-console-mono text-base font-medium leading-snug text-console-text">
                  {yuan(total[metric.costKey])}
                </span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {report ? (
        <section aria-label="按区域">
          <h2 className="m-0 mb-3 text-sm font-medium leading-snug text-console-text">
            按区域
          </h2>
          {regions.length === 0 ? (
            <div
              className={cn(
                consoleSurface,
                "px-4 py-7 text-center text-[13px] text-console-muted",
              )}
            >
              该区间暂无用量
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {regions.map((region) => {
                const open = expanded.includes(region.regionId);
                return (
                  <article
                    key={region.regionId}
                    className={cn(consoleSurface, "overflow-hidden")}
                  >
                    <button
                      type="button"
                      className="flex w-full cursor-pointer items-center gap-2.5 border-0 bg-transparent px-4 py-3.5 text-left text-inherit hover:bg-console-faint focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-console-accent"
                      aria-expanded={open}
                      onClick={() => toggleRegion(region.regionId)}
                    >
                      <Chevron open={open} />
                      <div className="flex min-w-0 flex-auto flex-col gap-1.5">
                        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-2">
                          <span className="text-sm font-medium leading-snug text-console-text">
                            {region.regionName}
                          </span>
                          <span className="font-console-mono text-xs text-console-muted">
                            {region.regionId}
                          </span>
                          <span className="text-[13px] text-console-muted">
                            {region.sandboxes.length} 台沙箱
                          </span>
                        </div>
                        <Breakdown usage={region} />
                      </div>
                      <span className="shrink-0 font-console-mono text-base font-semibold leading-none text-console-accent">
                        {yuan(region.totalCost)}
                      </span>
                    </button>
                    {open ? (
                      <div
                        role="table"
                        aria-label={`${region.regionName} 沙箱费用`}
                      >
                        <div
                          className={cn(
                            billingTableGrid,
                            "h-11 bg-black/[0.02] text-xs text-console-muted dark:bg-white/[0.03]",
                            consoleHairline,
                          )}
                          role="row"
                        >
                          <span role="columnheader">沙箱</span>
                          <span role="columnheader">CPU</span>
                          <span role="columnheader">内存</span>
                          <span role="columnheader">存储</span>
                          <span role="columnheader">端口</span>
                          <span className="text-right" role="columnheader">
                            合计
                          </span>
                        </div>
                        {region.sandboxes.map((row) => (
                          <div
                            key={row.sandboxId}
                            className={cn(
                              billingTableGrid,
                              "min-h-11 font-console-mono text-[13px] text-console-muted max-[720px]:text-xs",
                              consoleHairline,
                            )}
                            role="row"
                          >
                            <span
                              className="truncate font-medium text-console-text"
                              role="cell"
                            >
                              {row.sandboxId}
                            </span>
                            <span role="cell">{yuan(row.cpuCost)}</span>
                            <span role="cell">{yuan(row.memoryCost)}</span>
                            <span role="cell">{yuan(row.storageCost)}</span>
                            <span role="cell">{yuan(row.portCost)}</span>
                            <span
                              className="text-right text-[13px] font-semibold text-console-accent"
                              role="cell"
                            >
                              {yuan(row.totalCost)}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
