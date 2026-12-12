import { ChartFromSpec, DataTable, type ChartFromSpecProps, type TableRow, type TableValueAnnotation, type ValueAnnotation } from '@finterion/charts-react';

const dates = Array.from({ length: 7 }, (_, index) => Date.UTC(2026, 0, index + 1));
const values = [1.72, 1.50, 1.64, null, 1.79, 1.91, 1.82];
const partial: ValueAnnotation = {
  severity: 'warning',
  label: 'Partial coverage',
  message: '1 of 2 windows contributed. The second window reported a non-finite Sharpe ratio.',
  code: 'nonfinite_value',
};
const unavailable: ValueAnnotation = {
  severity: 'warning',
  label: 'Unavailable',
  message: 'Neither window reported a usable Sharpe ratio. No value was plotted.',
  code: 'nonfinite_value',
};
const spec = {
  version: 1,
  display: { theme: 'finterion-dark', showLegend: false },
  data: {
    bars: { time: dates, open: values.map(() => 1), high: values.map(() => 1), low: values.map(() => 1), close: values.map(() => 1) },
    annotations: [
      { ...partial, panelId: 'sharpe', seriesId: 'ratio', time: dates[1]! },
      { ...unavailable, panelId: 'sharpe', seriesId: 'ratio', time: dates[3]! },
    ],
  },
  panels: [{
    id: 'sharpe', title: 'Sharpe ratio over time', weight: 1, kind: 'indicator',
    indicator: { id: 'ratio', kind: 'line', values, color: '#67aaff', yRange: [1.3, 2.1] },
  }],
} satisfies ChartFromSpecProps['spec'];
const rows: TableRow[] = [
  ['Baseline', 'Jan 1', values[0]!, '2 of 2'],
  ['Momentum', 'Jan 2', values[1]!, '1 of 2'],
  ['Mean reversion', 'Jan 4', null, '0 of 2'],
];
const annotations: TableValueAnnotation[] = [
  { ...partial, row: 1, column: 2 },
  { ...unavailable, row: 2, column: 2 },
];

export function AnnotationsDemo() {
  return (
    <main style={{ background: '#0b1220', color: '#e2e8f0', minHeight: '100vh', padding: '22px clamp(14px, 4vw, 48px)', font: '14px system-ui, sans-serif' }}>
      <div style={{ maxWidth: 1000, margin: '0 auto' }}>
        <p style={{ color: '#93c5fd', fontSize: 11, letterSpacing: 2, fontWeight: 700, margin: '0 0 6px' }}>FINTERION CHARTS / BACKTEST COVERAGE</p>
        <h1 style={{ margin: 0, fontSize: 28 }}>Data quality annotations</h1>
        <p style={{ margin: '6px 0 16px', color: '#b6c4d7' }}>Hover a chart warning or open a table badge to see what the strategy reported.</p>
        <div style={{ height: 245, marginBottom: 14, borderRadius: 12, border: '1px solid #2a2e39', overflow: 'hidden' }}>
          <ChartFromSpec spec={spec} />
        </div>
        <DataTable title="Backtest summary" theme="finterion-dark" height={360} pageSize={2}
          columns={['Strategy', 'As of (UTC)', 'Sharpe ratio', 'Window coverage']} rows={rows} annotations={annotations} />
      </div>
    </main>
  );
}
