import { describe, expect, it, vi } from 'vitest';
import { finterionDark } from '../themes';
import { renderHeatmap } from './heatmap';

function context() {
  const ctx = {
    save: vi.fn(), restore: vi.fn(), fillText: vi.fn(), fillRect: vi.fn(),
    strokeRect: vi.fn(), translate: vi.fn(), rotate: vi.fn(),
    measureText: vi.fn((text: string) => ({ width: text.length * 6 })),
  };
  return { ctx, canvas: ctx as unknown as CanvasRenderingContext2D };
}

describe('heatmap row labels', () => {
  it('adds suffixes only to selected numeric cell labels', () => {
    const { ctx, canvas } = context();
    renderHeatmap(canvas, 960, 240, {
      rows: ['Strategy'], cols: ['2024', '2025', '2026'],
      values: [[-0.136, 0.1, null]],
      cellLabelSuffixes: [[' (partial)', null, ' (partial)']],
      format: (value) => `${(value * 100).toFixed(1)}%`,
    }, finterionDark);
    expect(ctx.fillText.mock.calls.map(([text]) => text)).toEqual([
      'Strategy', '2024', '2025', '2026', '-13.6% (partial)', '10.0%',
    ]);
    expect(ctx.fillRect).toHaveBeenCalledTimes(2);
  });
  it('reserves measured space for strategy names and the y-axis title', () => {
    const { ctx, canvas } = context();
    renderHeatmap(canvas, 960, 240, {
      rows: ['Mean reversion'], cols: ['Jan'], values: [[0.01]], yLabel: 'Strategy',
    }, finterionDark);
    const [label, x, , maxWidth] = ctx.fillText.mock.calls[0]!;
    expect(label).toBe('Mean reversion');
    expect(maxWidth).toBeGreaterThanOrEqual('Mean reversion'.length * 6);
    expect(x - maxWidth).toBeGreaterThanOrEqual(24);
    expect(ctx.fillRect.mock.calls[0]![0]).toBeGreaterThan(x);
    expect(ctx.restore).toHaveBeenCalledTimes(2);
  });

  it('uses more than 40% of a narrow chart when the full label needs it', () => {
    const { ctx, canvas } = context();
    renderHeatmap(canvas, 240, 150, {
      rows: ['A very long strategy name'], cols: ['2025'], values: [[0]],
    }, finterionDark);
    expect(ctx.fillText.mock.calls[0]![3]).toBe('A very long strategy name'.length * 6);
    expect(ctx.fillRect.mock.calls[0]![2]).toBeGreaterThanOrEqual(48);
  });

  it('honors a minimum gutter without shrinking longer labels', () => {
    for (const [label, expected] of [['Short', 220], ['A'.repeat(50), 312]] as const) {
      const { ctx, canvas } = context();
      renderHeatmap(canvas, 960, 240, {
        rows: [label], cols: ['Jan'], values: [[0]], rowLabelWidth: 220,
      }, finterionDark);
      expect(ctx.fillRect.mock.calls[0]![0]).toBe(expected + 0.5);
      expect(ctx.fillText.mock.calls[0]![3]).toBeGreaterThanOrEqual(label.length * 6);
    }
  });

  it('rejects invalid gutter widths and retains cells for oversized labels', () => {
    const { ctx, canvas } = context();
    for (const rowLabelWidth of [-1, NaN, Infinity]) {
      expect(() => renderHeatmap(canvas, 200, 150, {
        rows: ['Name'], cols: ['Jan'], values: [[0]], rowLabelWidth,
      }, finterionDark)).toThrow('rowLabelWidth');
    }
    renderHeatmap(canvas, 200, 150, {
      rows: ['A'.repeat(100)], cols: ['Jan'], values: [[0]], rowLabelWidth: 1000,
    }, finterionDark);
    expect(ctx.fillRect.mock.calls[0]![2]).toBeGreaterThanOrEqual(47);
  });
});
