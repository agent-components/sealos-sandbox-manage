import { useCallback, useEffect, useState } from 'react';
import { ConfigProvider, DatePicker, theme } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { trpc } from '@/api/trpc';
import { cn } from '@/lib/cn';
import type { BillingReport, BillingUsage } from '@/modules/api/types';

const METRICS: Array<{
  costKey: 'cpuCost' | 'memoryCost' | 'storageCost' | 'portCost';
  label: string;
  color: string;
}> = [
    { costKey: 'cpuCost', label: 'CPU', color: '#45d6c5' },
    { costKey: 'memoryCost', label: '内存', color: '#2a9a8a' },
    { costKey: 'storageCost', label: '存储', color: '#7d909b' },
    { costKey: 'portCost', label: '端口', color: '#3d5564' },
  ];

const PICKER_THEME = {
  algorithm: theme.darkAlgorithm,
  token: {
    colorPrimary: '#45d6c5',
    colorBgElevated: '#14222e',
    colorBgContainer: '#0d1822',
    colorBorder: '#45d6c5',
    colorText: '#f3f8fa',
    colorTextPlaceholder: '#7d909b',
    borderRadius: 2,
    fontSize: 12,
    controlHeight: 32,
  },
};

const billingRangePickerClass =
  'h-8 w-full max-w-[430px] rounded-[2px] border-console-accent bg-console-bg px-2.5 shadow-none hover:border-console-accent hover:bg-console-bg [&:focus-within]:border-console-accent [&:focus-within]:bg-console-bg [&:focus-within]:shadow-[0_0_0_1px_rgba(69,214,197,0.2)] [&_.ant-picker-active-bar]:bg-console-accent [&_.ant-picker-input>input]:font-console-mono [&_.ant-picker-input>input]:text-xs [&_.ant-picker-input>input]:text-console-text [&_.ant-picker-separator]:text-console-muted [&_.ant-picker-suffix]:text-console-muted [&_.ant-picker-suffix_.anticon]:text-console-muted';

const billingRangePopupClass =
  '[&_.ant-picker-cell-in-view.ant-picker-cell-in-range]:before:!bg-[rgba(69,214,197,0.16)] [&_.ant-picker-cell-in-view.ant-picker-cell-range-start:not(.ant-picker-cell-range-start-single)]:before:!bg-[rgba(69,214,197,0.16)] [&_.ant-picker-cell-in-view.ant-picker-cell-range-end:not(.ant-picker-cell-range-end-single)]:before:!bg-[rgba(69,214,197,0.16)] [&_.ant-picker-time-panel-cell-selected_.ant-picker-time-panel-cell-inner]:!bg-[rgba(69,214,197,0.18)] [&_.ant-picker-time-panel-cell-selected_.ant-picker-time-panel-cell-inner]:!text-console-accent';

const billingTableGrid =
  'grid grid-cols-[minmax(0,1.4fr)_repeat(4,minmax(0,1fr))_minmax(72px,0.9fr)] items-center gap-3 px-4 max-[720px]:gap-2 max-[720px]:text-xs';

function yuan(value: number) {
  return `¥${value.toFixed(4)}`;
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      className={cn(
        'shrink-0 text-console-muted transition-transform duration-150 ease-in-out',
        open && 'rotate-90',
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
    <div className="my-[18px] flex h-1.5 overflow-hidden bg-[#243646]" aria-hidden>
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
          <i className="h-2 w-2 shrink-0" style={{ background: metric.color }} />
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
  const [error, setError] = useState('');
  const [range, setRange] = useState<[Dayjs, Dayjs]>([
    dayjs().startOf('month'),
    dayjs(),
  ]);
  const [report, setReport] = useState<BillingReport | null>(null);
  const [openIds, setOpenIds] = useState<string[] | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const next = await trpc.billing.get.query({
        from: range[0].toISOString(),
        to: range[1].toISOString(),
      });
      setReport(next);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '加载失败');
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
  const sandboxCount = regions.reduce((count, region) => count + region.sandboxes.length, 0);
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
    <div className="flex min-h-full flex-col gap-[22px] text-console-text" aria-busy={loading}>
      <header className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 max-[720px]:flex-col max-[720px]:items-stretch">
          <h1 className="m-0 text-[22px] font-semibold leading-[1.15] tracking-[-0.3px] text-console-text">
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
                placeholder={['开始', '结束']}
                presets={[
                  { label: '本月', value: [dayjs().startOf('month'), dayjs()] },
                  { label: '近 7 天', value: [dayjs().subtract(7, 'day'), dayjs()] },
                  { label: '近 30 天', value: [dayjs().subtract(30, 'day'), dayjs()] },
                ]}
                onChange={(value) => {
                  if (value?.[0] && value[1]) setRange([value[0], value[1]]);
                }}
              />
            </ConfigProvider>
          </div>
        </div>
        <p className="m-0 text-[13px] leading-[1.55] text-console-muted">
          按统计区间汇总各区域与沙箱的资源费用。
        </p>
      </header>

      {error ? (
        <p className="m-0 text-[13px] leading-[1.55] text-console-danger">{error}</p>
      ) : null}

      {!report && loading ? (
        <div className="border border-console-line px-4 py-7 text-center text-[13px] text-console-muted">
          加载中…
        </div>
      ) : null}

      {total ? (
        <section
          className="border border-console-line bg-[rgba(13,24,34,0.45)] px-[18px] pt-[18px] pb-4"
          aria-label="全部区域合计"
        >
          <div className="flex items-end justify-between gap-4 max-[720px]:flex-col max-[720px]:items-stretch">
            <div>
              <div className="mb-2.5 text-xs leading-none text-console-muted">全部区域合计</div>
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
                className="flex min-h-[68px] flex-col gap-2 border border-console-line bg-[rgba(13,24,34,0.35)] px-3.5 py-3"
              >
                <span className="text-xs leading-none text-console-muted">{metric.label}</span>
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
          <h2 className="m-0 mb-3 text-sm font-medium leading-snug text-console-text">按区域</h2>
          {regions.length === 0 ? (
            <div className="border border-console-line px-4 py-7 text-center text-[13px] text-console-muted">
              该区间暂无用量
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {regions.map((region) => {
                const open = expanded.includes(region.regionId);
                return (
                  <article
                    key={region.regionId}
                    className="border border-console-line bg-[rgba(13,24,34,0.28)]"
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
                      <div role="table" aria-label={`${region.regionName} 沙箱费用`}>
                        <div
                          className={cn(
                            billingTableGrid,
                            'h-9 border-t border-console-line bg-[rgba(21,37,49,0.55)] text-xs text-console-muted',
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
                              'min-h-11 border-t border-[rgba(49,77,94,0.65)] font-console-mono text-[13px] text-console-muted max-[720px]:text-xs',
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