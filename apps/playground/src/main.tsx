import React from 'react';
import { createRoot } from 'react-dom/client';
import { MergedPlayground } from './MergedPlayground';
import { TableDemo } from './TableDemo';
import { AnnotationsDemo } from './AnnotationsDemo';
import { ReturnsHeatmapDemo } from './ReturnsHeatmapDemo';
import { DailyReturnsDemo } from './DailyReturnsDemo';
import { PlaygroundThemeProvider } from './finterion/themeContext';

const demo = new URLSearchParams(location.search).get('demo');

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <PlaygroundThemeProvider>
      {demo === 'distribution' ? <DailyReturnsDemo /> : demo === 'returns' ? <ReturnsHeatmapDemo /> : demo === 'annotations' ? <AnnotationsDemo /> : demo === 'table' ? <TableDemo /> : <MergedPlayground />}
    </PlaygroundThemeProvider>
  </React.StrictMode>,
);
