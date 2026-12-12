import { describe, expect, it } from 'vitest';
import { filterTableRowIndices, HEADER_HEIGHT, ROW_HEIGHT, tableRowWindow, type TableRow } from './tableRows';

describe('table rows', () => {
  it('combines case-insensitive global search and a selected column filter', () => {
    const rows: TableRow[] = [['BTC', 'Buy', 0], ['BTC', 'Sell', false], ['ETH', 'Buy', null]];
    expect(filterTableRowIndices(rows, ' btc ', 1, 'BU')).toEqual([0]);
    expect(filterTableRowIndices(rows, '0', 1, '')).toEqual([0]);
    expect(filterTableRowIndices(rows, 'false', 0, 'BTC')).toEqual([1]);
    expect(filterTableRowIndices(rows, 'null', 0, '')).toEqual([]);
    expect(filterTableRowIndices(rows, ' ', 1, '')).toBeUndefined();
  });

  it('bounds rendered rows at the end of a 100,000-row list and on short pages', () => {
    const viewport = HEADER_HEIGHT + 10 * ROW_HEIGHT;
    const end = tableRowWindow(100_000, 99_990 * ROW_HEIGHT, viewport);
    expect(end.last).toBe(100_000);
    expect(end.first).toBeLessThanOrEqual(99_990);
    expect(end.last - end.first).toBeLessThan(30);
    expect(tableRowWindow(3, 0, viewport)).toEqual({ first: 0, last: 3 });
  });
});
