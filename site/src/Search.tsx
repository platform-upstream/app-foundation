// Cmd+K search over pages, headings, components, tokens and icons, ranked by searchRank (the
// palette module's score, the shared synonym table, several words as a sum). The index loads on first open.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon, Search, Sheet } from '@ds/Design';
import { score } from '@ds/palette';
import { searchRank, synonymTable, type SearchEntry } from './searchRank';
import { BASE } from './data';
import { useRouter } from './router';

type Entry = SearchEntry;

const KIND_ICON: Record<Entry['kind'], string> = { page: 'file', heading: 'listChecks', component: 'grid', token: 'sliders', icon: 'tag' };
let index: Entry[] | null = null;
let table = new Map<string, string[]>();

export function SearchSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { navigate } = useRouter();
  const [entries, setEntries] = useState<Entry[] | null>(index);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (!open || entries) return;
    void import('./generated/search.json').then((m) => {
      const data = m.default as unknown as { entries: Entry[]; synonyms: { words: string[]; means: string[] }[] };
      table = synonymTable(data.synonyms);
      index = data.entries;
      setEntries(index);
    });
  }, [open, entries]);
  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActive(0);
    // The sheet focuses its title first; the search field takes the focus right after
    const t = setTimeout(() => document.querySelector<HTMLInputElement>('.docs-search-sheet input')?.focus(), 60);
    return () => clearTimeout(t);
  }, [open]);
  const results = useMemo(() => {
    if (!entries) return [];
    if (!query.trim()) return entries.filter((e) => e.kind === 'page').slice(0, 12);
    return searchRank(entries, query, table, score).slice(0, 30);
  }, [entries, query]);
  useEffect(() => setActive(0), [query]);
  useEffect(() => { list.current?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' }); }, [active]);
  const go = (e: Entry | undefined) => {
    if (!e) return;
    onClose();
    navigate(`${BASE}${e.href}`);
  };
  return (
    <Sheet open={open} onClose={onClose} title="Search" closeLabel="Close" tall className="docs-search-sheet">
      <div onKeyDown={(e) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(results.length - 1, a + 1)); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
        else if (e.key === 'Enter') { e.preventDefault(); go(results[active]); }
      }}>
        <Search value={query} onChange={setQuery} placeholder="Components, tokens, icons, guidelines" clearLabel="Clear" inputProps={{ 'aria-controls': 'docs-search-results', 'aria-activedescendant': results[active] ? `sr-${active}` : undefined, role: 'combobox', 'aria-expanded': true } as never} />
        <ul className="docs-results" id="docs-search-results" role="listbox" ref={list} aria-label="Results">
          {!entries && <li className="docs-results__empty">Loading the index …</li>}
          {entries && results.length === 0 && <li className="docs-results__empty">Nothing found for “{query}”.</li>}
          {results.map((r, i) => (
            <li key={r.id} id={`sr-${i}`} role="option" aria-selected={i === active} data-active={i === active ? '' : undefined}>
              <a href={`${BASE}${r.href}`} onClick={(e) => { e.preventDefault(); go(r); }} onMouseMove={() => setActive(i)} tabIndex={-1}>
                {r.kind === 'icon' ? <IconPreview name={r.label} /> : <Icon name={KIND_ICON[r.kind]} className="docs-results__icon" />}
                <span className="docs-results__text"><span className="docs-results__label">{r.label}</span>{r.detail && <span className="docs-results__detail">{r.detail}</span>}</span>
                <Icon name="chevR" className="docs-results__go" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </Sheet>
  );
}

function IconPreview({ name }: { name: string }) {
  return <Icon name={name} className="docs-results__icon" />;
}
