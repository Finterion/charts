import { readFileSync } from 'node:fs';
import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/browser.ts', 'src/node.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  minify: true,
  target: 'es2020',
  define: {
    __OFFLINE_CHART_HTML__: JSON.stringify(
      readFileSync(new URL('../../apps/embed/dist/standalone.html', import.meta.url), 'utf8'),
    ),
  },
});
