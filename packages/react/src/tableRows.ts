export type TableCell = string | number | boolean | null;
export type TableRow = readonly TableCell[];

export function filterTableRowIndices(
  rows: readonly TableRow[],
  search: string,
  column: number,
  filter: string,
): number[] | undefined {
  const query = search.trim().toLowerCase();
  const value = filter.trim().toLowerCase();
  if (!query && !value) return undefined;
  const includes = (cell: TableCell | undefined, term: string) =>
    cell != null && String(cell).toLowerCase().includes(term);
  const indices: number[] = [];
  rows.forEach((row, index) => {
    if ((!value || includes(row[column], value)) && (!query || row.some((cell) => includes(cell, query)))) indices.push(index);
  });
  return indices;
}

export const ROW_HEIGHT = 36;
export const HEADER_HEIGHT = 36;

export function tableRowWindow(count: number, scrollTop: number, height: number) {
  const overscan = 6;
  const first = Math.min(count, Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - overscan));
  const last = Math.min(count, Math.ceil((scrollTop + Math.max(0, height - HEADER_HEIGHT)) / ROW_HEIGHT) + overscan);
  return { first, last };
}
