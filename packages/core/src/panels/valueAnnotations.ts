import { indexAtTime } from '../data/buffer';
import { xCenter, yPos } from '../renderers/layout';
import type { ChartValueAnnotation, OHLCBuffer, ValueAnnotation, Viewport } from '../types';
import type { Panel } from './panel';

export const annotationColors: Record<ValueAnnotation['severity'], { foreground: string; background: string }> = {
  info: { foreground: '#bfdbfe', background: '#1e3a8a' },
  warning: { foreground: '#fde68a', background: '#713f12' },
  error: { foreground: '#fecaca', background: '#7f1d1d' },
};

export function isValueAnnotation(value: unknown): value is ValueAnnotation {
  if (!value || typeof value !== 'object') return false;
  return 'severity' in value && (value.severity === 'info' || value.severity === 'warning' || value.severity === 'error')
    && 'label' in value && typeof value.label === 'string' && value.label.trim().length > 0
    && 'message' in value && typeof value.message === 'string' && value.message.trim().length > 0
    && (!('code' in value) || value.code === undefined || typeof value.code === 'string');
}

export function isChartValueAnnotation(value: unknown): value is ChartValueAnnotation {
  return isValueAnnotation(value)
    && 'panelId' in value && typeof value.panelId === 'string' && value.panelId.trim().length > 0
    && 'time' in value && typeof value.time === 'number' && Number.isFinite(value.time)
    && (!('seriesId' in value) || value.seriesId === undefined || (typeof value.seriesId === 'string' && value.seriesId.trim().length > 0));
}

export function chartAnnotationPosition(
  annotation: ChartValueAnnotation,
  panel: Pick<Panel, 'spec' | 'width' | 'height' | 'headerHeight' | 'yMin' | 'yMax' | 'collapsed'>,
  buf: OHLCBuffer,
  viewport: Viewport,
) {
  const { spec, width, height, headerHeight, yMin, yMax } = panel;
  if (panel.collapsed || (spec.kind !== 'price' && spec.kind !== 'indicator')) return;
  const bar = indexAtTime(buf, annotation.time);
  if (buf.time[bar] !== annotation.time || bar < viewport.startIdx || bar > viewport.endIdx) return;
  const primary = spec.kind === 'indicator' ? spec.indicator : undefined;
  const series = annotation.seriesId === undefined
    ? primary
    : primary?.id === annotation.seriesId ? primary : spec.overlays?.find((item) => item.id === annotation.seriesId);
  if (series?.hidden || (annotation.seriesId !== undefined && !series) || series?.sampleMask?.[bar] === 0) return;
  const value = series ? series.values[bar] : buf.close[bar];
  const hasValue = value !== undefined && Number.isFinite(value);
  if (hasValue && (value < yMin || value > yMax)) return;
  if (height - headerHeight < 24 || width < 24) return;
  return {
    x: Math.max(12, Math.min(width - 12, xCenter(bar, viewport, width))),
    y: hasValue
      ? Math.max(headerHeight + 10, Math.min(height - 10, headerHeight + yPos(value, yMin, yMax, height - headerHeight) - 13))
      : height - 12,
    hasValue,
  };
}

export function createChartAnnotation(annotation: ChartValueAnnotation) {
  const el = document.createElement('span');
  el.style.cssText = 'position:absolute;z-index:11;transform:translate(-50%,-50%);';
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = annotation.severity === 'info' ? 'i' : '!';
  button.setAttribute('aria-label', `${annotation.label}: ${annotation.message}`);
  const colors = annotationColors[annotation.severity];
  button.style.cssText = `display:block;width:20px;height:20px;padding:0;border-radius:50%;border:1px solid currentColor;cursor:help;font:bold 12px system-ui;color:${colors.foreground};background:${colors.background};`;
  const detail = document.createElement('span');
  detail.hidden = true;
  detail.setAttribute('role', 'tooltip');
  detail.textContent = `${annotation.label}: ${annotation.message}`;
  detail.style.cssText = 'position:absolute;z-index:1;width:max-content;max-width:min(240px,45vw);padding:8px 10px;border:1px solid #475569;border-radius:6px;color:#f8fafc;background:#0f172a;font:12px/1.4 system-ui;pointer-events:none;';
  const show = () => { detail.hidden = false; el.style.zIndex = '19'; };
  const hide = () => { detail.hidden = true; el.style.zIndex = '11'; };
  el.addEventListener('pointerenter', show);
  el.addEventListener('pointerleave', () => { if (document.activeElement !== button) hide(); });
  button.addEventListener('focus', show);
  button.addEventListener('blur', hide);
  button.addEventListener('click', show);
  button.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') hide();
  });
  el.append(button, detail);
  return { annotation, el, button, detail };
}
