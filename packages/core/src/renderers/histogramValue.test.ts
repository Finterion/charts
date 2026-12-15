import { describe, expect, it, vi } from 'vitest';
import { binHistogram } from '../data/histogram';
import { finterionDark } from '../themes';
import { renderValueHistogram } from './histogramValue';

function context() {
  const fills: { color: string; args: number[] }[] = [];
  const labels: { text: string; align: CanvasTextAlign }[] = [];
  const ctx = {
    textAlign: 'start' as CanvasTextAlign,
    fillStyle: '', save: vi.fn(), restore: vi.fn(), beginPath: vi.fn(), stroke: vi.fn(),
    moveTo: vi.fn(), lineTo: vi.fn(),
    fillText: vi.fn((text: string, _x: number, _y: number) => labels.push({ text, align: ctx.textAlign })),
    strokeRect: vi.fn(), setLineDash: vi.fn(),
    translate: vi.fn(), rotate: vi.fn(),
    fillRect: (...args: number[]) => fills.push({ color: ctx.fillStyle, args }),
  };
  return { ctx, fills, labels, canvas: ctx as unknown as CanvasRenderingContext2D };
}

describe('value histograms', () => {
  it('uses shared edges, includes the last endpoint, and retains outliers outside a requested range', () => {
    const shared = binHistogram([-0.02, 0, 0.02, NaN, Infinity], 4, [-0.02, 0.02]);
    expect(shared.counts).toEqual([1, 0, 1, 1]);
    expect(shared.observations).toHaveLength(3);
    const wider = binHistogram([-0.08, 0.06], 4, [-0.02, 0.02]);
    expect(wider.range).toEqual([-0.08, 0.06]);
    expect(wider.counts.reduce((sum, count) => sum + count, 0)).toBe(2);
  });

  it('renders percentages from finite observations, sign colors, and statistical references', () => {
    const { ctx, fills, canvas } = context();
    renderValueHistogram(canvas, 400, 240, {
      values: [-0.02, 0, 0.02, NaN], bins: 2, xRange: [-0.02, 0.02],
      positiveColor: 'teal', negativeColor: 'red', frequency: 'percent', yMax: 100,
      showZero: true, showMean: true, showMedian: true,
      formatX: value => `${(value * 100).toFixed(1)}%`,
    }, finterionDark);
    expect(fills.map(fill => fill.color)).toEqual(['red', 'teal']);
    expect(fills[1]!.args[3] / fills[0]!.args[3]!).toBeCloseTo(2);
    expect(ctx.fillText.mock.calls.map(call => call[0])).toEqual(expect.arrayContaining([
      '100%', 'mean 0.0%', 'median 0.0%', '0%',
    ]));
    for (const fill of fills) for (const coordinate of fill.args) expect(Number.isFinite(coordinate)).toBe(true);
  });

  it('preserves count frequency and a single bar color by default', () => {
    const { ctx, fills, canvas } = context();
    renderValueHistogram(canvas, 400, 240, {
      values: [0, 0, 1], bins: 2, color: 'blue',
    }, finterionDark);
    expect(fills.map(fill => fill.color)).toEqual(['blue', 'blue']);
    expect(ctx.fillText.mock.calls.some(call => String(call[0]).endsWith('%'))).toBe(false);
  });

  it('aligns endpoint labels inward for narrow strategy grid charts', () => {
    const { labels, canvas } = context();
    renderValueHistogram(canvas, 280, 240, {
      values: [-0.06, 0.06], bins: 50,
      formatX: value => `${(value * 100).toFixed(2)}%`,
    }, finterionDark);
    expect(labels).toContainEqual({ text: '-6.00%', align: 'left' });
    expect(labels).toContainEqual({ text: '6.00%', align: 'right' });
    expect(labels).toContainEqual({ text: '1.20%', align: 'center' });
  });

  it('handles empty, non-finite, and flat samples without invalid coordinates', () => {
    for (const values of [[], [NaN, Infinity], [0, 0, 0]]) {
      const { fills, canvas } = context();
      renderValueHistogram(canvas, 400, 240, { values }, finterionDark);
      for (const fill of fills) for (const coordinate of fill.args) expect(Number.isFinite(coordinate)).toBe(true);
    }
    expect(() => binHistogram([0], 0)).toThrow('bins');
    expect(() => binHistogram([0], 2.5)).toThrow('bins');
    expect(() => binHistogram([0], 20, [1, -1])).toThrow('xRange');
  });
});
