import { describe, expect, it } from 'vitest';
import { compileSpec, validateSpec, type ChartSpec } from './index';

describe('return distribution specs', () => {
  it('preserves sign colors, shared axes and statistical references when compiling', () => {
    const spec: ChartSpec = {
      version: 1,
      panels: [{
        id: 'daily-returns', kind: 'histogram', weight: 1, values: [-0.02, 0.01],
        bins: 30, frequency: 'percent', positiveColor: '#16877a', negativeColor: '#c95c68',
        xRange: [-0.05, 0.05], yMax: 25, showZero: true, showMean: true,
        showMedian: true, formatX: 'pct2',
      }],
    };
    const histogram = compileSpec(spec).panels[0]!.histogram!;
    expect(histogram).toMatchObject({
      frequency: 'percent', positiveColor: '#16877a', negativeColor: '#c95c68',
      xRange: [-0.05, 0.05], yMax: 25, showZero: true, showMean: true, showMedian: true,
    });
    expect(histogram.formatX!(0.01)).toBe('1.00%');
  });

  it('rejects invalid normalization and shared-axis options before rendering', () => {
    for (const options of [{ frequency: 'density' }, { yMax: 0 }, { xRange: [1, -1] }, { xRange: [0] }]) {
      expect(validateSpec({
        version: 1,
        panels: [{ id: 'returns', kind: 'histogram', weight: 1, values: [0.01], ...options }],
      }).ok).toBe(false);
    }
  });
});
