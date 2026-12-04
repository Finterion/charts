import { describe, expect, it, vi } from 'vitest';
import { createBuffer } from '../data/buffer';
import { resolveTheme } from '../themes';
import { dragDrawingAnchors, drawDrawing, hitDrawing, offsetFromBaseline, type DrawingTool } from './drawings';

const times = [10, 20, 30, 40, 50];
const sampleBuffer = (values: number[]) => createBuffer(values.map(time => ({ time, open: 1, high: 1, low: 1, close: 1 })));
const anchors = [{ time: 10, value: 20 }, { time: 30, value: 40 }];
const scale = { width: 500, height: 100, viewport: { startIdx: 0, endIdx: 4 }, yMin: 0, yMax: 100 };

function render(kind: DrawingTool, barTimes = times, startIdx = 0, text?: string, color?: string, tilt?: number) {
  const ctx = {
    strokeStyle: '',
    save: vi.fn(), restore: vi.fn(), beginPath: vi.fn(), rect: vi.fn(), clip: vi.fn(),
    moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn(), arc: vi.fn(), fill: vi.fn(),
    fillRect: vi.fn(), fillText: vi.fn(), setLineDash: vi.fn(), measureText: () => ({ width: 15 }),
  };
  drawDrawing({
    ...scale,
    ctx: ctx as unknown as CanvasRenderingContext2D,
    viewport: { startIdx, endIdx: startIdx + 4 },
    theme: resolveTheme('finterion-dark'),
  }, sampleBuffer(barTimes), {
    kind, panelId: 'price', anchors: kind === 'channel' ? [...anchors, { time: 20, value: 10 }] : anchors, text, color, tilt,
  });
  return ctx;
}

describe('drawDrawing', () => {
  it('keeps a trendline on the same timestamps when data is prepended and the viewport moves', () => {
    const original = render('trendline');
    expect(original.moveTo).toHaveBeenCalledWith(50, 80);
    expect(original.lineTo).toHaveBeenCalledWith(250, 60);
    const moved = render('trendline', [0, 10, 20, 30, 40, 50], 2);
    expect(moved.moveTo).toHaveBeenCalledWith(-50, 80);
    expect(moved.lineTo).toHaveBeenCalledWith(150, 60);
    expect(moved.rect).toHaveBeenCalledWith(0, 0, 444, 100);
    expect(render('trendline', [20, 30, 40, 50]).stroke).not.toHaveBeenCalled();
  });

  it('renders horizontal retracement levels and a signed info line readout', () => {
    const retracement = render('retracement');
    expect(retracement.moveTo).toHaveBeenNthCalledWith(1, 50, 60);
    expect(retracement.lineTo).toHaveBeenNthCalledWith(1, 250, 60);
    expect(retracement.lineTo).toHaveBeenNthCalledWith(4, 250, 70);
    expect(retracement.lineTo).toHaveBeenLastCalledWith(250, 80);
    expect(retracement.fillText).toHaveBeenCalledWith('23.6%', expect.any(Number), expect.any(Number), expect.any(Number));
    expect(render('info').fillText).toHaveBeenCalledWith('+20 (+100%) | 2 bars', expect.any(Number), expect.any(Number), expect.any(Number));
    expect(render('info', times, 0, 'Breakout').fillText)
      .toHaveBeenCalledWith('Breakout', expect.any(Number), expect.any(Number), expect.any(Number));
  });

  it('uses the third point to place the 100% parallel line and the extension', () => {
    const channel = render('channel');
    expect(channel.moveTo).toHaveBeenNthCalledWith(1, 50, 80);
    expect(channel.lineTo).toHaveBeenNthCalledWith(1, 250, 60);
    expect(channel.moveTo).toHaveBeenNthCalledWith(7, 50, 100);
    expect(channel.lineTo).toHaveBeenNthCalledWith(7, 250, 80);
    expect(channel.lineTo.mock.lastCall?.[1]).toBeCloseTo(92.36);
  });

  it('distinguishes endpoints, parallel channel levels, and clicks away from the drawing', () => {
    const channelAnchors = [...anchors, { time: 20, value: 10 }];
    const buf = sampleBuffer(times);
    const ctx = render('channel') as unknown as CanvasRenderingContext2D;
    const drawing = { kind: 'channel', panelId: 'price', anchors: channelAnchors } as const;
    expect(hitDrawing(scale, buf, drawing, { x: 52, y: 82 }, ctx)).toBe(0);
    expect(hitDrawing(scale, buf, drawing, { x: 251, y: 63 }, ctx)).toBe(1);
    expect(hitDrawing(scale, buf, drawing, { x: 175, y: 87.5 }, ctx)).toBe('body');
    expect(hitDrawing(scale, buf, drawing, { x: 350, y: 87.5 }, ctx)).toBeNull();
  });

  it('lets info line endpoints take priority over an overlapping editable label', () => {
    const buf = sampleBuffer(times);
    const ctx = render('info') as unknown as CanvasRenderingContext2D;
    const drawing = { kind: 'info', panelId: 'price', anchors, text: 'Example note' } as const;
    expect(hitDrawing(scale, buf, drawing, { x: 159, y: 60 }, ctx)).toBe('body');
    expect(hitDrawing(scale, buf, drawing, { x: 50, y: 80 }, ctx)).toBe(0);
    expect(hitDrawing(scale, buf, drawing, { x: 250, y: 60 }, ctx)).toBe(1);
    const shortScale = { ...scale, width: 120 };
    expect(hitDrawing(shortScale, buf, drawing, { x: 60, y: 59 }, ctx)).toBe(1);
  });

  it('uses a custom trendline color and falls back to the theme accent', () => {
    expect(render('trendline', times, 0, undefined, '#e44a2a').strokeStyle).toBe('#e44a2a');
    expect(render('trendline').strokeStyle).toBe(resolveTheme('finterion-dark').accent);
  });

  it('hits any horizontal retracement level but not blank space beside it', () => {
    const buf = sampleBuffer(times);
    const ctx = render('retracement') as unknown as CanvasRenderingContext2D;
    const drawing = { kind: 'retracement', panelId: 'price', anchors } as const;
    expect(hitDrawing(scale, buf, drawing, { x: 150, y: 60 }, ctx)).toBe('body');
    expect(hitDrawing(scale, buf, drawing, { x: 150, y: 70 }, ctx)).toBe('body');
    expect(hitDrawing(scale, buf, drawing, { x: 150, y: 80 }, ctx)).toBe('body');
    expect(hitDrawing(scale, buf, drawing, { x: 280, y: 70 }, ctx)).toBeNull();
    expect(hitDrawing(scale, buf, drawing, { x: 150, y: 48 }, ctx)).toBeNull();
  });

  it('lets a slightly off-center pointer hit a thin trendline without hitting nearby blank space', () => {
    const buf = sampleBuffer(times);
    const ctx = render('trendline') as unknown as CanvasRenderingContext2D;
    const drawing = { kind: 'trendline', panelId: 'price', anchors } as const;
    expect(hitDrawing(scale, buf, drawing, { x: 150, y: 78 }, ctx)).toBe('body');
    expect(hitDrawing(scale, buf, drawing, { x: 150, y: 82 }, ctx)).toBeNull();
  });

  it('tilts every level by the same amount and hit-tests the tilted geometry', () => {
    const ctx = render('retracement', times, 0, undefined, '#e44a2a', 30);
    expect(ctx.strokeStyle).toBe('#e44a2a');
    expect(ctx.moveTo.mock.calls.map(([, y]) => y)).toEqual([60, 64.72, 67.64, 70, 72.36, 75.72, 80]);
    ctx.lineTo.mock.calls.forEach(([, y], i) => expect(y).toBeCloseTo(ctx.moveTo.mock.calls[i]![1] - 30));
    const drawing = { kind: 'retracement', panelId: 'price', anchors, tilt: 30 } as const;
    const canvas = ctx as unknown as CanvasRenderingContext2D;
    const buf = sampleBuffer(times);
    expect(hitDrawing(scale, buf, drawing, { x: 150, y: 45 }, canvas)).toBe('body');
    expect(hitDrawing(scale, buf, drawing, { x: 150, y: 80 }, canvas)).toBeNull();
  });

  it('clamps a body drag as a unit and resizes either end without moving the other', () => {
    expect(dragDrawingAnchors('trendline', anchors, [0, 2], times, 'body', 5, 3))
      .toEqual([{ time: 30, value: 23 }, { time: 50, value: 43 }]);
    expect(dragDrawingAnchors('trendline', anchors, [0, 2], times, 1, 1, 5))
      .toEqual([{ time: 10, value: 20 }, { time: 40, value: 45 }]);
    expect(dragDrawingAnchors('trendline', anchors, [0, 2], times, 0, 1, -3))
      .toEqual([{ time: 20, value: 17 }, { time: 30, value: 40 }]);
  });

  it('keeps the channel width when changing the slope and rejects a vertical baseline', () => {
    const original = [...anchors, { time: 20, value: 10 }];
    const resized = dragDrawingAnchors('channel', original, [0, 2, 1], times, 1, 1, 10);
    expect(resized[1]).toEqual({ time: 40, value: 50 });
    expect(offsetFromBaseline(resized[0]!.value, resized[1]!.value, 1, resized[2]!.value, 0, 3)).toBe(-20);
    expect(dragDrawingAnchors('channel', original, [0, 2, 1], times, 0, 2, 10)).toBe(original);
  });
});
