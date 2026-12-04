import { indexAtTime } from '../data/buffer';
import type { OHLCBuffer } from '../types';
import { xCenter, yPos, type PanelLayout } from './layout';

export const drawingTools = {
  trendline: { label: 'Trendline', points: 2 },
  info: { label: 'Info line', points: 2 },
  retracement: { label: 'Fibonacci retracement', points: 2 },
  channel: { label: 'Fibonacci channel', points: 3 },
} as const;

export type DrawingTool = keyof typeof drawingTools;
export type DrawingAnchor = { time: number; value: number };
export type Drawing = { kind: DrawingTool; panelId: string; anchors: DrawingAnchor[]; text?: string; color?: string; tilt?: number };

const levels = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
const channelLevels = [...levels, 1.618];
const levelLabel = (level: number) => `${Number((level * 100).toFixed(1))}%`;
const lineHitRadius = 9;

type Point = { x: number; y: number };
type DrawingScale = Pick<PanelLayout, 'viewport' | 'width' | 'height' | 'yMin' | 'yMax'>;
export type DrawingPart = 'body' | 0 | 1;

function retracementSegments(a: Point, b: Point, drawing: Drawing, scale: DrawingScale) {
  const rise = -(drawing.tilt ?? 0) * scale.height / (scale.yMax - scale.yMin);
  return levels.map(level => {
    const y = b.y + (a.y - b.y) * level;
    return { level, start: { x: a.x, y }, end: { x: b.x, y: y + rise } };
  });
}

export function offsetFromBaseline(a: number, b: number, x: number, y: number, startX: number, endX: number): number {
  return y - (a + (b - a) * (x - startX) / (endX - startX));
}

function projectDrawing(scale: DrawingScale, buf: OHLCBuffer, drawing: Drawing) {
  const { viewport, width, height, yMin, yMax } = scale;
  if (!buf.length || width <= 56 || height <= 0 || yMax <= yMin) return [];
  const points = [];
  for (const anchor of drawing.anchors) {
    const index = indexAtTime(buf, anchor.time);
    if (buf.time[index] !== anchor.time) return [];
    points.push({ index, value: anchor.value, x: xCenter(index, viewport, width), y: yPos(anchor.value, yMin, yMax, height) });
  }
  return points;
}

function channelSegments(a: Point, b: Point, c: Point) {
  const left = a.x < b.x ? a : b;
  const right = left === a ? b : a;
  const width = offsetFromBaseline(left.y, right.y, c.x, c.y, left.x, right.x);
  return channelLevels.map(level => ({
    level, start: { x: left.x, y: left.y + width * level }, end: { x: right.x, y: right.y + width * level },
  }));
}

function distanceToSegment(point: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared ? Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared)) : 0;
  return Math.hypot(point.x - a.x - t * dx, point.y - a.y - t * dy);
}

export function hitDrawing(scale: DrawingScale, buf: OHLCBuffer, drawing: Drawing, point: Point, ctx: CanvasRenderingContext2D): DrawingPart | null {
  const [a, b, c] = projectDrawing(scale, buf, drawing);
  if (!a || !b) return null;
  if (drawing.kind === 'retracement') {
    return retracementSegments(a, b, drawing, scale).some(({ start, end }) => distanceToSegment(point, start, end) <= lineHitRadius)
      ? 'body' : null;
  }
  const da = Math.hypot(point.x - a.x, point.y - a.y);
  const db = Math.hypot(point.x - b.x, point.y - b.y);
  if (Math.min(da, db) <= 9) return da <= db ? 0 : 1;
  if (drawing.kind === 'info') {
    const midpoint = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    if (midpoint.x >= 0 && midpoint.x <= scale.width - 56 && midpoint.y >= 0 && midpoint.y <= scale.height) {
      ctx.save();
      ctx.font = drawingFont;
      const box = labelBox(ctx, drawing.text || infoText(a, b), midpoint.x + 4, midpoint.y, scale.width - 56, scale.height);
      ctx.restore();
      if (point.x >= box.left && point.x <= box.left + box.width && point.y >= box.top && point.y <= box.top + 16) return 'body';
    }
  }
  const segments = drawing.kind === 'channel' && c && a.x !== b.x
    ? channelSegments(a, b, c)
    : [{ start: a, end: b }];
  return segments.some(({ start, end }) => distanceToSegment(point, start, end) <= lineHitRadius) ? 'body' : null;
}

export function dragDrawingAnchors(
  kind: DrawingTool, original: DrawingAnchor[], indices: number[], time: ArrayLike<number>,
  part: DrawingPart, bars: number, value: number,
): DrawingAnchor[] {
  const [a, b, c] = original;
  const [i, j, k] = indices;
  if (!a || !b || i === undefined || j === undefined) return original;
  if (part === 'body') {
    const shift = Math.max(-Math.min(...indices), Math.min(time.length - 1 - Math.max(...indices), bars));
    return original.map((point, index) => ({ time: time[indices[index]! + shift]!, value: point.value + value }));
  }
  const index = Math.max(0, Math.min(time.length - 1, (part === 0 ? i : j) + bars));
  const other = part === 0 ? j : i;
  if (kind === 'channel' && index === other) return original;
  const next = original.slice();
  next[part] = { time: time[index]!, value: (part === 0 ? a : b).value + value };
  if (kind === 'channel' && c && k !== undefined) {
    const width = offsetFromBaseline(a.value, b.value, k, c.value, i, j);
    const baseline = -offsetFromBaseline(next[0]!.value, next[1]!.value, k, 0, part === 0 ? index : i, part === 1 ? index : j);
    next[2] = { time: c.time, value: baseline + width };
  }
  return next;
}

const drawingFont = '11px ui-monospace, monospace';
function labelBox(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, plotWidth: number, height: number) {
  const width = Math.min(ctx.measureText(text).width + 8, Math.max(8, plotWidth - 4));
  return { left: Math.max(2, Math.min(x, plotWidth - width)), top: Math.max(0, Math.min(y - 17, height - 16)), width };
}

function infoText(a: { value: number; index: number }, b: { value: number; index: number }) {
  const delta = b.value - a.value;
  const signed = (n: number) => `${n > 0 ? '+' : ''}${Number(n.toPrecision(5))}`;
  const percent = a.value === 0 ? '' : ` (${signed(delta / Math.abs(a.value) * 100)}%)`;
  const bars = Math.abs(b.index - a.index);
  return `${signed(delta)}${percent} | ${bars} ${bars === 1 ? 'bar' : 'bars'}`;
}

export function drawDrawing(layout: PanelLayout, buf: OHLCBuffer, drawing: Drawing, state?: 'preview' | 'selected') {
  const { ctx, width, height, theme } = layout;
  const plotWidth = width - 56;
  const points = projectDrawing(layout, buf, drawing);
  const [a, b, c] = points;
  if (!a) return;
  const segment = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };
  const label = (text: string, x: number, y: number) => {
    const { left, top, width } = labelBox(ctx, text, x, y, plotWidth, height);
    ctx.fillStyle = theme.surface;
    ctx.fillRect(left, top, width, 16);
    ctx.fillStyle = theme.text;
    ctx.fillText(text, left + 4, top + 8, Math.max(1, width - 8));
  };

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, plotWidth, height);
  ctx.clip();
  const color = drawing.color ?? theme.accent;
  ctx.strokeStyle = color;
  ctx.lineWidth = state === 'selected' ? 2 : 1.5;
  ctx.font = drawingFont;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  if (state === 'preview') ctx.setLineDash([4, 3]);
  let retracementEnd: Point | undefined;
  if (b) {
    if (drawing.kind === 'retracement') {
      for (const { start, end, level } of retracementSegments(a, b, drawing, layout)) {
        if (level === 0) retracementEnd = end;
        segment(start.x, start.y, end.x, end.y);
        const [left, right] = a.x < b.x ? [start, end] : [end, start];
        const x = Math.min(right.x, plotWidth);
        const y = right.y + (right.y - left.y) * (x - right.x) / (right.x - left.x || 1);
        if (y >= 0 && y <= height && Math.max(a.x, b.x) >= 0 && Math.min(a.x, b.x) <= plotWidth) {
          label(levelLabel(level), x + 4, y);
        }
      }
    } else if (drawing.kind === 'channel' && c && a.x !== b.x) {
      for (const { start, end, level } of channelSegments(a, b, c)) {
        segment(start.x, start.y, end.x, end.y);
        const labelX = Math.min(end.x, plotWidth);
        const labelY = end.y + (end.y - start.y) * (labelX - end.x) / (end.x - start.x);
        if (end.x >= 0 && start.x <= plotWidth && labelY >= 0 && labelY <= height) {
          label(levelLabel(level), labelX + 4, labelY);
        }
      }
    } else {
      segment(a.x, a.y, b.x, b.y);
      if (drawing.kind === 'info') {
        const x = (a.x + b.x) / 2;
        const y = (a.y + b.y) / 2;
        if (x >= 0 && x <= plotWidth && y >= 0 && y <= height) {
          label(drawing.text || infoText(a, b), x + 4, y);
        }
      }
    }
  }
  ctx.setLineDash([]);
  for (const [index, anchor] of points.entries()) {
    const point = index === 1 ? retracementEnd ?? anchor : anchor;
    const handle = state === 'selected' && (drawing.kind === 'retracement' ? index === 1 : index < 2);
    ctx.fillStyle = handle ? theme.surface : color;
    ctx.beginPath();
    ctx.arc(point.x, point.y, handle ? 5 : 3, 0, Math.PI * 2);
    ctx.fill();
    if (handle) ctx.stroke();
  }
  ctx.restore();
}
