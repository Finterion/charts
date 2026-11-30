import type { ChartCanvasSpec, ChartSpec } from '@finterion/charts-spec';

export type { ChartCanvasSpec, ChartSpec };

declare const __OFFLINE_CHART_HTML__: string;

const template = __OFFLINE_CHART_HTML__;
const placeholder = '/*__FINTERION_SPEC_JSON__*/ null';

export function renderHtml(spec: ChartSpec | ChartCanvasSpec): string {
  if (!template.includes(placeholder)) {
    throw new Error('The offline chart template is missing its spec placeholder.');
  }
  const json = JSON.stringify(spec);
  if (json === undefined) {
    throw new TypeError('Expected a serializable chart specification.');
  }
  const literal = JSON.stringify(json).replace(/</g, '\\u003c');
  return template.replace(placeholder, () => `JSON.parse(${literal})`);
}
