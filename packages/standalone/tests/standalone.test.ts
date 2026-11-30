import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';
import openBrowser from 'open';
import { afterEach, expect, it, vi } from 'vitest';
import { createChart as createBrowserChart } from '../dist/browser.js';
import { createChart as createNodeChart, type ChartCanvasSpec, type ChartSpec } from '../dist/node.js';

vi.mock('open', () => ({ default: vi.fn() }));

const spec: ChartSpec = {
  version: 1,
  panels: [{ id: 'h', kind: 'histogram', title: 'Plot </script><script>unexpected()</script>', weight: 1, values: [1, 2] }],
};
const canvas: ChartCanvasSpec = {
  version: 1, kind: 'canvas', title: 'Dashboard', charts: { ['__proto__']: spec },
};

const directories: string[] = [];

afterEach(async () => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  await Promise.all(directories.splice(0).map(path => rm(path, { recursive: true, force: true })));
});

function expectOfflineChart(html: string, value: ChartSpec | ChartCanvasSpec) {
  const script = html.match(/<script>(window\.__FINTERION_SPEC__ = .*?);<\/script>/)?.[1];
  if (!script) throw new Error('Missing chart spec script');
  const context = { window: {} };
  runInNewContext(script, context);
  expect(context.window).toEqual({ __FINTERION_SPEC__: value });
  expect(html).toContain('<script type="module">');
  expect(html).not.toMatch(/<script\b[^>]*\bsrc=/);
  expect(html).not.toContain('<script>unexpected()');
}

it('writes and opens an offline canvas with the Node binding', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'finterion-test-'));
  directories.push(dir);
  const target = join(dir, 'saved chart #1.html');
  const chart = createNodeChart(canvas);
  await expect(chart.save(target)).resolves.toBe(target);
  expect(openBrowser).not.toHaveBeenCalled();
  expectOfflineChart(await readFile(target, 'utf8'), canvas);

  const temporary = await chart.open();
  directories.push(dirname(temporary));
  expect(openBrowser).toHaveBeenCalledWith(pathToFileURL(temporary).href.replace(/\$/g, '%24'), { wait: true });
  expectOfflineChart(await readFile(temporary, 'utf8'), canvas);
});

it('reports a launch failure and leaves a usable copy', async () => {
  vi.mocked(openBrowser).mockRejectedValueOnce(new Error('No default browser'));
  await expect(createNodeChart(spec).open()).rejects.toThrow('Open the saved chart manually:');
  const url = vi.mocked(openBrowser).mock.calls[0]?.[0];
  if (!url) throw new Error('No chart URL was sent to the launcher');
  const file = new URL(url);
  directories.push(dirname(fileURLToPath(file)));
  expectOfflineChart(await readFile(file, 'utf8'), spec);
});

it('opens an isolated popup and downloads the same offline chart in the browser', async () => {
  vi.useFakeTimers();
  const popup = { opener: {}, location: { replace: vi.fn<(url: string) => void>() } };
  const open = vi.fn(() => popup);
  const link = { href: '', download: '', click: vi.fn() };
  vi.stubGlobal('window', { open });
  vi.stubGlobal('document', { createElement: vi.fn(() => link) });
  const chart = createBrowserChart(spec);
  chart.open();
  expect(popup.opener).toBeNull();
  const url = popup.location.replace.mock.calls[0]?.[0];
  if (!url) throw new Error('The popup was not navigated');
  expectOfflineChart(await (await fetch(url)).text(), spec);

  chart.save('chart.html');
  expect(link.download).toBe('chart.html');
  expect(link.click).toHaveBeenCalledOnce();
  expectOfflineChart(await (await fetch(link.href)).text(), spec);
  expect(() => chart.save('/tmp/chart.html')).toThrow('expects a filename');
  vi.runAllTimers();
});

it('reports when the browser blocks the chart popup', () => {
  vi.useFakeTimers();
  vi.stubGlobal('window', { open: vi.fn(() => null) });
  expect(() => createBrowserChart(spec).open()).toThrow('browser blocked');
  vi.runAllTimers();
});
