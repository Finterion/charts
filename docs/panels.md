# Panel kinds

A chart is a vertical stack of panels. Each panel has a `kind` that decides
how it renders. There are two families:

- **Time-indexed** panels (`price`, `indicator`) share the chart's OHLC viewport
  and the bottom time axis. They draw nothing until `data.bars` is provided.
- **Self-contained** panels (`heatmap`, `hbar`, `vbar`, `histogram`, `scatter`,
  `donut`, `boxplot`) ignore
  the time axis and render purely from their own data. A chart that contains
  *only* self-contained panels hides the bottom time axis automatically.

All panels share a common header:

```ts
interface BasePanel {
  id: string;          // unique within the chart
  kind: PanelKind;     // discriminator
  weight: number;      // height = weight / sum(weights)
  title?: string;      // top-left label
  titleColor?: string; // override per-panel
}
```

---

## `price`

OHLC candles, line, or area. Overlays draw on top of the price layer.

```ts
{
  id: 'price', kind: 'price', weight: 4, title: 'AAPL',
  type: 'candles',                    // 'candles' | 'line' | 'area'
  overlays: [
    { values: bbUpper, lowerValues: bbLower, kind: 'band',
      color: 'rgba(0,229,255,0.7)', glow: 'rgba(0,229,255,0.22)' },
    { values: ema20, kind: 'line', color: '#ffd166' },
  ],
}
```

`type: 'line'` and `'area'` plot the close. Overlays accept the same shape as
indicator series (line / area / band / histogram).

## `indicator`

A standalone indicator pane below price. One required `indicator` series, plus
optional `overlays`.

```ts
{
  id: 'rsi', kind: 'indicator', weight: 1, title: 'RSI 14',
  indicator: {
    values: rsi,                       // Float32Array (or column ref in spec)
    kind: 'line',                      // 'line' | 'area' | 'band' | 'histogram'
    color: '#a3ff12',
    refLines: [30, 70],                // dashed horizontal references
    yRange: [0, 100],                  // omit for autoscale
  },
}
```

Use `kind: 'histogram'` with `colorNegative` for MACD-style oscillators.

## `heatmap`

Labeled 2D grid. Default colour scale is diverging red→white→blue, symmetric
around zero. Pass a `colorScale` (function in core; `{ neg, mid, pos }` hex
triplet in the JSON spec) to override.

```ts
{
  id: 'monthly', kind: 'heatmap', weight: 1, title: 'Monthly Returns',
  heatmap: {
    rows: ['2024', '2023', '2022'],
    cols: ['Jan','Feb',…,'Dec'],
    values: [[0.012, -0.005, …], …],   // [row][col], may contain null
    format: (v) => `${(v*100).toFixed(1)}%`,
  },
}
```

Row-label gutters are measured automatically using the rendered font. Long
strategy names may use more than 40% of the chart instead of being squeezed into
a fixed margin. Optional `rowLabelWidth` sets a minimum gutter in logical pixels
(for example `heatmap: { rows, cols, values, rowLabelWidth: 220 }` in core/React,
or a top-level panel field in JSON specs). Longer labels still expand it.
The gutter leaves at least 48 pixels for cells when the chart is at least 100
pixels wide; if labels cannot fit, widen the chart to avoid text compression.

Set `cellLabelSuffixes` to a grid matching the heatmap's rows and columns to
append text to formatted numeric values without affecting cell colors. Use
`null` for unchanged labels. Missing numeric cells remain blank.

In Python, `cell_label_suffixes` accepts the same grid with `None` in place of
`null`. Use `Heatmap(..., row_label_width=220)`, or omit the option for
automatic sizing. Rebuild the offline embed after renderer updates and regenerate
saved HTML or notebook outputs; existing exports contain their original renderer.

## `hbar`

Horizontal bars centred on `x = 0`. Positive bars use `positiveColor`, negative
use `negativeColor`. `showMean: true` draws a dashed mean line.

```ts
{
  id: 'yearly', kind: 'hbar', weight: 1, title: 'Yearly Returns',
  hbar: {
    categories: ['2020', '2021', '2022', '2023', '2024'],
    values: [0.18, 0.27, -0.19, 0.24, 0.11],
    showMean: true,
    positiveColor: '#1f5fa6',
    negativeColor: '#c44',
  },
}
```

## `vbar`

Vertical counterpart of `hbar` — categorical `x`-axis, value `y`-axis. Same
options as `hbar` (`categories`, `values`, `positiveColor`, `negativeColor`,
`showMean`, `format`, `xLabel`, `yLabel`). Mixed-sign data is drawn symmetric
around zero; all-positive data (bar counts, magnitudes) is drawn in a tight
range so it fills the plot.

```ts
{
  id: 'monthly-pnl', kind: 'vbar', weight: 1, title: 'Monthly P&L',
  vbar: {
    categories: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
    values: [0.03, -0.01, 0.05, 0.02, -0.02, 0.04, 0.01, 0.03, -0.03, 0.02, 0.05, 0.04],
    showMean: true,
    format: (v) => `${(v * 100).toFixed(1)}%`,
  },
}
```

## `histogram`

Equal-width bins of raw observations. Distinct from `indicator` `kind:
'histogram'`, which is bar-indexed. Use this for return distributions.

Try **Return Distribution** (`#daily-distribution`) in the playground, or open
`http://localhost:5173/?demo=distribution`. The demo includes a strategy selector,
30/50/70-bin controls, sample sizes of 252/756/1,260 simulated trading days, and
both a responsive side-by-side strategy grid and stacked comparisons with
identical axes. Each grid card shows the strategy's mean, daily volatility,
and positive-day percentage. The KPI strip shows
the number of observations, positive-day percentage, average daily return, and
daily sample standard deviation (not annualized volatility).

```ts
{
  id: 'dist', kind: 'histogram', weight: 1, title: 'Daily Returns',
  histogram: {
    values: dailyReturns,
    bins: 24,
    showMean: true,
    color: '#1f5fa6',
  },
}
```

For a sign-colored daily return distribution:

```ts
{
  id: 'daily-returns', kind: 'histogram', weight: 1,
  histogram: {
    values: dailyReturns, // decimal simple returns: 0.01 = 1%
    bins: 50,
    frequency: 'percent',
    positiveColor: '#16877a',
    negativeColor: '#c95c68',
    showZero: true,
    showMean: true,
    showMedian: true,
    formatX: v => `${(v * 100).toFixed(2)}%`,
    xLabel: 'Daily return',
    yLabel: 'Days (%)',
  },
}
```

By default, the histogram still uses counts and a single `color`. Optional sign
colors use each bin's midpoint; use an even number of bins and a symmetric range
to put zero on a bin boundary. `frequency: 'percent'` divides bin counts by the
number of finite observations; bar heights sum to 100%, rather than representing
probability density. Non-finite observations are excluded, not counted as zero.

For comparable charts, pass identical `bins`, `xRange: [min, max]`, and `yMax`
values. `xRange` expands if necessary to retain observed outliers; `yMax` is a
minimum upper bound and also expands if the data requires it. Choose both from
all the strategies together. The exported `binHistogram(values, bins, xRange)`
helper returns `counts`, finite `observations`, and the actual `range`, using the
same binning as the renderer.

For a small-multiples grid, render each strategy's panel in its own `Chart`:

```tsx
<div style={{
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
  gap: 16,
}}>
  {strategyPanels.map(panel => (
    <div key={panel.id} style={{ minWidth: 0 }}>
      <h4>{panel.title}</h4>
      <Chart panels={[panel]} style={{ width: '100%', height: 240 }} />
    </div>
  ))}
</div>
```

Keep the bin edges, frequency normalization, x-range, and y-axis maximum shared
across the grid, rather than autoscaling each strategy independently. Open
`/?demo=distribution#strategy-distribution-grid` to jump to the live example.

These options are available through the direct React/core API and JSON specs.
The existing Python `Histogram` builder remains unchanged.

## `scatter`

Free 2D scatter with optional `y = x` reference line. Used for QQ plots,
factor exposures, and anything else two-dimensional.

```ts
{
  id: 'qq', kind: 'scatter', weight: 1, title: 'QQ vs Normal',
  scatter: {
    points: qqPoints,                  // [{ x, y }, …]
    identityLine: true,
    pointColor: '#1f5fa6',
    pointRadius: 2.5,
  },
}
```

---

## `donut`

Categorical non-negative totals, such as trade counts per asset. Empty or
all-zero data renders a neutral ring and a zero total.

```ts
{
  id: 'assets', kind: 'donut', weight: 1, title: 'Trades by asset',
  donut: {
    categories: ['BTC', 'ETH'],
    values: [80, 30],
    colors: ['#f7931a', '#627eea'],
    innerRadius: 0.55,
    centerLabel: 'TRADES',
    showTotal: true,
  },
}
```

`innerRadius` must be strictly between 0 and 1. `colors`, when supplied,
must contain one non-empty color per category. `format` is a callback in
core or a format directive in JSON specs. JSON specs place the fields directly
on the panel, without the nested `donut` object.

## `boxplot`

One numeric distribution per category, with min/max whiskers and observed-order
quartiles. After sorting `n` observations, Q1, median and Q3 select indices
`floor(n * 0.25)`, `floor(n * 0.5)` and `floor(n * 0.75)`; they do not
interpolate or use Tukey outlier fences. Input arrays are not mutated.

```ts
{
  id: 'returns', kind: 'boxplot', weight: 1, title: 'Window returns',
  boxplot: {
    categories: ['Vector', 'Event'],
    values: [[0.10, -0.04, 0.08], [0.09, -0.03, 0.07]],
    colors: ['#22d3ee', '#a78bfa'],
    showPoints: true,
    format: (v) => `${(v * 100).toFixed(1)}%`,
  },
}
```

Empty categories remain labelled; singleton and constant distributions render
without division by zero. `showPoints` defaults to false; enabled points use
deterministic jitter so redraws do not move them. Values must be finite, and
both `values` and optional `colors` must match the category count. In JSON,
put these fields directly on the panel and use a directive such as `pct1`
instead of a formatter callback.

## Mixing kinds

A chart can mix time-indexed and self-contained panels freely. The engine
detects whether any time-indexed panel is present and shows / hides the shared
time axis accordingly.

A typical *tearsheet* layout:

```
┌─────────────────────────┐
│ price       (price)     │
├─────────────────────────┤
│ rolling vol (indicator) │
├─────────────────────────┤
│ heatmap     (heatmap)   │
├─────────────────────────┤
│ yearly      (hbar)      │
├─────────────────────────┤
│ dist        (histogram) │
├─────────────────────────┤
│ qq          (scatter)   │
└─────────────────────────┘
```

See [`apps/playground/src/PortfolioOverview.tsx`](../apps/playground/src/PortfolioOverview.tsx)
for a complete worked example.
