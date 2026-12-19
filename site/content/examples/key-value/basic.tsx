// title: Facts of one thing
// description: Label left, value right; stack puts a long value under its label; edit shows a pen and makes the row a button.
import { Amount, KeyValue } from '@ds/Design';
import { toast } from '@ds/toast';

export default function Example() {
  return (
    <KeyValue
      label="Rechnung"
      items={[
        { label: 'Absender', value: 'Energie Nord' },
        { label: 'Fällig', value: '4. Januar 2027' },
        { label: 'Betrag', value: <Amount value={142.3} unit="CHF" /> },
        { label: 'Notiz', value: 'Zählerstand vom 30. November', edit: true, onClick: () => toast('Notiz bearbeiten') },
        { label: 'Verwendungszweck', value: 'Rechnung 2026-1204, Kundennummer 40 118 233, Projekt Nord', stack: true },
      ]}
    />
  );
}
