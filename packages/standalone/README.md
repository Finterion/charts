# Finterion Charts Standalone

Open an interactive chart in a browser, or save it as a self-contained HTML
file. The HTML embeds both the specification and the chart renderer; it does
not need a server or a network connection. `createChart` accepts a
`ChartSpec` or a multi-chart `ChartCanvasSpec`.

```bash
npm install @finterion/charts-standalone
```

## Node.js 18+

```js
import { createChart } from '@finterion/charts-standalone';

const chart = createChart(spec);
await chart.save('./chart.html'); // Writes to this path (parent must exist).
await chart.open();               // Opens the default browser with a temp HTML file.
```

Both methods return the written path. `open()` waits for the system launcher,
which may wait for the browser to exit, and leaves the temporary file available
for the browser to read. On WSL or a headless machine, use `save()` and open
the HTML file manually in a browser.

## Browser JavaScript

```js
import { createChart } from '@finterion/charts-standalone';

const chart = createChart(spec);
openButton.addEventListener('click', () => chart.open());
saveButton.addEventListener('click', () => chart.save('chart.html'));
```

Call `open()` from a user gesture to avoid popup blocking. `save()` starts a
download with the supplied filename; the browser controls the destination.
