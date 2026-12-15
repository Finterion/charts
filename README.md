# Finterion Charts

![Finterion logo beside an illustrative candlestick chart and trade table](docs/finterion-charts-header.svg)

**Self contained interactive financial charts and sortable tables for HTML, React and Python.**

> [!IMPORTANT]
> Finterion Charts is source-available under the [Finterion Community Licence v1.0](LICENSE). It permits commercial use subject to its terms, including keeping the **Powered by Finterion** badge visible and unmodified on every chart.
>
> To hide, remove, or replace the badge, you need a separate written commercial licence from Finterion. Contact [licensing@finterion.com](mailto:licensing@finterion.com).

[Features](#features) · [Install](#installation) · [Examples](#examples) · [Contributing](#contributing) · [Packages](#packages)

## Features

- **Self contained and offline capable.** Render interactive charts and tables directly in your browser or Python notebooks without relying on external servers.
- **Pan and zoom.** Pan and zoom through Canvas candlesticks, equity curves, indicators, and multi-panel layouts.
- **Drawing tools and reference levels.** Draw trendlines, info lines, Fibonacci retracements, and Fibonacci channels in the chart. Add programmatic overlays and horizontal reference levels with the [panel API](docs/panels.md). Try **Drawing Tools** (`#drawing-tools`) in the [playground](apps/playground).
- **Decision inspection.** See decision markers in context and compare prices and indicator values across timestamps.
- **Chart controls.** Zoom a time/value region with Shift + drag, zoom the Y-axis independently, pin indicator outputs, collapse panels, enter fullscreen, or copy and download a PNG.
- **Distribution panels.** Add donut and box plots alongside time-series views.
- **Daily return distributions.** Compare sign-colored, percentage-frequency histograms with shared bins and axes, zero/mean/median references, and volatility metrics. Try **Return Distribution** (`#daily-distribution`) in the [playground](apps/playground), or open `/?demo=distribution`.
- **Returns heatmaps.** Show monthly calendars, compounded annual returns, and multi-strategy comparisons with [heatmap panels](docs/heatmap_chart.md). Try **Returns Heatmaps** (`#returns-heatmap`) in the [playground](apps/playground), or open `/?demo=returns`.
- **Sortable tables.** Click a column heading to sort, with continuous scrolling or pagination. The 100,000-row demo renders only the rows near the viewport.
- **Themes.** Charts and tables share Finterion light, dark, and phosphor-terminal [themes](docs/theme.md).
- **HTML embedding, React, and Python.** Use React, embed charts with a [JSON spec](docs/spec.md), or render interactive views offline in Python notebooks with pandas, Polars, or plain Python rows.

## Installation

**React**

```bash
npm install @finterion/charts-react
```

**Plain HTML — no installation required**

Embed a chart or table in an `<iframe>` using the hosted or self-hosted [embed app](apps/embed). To generate a self-contained chart HTML file, use [the standalone JavaScript package](packages/standalone) or [Python's HTML export](bindings/python).

**Python**

```bash
pip install "finterion-charts"
```

**Python notebooks**

```bash
pip install "finterion-charts[jupyter]"
```

## Examples

### Candlestick chart

![Dark BTC/USD candlestick chart with green and red candles and a time axis](docs/examples/candlestick-preview.png)

Paste this into a Jupyter cell to generate and explore a synthetic BTC/USD session:

```python
from math import sin
from finterion_charts import ChartSpec, Price

i = range(48)
time = [1_767_225_600_000 + n * 3_600_000 for n in i]
close = [round(67_800 + n * 32 + 240 * sin(n / 4) + 72 * sin(n * 2.4), 2) for n in i]
opens = [67_750, *close[:-1]]
high = [max(o, c) + 35 + n % 5 * 8 for n, (o, c) in enumerate(zip(opens, close))]
low = [min(o, c) - 30 - n % 7 * 6 for n, (o, c) in enumerate(zip(opens, close))]

chart = (
    ChartSpec(theme="finterion-dark")
    .with_bars(time=time, open=opens, high=high, low=low, close=close)
    .add_panel(Price(id="price", title="BTC / USD", weight=1, type="candles"))
)
chart.display_in_jupyter(height=360)
```

### Line chart with stacked panels

![BTC/USD closing-price line above an hourly returns panel, sharing one time axis](docs/examples/stacked-line-preview.png)

Run this in the next notebook cell. It reuses the same prices and stacks hourly
returns below the closing-price line. Both panels pan and zoom together.

```python
from finterion_charts import Indicator

returns = [0.0, *[100 * (now / previous - 1) for previous, now in zip(close, close[1:])]]

stacked = (
    ChartSpec(theme="finterion-dark")
    .with_bars(time=time, open=opens, high=high, low=low, close=close)
    .with_column("hourly_return", returns)
    .add_panel(Price(id="close", title="BTC / USD close", weight=3, type="line"))
    .add_panel(Indicator.panel(
        id="returns", title="Hourly return (%)", weight=1,
        values="hourly_return", kind="line", color="#a78bfa",
        ref_lines=[0], y_range=(-0.4, 0.5),
    ))
)
stacked.display_in_jupyter(height=420)
```

For a standalone line chart, omit the indicator panel and its data column.
See the [React line chart example](docs/examples/line_chart.md), the
[panel guide](docs/panels.md), or the [embedding guide](docs/embedding.md).

### Strategy decision inspector

![BTC/USD chart and hourly returns with an approved long-entry decision and its score in the side panel](docs/examples/decision-inspector-preview.png)

Run this after the stacked line example. It adds two simulated entry decisions
at the same timestamp: an approved long and a rejected short. Hover over the
decision dots to inspect them, or click a dot to pin it. Use the card buttons
in the side panel to switch between the two decisions.

```python
from copy import deepcopy

strategy = deepcopy(stacked)
bar = 29
momentum = returns[bar]
for direction, rule, matched in [
    ("long", "Hourly return >= +0.10%", momentum >= 0.10),
    ("short", "Hourly return <= -0.10%", momentum <= -0.10),
]:
    score = 2 if matched else 0
    strategy.add_decision({
        "id": f"{direction}-entry",
        "time": time[bar],
        "panelId": "returns",
        "value": momentum,
        "action": "entry",
        "direction": direction,
        "label": f"{direction.title()} entry",
        "card": {
            "title": f"{direction.title()} entry",
            "status": "approved" if matched else "rejected",
            "reason": None if matched else "ENTRY_THRESHOLD_NOT_MET",
            "score": score,
            "minimumScore": 2,
            "maximumScore": 2,
            "groups": [{
                "id": "momentum",
                "title": "Momentum",
                "score": score,
                "maximumScore": 2,
                "rules": [{
                    "id": "hourly-return", "label": rule, "matched": matched,
                    "value": momentum, "points": score, "maximumPoints": 2,
                }],
            }],
        },
    })

strategy.display_in_jupyter(height=780)
```

The inspector displays the outcomes and scores your strategy records; it does
not calculate trade eligibility. See the [decision annotation spec](docs/spec.md#decision-annotations-and-inspector).

### Sortable trade table

```python
from finterion_charts import TableSpec

fills = [
    ("BTC/USD", "Buy", 0.25, 68_420),
    ("ETH/USD", "Sell", 1.50, 3_540),
    ("BTC/USD", "Sell", 0.10, 68_860),
    ("SOL/USD", "Buy", 12, 144.80),
    ("ETH/USD", "Buy", 0.75, 3_512),
]
table = TableSpec(
    ["Symbol", "Side", "Quantity", "Price"],
    fills,
    title="Trade fills",
    theme="finterion-dark",
    branding=True,
    page_size=4,
)
table.display_in_jupyter(height=280)
```

In React, pass the same columns and rows to `<DataTable>`:

```tsx
import { DataTable } from '@finterion/charts-react';

export function TradeBlotter() {
  return (
    <DataTable
      title="Trade fills"
      theme="finterion-dark"
      columns={['Symbol', 'Side', 'Quantity', 'Price']}
      rows={[
        ['BTC/USD', 'Buy', 0.25, 68_420],
        ['ETH/USD', 'Sell', 1.50, 3_540],
        ['BTC/USD', 'Sell', 0.10, 68_860],
        ['SOL/USD', 'Buy', 12, 144.80],
        ['ETH/USD', 'Buy', 0.75, 3_512],
      ]}
      pageSize={4}
    />
  );
}
```

Omit `pageSize` or `page_size` for continuous scrolling. Click a column heading
to sort the full in-memory dataset, and click again to reverse the order.
Tables use a compact layout in
narrow containers and scroll horizontally when columns still don't fit. See the
[pandas and Polars recipes](bindings/python/README.md#interactive-tables) for DataFrame input.

### Data quality annotations

Run the playground and open `/?demo=annotations` to see the same backtest
warning in a chart and table. Hover or focus a chart marker for details, or
open a table badge. A missing metric stays a gap in the chart and a dash in
the table; the warning never changes the underlying value.

```python
warning = {
    "severity": "warning",
    "label": "Partial coverage",
    "message": "1 of 2 windows contributed; the second reported a non-finite value.",
    "code": "nonfinite_value",
}

# Annotate a time-based chart series at an exact bar timestamp.
chart.add_annotation({**warning, "panelId": "sharpe", "seriesId": "ratio", "time": timestamps[1]})

# Annotate the second input row, third input column, even when the view changes.
TableSpec(columns, rows, annotations=[{**warning, "row": 1, "column": 2}])
```

In React, pass `annotations` to `Chart` or `DataTable`; in chart JSON, use
`data.annotations`. Chart targets use `panelId`, an optional `seriesId`, and a
timestamp in the same units as the bars. Table targets use zero-based input
row and column indices, not page positions. Set `severity` to `info`, `warning`,
or `error`. Supply messages from your own data or backtest report; the renderer
does not infer coverage or recalculate metrics.

## Contributing

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm test
```

Run `pnpm --filter @finterion/charts-playground dev` to open the playground;
visit `/?demo=table` for the standalone 100,000-row demo. See the
[contribution guide](CONTRIBUTING.md) for Python tests, Changesets, and release steps.

## Packages

| Package | Use it for |
| --- | --- |
| [`@finterion/charts-react`](packages/react) · [npm](https://www.npmjs.com/package/@finterion/charts-react) | React charts, chart canvases, and data tables |
| [`@finterion/charts-core`](packages/core) · [npm](https://www.npmjs.com/package/@finterion/charts-core) | Framework-agnostic Canvas rendering and chart interactions |
| [`@finterion/charts-spec`](packages/spec) · [npm](https://www.npmjs.com/package/@finterion/charts-spec) | JSON chart specifications, validation, and embed encoding |
| [`@finterion/charts-standalone`](packages/standalone) · [npm](https://www.npmjs.com/package/@finterion/charts-standalone) | Open or save charts as self-contained HTML from Node.js or the browser |
| [`finterion-charts`](bindings/python) · [PyPI](https://pypi.org/project/finterion-charts/) | Python builders and offline notebook rendering |
| [`apps/playground`](apps/playground) and [`apps/embed`](apps/embed) | Local demos and a self-hostable iframe renderer |

## Licence

[Finterion Community Licence v1.0](LICENSE) is source-available, not OSI-approved.
Keep the **Powered by Finterion** badge visible unless your licence permits
removal. For commercial licensing, contact [licensing@finterion.com](mailto:licensing@finterion.com).
