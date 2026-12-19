// title: A placeholder that names the list
import { useState } from 'react';
import { Search } from '@ds/Design';

export default function Example() {
  const [query, setQuery] = useState('');
  return <Search value={query} onChange={setQuery} placeholder="Rechnungen durchsuchen" clearLabel="Suche leeren" />;
}
