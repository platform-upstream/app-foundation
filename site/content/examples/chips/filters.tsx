// title: Filters, a menu chip and a removable word
// description: Toggle chips combine; a menu chip opens a list sheet; a removable chip drops a recognised search word.
import { useState } from 'react';
import { Chip, ChipRow, ListSheet } from '@ds/Design';

const KINDS = [
  { value: 'alle', label: 'Alle Arten' },
  { value: 'rechnung', label: 'Rechnung' },
  { value: 'vertrag', label: 'Vertrag' },
  { value: 'police', label: 'Police' },
];

export default function Example() {
  const [chips, setChips] = useState<string[]>(['offen']);
  const [kind, setKind] = useState('alle');
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState<string | null>('2024');
  const toggle = (c: string) => setChips((xs) => (xs.includes(c) ? xs.filter((x) => x !== c) : [...xs, c]));
  return (
    <>
      <ChipRow label="Filter">
        <Chip selected={chips.includes('offen')} count={4} onClick={() => toggle('offen')}>offen</Chip>
        <Chip selected={chips.includes('bezahlt')} onClick={() => toggle('bezahlt')}>bezahlt</Chip>
        <Chip menu selected={kind !== 'alle'} onClick={() => setOpen(true)}>{kind === 'alle' ? 'Art' : KINDS.find((k) => k.value === kind)?.label}</Chip>
        {word != null && <Chip onRemove={() => setWord(null)} removeLabel={`Suchwort ${word} entfernen`}>{word}</Chip>}
      </ChipRow>
      <ListSheet open={open} onClose={() => setOpen(false)} title="Art" closeLabel="Schliessen" options={KINDS} value={kind} onChange={(v) => setKind(String(v))} />
    </>
  );
}
