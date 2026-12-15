import type { HistogramData, ThemeTokens } from '../types';
import { axisColors, fmtAxisNum } from './colors';
import { binHistogram } from '../data/histogram';

const FONT = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
const Y_TICKS = 5;

export function renderValueHistogram(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  data: HistogramData,
  theme: ThemeTokens,
) {
  if (data.frequency !== undefined && data.frequency !== 'count' && data.frequency !== 'percent') {
    throw new RangeError('Histogram frequency must be count or percent');
  }
  const { line, text, accent } = axisColors(theme);
  const padL = 50;
  const padR = 12;
  const padT = 6;
  const padB = data.xLabel ? 32 : 22;
  const innerW = Math.max(1, width - padL - padR);
  const innerH = Math.max(1, height - padT - padB);
  const { counts, observations, range: [lo, hi] } = binHistogram(data.values, data.bins, data.xRange);
  const n = observations.length;
  if (data.yMax !== undefined && (!Number.isFinite(data.yMax) || data.yMax <= 0)) {
    throw new RangeError('Histogram yMax must be a positive finite number');
  }
  if (n === 0) return;
  const bins = counts.length;
  const step = (hi - lo) / bins;
  const frequencies = data.frequency === 'percent' ? counts.map(count => count / n * 100) : counts;
  const cMax = Math.max(1, data.yMax ?? 0, ...frequencies);
  const mean = observations.reduce((sum, value) => sum + value, 0) / n;
  const fmtX = data.formatX ?? fmtAxisNum;

  const x = (v: number) => padL + ((v - lo) / (hi - lo)) * innerW;
  const y = (c: number) => padT + (1 - c / cMax) * innerH;

  ctx.save();
  ctx.font = FONT;

  // Horizontal grid + y-ticks.
  ctx.strokeStyle = line;
  ctx.fillStyle = text;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let k = 0; k <= Y_TICKS; k++) {
    const c = (cMax * k) / Y_TICKS;
    const py = Math.round(y(c)) + 0.5;
    ctx.beginPath();
    ctx.moveTo(padL, py);
    ctx.lineTo(padL + innerW, py);
    ctx.stroke();
    ctx.fillText(data.frequency === 'percent' ? `${c.toFixed(0)}%` : Math.round(c).toString(), padL - 6, py);
  }

  // Bars.
  for (let i = 0; i < bins; i++) {
    const midpoint = lo + (i + 0.5) * step;
    ctx.fillStyle = (midpoint < 0 ? data.negativeColor : data.positiveColor) ?? data.color ?? accent;
    const bx = x(lo + i * step);
    const bw = (innerW / bins) - 2;
    const c = frequencies[i] ?? 0;
    const by = y(c);
    ctx.fillRect(bx + 1, by, Math.max(1, bw), padT + innerH - by);
  }

  // x-tick labels (5 across).
  ctx.fillStyle = text;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const X_TICKS = 5;
  for (let k = 0; k <= X_TICKS; k++) {
    const v = lo + (k / X_TICKS) * (hi - lo);
    ctx.textAlign = k === 0 ? 'left' : k === X_TICKS ? 'right' : 'center';
    ctx.fillText(fmtX(v), x(v), padT + innerH + 4);
  }

  const reference = (value: number, label: string, color: string, dash: number[], offset: number) => {
    ctx.strokeStyle = color;
    ctx.setLineDash(dash);
    const px = Math.round(x(value)) + 0.5;
    ctx.beginPath();
    ctx.moveTo(px, padT);
    ctx.lineTo(px, padT + innerH);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = theme.text;
    ctx.textAlign = px > padL + innerW / 2 ? 'right' : 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(label, px + (ctx.textAlign === 'right' ? -4 : 4), padT + offset);
  };
  if (data.showZero && lo <= 0 && hi >= 0) reference(0, fmtX(0), theme.textDim, [], 30);
  if (data.showMean && Number.isFinite(mean)) reference(mean, `mean ${fmtX(mean)}`, theme.textDim, [4, 3], 2);
  if (data.showMedian) {
    const sorted = [...observations].sort((a, b) => a - b);
    const middle = Math.floor(n / 2);
    const median = n % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
    reference(median, `median ${fmtX(median)}`, theme.textDim, [2, 3], 16);
  }

  // Frame.
  ctx.strokeStyle = line;
  ctx.strokeRect(padL + 0.5, padT + 0.5, innerW, innerH);

  if (data.xLabel) {
    ctx.fillStyle = text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(data.xLabel, padL + innerW / 2, height - 4);
  }
  if (data.yLabel) {
    ctx.save();
    ctx.translate(12, padT + innerH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(data.yLabel, 0, 0);
    ctx.restore();
  }
  ctx.restore();
}
