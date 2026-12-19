// title: Amounts as plain text
import { Table } from '@ds/Design';

interface Item { id: string; title: string; value: string }
const ROWS: Item[] = [
  { id: 'a', title: 'Miete', value: '-1850' },
  { id: 'b', title: 'Strom', value: '-142.3' },
  { id: 'c', title: 'Internet', value: '-59.90' },
];

export default function Example() {
  return (
    <Table<Item> label="Fixkosten" rows={ROWS} rowKey={(r) => r.id} columns={[
      { id: 'title', head: 'Posten', cell: (r) => r.title },
      { id: 'value', head: 'Betrag', cell: (r) => r.value },
    ]} />
  );
}
