import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { resolveTheme, type ThemeName } from '@finterion/charts-core';
import { type ChartCanvasSpec } from '@finterion/charts-spec';
import { describe, expect, it, vi } from 'vitest';
import { ChartCanvas } from './ChartCanvas';

vi.mock('./ChartFromSpec', () => ({
  ChartFromSpec: ({ spec }: { spec: { display?: { theme?: string } } }) =>
    createElement('div', { 'data-chart-theme': spec.display?.theme ?? 'default' }),
}));

function canvas(theme?: ThemeName): ChartCanvasSpec {
  return {
    version: 1, kind: 'canvas', title: 'Strategies',
    charts: {
      first: {
        version: 1, display: { theme },
        panels: [{ id: 'returns', kind: 'heatmap', weight: 1, rows: ['A'], cols: ['Jan'], values: [[0]] }],
      },
      second: {
        version: 1, display: { theme: 'terminal-dark' },
        panels: [{ id: 'returns', kind: 'heatmap', weight: 1, rows: ['B'], cols: ['Jan'], values: [[0]] }],
      },
    },
    selected: ['second'],
  };
}

describe('canvas themes', () => {
  it.each(['tradingview-light', 'tradingview-dark', 'terminal-light', 'terminal-dark', 'finterion-light', 'finterion-dark'] as const)(
    'inherits %s from the first chart, independent of selection', theme => {
      const markup = renderToStaticMarkup(createElement(ChartCanvas, { spec: canvas(theme) }));
      const tokens = resolveTheme(theme);
      expect(markup).toContain(`background:${tokens.bg}`);
      expect(markup).toContain(`--canvas-text:${tokens.text}`);
      expect(markup).toContain(`--canvas-accent:${tokens.accent}`);
      expect(markup).toContain(`border:1px solid ${tokens.border}`);
      expect(markup).toContain(`color-scheme:${theme.endsWith('light') ? 'light' : 'dark'}`);
    },
  );

  it('lets the canvas override its chrome without recoloring nested charts', () => {
    const spec = { ...canvas('tradingview-light'), theme: 'terminal-light' as const };
    const markup = renderToStaticMarkup(createElement(ChartCanvas, { spec }));
    expect(markup).toContain(`background:${resolveTheme('terminal-light').bg}`);
    expect(markup).toContain('data-chart-theme="tradingview-light"');
    expect(markup).toContain('data-chart-theme="terminal-dark"');
    expect(spec.charts.first!.display!.theme).toBe('tradingview-light');
  });

  it('uses the standard chart default when the first chart has no theme', () => {
    const markup = renderToStaticMarkup(createElement(ChartCanvas, { spec: canvas() }));
    expect(markup).toContain(`background:${resolveTheme(undefined).bg}`);
  });
});
