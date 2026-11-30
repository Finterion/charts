import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { renderHtml, type ChartCanvasSpec, type ChartSpec } from './html';

export type { ChartCanvasSpec, ChartSpec } from './html';

export interface StandaloneChart {
  /** Open the chart in the default browser and return its temporary HTML path. */
  open(): Promise<string>;
  /** Write interactive HTML to the given path and return that path. */
  save(path: string): Promise<string>;
}

export function createChart(spec: ChartSpec | ChartCanvasSpec): StandaloneChart {
  async function save(path: string): Promise<string> {
    await writeFile(path, renderHtml(spec), 'utf8');
    return path;
  }

  return {
    save,
    async open() {
      const { default: openBrowser } = await import('open');
      const path = await save(join(await mkdtemp(join(tmpdir(), 'finterion-charts-')), 'chart.html'));
      // The Windows launcher passes the URI through PowerShell.
      const url = pathToFileURL(path).href.replace(/\$/g, '%24');
      try {
        await openBrowser(url, { wait: true });
      } catch (cause) {
        throw new Error(`Could not launch the browser. Open the saved chart manually: ${path}`, { cause });
      }
      return path;
    },
  };
}
