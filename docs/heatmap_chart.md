# Heatmap Chart

Heatmaps display a two-dimensional matrix as colored cells. They are useful for
monthly returns, correlation matrices, risk tables, and other data where both
axes are categorical.

A heatmap is self-contained, so it does not need OHLC data. Define:

- `rows`: labels shown on the y-axis, from top to bottom.
- `cols`: labels shown on the x-axis, from left to right.
- `values`: one array per row and one value per column.
- `null`/`None`: an empty cell.

The examples below render monthly returns. Values are decimal returns, so
`0.034` means `3.4%`.

Charts containing only heatmap panels use a compact horizontal control row
instead of the full side toolbar. It provides fullscreen, **Capture chart**
(copy image or download PNG), and **Zoom in / Zoom out**. Zoom enlarges cells
and labels in 25% steps from 100% to 300%; scroll to see the rest of the grid.
Image capture saves the currently visible chart viewport, without the controls.
Charts combining heatmaps with other panel kinds retain the full toolbar.

## React

Pass a `kind: 'heatmap'` panel to `Chart`. The panel's `format` and
`colorScale` options are functions in the direct React API.

```tsx
import { Chart } from '@finterion/charts-react';
import type { PanelSpec } from '@finterion/charts-core';

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];

const panels: PanelSpec[] = [
  {
    id: 'monthly-returns',
    kind: 'heatmap',
    title: 'Monthly returns',
    weight: 1,
    heatmap: {
      rows: ['2025', '2024', '2023'],
      cols: months,
      values: [
        [0.021, -0.014, 0.032, 0.008, null, null],
        [0.046, 0.011, -0.027, 0.019, 0.025, -0.006],
        [-0.018, 0.029, 0.014, -0.009, 0.037, 0.022],
      ],
      format: (value) => `${(value * 100).toFixed(1)}%`,
      range: 0.05,
      xLabel: 'Month',
      yLabel: 'Year',
    },
  },
];

export function MonthlyReturnsHeatmap() {
  return (
    <Chart
      panels={panels}
      theme="finterion-dark"
      style={{ width: '100%', height: 320 }}
    />
  );
}
```

`range` sets the symmetric color domain. In this example, `-0.05` and `0.05`
receive the strongest endpoint colors. Omit it to derive the range from the
largest absolute value in the matrix.

To customize the colors, provide a function that receives a normalized value
where `-1` is the negative endpoint, `0` is the midpoint, and `1` is the
positive endpoint:

```tsx
heatmap: {
  rows,
  cols,
  values,
  colorScale: (value) => {
    const intensity = Math.min(1, Math.abs(value));
    const channel = Math.round(255 * intensity);
    return value < 0
      ? `rgb(${channel}, 0, 0)`
      : `rgb(0, ${channel}, 0)`;
  },
}
```

## Monthly and Yearly Strategy Comparisons

Run the playground and open `http://localhost:5173/?demo=returns` for a
standalone demo, or select **Returns Heatmaps** in the full playground.
The demo includes:

- A year-by-month calendar with a compounded **Year** column and strategy selector.
- Multiple strategies as rows, with months as columns and a year selector.
- Multiple strategies as rows, with years as columns.
- A shared red/neutral/green color domain across all views and an expandable
  table of exact formatted values.

All returns in the demo are synthetic. Missing months remain `null`, including
months before a strategy's inception. An annual return is only displayed when
all twelve months are available; an incomplete year is not silently treated as
a full year or a zero return.

For your own data, reuse the existing heatmap panel. This React example compares
two strategies over a year and appends the annual compound return:

```tsx
import { Chart } from '@finterion/charts-react';
import type { PanelSpec } from '@finterion/charts-core';

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const strategies = [
  { name: 'Trend following', returns: [0.02, -0.01, 0.03, 0.01, 0, 0.02,
                                     -0.02, 0.01, 0.04, -0.01, 0.02, 0.01] },
  { name: 'Mean reversion', returns: [-0.01, 0.02, 0.01, 0.02, -0.01, 0.01,
                                    0.03, 0, -0.01, 0.02, 0.01, 0.02] },
];

function annualReturn(values: (number | null)[]): number | null {
  if (values.length !== 12) return null;
  let growth = 1;
  for (const value of values) {
    if (value === null) return null;
    growth *= 1 + value;
  }
  return growth - 1;
}

const panels: PanelSpec[] = [{
  id: 'strategy-returns',
  kind: 'heatmap',
  weight: 1,
  heatmap: {
    rows: strategies.map(s => s.name),
    cols: [...months, 'Year'],
    values: strategies.map(s => [...s.returns, annualReturn(s.returns)]),
    format: value => `${(value * 100).toFixed(1)}%`,
    range: 0.35,
  },
}];

export function StrategyReturns() {
  return (
    <div style={{ overflowX: 'auto' }}>
      <Chart panels={panels} theme="finterion-light" showTimeAxis={false}
        style={{ minWidth: 960, height: 240 }} />
    </div>
  );
}
```

For a yearly comparison, set `cols` to year labels such as `['2024', '2025']`
and make each strategy's values array contain its compounded returns for those
years. Annual returns are `product(1 + monthlyReturn) - 1`, **not** the sum of
monthly returns. For example, +10% followed by -10% is -1%, not 0%.
Use the same explicit `range` for all comparable panels; colors beyond either
endpoint saturate. Percent text retains the actual value.

## Python

Use `Heatmap` with `ChartSpec`. Python specs are JSON-serializable, so
formatting uses a named directive and custom colors use a three-color tuple.

```python
from finterion_charts import ChartSpec, Heatmap

months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"]

spec = (
    ChartSpec(theme="finterion-dark")
    .add_panel(
        Heatmap(
            id="monthly-returns",
            title="Monthly returns",
            weight=1,
            rows=["2025", "2024", "2023"],
            cols=months,
            values=[
                [0.021, -0.014, 0.032, 0.008, None, None],
                [0.046, 0.011, -0.027, 0.019, 0.025, -0.006],
                [-0.018, 0.029, 0.014, -0.009, 0.037, 0.022],
            ],
            format="pct1",
            range=0.05,
            color_scale=("#b42318", "#f7f7f2", "#067647"),
            x_label="Month",
            y_label="Year",
        )
    )
)

# Jupyter or a VS Code notebook:
spec.display()

# A regular Python script can open the chart in the default browser:
# spec.show()
```

The available format directives are `pct0`, `pct1`, `pct2`, `fixed0`,
`fixed1`, `fixed2`, `short-num`, and `iso-date`. For example, `pct1` renders
`0.034` as `3.4%`. The three `color_scale` entries are the negative endpoint,
midpoint, and positive endpoint.

## Building the Matrix

When source data arrives as records, convert it to the rectangular matrix
expected by the panel. This Python example places records into year rows and
month columns:

```python
records = [
    {"year": 2024, "month": 1, "return": 0.046},
    {"year": 2024, "month": 2, "return": 0.011},
    {"year": 2023, "month": 1, "return": -0.018},
]

years = sorted({record["year"] for record in records}, reverse=True)
year_index = {year: index for index, year in enumerate(years)}
values = [[None] * 12 for _ in years]

for record in records:
    row = year_index[record["year"]]
    column = record["month"] - 1
    values[row][column] = record["return"]
```

Use the same approach in React: establish the ordered row and column labels,
initialize a rectangular array with `null`, then place each record at its row
and column index.

## Data Requirements

- `values.length` should equal `rows.length`.
- Each nested values array should have one entry for every column.
- Use finite numbers for rendered cells and `null`/`None` for missing cells.
- Choose a fixed `range` when multiple heatmaps must use comparable colors.
- Give the chart an explicit height; the canvas fills its container.
