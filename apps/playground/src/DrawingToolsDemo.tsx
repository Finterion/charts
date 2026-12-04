import { Chart } from '@finterion/charts-react';
import type { OHLC, PanelSpec, TradeMarker } from '@finterion/charts-core';
import { Card, CardHeader } from './finterion/components';
import { colors, spacing } from './finterion/tokens';
import { useChartTheme } from './finterion/themeContext';

const closes = [
  106, 108, 105, 103, 100, 103, 107, 109, 112, 114, 118, 117, 115, 113,
  114, 115, 116, 120, 124, 122, 126, 128, 132, 130, 134, 136, 133, 137,
];
const data: OHLC[] = closes.map((close, index) => {
  const open = closes[index - 1] ?? close;
  return {
    time: Date.UTC(2025, 0, index + 1),
    open,
    high: Math.max(open, close) + 1,
    low: Math.min(open, close) - 1,
    close,
  };
});

const panels: PanelSpec[] = [{ id: 'price', kind: 'price', type: 'line', title: 'Sample price', weight: 1 }];
const markers: TradeMarker[] = [
  { index: 4, label: 'A' },
  { index: 16, label: 'B' },
  { index: 10, label: 'C' },
].map(({ index, label }) => ({ time: data[index]!.time, price: data[index]!.close, side: 'buy', shape: 'circle', label }));

export function DrawingToolsDemo() {
  const theme = useChartTheme();

  return (
    <div style={{ padding: `${spacing.lg}px ${spacing.xl}px`, background: colors.canvasSubtle }}>
      <Card>
        <CardHeader
          title="Drawing Tools"
          subtitle={<>Open <strong>Tools</strong> in the chart's left toolbar, then click the dots marked A, B and C as shown below.</>}
        />
        <ul style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
          gap: spacing.sm, paddingLeft: 20, color: colors.ink, fontSize: 13,
        }}>
          <li><strong>Trendline:</strong> A, then B, to connect the two points.</li>
          <li><strong>Info line:</strong> A, then B, to measure the move.</li>
          <li><strong>Fibonacci retracement:</strong> A, then C, to mark pullback levels.</li>
          <li><strong>Fibonacci channel:</strong> A, B, then C to set the parallel levels.</li>
        </ul>
        <Chart
          data={data}
          panels={panels}
          markers={markers}
          theme={theme}
          initialFit="all"
          titleSpace={22}
          style={{ width: '100%', height: 440 }}
        />
        <p style={{ margin: `${spacing.md}px 0 0`, color: colors.inkMuted, fontSize: 13 }}>
          Drag a trendline, info line, or channel to move it, or drag an endpoint to tilt or resize it.
          Click any drawing to recolor or delete it, or edit an info line's label.
          Drag a retracement level up or down to tilt all levels.
          Press <kbd>Escape</kbd> to cancel,
          or choose <strong>Undo last drawing</strong> before trying the next tool.
        </p>
      </Card>
    </div>
  );
}
