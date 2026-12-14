import { describe, expect, it } from 'vitest';
import { annualReturn } from './returnsHeatmapData';

describe('annual returns for heatmaps', () => {
  it('compounds monthly decimal returns rather than adding them', () => {
    expect(annualReturn([0.1, -0.1, ...Array<number>(10).fill(0)])).toBeCloseTo(-0.01);
  });

  it('leaves incomplete years empty instead of treating missing months as zero', () => {
    expect(annualReturn([])).toBeNull();
    expect(annualReturn(Array<number>(11).fill(0.01))).toBeNull();
    expect(annualReturn([null, ...Array<number>(11).fill(0.01)])).toBeNull();
    expect(annualReturn(Array<null>(12).fill(null))).toBeNull();
  });

  it('preserves flat years and a total loss', () => {
    expect(annualReturn(Array<number>(12).fill(0))).toBe(0);
    expect(annualReturn([-1, ...Array<number>(11).fill(0.1)])).toBe(-1);
  });
});
