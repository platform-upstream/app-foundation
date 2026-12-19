// title: A single word
import { useState } from 'react';
import { Search } from '@ds/Design';

export default function Example() {
  const [query, setQuery] = useState('');
  return <Search value={query} onChange={setQuery} placeholder="Suche" clearLabel="Leeren" />;
}
