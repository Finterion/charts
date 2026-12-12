import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DataTable } from './DataTable';

describe('table identity', () => {
  const props = { columns: ['Symbol'], rows: [['BTC/USD']], title: 'Trade fills' };

  it('renders the supplied title and the standard attribution by default', () => {
    const markup = renderToStaticMarkup(createElement(DataTable, props));
    expect(markup).toContain('<strong>Trade fills</strong>');
    expect(markup).toContain('aria-label="Powered by Finterion"');
    expect(markup).toContain('href="https://finterion.com"');
  });

  it('can hide attribution without hiding the title', () => {
    const markup = renderToStaticMarkup(createElement(DataTable, { ...props, branding: false }));
    expect(markup).toContain('<strong>Trade fills</strong>');
    expect(markup).not.toContain('aria-label="Powered by Finterion"');
  });
});
