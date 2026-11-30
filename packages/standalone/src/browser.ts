import { renderHtml, type ChartCanvasSpec, type ChartSpec } from './html';

export type { ChartCanvasSpec, ChartSpec } from './html';

export interface StandaloneChart {
  /** Open the chart in a new tab or window. Call from a user gesture. */
  open(): void;
  /** Start a download with the supplied filename. */
  save(filename: string): void;
}

export function createChart(spec: ChartSpec | ChartCanvasSpec): StandaloneChart {
  function makeUrl(): string {
    return URL.createObjectURL(new Blob([renderHtml(spec)], { type: 'text/html;charset=utf-8' }));
  }

  return {
    open() {
      const url = makeUrl();
      try {
        const popup = window.open('', '_blank');
        if (!popup) {
          throw new Error('The browser blocked the chart window. Call chart.open() from a user gesture.');
        }
        popup.opener = null;
        popup.location.replace(url);
      } finally {
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      }
    },
    save(filename) {
      if (!filename.trim() || /[/\\]/.test(filename)) {
        throw new Error('Browser chart.save() expects a filename, not a filesystem path.');
      }
      const url = makeUrl();
      try {
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
      } finally {
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      }
    },
  };
}
