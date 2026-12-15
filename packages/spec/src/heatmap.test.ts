import { describe, expect, it } from 'vitest';
import { compileSpec, validateSpec, type ChartSpec } from './index';

describe('heatmap label layout', () => {
  it('forwards the minimum row-label gutter to the renderer', () => {
    const spec: ChartSpec = {
      version: 1,
      panels: [{
        id: 'returns', kind: 'heatmap', weight: 1,
        rows: ['Long strategy name'], cols: ['Jan'], values: [[0.01]],
        rowLabelWidth: 220,
      }],
    };
    expect(compileSpec(spec).panels[0]!.heatmap!.rowLabelWidth).toBe(220);
  });

  it('compiles suffixes and rejects a grid with the wrong dimensions', () => {
    const panel = {
      id: 'returns', kind: 'heatmap' as const, weight: 1,
      rows: ['Strategy'], cols: ['2024', '2025'], values: [[-0.136, 0.1]],
      cellLabelSuffixes: [[' (partial)', null]],
    };
    expect(compileSpec({ version: 1, panels: [panel] }).panels[0]!.heatmap?.cellLabelSuffixes)
      .toEqual([[' (partial)', null]]);
    expect(validateSpec({
      version: 1,
      panels: [{ ...panel, cellLabelSuffixes: [[' (partial)']] }],
    }).ok).toBe(false);
  });

  it('rejects negative, non-finite and non-numeric gutter widths', () => {
    for (const rowLabelWidth of [-1, Infinity, NaN, '220']) {
      expect(validateSpec({
        version: 1,
        panels: [{
          id: 'returns', kind: 'heatmap', weight: 1,
          rows: ['Name'], cols: ['Jan'], values: [[0]], rowLabelWidth,
        }],
      }).ok).toBe(false);
    }
  });
});
