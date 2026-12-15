export type TableCell = string | number | boolean | null;
export type TableRow = readonly TableCell[];
export type TableSort = { column: number; direction: 'ascending' | 'descending' };

export function sortTableRowIndices(
  rows: readonly TableRow[],
  sort: TableSort,
): number[] {
  const { column, direction } = sort;
  const indices = Array.from(rows.keys());
  return indices.sort((left, right) => {
    const a = rows[left]?.[column];
    const b = rows[right]?.[column];
    const missingA = a == null || a === 'Unavailable';
    const missingB = b == null || b === 'Unavailable';
    if (missingA || missingB) return Number(missingA) - Number(missingB);
    const numberA = a === 'Infinity' ? Infinity : typeof a === 'number' ? a : undefined;
    const numberB = b === 'Infinity' ? Infinity : typeof b === 'number' ? b : undefined;
    if ((numberA === undefined) !== (numberB === undefined)) return numberA === undefined ? 1 : -1;
    const order = numberA !== undefined && numberB !== undefined
      ? Number(numberA > numberB) - Number(numberA < numberB)
      : String(a).localeCompare(String(b));
    return direction === 'ascending' ? order : -order;
  });
}

export const ROW_HEIGHT = 36;
export const HEADER_HEIGHT = 36;

export function tableRowWindow(count: number, scrollTop: number, height: number) {
  const overscan = 6;
  const first = Math.min(count, Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - overscan));
  const last = Math.min(count, Math.ceil((scrollTop + Math.max(0, height - HEADER_HEIGHT)) / ROW_HEIGHT) + overscan);
  return { first, last };
}
