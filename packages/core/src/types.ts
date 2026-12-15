export interface OHLC {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

// Type-only import to avoid a runtime cycle with ./themes (which imports
// `ThemeTokens` from this file).
import type { ThemeName } from './themes';

export interface OHLCBuffer {
  length: number;
  time: Float64Array;
  open: Float32Array;
  high: Float32Array;
  low: Float32Array;
  close: Float32Array;
  volume: Float32Array;
}

export type SeriesType = 'candles' | 'line' | 'area';

export interface ThemeTokens {
  bg: string;
  surface: string;
  border: string;
  text: string;
  textDim: string;
  grid: string;
  up: string;
  upGlow: string;
  down: string;
  downGlow: string;
  accent: string;
  accentGlow: string;
  magenta: string;
  lime: string;
}

export interface Viewport {
  startIdx: number;
  endIdx: number;
}

export interface TradeMarker {
  time: number;
  side: 'buy' | 'sell';
  /** Vertical coordinate: price on price panels, indicator value on indicator panels. */
  price: number;
  label?: string;
  /** Target panel. Omitted markers retain the legacy price-panel behavior. */
  panelId?: string;
  shape?: 'arrow' | 'circle' | 'plus' | 'minus';
}

export type IndicatorKind = 'line' | 'histogram' | 'area' | 'band' | 'background';

/**
 * Stroke style for line-based indicator kinds (`line`, `area`, `band`).
 * Has no effect on `histogram`. Default: `'solid'`.
 */
export type LineStyle = 'solid' | 'dashed' | 'dotted';

export interface IndicatorSeries {
  values: Float32Array;
  /** Line sampling mask: 0 skips an unobserved timestamp; 1 preserves its value or genuine NaN gap. */
  sampleMask?: Float32Array;
  kind: IndicatorKind;
  color: string;
  glow?: string;
  /**
   * Stroke style for line-based kinds (`line`, `area`, `band`). Default `'solid'`.
   * Ignored for `histogram`.
   */
  lineStyle?: LineStyle;
  /**
   * For `kind: 'histogram'` only — the color used for negative bars.
   * If omitted, `color` is used for all bars.
   */
  colorNegative?: string;
  /**
   * For `kind: 'band'` only — the lower bound of the band. `values` is treated
   * as the upper bound. The renderer fills the polygon between the two with a
   * vertical gradient and strokes both edges with `color`.
   */
  lowerValues?: Float32Array;
  /** Reference lines drawn on the panel (e.g. RSI 30/70). */
  refLines?: number[];
  /** Optional colors in the same order as refLines. */
  refLineColors?: string[];
  /** Fixed y-range; if omitted, autoscale to data. */
  yRange?: [number, number];
  /**
   * Stable identifier — surfaced in the inline-legend toggle callback so
   * external state stores can persist visibility. Falls back to `label`,
   * then to a positional id if neither is set.
   */
  id?: string;
  /**
   * Display name used by the inline legend. When at least one series in a
   * panel has a `label`, an inline legend with eye-toggle buttons is rendered
   * automatically (unless explicitly suppressed via `ChartOptions.showLegend`).
   */
  label?: string;
  /**
   * Optional secondary metric shown alongside the label in the legend (e.g.
   * `"+35.2%"` or `"σ 0.21"`). Rendered in tabular monospace, right-aligned
   * in external (`right` / `bottom`) legend positions, and trailing the label
   * in overlay mode. Useful when you have many series and want stats to line
   * up in columns.
   */
  metric?: string;
  /**
   * Explicit opt-in/out for the legend toggle UI.
   * - `true`: always show this series in the legend with an eye toggle, even
   *   without a `label` (a fallback label is derived from `id`).
   * - `false`: never include this series in the legend, even if it has a
   *   `label`.
   * - `undefined` (default): infer from `label` — present means toggleable,
   *   absent means not. Mirrors the existing `'auto'` legend behavior.
   */
  toggleable?: boolean;
  /** Exclude reference/threshold lines from cursor header values when false. */
  showHoverValue?: boolean;
  /**
   * If true, the series is skipped during rendering. The legend toggle mutates
   * this flag in place and triggers a redraw.
   */
  hidden?: boolean;
}

/** Time-indexed panels share the OHLC viewport; non-time panels are self-contained. */
export type PanelKind =
  | 'price'
  | 'indicator'
  | 'heatmap'
  | 'hbar'
  | 'vbar'
  | 'histogram'
  | 'scatter'
  | 'donut'
  | 'boxplot';

/** Non-negative categorical totals, rendered as a ring with a legend. */
export interface DonutData {
  categories: string[];
  values: number[];
  colors?: string[];
  /** Inner radius as a fraction of the outer radius, strictly between 0 and 1. Default: 0.55. */
  innerRadius?: number;
  /** Default: 'TRADES'. */
  centerLabel?: string;
  /** Default: true. */
  showTotal?: boolean;
  format?: (v: number) => string;
}

/** Categorical distributions with observed-order quantiles and min/max whiskers. */
export interface BoxplotData {
  categories: string[];
  values: number[][];
  colors?: string[];
  /** Display observations with deterministic jitter. Default: false. */
  showPoints?: boolean;
  format?: (v: number) => string;
}

/** 2D grid of values (rows × cols), drawn as colored cells with optional cell labels. */
export interface HeatmapData {
  rows: string[];
  cols: string[];
  /** Minimum row-label gutter in logical pixels; grows to fit measured labels. */
  rowLabelWidth?: number;
  /** [rowIndex][colIndex]; missing entries (`null`) render blank. */
  values: (number | null)[][];
  /** Optional suffixes aligned with values; null leaves a label unchanged. */
  cellLabelSuffixes?: (string | null)[][];
  /** Per-cell label formatter. Default: `(v) => v.toFixed(1)`. */
  format?: (v: number) => string;
  /** Symmetric color range. Default: `max(|v|)` of the data. */
  range?: number;
  /** Custom color scale; `t` is in `[-1, 1]`. Default: red→white→blue. */
  colorScale?: (t: number) => string;
  xLabel?: string;
  yLabel?: string;
}

/** Horizontal bar chart with categorical y-axis and value x-axis. */
export interface HBarData {
  /** y-axis labels, top to bottom. */
  categories: string[];
  /** Numeric value for each category (same length as `categories`). */
  values: number[];
  /** Color for positive bars. Default: theme.up. */
  positiveColor?: string;
  /** Color for negative bars. Default: theme.down. */
  negativeColor?: string;
  /** Draw a dashed mean line. Default: false. */
  showMean?: boolean;
  /** Value label formatter. Default: `(v) => v.toFixed(1)`. */
  format?: (v: number) => string;
  xLabel?: string;
  yLabel?: string;
}

/**
 * Vertical bar chart with categorical x-axis and value y-axis. Mirrors
 * `HBarData` rotated 90°.
 *
 * The y-range is symmetric around zero when the data has mixed signs
 * (matching `hbar`'s look for signed returns) and tight around min/max
 * otherwise, so all-positive datasets (counts, magnitudes) fill the plot.
 */
export interface VBarData {
  /** x-axis labels, left to right. */
  categories: string[];
  /** Numeric value for each category (same length as `categories`). */
  values: number[];
  /** Color for positive bars. Default: theme.up. */
  positiveColor?: string;
  /** Color for negative bars. Default: theme.down. */
  negativeColor?: string;
  /** Draw a dashed mean line (horizontal). Default: false. */
  showMean?: boolean;
  /** Value label formatter. Default: `(v) => v.toFixed(1)`. */
  format?: (v: number) => string;
  xLabel?: string;
  yLabel?: string;
}

/** Value-x histogram (distinct from indicator-kind 'histogram', which is bar-indexed). */
export interface HistogramData {
  /** Raw observations to be binned. */
  values: number[];
  /** Number of equal-width bins. Default: 20. */
  bins?: number;
  /** Bar fill color. Default: theme.accent. */
  color?: string;
  /** Optional sign colors, determined by each bin's midpoint. */
  positiveColor?: string;
  negativeColor?: string;
  /** Display counts or percentage of finite observations. Default: 'count'. */
  frequency?: 'count' | 'percent';
  /** Shared x domain; expanded when necessary to retain observed outliers. */
  xRange?: [number, number];
  /** Minimum upper limit of the frequency axis, in count or percent units. */
  yMax?: number;
  showZero?: boolean;
  showMedian?: boolean;
  /** Draw a dashed mean line. Default: false. */
  showMean?: boolean;
  /** x-tick label formatter. */
  formatX?: (v: number) => string;
  xLabel?: string;
  yLabel?: string;
}

/** Free 2D scatter plot. */
export interface ScatterData {
  points: { x: number; y: number }[];
  pointColor?: string;
  pointRadius?: number;
  /** Draw the y = x reference line. Default: false. */
  identityLine?: boolean;
  /** Force x-axis range. */
  xRange?: [number, number];
  /** Force y-axis range. */
  yRange?: [number, number];
  formatX?: (v: number) => string;
  formatY?: (v: number) => string;
  xLabel?: string;
  yLabel?: string;
}

export interface IndicatorOutput {
  id: string;
  label: string;
  /** Raw outputs aligned to the chart's OHLC timestamps; NaN means unavailable. */
  values: Float32Array | Float64Array;
}

export interface PanelSpec {
  /** Stable id used for crosshair sync and updates. */
  id: string;
  /** Render kind. */
  kind: PanelKind;
  /** Height as a flex weight. Total weights normalise to 1. */
  weight: number;
  /** Optional title shown top-left of the panel. */
  title?: string;
  /** Override pane collapse eligibility. By default only non-first panels collapse. */
  collapsible?: boolean;
  /** For 'price' panels. */
  type?: SeriesType;
  /** For 'indicator' panels. */
  indicator?: IndicatorSeries;
  /** Optional secondary lines (e.g. EMA overlays on price). */
  overlays?: IndicatorSeries[];
  /** Optional raw outputs for click-to-pin inspection, independent of plotted/hidden series. */
  outputs?: IndicatorOutput[];
  /** Source candle opening/closing times (milliseconds), aligned to the output readout's chart timestamps. */
  outputSourceTime?: Float64Array;
  outputAvailableAt?: Float64Array;
  /** Override the title color for this panel. Falls back to `ChartOptions.titleColor`, then theme. */
  titleColor?: string;
  /** For 'heatmap' panels. */
  heatmap?: HeatmapData;
  /** For 'hbar' panels. */
  hbar?: HBarData;
  /** For 'vbar' panels. */
  vbar?: VBarData;
  /** For 'histogram' panels. */
  histogram?: HistogramData;
  /** For 'scatter' panels. */
  scatter?: ScatterData;
  donut?: DonutData;
  boxplot?: BoxplotData;
}

export interface DecisionRule {
  id: string;
  label: string;
  matched?: boolean | null;
  value?: string | number | boolean | null;
  description?: string;
  points?: number;
  /** Available points for this rule in this group, before group aggregation. */
  maximumPoints?: number;
  weight?: number;
  required?: boolean;
  timeframe?: string;
}

export interface DecisionGroup {
  id: string;
  title: string;
  matched?: boolean | null;
  score?: number;
  maximumScore?: number;
  minimumScore?: number;
  minimumMatches?: number;
  aggregation?: 'sum' | 'max';
  rules: DecisionRule[];
}

/** JSON-only evaluation, anchored to a time-panel value. Scores use raw units. */
/** Caller-supplied context for a value; never affects its numeric interpretation. */
export interface ValueAnnotation {
  severity: 'info' | 'warning' | 'error';
  label: string;
  message: string;
  code?: string;
}

export interface ChartValueAnnotation extends ValueAnnotation {
  panelId: string;
  /** Omit to use an indicator panel's primary series or a price panel's close. */
  seriesId?: string;
  /** Match a bar timestamp exactly, using the same units as the input bars. */
  time: number;
}

export interface DecisionAnnotation {
  id: string;
  /** Short card selector label, e.g. "Long entry". */
  label?: string;
  time: number;
  panelId: string;
  value: number;
  action: 'entry' | 'exit' | 'none';
  signalType?: 'scale_in' | 'scale_out' | 'stop_loss' | 'take_profit';
  eventType?: 'trigger' | 'fill';
  direction?: 'long' | 'short';
  card: {
    title: string;
    status: string;
    reason?: string | null;
    /** Readable explanation derived from recorded blocking evidence; reason retains the raw code. */
    reasonDescription?: string;
    strength?: number;
    position?: string;
    qualification?: string;
    summary?: string;
    score?: number;
    minimumScore?: number;
    maximumScore?: number;
    groups: DecisionGroup[];
  };
}

export interface ChartOptions {
  theme?: ThemeTokens | ThemeName;
  panels?: PanelSpec[];
  markers?: TradeMarker[];
  decisions?: DecisionAnnotation[];
  annotations?: readonly ChartValueAnnotation[];
  /** Initial viewport. Defaults to the last ~200 bars (see `initialFit`). */
  viewport?: Viewport;
  /**
   * How to choose the initial viewport when `viewport` is not provided.
   * - `'recent'` (default): show the last ~200 bars (good for live feeds).
   * - `'all'`: fit every bar in the buffer — useful for backtest equity
   *   curves and other static datasets.
   */
  initialFit?: 'recent' | 'all';
  /**
   * Initial zoom level as a percentage of the total buffer visible.
   *
   * Accepts either a single number (applied to both axes) or an object
   * `{ x?, y? }` to zoom the two axes independently. Any missing axis
   * defaults to `100` (fit-to-data).
   *
   * - `100` fits the axis snugly to the data (same as `initialFit: 'all'`
   *   on the x-axis).
   * - Values `< 100` zoom IN. On the x-axis this shows a smaller slice of
   *   the buffer (e.g. `25` = most recent quarter). On the y-axis it
   *   compresses the visible range (clips the extremes).
   * - Values `> 100` zoom OUT past the data extent, adding empty padding.
   *   On the x-axis, extra bars of empty canvas are drawn on either side.
   *   On the y-axis, the range is expanded around the midpoint. e.g.
   *   `120` adds ~10% breathing room per edge.
   *
   * When omitted, the engine falls back to `initialFit` (~200 bars by
   * default). When set, `initialZoom` overrides `initialFit`.
   *
   * @example
   * initialZoom: 120                    // 10% padding on both axes
   * initialZoom: { x: 50, y: 100 }      // zoom in on x, fit y
   * initialZoom: { x: 100, y: 200 }     // fit x, 50% padding on y
   */
  initialZoom?: number | { x?: number; y?: number };
  /** Pixel gap between stacked panels. Default 0. */
  panelGap?: number;
  /** Minimum height of the scrollable chart stack in pixels; the decision inspector keeps the container height. */
  chartMinHeight?: number;
  /** Default title color for all panels. Per-panel `titleColor` overrides this. */
  titleColor?: string;
  /** Padding (in px) of the panel title from the top-left corner. Default `{ top: 8, left: 8 }`. */
  titlePadding?: { top?: number; left?: number };
  /** Title font size in px. Default 11. */
  titleFontSize?: number;
  /** Pixels reserved at the top of every panel for the title (data is not drawn there). Default 0. */
  titleSpace?: number;
  /** Show the bottom time axis. Default true. */
  showTimeAxis?: boolean;
  /**
   * Background grid style.
   * - `'horizontal'` (default): only horizontal price-axis lines
   * - `'full'`: horizontal price lines + vertical time-axis lines
   * - `'none'`: no grid lines (price labels still drawn)
   */
  gridStyle?: 'none' | 'horizontal' | 'full';
  /** Override the chart container background (any CSS color). Defaults to `theme.bg`. */
  background?: string;
  /** Override the grid + axis line color (any CSS color). Defaults to `theme.grid`. */
  gridColor?: string;
  /**
   * Show an inline legend with eye-toggle buttons for any indicator series
   * that has a `label`. Default: `'auto'` — show only when at least one
   * series in a panel has a label. Set to `false` to suppress entirely, or
   * `true` to always render even unlabeled series.
   */
  showLegend?: boolean | 'auto';
  /**
   * Where the legend lives relative to the chart canvas.
   * - `'overlay'` (default): legend floats on top of the plot in the top-right
   *   corner of each panel. Great for ≤ 4 series; can crowd the plot for many.
   * - `'right'`: legend renders in a vertical sidebar to the right of the
   *   chart. Best for many series — never overlaps data.
   * - `'bottom'`: legend renders as a compact multi-column grid below the
   *   chart (above the time axis). Best when vertical room is plentiful.
   */
  legendPosition?: 'overlay' | 'right' | 'bottom';
  /**
   * Width (in px) of the external legend when `legendPosition === 'right'`.
   * Default `200`.
   */
  legendWidth?: number;
  /**
   * Max height (in px) of the external legend when `legendPosition === 'bottom'`.
   * Content scrolls vertically when it exceeds this. Default `120`.
   */
  legendMaxHeight?: number;
  /**
   * Fired when a user toggles a series via the inline legend. Receives the
   * panel id, the series id (falls back to `label`/positional id), and the
   * new `hidden` value. Use this to persist toggle state across re-renders.
   */
  onSeriesVisibilityChange?: (panelId: string, seriesId: string, hidden: boolean) => void;
  /**
   * Fired when a user collapses or expands an entire pane via the title
   * toggle. Non-first panels are collapsible by default; `PanelSpec.collapsible`
   * can override this for any panel.
   */
  onPaneCollapseChange?: (panelId: string, collapsed: boolean) => void;
  /**
   * Enable or disable mouse/touch pan and zoom interactions. Default `true`.
   * Set to `false` for static charts (e.g. a train/test preview where zooming
   * would obscure segment boundaries).
   */
  interactive?: boolean;
  /**
   * Custom time-axis label formatter.
   *
   * Two forms are accepted:
   *
   * **Callback** — receives a ms-epoch timestamp and must return the label
   * string. Called once per visible tick and must be fast (no async).
   *
   * ```ts
   * timeFormat: (t) => new Date(t).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
   * ```
   *
   * **Format string** — a subset of the common token syntax:
   * | Token | Output example |
   * |-------|---------------|
   * | `YYYY` | 2023 |
   * | `YY`   | 23 |
   * | `MM`   | 03 |
   * | `MMM`  | Mar |
   * | `DD`   | 05 |
   * | `HH`   | 14 |
   * | `mm`   | 07 |
   *
   * ```ts
   * timeFormat: 'MMM YYYY'   // → "Mar 2023"
   * timeFormat: 'DD/MM/YYYY' // → "05/03/2023"
   * ```
   *
   * When omitted the built-in auto-ranging formatter is used (adapts from
   * `HH:mm` up to `YYYY-MM` depending on the visible span).
   */
  timeFormat?: string | ((t: number) => string);
  /**
   * "Powered by Finterion" attribution badge.
   *
   * - `true` / `undefined` (default): shows the standard text badge in the
   *   bottom-left corner, linking to https://finterion.com.
   * - `false`: hides the badge. Hiding it requires either (a) a commercial
   *   agreement with Finterion or (b) that you do not market your fork as
   *   "Finterion Charts" — see the LICENSE for the trademark policy.
   * - `BrandingOptions`: customize the badge contents. Pass `{ svg }` to
   *   replace the wordmark with your own inline SVG (must include the
   *   "Finterion" name — removing it falls under the trademark clause).
   */
  branding?: boolean | BrandingOptions;
}

/**
 * Customise the "Powered by Finterion" badge. All fields are optional; missing
 * fields fall back to defaults.
 */
export interface BrandingOptions {
  /** Override the leading text. Default: `"Powered by"`. */
  text?: string;
  /** Inline SVG markup for the wordmark/logo (no `<svg>` outer wrapper required — we'll wrap if missing). Default: text label `"Finterion"`. */
  svg?: string;
  /** Override the destination URL. Default: `https://finterion.com`. Set to `null` to make the badge non-clickable. */
  href?: string | null;
  /** Where on the chart the badge sits. Default: `'bottom-left'`. */
  position?: 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right';
  /** Badge opacity. Default: `0.55`. Hover bumps to `1`. */
  opacity?: number;
  /** Override badge text/foreground color. Defaults to `theme.textDim`. */
  color?: string;
}
