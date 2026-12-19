// title: Amounts as a num column
import { Amount, Table } from '@ds/Design';

interface Item { id: string; title: string; value: number }
const ROWS: Item[] = [
  { id: 'a', title: 'Miete', value: -1850 },
  { id: 'b', title: 'Strom', value: -142.3 },
  { id: 'c', title: 'Internet', value: -59.9 },
];

export default function Example() {
  return (
    <Table<Item> label="Fixkosten" rows={ROWS} rowKey={(r) => r.id} columns={[
      { id: 'title', head: 'Posten', cell: (r) => r.title },
      { id: 'value', head: 'Betrag', num: true, width: 'amount', cell: (r) => <Amount value={r.value} /> },
    ]} />
  );
}
