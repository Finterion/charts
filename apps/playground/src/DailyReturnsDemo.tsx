import { useMemo, useState } from 'react';
import { Chart } from '@finterion/charts-react';
import { binHistogram, type PanelSpec } from '@finterion/charts-core';
import { KpiTile } from './finterion/components';
import { colors, radii, spacing } from './finterion/tokens';
import { PLAYGROUND_THEMES, useChartThemeControl } from './finterion/themeContext';

const pct = (value: number) => `${(value * 100).toFixed(2)}%`;

function statistics(values: readonly number[]) {
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const volatility = Math.sqrt(values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (values.length - 1));
  const positive = values.filter(value => value > 0).length / values.length;
  return { mean, volatility, positive };
}

function generateStrategies() {
  let seed = 42;
  const random = () => {
    seed = Math.imul(1664525, seed) + 1013904223 | 0;
    return ((seed >>> 0) + 1) / 4294967297;
  };
  const normal = () => Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());
  const strategies = ['Buy & hold', 'Trend following', 'Balanced portfolio'].map(name => ({
    name, values: [] as number[],
  }));
  for (let i = 0; i < 1260; i++) {
    const shock = i % 211 === 0 ? -0.045 : i % 173 === 0 ? 0.035 : 0;
    const market = 0.00035 + normal() * 0.011 + shock;
    strategies[0]!.values.push(market);
    strategies[1]!.values.push(0.00045 + normal() * 0.007 + shock * 0.15 + (i % 193 === 0 ? 0.035 : 0));
    strategies[2]!.values.push(market * 0.45 + normal() * 0.0018 + 0.0001);
  }
  return strategies;
}

const STRATEGIES = generateStrategies();
const CARD = {
  background: colors.canvas, border: `1px solid ${colors.hairline}`,
  borderRadius: radii.sm, padding: spacing.lg, minWidth: 0,
};

export function DailyReturnsDemo(): JSX.Element {
  const { theme, setTheme } = useChartThemeControl();
  const [selected, setSelected] = useState(0);
  const [days, setDays] = useState(1260);
  const [bins, setBins] = useState(50);
  const data = useMemo(() => {
    const samples = STRATEGIES.map(strategy => ({ ...strategy, values: strategy.values.slice(-days) }));
    let extent = 0;
    for (const sample of samples) for (const value of sample.values) extent = Math.max(extent, Math.abs(value));
    const limit = Math.ceil(extent * 100) / 100;
    const range: [number, number] = [-limit, limit];
    const binned = samples.map(sample => binHistogram(sample.values, bins, range));
    const peak = Math.max(...binned.flatMap(group => group.counts.map(count => count / days * 100)));
    const yMax = Math.ceil(peak / 5) * 5;
    const panels: PanelSpec[] = samples.map((sample, i) => ({
      id: `distribution-${i}`, kind: 'histogram', weight: 1,
      histogram: {
        values: sample.values, bins, xRange: range, yMax, frequency: 'percent',
        positiveColor: '#16877a', negativeColor: '#c95c68',
        showMean: true, showMedian: true, showZero: true,
        formatX: pct, xLabel: 'Daily return', yLabel: 'Days (%)',
      },
    }));
    return { samples, panels };
  }, [days, bins]);
  const sample = data.samples[selected]!;
  const { mean, volatility, positive } = statistics(sample.values);

  const chart = (panel: PanelSpec, height: number, minWidth = 620) => (
    <div style={{ overflowX: 'auto' }}>
      <div role="group" aria-label="Daily return histogram: red losses, teal gains; mean, median and zero reference lines"
        style={{ minWidth }}>
        <Chart panels={[panel]} theme={theme} interactive={false} showTimeAxis={false}
          style={{ width: '100%', height }} />
      </div>
    </div>
  );

  return (
    <div style={{
      background: colors.canvasSubtle, color: colors.ink,
      fontFamily: 'Inter, system-ui, sans-serif', padding: spacing.xl,
    }}>
      <div style={{
        maxWidth: 1240, margin: '0 auto', display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr)', gap: spacing.lg,
      }}>
        <header>
          <h2 style={{ margin: '0 0 8px' }}>Daily return distribution</h2>
          <p style={{ margin: 0, color: colors.inkMuted }}>
            See the shape of everyday gains, losses and tail events. Synthetic daily observations, not investment results.
          </p>
        </header>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: spacing.lg }}>
          <label>Strategy{' '}
            <select value={selected} onChange={event => setSelected(Number(event.target.value))}>
              {STRATEGIES.map((strategy, i) => <option key={strategy.name} value={i}>{strategy.name}</option>)}
            </select>
          </label>
          <label>Sample{' '}
            <select value={days} onChange={event => setDays(Number(event.target.value))}>
              {[252, 756, 1260].map(count => <option key={count} value={count}>{count} trading days</option>)}
            </select>
          </label>
          <label>Bins{' '}
            <select value={bins} onChange={event => setBins(Number(event.target.value))}>
              {[30, 50, 70].map(count => <option key={count} value={count}>{count}</option>)}
            </select>
          </label>
          <label>Chart theme{' '}
            <select value={theme} onChange={event => setTheme(event.target.value as typeof theme)}>
              {PLAYGROUND_THEMES.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: spacing.md }}>
          <KpiTile label="Observations" value={days.toLocaleString('en-US')} delta="simulated trading days" />
          <KpiTile label="Positive days" value={pct(positive)} delta="return greater than zero" />
          <KpiTile label="Average daily return" value={pct(mean)} delta="arithmetic mean" tone={mean >= 0 ? 'up' : 'down'} />
          <KpiTile label="Daily volatility" value={pct(volatility)} delta="sample standard deviation, not annualized" />
        </div>
        <section style={CARD}>
          <h3 style={{ margin: '0 0 8px' }}>{sample.name}: daily returns</h3>
          <p style={{ color: colors.inkMuted, fontSize: 13 }}>
            Red = losses; teal = gains. Solid = zero; dashed = mean; dotted = median.
            All observations, including extreme days, are retained.
          </p>
          {chart(data.panels[selected]!, 360)}
        </section>
        <section id="strategy-distribution-grid" aria-labelledby="strategy-grid-title" style={CARD}>
          <h3 id="strategy-grid-title" style={{ margin: '0 0 8px' }}>Strategy overview grid</h3>
          <p style={{ color: colors.inkMuted, fontSize: 13 }}>
            Side-by-side small multiples with identical bins and axes. The grid wraps on smaller screens.
            Sample, bins and theme controls update every strategy together.
          </p>
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
            gap: spacing.md,
          }}>
            {data.samples.map((strategy, i) => {
              const stats = statistics(strategy.values);
              return (
                <article key={strategy.name} aria-labelledby={`strategy-grid-${i}`} style={{
                  minWidth: 0, border: `1px solid ${colors.hairline}`, borderRadius: radii.sm,
                  padding: spacing.sm,
                }}>
                  <h4 id={`strategy-grid-${i}`} style={{ margin: '0 0 8px' }}>{strategy.name}</h4>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: spacing.sm, fontSize: 11, marginBottom: spacing.sm }}>
                    <span>Mean: {pct(stats.mean)}</span>
                    <span>Daily vol: {pct(stats.volatility)}</span>
                    <span>Positive: {pct(stats.positive)}</span>
                  </div>
                  {chart(data.panels[i]!, 240, 0)}
                </article>
              );
            })}
          </div>
        </section>
        <section style={CARD}>
          <h3 style={{ margin: '0 0 8px' }}>Compare strategy distributions</h3>
          <p style={{ color: colors.inkMuted, fontSize: 13 }}>
            Identical bin edges, return range and percentage axis.
            Taller central bars indicate a tighter distribution, not a higher return.
          </p>
          {data.samples.map((strategy, i) => (
            <div key={strategy.name} style={{ marginTop: spacing.lg }}>
              <h4 style={{ margin: '0 0 8px' }}>{strategy.name}</h4>
              {chart(data.panels[i]!, 240)}
            </div>
          ))}
        </section>
        <details style={CARD}>
          <summary style={{ cursor: 'pointer' }}>React example</summary>
          <pre style={{ overflowX: 'auto', fontSize: 12, lineHeight: 1.6 }}>{`const panels: PanelSpec[] = [{
  id: 'daily-returns', kind: 'histogram', weight: 1,
  histogram: {
    values: dailyReturns, // decimals: 0.01 = 1%
    bins: 50,
    frequency: 'percent',
    positiveColor: '#16877a', negativeColor: '#c95c68',
    showZero: true, showMean: true, showMedian: true,
    formatX: v => \`\${(v * 100).toFixed(2)}%\`,
    xLabel: 'Daily return', yLabel: 'Days (%)',
  },
}];
<Chart panels={panels} style={{ height: 360 }} />`}</pre>
        </details>
        <details style={CARD}>
          <summary style={{ cursor: 'pointer' }}>React grid example</summary>
          <pre style={{ overflowX: 'auto', fontSize: 12, lineHeight: 1.6 }}>{`// One histogram panel per strategy; share bins, xRange and yMax.
<div style={{
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
  gap: 16,
}}>
  {strategyPanels.map(panel => (
    <div key={panel.id} style={{ minWidth: 0 }}>
      <h4>{panel.title}</h4>
      <Chart panels={[panel]} theme="tradingview-dark"
        interactive={false} showTimeAxis={false}
        style={{ width: '100%', height: 240 }} />
    </div>
  ))}
</div>`}</pre>
        </details>
        <p style={{ fontSize: 12, color: colors.inkMuted }}>
          For real data, calculate daily simple returns as equity[t] / equity[t - 1] - 1
          from consistently sampled, cash-flow-adjusted portfolio equity or adjusted closing prices.
          Do not turn missing observations into zero returns. Bar heights sum to 100%; this is frequency, not probability density.
        </p>
      </div>
    </div>
  );
}
