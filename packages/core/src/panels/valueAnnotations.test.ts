import { describe, expect, it } from 'vitest';
import { createBuffer } from '../data/buffer';
import type { ChartValueAnnotation, PanelSpec } from '../types';
import { chartAnnotationPosition } from './valueAnnotations';

const panel = {
  width: 400, height: 140, headerHeight: 20, collapsed: false, yMin: -1, yMax: 3,
  spec: {
    kind: 'indicator', id: 'ratio', weight: 1,
    indicator: { id: 'sharpe', kind: 'line', values: Float32Array.of(0, NaN, 2), color: '#6789ab' },
  } satisfies PanelSpec,
};
const bars = createBuffer([10, 20, 30].map((time) => ({ time, open: 1, high: 1, low: 1, close: 1 })));
const note: ChartValueAnnotation = {
  severity: 'warning', label: 'Coverage', message: 'A window did not contribute.',
  time: 10, panelId: 'ratio', seriesId: 'sharpe',
};
const viewport = { startIdx: 0, endIdx: 2 };

describe('chart value annotations', () => {
  it('distinguishes a numeric zero from a gap and never snaps to another timestamp', () => {
    const zero = chartAnnotationPosition(note, panel, bars, viewport);
    const gap = chartAnnotationPosition({ ...note, time: 20 }, panel, bars, viewport);
    expect(zero?.hasValue).toBe(true);
    expect(gap?.hasValue).toBe(false);
    expect(gap!.y).toBeGreaterThan(zero!.y);
    expect(chartAnnotationPosition({ ...note, time: 19 }, panel, bars, viewport)).toBeUndefined();
  });

  it('skips points outside the current view and series that were hidden', () => {
    expect(chartAnnotationPosition(note, panel, bars, { startIdx: 1, endIdx: 2 })).toBeUndefined();
    const hidden = { ...panel, spec: { ...panel.spec, indicator: { ...panel.spec.indicator, hidden: true } } };
    expect(chartAnnotationPosition(note, hidden, bars, viewport)).toBeUndefined();
  });
});
