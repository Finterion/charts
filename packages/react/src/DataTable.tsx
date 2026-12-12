import { DEFAULT_FINTERION_LOGO_SVG, annotationColors, isValueAnnotation, resolveTheme, type ThemeName, type ThemeTokens, type ValueAnnotation } from '@finterion/charts-core';
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState, type CSSProperties } from 'react';
import { filterTableRowIndices, HEADER_HEIGHT, ROW_HEIGHT, tableRowWindow, type TableRow } from './tableRows';

export interface TableValueAnnotation extends ValueAnnotation {
  /** Zero-based row in the original input, not the filtered or paginated view. */
  row: number;
  /** Zero-based column in the input. */
  column: number;
}

export interface DataTableProps {
  columns: readonly string[];
  rows: readonly TableRow[];
  title?: string;
  theme?: ThemeName | ThemeTokens;
  /** Show the Finterion attribution badge (default: true). See the licence before disabling. */
  branding?: boolean;
  annotations?: readonly TableValueAnnotation[];
  /** Omit for continuous virtual scrolling. */
  pageSize?: number;
  height?: number | string;
}

export interface TableSpec extends Omit<DataTableProps, 'height'> {
  kind: 'table';
}

const tableStyles = `
.ftr-table { display:flex; flex-direction:column; box-sizing:border-box; min-width:0; overflow:hidden;
  border:1px solid var(--ft-border); border-radius:12px; background:var(--ft-bg); color:var(--ft-text);
  font:13px system-ui,sans-serif; }
.ftr-table * { box-sizing:border-box; }
.ftr-table-bar { display:flex; flex-wrap:wrap; align-items:center; gap:8px; padding:10px 12px;
  background:var(--ft-surface); border-bottom:1px solid var(--ft-border); }
.ftr-table-bar strong { margin-inline-end:auto; font-size:14px; letter-spacing:.02em; }
.ftr-table-bar strong::before { content:''; display:inline-block; width:7px; height:7px; border-radius:50%;
  margin-inline-end:8px; background:var(--ft-accent); box-shadow:0 0 10px var(--ft-glow); vertical-align:2px; }
.ftr-table :is(input, select, button) { font:inherit; min-width:0; max-width:100%; min-height:32px; border-radius:6px;
  border:1px solid var(--ft-border); background:var(--ft-bg); color:var(--ft-text); padding:4px 8px; }
.ftr-table input { width:155px; }
.ftr-table select { max-width:min(175px, 100%); }
.ftr-table :focus-visible { outline:2px solid var(--ft-accent); outline-offset:-2px; }
.ftr-table-scroll { flex:1; min-height:0; overflow:auto; container-type:inline-size; }
.ftr-table table { width:100%; min-width:calc(var(--ft-columns) * 132px); table-layout:fixed;
  border-spacing:0; color:inherit; font:inherit; }
.ftr-table thead { position:sticky; top:0; z-index:1; }
.ftr-table :is(th,td) { text-align:start; padding:0; }
.ftr-table th { background:var(--ft-bg); box-shadow:inset 0 -1px var(--ft-border); }
.ftr-table th > div { height:${HEADER_HEIGHT}px; font-weight:650; }
.ftr-table td > div { height:${ROW_HEIGHT}px; border-bottom:1px solid var(--ft-grid); }
.ftr-table :is(th,td) > div { padding:0 12px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.ftr-table th > div { line-height:${HEADER_HEIGHT}px; }
.ftr-table td > div { line-height:${ROW_HEIGHT - 1}px; }
.ftr-table .ftr-table-stripe { background:var(--ft-surface); }
.ftr-table tbody tr:not([aria-hidden]):hover { background:var(--ft-grid); }
.ftr-table .ftr-table-number { text-align:end; font-family:ui-monospace,monospace; font-variant-numeric:tabular-nums; }
.ftr-table .ftr-table-noted-cell { display:flex; align-items:center; gap:6px; }
.ftr-table .ftr-table-number.ftr-table-noted-cell { justify-content:flex-end; }
.ftr-table .ftr-table-noted-cell > span { min-width:0; overflow:hidden; text-overflow:ellipsis; }
.ftr-table .ftr-table-note { flex:none; min-height:0; height:22px; max-width:65%;
  vertical-align:middle; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; font:11px system-ui,sans-serif; }
@container (max-width: 560px) {
  .ftr-table table { min-width:calc(var(--ft-columns) * 84px); font-size:12px; }
  .ftr-table :is(th,td) > div { padding-inline:6px; }
  .ftr-table th > div, .ftr-table td > div:not(.ftr-table-noted-cell,.ftr-table-number) {
    display:grid; align-content:safe center; line-height:14px; white-space:normal; overflow-wrap:anywhere;
  }
  .ftr-table .ftr-table-note { width:22px; max-width:none; padding:0; }
  .ftr-table .ftr-table-note-label { display:none; }
}
.ftr-table-note-detail { flex:none; margin:0; padding:8px 12px; border-top:1px solid var(--ft-border); }
.ftr-table footer { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:6px 12px;
  padding:6px 12px; border-top:1px solid var(--ft-border); background:var(--ft-surface); }
.ftr-table nav { display:flex; flex-wrap:wrap; align-items:center; gap:8px; }
.ftr-table-brand { display:inline-flex; align-items:center; gap:5px; margin-inline-start:auto; min-height:24px;
  color:inherit; text-decoration:none; text-transform:uppercase; letter-spacing:.06em; font:10px ui-monospace,monospace; }
.ftr-table-brand:hover { text-decoration:underline; }
.ftr-table button:not(:disabled) { cursor:pointer; }
.ftr-table button:disabled { opacity:.5; }
`;

function TableBranding() {
  const id = useId();
  const logo = DEFAULT_FINTERION_LOGO_SVG.replace(/\bfc[my][12]\b/g, (gradient) => `${id}-${gradient}`);
  return (
    <a className="ftr-table-brand" href="https://finterion.com" target="_blank" rel="noopener noreferrer"
      aria-label="Powered by Finterion">
      Powered by <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: logo }} />
    </a>
  );
}

export function DataTable({ columns, rows, title = 'Data table', theme, branding = true, annotations, pageSize, height = 480 }: DataTableProps) {
  if (!columns.length) throw new RangeError('DataTable requires at least one column');
  if (pageSize !== undefined && (!Number.isSafeInteger(pageSize) || pageSize < 1)) {
    throw new RangeError('DataTable pageSize must be a positive safe integer');
  }
  const tokens = resolveTheme(theme);
  const style = {
    height,
    '--ft-bg': tokens.bg, '--ft-surface': tokens.surface, '--ft-text': tokens.text,
    '--ft-border': tokens.border, '--ft-grid': tokens.grid,
    '--ft-accent': tokens.accent, '--ft-glow': tokens.accentGlow,
  } as CSSProperties;

  const [query, setQuery] = useState({ search: '', column: 0, filter: '' });
  const deferredQuery = useDeferredValue(query);
  const [page, setPage] = useState(0);
  const [detail, setDetail] = useState<TableValueAnnotation>();
  const detailId = useId();
  const [view, setView] = useState({ offset: 0, height: 0 });
  const viewport = useRef<HTMLDivElement>(null);
  const matches = useMemo(
    () => filterTableRowIndices(rows, deferredQuery.search, Math.min(deferredQuery.column, columns.length - 1), deferredQuery.filter),
    [rows, deferredQuery, columns.length],
  );
  const notes = useMemo(() => {
    const index = new Map<string, TableValueAnnotation>();
    for (const note of annotations ?? []) {
      if (!isValueAnnotation(note) || !Number.isSafeInteger(note.row) || note.row < 0 || note.row >= rows.length
        || !Number.isSafeInteger(note.column) || note.column < 0 || note.column >= columns.length) {
        throw new RangeError('DataTable annotation must describe a valid source cell');
      }
      const key = `${note.row}:${note.column}`;
      if (index.has(key)) throw new RangeError('DataTable supports one annotation per cell');
      index.set(key, note);
    }
    return index;
  }, [annotations, rows.length, columns.length]);
  const matchCount = matches?.length ?? rows.length;
  const pages = pageSize ? Math.max(1, Math.ceil(matchCount / pageSize)) : 1;
  const currentPage = Math.min(page, pages - 1);
  const start = pageSize ? currentPage * pageSize : 0;
  const count = pageSize ? Math.min(pageSize, matchCount - start) : matchCount;
  const { first, last } = tableRowWindow(count, Math.min(view.offset, count * ROW_HEIGHT), view.height);

  useEffect(() => {
    const node = viewport.current;
    if (!node) return;
    const update = () => setView({ offset: node.scrollTop, height: node.clientHeight });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const node = viewport.current;
    if (!node) return;
    node.scrollTop = 0;
    setView({ offset: 0, height: node.clientHeight });
    setDetail(undefined);
  }, [deferredQuery, start, pageSize, notes]);

  const updateQuery = (patch: Partial<typeof query>) => {
    setPage(0);
    setQuery((previous) => ({ ...previous, ...patch }));
  };
  const spacer = (size: number) => size > 0 && (
    <tr aria-hidden="true"><td colSpan={columns.length} style={{ height: size * ROW_HEIGHT }} /></tr>
  );

  return (
    <section className="ftr-table" style={style} aria-label={title}>
      <style>{tableStyles}</style>
      <div className="ftr-table-bar">
        <strong>{title}</strong>
        <input type="search" aria-label="Search all columns" placeholder="Search all columns" value={query.search}
          onChange={(event) => updateQuery({ search: event.target.value })} />
        <select aria-label="Filter column" value={Math.min(query.column, columns.length - 1)}
          onChange={(event) => updateQuery({ column: Number(event.target.value) })}>
          {columns.map((label, index) => <option key={index} value={index}>{label}</option>)}
        </select>
        <input type="search" aria-label="Filter selected column" placeholder="Filter selected column" value={query.filter}
          onChange={(event) => updateQuery({ filter: event.target.value })} />
      </div>
      <div className="ftr-table-scroll" ref={viewport} tabIndex={0} role="region" aria-label="Table rows"
        onScroll={(event) => {
          const node = event.currentTarget;
          setView({ offset: node.scrollTop, height: node.clientHeight });
        }}>
        <table aria-label={title} aria-rowcount={count + 1} aria-busy={query !== deferredQuery}
          style={{ '--ft-columns': columns.length } as CSSProperties}>
          <thead><tr aria-rowindex={1}>
            {columns.map((label, index) => <th scope="col" key={index}><div title={label}>{label}</div></th>)}
          </tr></thead>
          <tbody>
            {spacer(first)}
            {Array.from({ length: last - first }, (_, index) => {
              const rowIndex = first + index;
              const sourceIndex = matches?.[start + rowIndex] ?? start + rowIndex;
              const row = rows[sourceIndex]!;
              return (
                <tr key={sourceIndex} aria-rowindex={rowIndex + 2}
                  className={rowIndex % 2 ? 'ftr-table-stripe' : undefined}>
                  {columns.map((_, column) => {
                    const cell = row[column];
                    const text = cell == null ? '\u2014' : String(cell);
                    const note = notes.size ? notes.get(`${sourceIndex}:${column}`) : undefined;
                    const colors = note && annotationColors[note.severity];
                    const className = (typeof cell === 'number' ? 'ftr-table-number' : '')
                      + (note ? ' ftr-table-noted-cell' : '');
                    return <td key={column}><div title={text}
                      className={className}>{note ? <span>{text}</span> : text}
                      {note && colors && <button className="ftr-table-note" type="button" aria-label={`${note.label}: ${note.message}`}
                        title={note.message} aria-expanded={detail === note} aria-controls={detailId}
                        style={{ background: colors.background, color: colors.foreground, borderColor: colors.foreground }}
                        onClick={() => setDetail(detail === note ? undefined : note)}>
                        {note.severity === 'info' ? 'i' : '!'}<span className="ftr-table-note-label"> {note.label}</span>
                      </button>}
                    </div></td>;
                  })}
                </tr>
              );
            })}
            {spacer(count - last)}
          </tbody>
        </table>
        {!count && <p style={{ padding: '0 12px' }}>{rows.length ? 'No matching rows.' : 'No rows to display.'}</p>}
      </div>
      <p className="ftr-table-note-detail" id={detailId} hidden={!detail} role="status">
        {detail && <><strong>{detail.label}:</strong> {detail.message}</>}
      </p>
      <footer>
        <span role="status">{matchCount.toLocaleString()} of {rows.length.toLocaleString()} rows</span>
        {pageSize !== undefined && (
          <nav aria-label="Table pagination">
            <button type="button" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>Previous</button>
            <span>Page {currentPage + 1} of {pages}</span>
            <button type="button" disabled={currentPage + 1 >= pages} onClick={() => setPage(currentPage + 1)}>Next</button>
          </nav>
        )}
        {branding && <TableBranding />}
      </footer>
    </section>
  );
}
