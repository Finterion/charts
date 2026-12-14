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

  it('caps label space on narrow charts so cells retain room', () => {
    const { ctx, canvas } = context();
    renderHeatmap(canvas, 200, 150, {
      rows: ['A very long strategy name'], cols: ['2025'], values: [[0]],
    }, finterionDark);
    expect(ctx.fillText.mock.calls[0]![3]).toBe(68);
    expect(ctx.fillRect.mock.calls[0]![2]).toBeGreaterThan(100);
  });
});
