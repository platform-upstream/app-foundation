// title: Search, filters and the count
// description: The list filters while the person types; chips combine with the search; the head counts the hits. With nothing found, the search and the chips stay and one action resets them.
import { useState } from 'react';
import { Amount, Chip, ChipRow, EmptyState, Group, Row, Search, SectionHead, TextAction } from '@ds/Design';

const BILLS = [
  { title: 'Stromrechnung', from: 'Acme Energie', amount: 1240.5, open: true },
  { title: 'Nebenkosten', from: 'Anna Muster', amount: 480, open: true },
  { title: 'Radio und TV', from: 'Acme Medien', amount: 195.9, open: false },
  { title: 'Wartung Heizung', from: 'Acme Service', amount: 380, open: false },
  { title: 'Gasrechnung', from: 'Acme Energie', amount: 612.25, open: true },
];

export default function Example() {
  const [query, setQuery] = useState('');
  const [openOnly, setOpenOnly] = useState(false);
  const words = query.trim().toLowerCase();
  const hits = BILLS.filter((b) => (!openOnly || b.open) && (!words || `${b.title} ${b.from}`.toLowerCase().includes(words)));
  const reset = () => { setQuery(''); setOpenOnly(false); };
  return (
    <div>
      <Search value={query} onChange={setQuery} placeholder="Rechnungen durchsuchen" clearLabel="Suche leeren" />
      <ChipRow label="Filter">
        <Chip selected={openOnly} count={BILLS.filter((b) => b.open).length} onClick={() => setOpenOnly(!openOnly)}>Offen</Chip>
      </ChipRow>
      <SectionHead title={words || openOnly ? 'Treffer' : 'Alle Rechnungen'} count={hits.length} />
      {hits.length ? (
        <Group>
          {hits.map((b) => <Row key={b.title} title={b.title} subtitle={b.from} value={<Amount value={b.amount} unit="CHF" />} />)}
        </Group>
      ) : (
        <EmptyState icon="search" text={words ? `Keine Rechnung passt zu «${query.trim()}»${openOnly ? ' unter den offenen' : ''}.` : 'Keine offene Rechnung.'}
          action={<TextAction onClick={reset}>Suche und Filter zurücksetzen</TextAction>} />
      )}
    </div>
  );
}
