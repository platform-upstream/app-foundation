// title: Search with a filtered list
// description: The list filters as the person types; the clear button shows while the field holds text, cancel while it is focused.
import { useState } from 'react';
import { EmptyState, Group, Row, Search } from '@ds/Design';

const DOCUMENTS = ['Stromrechnung Dezember', 'Mietvertrag', 'Versicherungspolice', 'Steuerbescheid 2025'];

export default function Example() {
  const [query, setQuery] = useState('');
  const hits = DOCUMENTS.filter((d) => d.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <div className="ds-stack">
      <Search value={query} onChange={setQuery} placeholder="Dokumente durchsuchen" clearLabel="Suche leeren" cancelLabel="Abbrechen" />
      {hits.length > 0
        ? <Group>{hits.map((d) => <Row key={d} title={d} />)}</Group>
        : <EmptyState icon="search" text={`Kein Dokument passt zu «${query}».`} />}
    </div>
  );
}
