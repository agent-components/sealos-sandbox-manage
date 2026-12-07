import { useCallback, useEffect, useState } from 'react';
import { ConfigProvider, DatePicker, theme } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { trpc } from '@/api/trpc';
import type { BillingReport, BillingUsage } from '@/modules/api/types';
import './billing-console.css';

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

function yuan(value: number) {
  return `¥${value.toFixed(4)}`;
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      className={open ? 'billing-chevron billing-chevron-open' : 'billing-chevron'}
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
    <div className="billing-bar" aria-hidden>
      {usage.totalCost > 0
        ? METRICS.map((metric) => {
          const value = usage[metric.costKey];
          if (value <= 0) return null;
          return (
            <span
              key={metric.label}
              className="billing-bar-seg"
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
    <div className="billing-legend">
      {METRICS.map((metric) => (
        <span key={metric.label} className="billing-legend-item">
          <i style={{ background: metric.color }} />
          {metric.label}
        </span>
      ))}
    </div>
  );
}

function Breakdown({ usage }: { usage: BillingUsage }) {
  return (
    <div className="billing-breakdown">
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
    <div className="billing-console" aria-busy={loading}>
      <header className="billing-header">
        <div className="billing-header-row">
          <h1>用量账单</h1>
          <div className="billing-range-field">
            <span>统计区间</span>
            <ConfigProvider theme={PICKER_THEME}>
              <DatePicker.RangePicker
                className="billing-range"
                classNames={{ popup: { root: 'billing-range-popup' } }}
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
        <p>按统计区间汇总各区域与沙箱的资源费用。</p>
      </header>

      {error ? <p className="billing-error">{error}</p> : null}

      {!report && loading ? <div className="billing-pending">加载中…</div> : null}

      {total ? (
        <section className="billing-summary" aria-label="全部区域合计">
          <div className="billing-summary-top">
            <div>
              <div className="billing-summary-label">全部区域合计</div>
              <div className="billing-summary-total">{yuan(total.totalCost)}</div>
            </div>
            <div className="billing-summary-meta">
              统计区间内 {sandboxCount} 台沙箱 · {regions.length} 个区域
            </div>
          </div>
          <ShareBar usage={total} />
          <Legend />
          <div className="billing-metrics">
            {METRICS.map((metric) => (
              <div key={metric.label} className="billing-metric">
                <span className="billing-metric-label">{metric.label}</span>
                <span className="billing-metric-value">{yuan(total[metric.costKey])}</span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {report ? (
        <section className="billing-regions-section" aria-label="按区域">
          <h2>按区域</h2>
          {regions.length === 0 ? (
            <div className="billing-empty">该区间暂无用量</div>
          ) : (
            <div className="billing-regions">
              {regions.map((region) => {
                const open = expanded.includes(region.regionId);
                return (
                  <article key={region.regionId} className="billing-region">
                    <button
                      type="button"
                      className="billing-region-head"
                      aria-expanded={open}
                      onClick={() => toggleRegion(region.regionId)}
                    >
                      <Chevron open={open} />
                      <div className="billing-region-main">
                        <div className="billing-region-title">
                          <span className="billing-region-name">{region.regionName}</span>
                          <span className="billing-region-id">{region.regionId}</span>
                          <span className="billing-region-count">
                            {region.sandboxes.length} 台沙箱
                          </span>
                        </div>
                        <Breakdown usage={region} />
                      </div>
                      <span className="billing-region-total">{yuan(region.totalCost)}</span>
                    </button>
                    {open ? (
                      <div className="billing-table" role="table" aria-label={`${region.regionName} 沙箱费用`}>
                        <div className="billing-table-head" role="row">
                          <span role="columnheader">沙箱</span>
                          <span role="columnheader">CPU</span>
                          <span role="columnheader">内存</span>
                          <span role="columnheader">存储</span>
                          <span role="columnheader">端口</span>
                          <span className="billing-col-total" role="columnheader">
                            合计
                          </span>
                        </div>
                        {region.sandboxes.map((row) => (
                          <div key={row.sandboxId} className="billing-table-row" role="row">
                            <span className="billing-sandbox" role="cell">
                              {row.sandboxId}
                            </span>
                            <span role="cell">{yuan(row.cpuCost)}</span>
                            <span role="cell">{yuan(row.memoryCost)}</span>
                            <span role="cell">{yuan(row.storageCost)}</span>
                            <span role="cell">{yuan(row.portCost)}</span>
                            <span className="billing-col-total billing-row-total" role="cell">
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
