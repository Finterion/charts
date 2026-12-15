import { describe, expect, it } from 'vitest';
import { HEADER_HEIGHT, ROW_HEIGHT, sortTableRowIndices, tableRowWindow, type TableRow } from './tableRows';

describe('table rows', () => {
  it('sorts source rows numerically, keeps ties stable and leaves missing cells last', () => {
    const rows: TableRow[] = [
      ['BTC A', 12], ['BTC B', 2], ['BTC C', 'Unavailable'], ['BTC D', 2],
      ['BTC E', null], ['ETH', 100], ['BTC F', 'Infinity'],
    ];
    expect(sortTableRowIndices(rows, { column: 1, direction: 'ascending' }))
      .toEqual([1, 3, 0, 5, 6, 2, 4]);
    expect(sortTableRowIndices(rows, { column: 1, direction: 'descending' }))
      .toEqual([6, 5, 0, 1, 3, 2, 4]);
    expect(sortTableRowIndices(rows, { column: 0, direction: 'descending' }).slice(0, 3))
      .toEqual([5, 6, 4]);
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
