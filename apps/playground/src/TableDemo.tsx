import { DataTable, type TableRow } from '@finterion/charts-react';
import { useMemo, useState } from 'react';
import { useChartTheme } from './finterion/themeContext';

const columns = ['Fill ID', 'Symbol', 'Side', 'Venue', 'Quantity', 'Price'];
const symbols = ['BTC/USD', 'ETH/USD', 'SOL/USD', 'AVAX/USD', 'LINK/USD'];
const venues = ['Coinbase', 'Kraken', 'Bitstamp'];

export function TableDemo() {
  const theme = useChartTheme();
  const [paginated, setPaginated] = useState(false);
  const rows = useMemo(() => Array.from({ length: 100_000 }, (_, i): TableRow => [
    `FILL-${String(i + 1).padStart(6, '0')}`,
    symbols[i % symbols.length]!,
    i % 2 ? 'Sell' : 'Buy',
    venues[i % venues.length]!,
    (i % 49 + 1) / 100,
    ((i * 13) % 600_000 + 2000) / 100,
  ]), []);

  return (
    <div style={{ padding: 16 }}>
      <label style={{ display: 'block', marginBottom: 8 }}>
        <input type="checkbox" checked={paginated} onChange={(event) => setPaginated(event.target.checked)} />
        {' '}Paginate (50 rows per page)
      </label>
      <DataTable title="Execution blotter" theme={theme} columns={columns} rows={rows}
        {...(paginated ? { pageSize: 50 } : {})} />
    </div>
  );
}
