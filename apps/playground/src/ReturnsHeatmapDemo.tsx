import { useMemo, useState } from 'react';
import { Chart } from '@finterion/charts-react';
import type { HeatmapData, PanelSpec } from '@finterion/charts-core';
import { colors, radii, spacing } from './finterion/tokens';
import { useChartTheme, useIsDarkTheme } from './finterion/themeContext';
import { annualReturn, MONTHS, STRATEGIES, YEARS } from './returnsHeatmapData';

const RANGE = 0.35;
const percent = (value: number) => `${value > 0 ? '+' : ''}${(value * 100).toFixed(1)}%`;

function HeatmapExample({ title, data }: {
  title: string;
  data: HeatmapData;
}) {
  const theme = useChartTheme();
  const dark = useIsDarkTheme();
  const panels = useMemo<PanelSpec[]>(() => [{
    id: 'returns',
    kind: 'heatmap',
    weight: 1,
    heatmap: {
      ...data,
      range: RANGE,
      format: percent,
      colorScale: value => {
        const t = Math.min(1, Math.abs(value));
        const mid = dark ? [30, 34, 40] : [244, 246, 248];
        const end = value < 0 ? [185, 40, 45] : [20, 120, 75];
        return `rgb(${mid.map((v, i) => Math.round(v + (end[i]! - v) * t)).join(',')})`;
      },
    },
  }], [data, dark]);

  return (
    <section style={{
      background: colors.canvas,
      border: `1px solid ${colors.hairline}`,
      borderRadius: radii.sm,
      padding: spacing.lg,
      minWidth: 0,
    }}>
      <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>{title}</h3>
      <div style={{ overflowX: 'auto' }}>
        <div role="group" aria-label={`${title}. Returns in percent; red is negative, green is positive.`}
          style={{ minWidth: 960 }}>
          <Chart panels={panels} theme={theme} showTimeAxis={false} interactive={false}
            style={{ width: '100%', height: 100 + data.rows.length * 38 }} />
        </div>
      </div>
      <details>
        <summary style={{ cursor: 'pointer', fontSize: 12 }}>View return values</summary>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ borderCollapse: 'collapse', fontSize: 12, width: '100%' }}>
            <caption>{title} (%)</caption>
            <thead>
              <tr><th scope="col">Year / strategy</th>{data.cols.map(col => <th key={col} scope="col">{col}</th>)}</tr>
            </thead>
            <tbody>
              {data.rows.map((row, r) => (
                <tr key={row}>
                  <th scope="row" style={{ textAlign: 'left', whiteSpace: 'nowrap' }}>{row}</th>
                  {data.cols.map((col, c) => {
                    const value = data.values[r]?.[c];
                    return <td key={col} style={{ textAlign: 'right', padding: 6 }}>
                      {value == null ? 'N/A' : percent(value)}
                    </td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}

export function ReturnsHeatmapDemo(): JSX.Element {
  const [strategyIndex, setStrategyIndex] = useState(0);
  const [yearIndex, setYearIndex] = useState(YEARS.length - 1);
  const strategy = STRATEGIES[strategyIndex]!;
  const calendar: HeatmapData = {
    rows: YEARS.map(String).reverse(),
    cols: [...MONTHS, 'Year'],
    values: strategy.monthly.map(months => [...months, annualReturn(months)]).reverse(),
  };
  const monthly: HeatmapData = {
    rows: STRATEGIES.map(s => s.name),
    cols: [...MONTHS, 'Year'],
    values: STRATEGIES.map(s => {
      const months = s.monthly[yearIndex]!;
      return [...months, annualReturn(months)];
    }),
  };
  const yearly: HeatmapData = {
    rows: STRATEGIES.map(s => s.name),
    cols: YEARS.map(String),
    values: STRATEGIES.map(s => s.monthly.map(annualReturn)),
  };

  return (
    <div style={{
      background: colors.canvasSubtle,
      color: colors.ink,
      fontFamily: 'Inter, system-ui, sans-serif',
      padding: spacing.xl,
    }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: spacing.lg }}>
        <header>
          <h2 style={{ margin: '0 0 8px' }}>Returns heatmaps</h2>
          <p style={{ margin: 0, color: colors.inkMuted }}>
            Four synthetic strategies, five years. Compare monthly returns and compounded annual performance.
          </p>
        </header>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: spacing.lg, alignItems: 'center' }}>
          <label>
            Calendar strategy{' '}
            <select value={strategyIndex} onChange={event => setStrategyIndex(Number(event.target.value))}>
              {STRATEGIES.map((s, i) => <option key={s.name} value={i}>{s.name}</option>)}
            </select>
          </label>
          <label>
            Comparison year{' '}
            <select value={yearIndex} onChange={event => setYearIndex(Number(event.target.value))}>
              {YEARS.map((year, i) => <option key={year} value={i}>{year}</option>)}
            </select>
          </label>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: spacing.md, fontSize: 12 }}>
          <span><span style={{ color: '#b9282d' }}>Red</span>: loss</span>
          <span>Neutral: 0%</span>
          <span><span style={{ color: '#14784b' }}>Green</span>: gain</span>
          <span>Shared scale: -35% to +35% (colors saturate at the endpoints)</span>
        </div>
        <HeatmapExample title={`${strategy.name}: monthly and annual returns`} data={calendar} />
        <HeatmapExample title={`Monthly strategy comparison: ${YEARS[yearIndex]}`} data={monthly} />
        <HeatmapExample title="Yearly strategy comparison" data={yearly} />
        <p style={{ margin: 0, fontSize: 12, color: colors.inkMuted }}>
          Year = (1 + Jan) x ... x (1 + Dec) - 1, not the sum of monthly returns.
          Blank cells are unavailable, not zero. Mean reversion starts in July 2021,
          so its incomplete 2021 annual return is blank. All data is illustrative, not investment performance.
        </p>
      </div>
    </div>
  );
}
