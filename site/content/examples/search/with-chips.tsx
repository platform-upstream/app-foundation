// title: Search with filter chips
// description: Over a long list: the search (sticky on the page) and a row of filter chips under it.
import { useState } from 'react';
import { Chip, ChipRow, Search } from '@ds/Design';

export default function Example() {
  const [query, setQuery] = useState('');
  const [chips, setChips] = useState<string[]>(['Offen']);
  const toggle = (c: string) => setChips((xs) => (xs.includes(c) ? xs.filter((x) => x !== c) : [...xs, c]));
  return (
    <div>
      <Search value={query} onChange={setQuery} placeholder="Aufgaben durchsuchen" clearLabel="Suche leeren" sticky />
      <ChipRow label="Filter">
        {['Offen', 'Diese Woche', 'Blockiert', 'Erledigt'].map((c) => <Chip key={c} selected={chips.includes(c)} onClick={() => toggle(c)}>{c}</Chip>)}
      </ChipRow>
    </div>
  );
}
