// title: No results for a search
// description: Names the search term and offers the way back; the search field stays.
import { useState } from 'react';
import { EmptyState, Search, TextAction } from '@ds/Design';

export default function Example() {
  const [query, setQuery] = useState('Heizöl');
  return (
    <div className="ds-stack">
      <Search value={query} onChange={setQuery} placeholder="Belege durchsuchen" clearLabel="Suche leeren" />
      {query ? (
        <EmptyState icon="search" text={`Kein Beleg passt zu «${query}».`} action={<TextAction onClick={() => setQuery('')}>Suche leeren</TextAction>} />
      ) : (
        <EmptyState icon="inbox" text="24 Belege im Dezember." />
      )}
    </div>
  );
}
