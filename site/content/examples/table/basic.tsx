// title: Bookings as a table
// description: Fixed column widths from the tokens, the amount right aligned; Konto, Kategorie and Datum step aside on a narrow table (drop), so the amount stays in view.
import { Amount, Table } from '@ds/Design';
import { toast } from '@ds/toast';

interface Booking { id: string; day: string; title: string; cat: string; account: string; value: number }

const BOOKINGS: Booking[] = [
  { id: 'b1', day: '01.12.2026', title: 'Supermarkt Beispiel', cat: 'Lebensmittel', account: 'Privatkonto', value: -42.1 },
  { id: 'b2', day: '01.12.2026', title: 'Bahn, Halbtax-Abo Verlängerung', cat: 'Mobilität', account: 'Privatkonto', value: -20.3 },
  { id: 'b3', day: '28.11.2026', title: 'Lohn November', cat: 'Einkommen', account: 'Privatkonto', value: 6200 },
  { id: 'b4', day: '27.11.2026', title: 'Miete Dezember', cat: 'Wohnen', account: 'Gemeinschaftskonto', value: -1850 },
];

export default function Example() {
  return (
    <Table<Booking>
      label="Buchungen Dezember"
      rows={BOOKINGS}
      rowKey={(r) => r.id}
      onRow={(r) => toast(r.title)}
      columns={[
        { id: 'day', head: 'Datum', width: 'date', drop: 2, cell: (r) => r.day },
        { id: 'title', head: 'Buchung', wrap: true, cell: (r) => r.title },
        { id: 'cat', head: 'Kategorie', width: 'medium', drop: 2, cell: (r) => r.cat },
        { id: 'account', head: 'Konto', width: 'short', drop: 1, cell: (r) => r.account },
        { id: 'value', head: 'Betrag', num: true, width: 'amount', cell: (r) => <Amount value={r.value} tone={r.value > 0 ? 'positive' : undefined} /> },
      ]}
    />
  );
}
