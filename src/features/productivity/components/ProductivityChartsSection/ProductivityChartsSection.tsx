import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ProductivityDashboard } from '../../schemas/productivityDashboard.schema';
import styles from './ProductivityChartsSection.module.scss';

interface ProductivityChartsSectionProps {
  data: ProductivityDashboard;
}

const axisProps = {
  tick: { fontSize: 11, fill: 'rgba(0,0,0,0.49)' },
  tickLine: false,
};

const numberFormatter = (value: number | string) =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Number(value));

const percentFormatter = (value: number | string) => `${Number(value)}%`;

/** Figma 10 · Pokeslide/Chart legend swatches */
const OUTPUT_SERIES = [
  { key: 'slidesProject', name: 'Slide · Project', color: '#0f73ff' },
  { key: 'slidesCreative', name: 'Slide · Creative', color: '#02b19c' },
  { key: 'slideMasterProject', name: 'Slide master · Project', color: '#4dcfef' },
  { key: 'creativeDa', name: 'DA · Creative', color: '#7755e7' },
] as const;

const ON_TIME_COLOR = '#3a9c4c';

type OutputSeriesKey = (typeof OUTPUT_SERIES)[number]['key'];

const ALL_SERIES_VISIBLE: Record<OutputSeriesKey, boolean> = {
  slidesProject: true,
  slidesCreative: true,
  slideMasterProject: true,
  creativeDa: true,
};

function weekHasOutput(week: Record<string, unknown>): boolean {
  return OUTPUT_SERIES.some((series) => Number(week[series.key] ?? 0) > 0);
}

function toWeekLabel(label: string): string {
  if (label.startsWith('W')) return label;
  return label.replace(/^Tuần\s*/i, 'W');
}

export function ProductivityChartsSection({ data }: ProductivityChartsSectionProps) {
  const [visibleSeries, setVisibleSeries] =
    useState<Record<OutputSeriesKey, boolean>>(ALL_SERIES_VISIBLE);

  useEffect(() => {
    setVisibleSeries(ALL_SERIES_VISIBLE);
  }, [data.period.year, data.period.month]);

  const outputData = data.weeklyOutput.map((week) => ({
    ...week,
    label: toWeekLabel(week.label),
  }));
  const onTimeData = data.weeklyOnTime.map((week) => {
    const hasData = week.finishedCount > 0;
    return {
      ...week,
      label: toWeekLabel(week.label),
      percent: hasData ? (week.percent ?? 0) : null,
      hasData,
    };
  });

  const hasOutput = outputData.some((week) => weekHasOutput(week));
  const hasOnTime = onTimeData.some((week) => week.hasData);

  const visibleCount = OUTPUT_SERIES.filter((series) => visibleSeries[series.key]).length;
  const visibleKeys = OUTPUT_SERIES.filter((series) => visibleSeries[series.key]).map(
    (series) => series.key,
  );
  const topVisibleKey = visibleKeys[visibleKeys.length - 1];

  const toggleSeries = (key: OutputSeriesKey) => {
    setVisibleSeries((current) => {
      const nextVisible = !current[key];
      const currentVisibleCount = OUTPUT_SERIES.filter((series) => current[series.key]).length;
      if (!nextVisible && currentVisibleCount <= 1) {
        return current;
      }
      return { ...current, [key]: nextVisible };
    });
  };

  return (
    <div className={styles.grid}>
      <article className={styles.panel}>
        <header className={styles.panelHeader}>
          <h2 className={styles.panelTitle}>Weekly output</h2>
          <p className={styles.panelSubtitle}>Slides, slide masters, and DA by department</p>
        </header>
        {hasOutput ? (
          <div className={styles.chart} aria-label="Weekly output chart">
            <ResponsiveContainer width="100%" height={236}>
              <BarChart
                data={outputData}
                margin={{ top: 8, right: 8, left: -4, bottom: 0 }}
                barCategoryGap="28%"
              >
                <CartesianGrid stroke="rgba(2,2,2,0.075)" strokeDasharray="0" vertical={false} />
                <XAxis dataKey="label" axisLine={{ stroke: 'rgba(2,2,2,0.08)' }} {...axisProps} />
                <YAxis width={40} axisLine={false} tickFormatter={numberFormatter} {...axisProps} />
                <ChartTooltip
                  formatter={(value, name) => [numberFormatter(value as number), name]}
                  labelFormatter={(label, payload) => {
                    const point = payload?.[0]?.payload as (typeof outputData)[number] | undefined;
                    if (point && !weekHasOutput(point)) return `${label} · No data yet`;
                    return String(label);
                  }}
                />
                {OUTPUT_SERIES.map((series) =>
                  visibleSeries[series.key] ? (
                    <Bar
                      key={series.key}
                      dataKey={series.key}
                      name={series.name}
                      stackId="weekly-output"
                      fill={series.color}
                      maxBarSize={40}
                      radius={series.key === topVisibleKey ? [4, 4, 0, 0] : [0, 0, 0, 0]}
                    />
                  ) : null,
                )}
              </BarChart>
            </ResponsiveContainer>
            <div className={styles.legend} role="group" aria-label="Toggle output series">
              {OUTPUT_SERIES.map((series) => {
                const active = visibleSeries[series.key];
                return (
                  <button
                    key={series.key}
                    type="button"
                    className={`${styles.legendItem} ${active ? '' : styles.legendItemOff}`}
                    aria-pressed={active}
                    aria-label={active ? `Hide ${series.name}` : `Show ${series.name}`}
                    disabled={active && visibleCount <= 1}
                    onClick={() => toggleSeries(series.key)}
                  >
                    <span className={styles.legendSwatch} style={{ background: series.color }} />
                    {series.name}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className={styles.emptyState}>No output in this period.</div>
        )}
      </article>

      <article className={styles.panel}>
        <header className={styles.panelHeader}>
          <h2 className={styles.panelTitle}>Weekly on-time rate</h2>
          <p className={styles.panelSubtitle}>
            Finished Project Tasks on time; weeks with no finished tasks stay empty
          </p>
        </header>
        {hasOnTime ? (
          <div className={styles.chart} aria-label="Weekly on-time chart">
            <ResponsiveContainer width="100%" height={236}>
              <BarChart
                data={onTimeData}
                margin={{ top: 8, right: 8, left: -4, bottom: 0 }}
                barCategoryGap="36%"
              >
                <CartesianGrid stroke="rgba(2,2,2,0.075)" strokeDasharray="0" vertical={false} />
                <XAxis dataKey="label" axisLine={{ stroke: 'rgba(2,2,2,0.08)' }} {...axisProps} />
                <YAxis
                  domain={[0, 100]}
                  width={44}
                  axisLine={false}
                  tickFormatter={percentFormatter}
                  {...axisProps}
                />
                <ChartTooltip
                  formatter={(value, _name, item) => {
                    const point = item?.payload as (typeof onTimeData)[number] | undefined;
                    if (!point?.hasData) return 'No finished tasks';
                    return percentFormatter(value as number);
                  }}
                  labelFormatter={(label, payload) => {
                    const point = payload?.[0]?.payload as (typeof onTimeData)[number] | undefined;
                    if (!point) return label;
                    return `${label} · ${point.onTimeCount}/${point.finishedCount} on time`;
                  }}
                />
                <ReferenceLine
                  y={80}
                  stroke="#121212"
                  strokeDasharray="4 4"
                  label={{
                    value: 'Target 80%',
                    position: 'insideTopRight',
                    fill: 'rgba(0,0,0,0.49)',
                    fontSize: 11,
                    fontWeight: 500,
                  }}
                />
                <Bar
                  dataKey="percent"
                  name="On-time rate"
                  fill={ON_TIME_COLOR}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={20}
                />
              </BarChart>
            </ResponsiveContainer>
            <div className={styles.legend} aria-hidden>
              <span className={styles.legendItemStatic}>
                <span className={styles.legendSwatch} style={{ background: ON_TIME_COLOR }} />
                On-time rate
              </span>
            </div>
          </div>
        ) : (
          <div className={styles.emptyState}>No finished tasks in this period.</div>
        )}
      </article>
    </div>
  );
}
