// Cmd+K search over pages, headings, components, tokens and icons, ranked by searchRank (the
// palette module's score, the shared synonym table, several words as a sum). The index loads on first open.
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Icon, Search, Sheet } from '@ds/Design';
import { score } from '@ds/palette';
import { onePerThing, searchRank, synonymTable, type SearchEntry } from './searchRank';
import { BASE, SECTION_INFO, sectionTitle } from './data';
import { SectionChip } from './sections';
import { useRouter } from './router';

type Entry = SearchEntry;

const KIND_ICON: Record<Entry['kind'], string> = { page: 'file', heading: 'listChecks', component: 'grid', token: 'sliders', icon: 'tag' };
let index: Entry[] | null = null;
let table = new Map<string, string[]>();

const KIND_TITLE: Record<Entry['kind'], string> = { component: 'Components', page: 'Pages', heading: 'Sections of pages', token: 'Tokens', icon: 'Icons' };
const KIND_ORDER: Entry['kind'][] = ['component', 'page', 'heading', 'token', 'icon'];
const RECENT = 'docs.recent';

/** The pages visited last (newest first), kept in this browser for the empty search. */
export function rememberVisit(slug: string, title: string) {
  try {
    const list = (JSON.parse(localStorage.getItem(RECENT) ?? '[]') as { slug: string; title: string }[]).filter((r) => r.slug !== slug);
    localStorage.setItem(RECENT, JSON.stringify([{ slug, title }, ...list].slice(0, 5)));
  } catch { /* private mode */ }
}
function recent(): { slug: string; title: string }[] {
  try { return JSON.parse(localStorage.getItem(RECENT) ?? '[]'); } catch { return []; }
}

function Lead({ r }: { r: Entry }) {
  if (r.kind === 'icon') return <span className="docs-results__lead" data-kind="icon"><Icon name={r.label} /></span>;
  if (r.kind === 'page') {
    const section = r.href.split('/')[0] ?? '';
    if (SECTION_INFO[section]) return <span className="docs-results__lead"><SectionChip id={section} /></span>;
  }
  return <span className="docs-results__lead" data-kind={r.kind}><Icon name={KIND_ICON[r.kind]} /></span>;
}

/** A section of a page names its page and the page's section ("Sheet · Components", "Sheets ·
 * Patterns"): pages of the same name in two sections stay apart. */
function detailOf(r: Entry): string | undefined {
  if (r.kind !== 'heading' || !r.detail) return r.detail;
  const section = r.href.split('/')[0] ?? '';
  // A no-break space after the dot: a wrapped detail starts its line with "· Components"
  return SECTION_INFO[section] ? `${r.detail} ·\u00a0${sectionTitle(section)}` : r.detail;
}

/** `returnFocus`: where the focus goes when the search closes (the field had it while open). */
export function SearchSheet({ open, onClose, initialQuery = '', returnFocus }: { open: boolean; onClose: () => void; initialQuery?: string; returnFocus?: RefObject<HTMLElement | null> }) {
  const { navigate, route } = useRouter();
  const [entries, setEntries] = useState<Entry[] | null>(index);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [recents, setRecents] = useState<{ slug: string; title: string }[]>([]);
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
    setQuery(initialQuery);
    setActive(0);
    setRecents(recent());
    // The field is autofocused while the sheet opens, inside the tap (iOS raises the keyboard
    // only then); this is the fallback where the sheet took the focus itself
    const t = setTimeout(() => { const f = document.querySelector<HTMLInputElement>('.docs-search-sheet input'); if (f && document.activeElement !== f) f.focus(); }, 60);
    return () => clearTimeout(t);
  }, [open]);
  // The results in groups (components, pages, sections of pages, tokens, icons), best group first
  const groups = useMemo(() => {
    if (!entries) return [] as { kind: Entry['kind'] | 'recent' | 'start'; items: Entry[] }[];
    if (!query.trim()) {
      const byHref = new Map(entries.filter((e) => e.kind === 'page').map((e) => [e.href, e]));
      // The page open now is no place to go: it stays out of the recent ones
      const rec = recents.filter((r) => r.slug !== route.slug).map((r) => byHref.get(`${r.slug}/`)).filter((e): e is Entry => !!e);
      const start = ['components/button/', 'foundations/colour/', 'patterns/forms/', 'getting-started/apps/', 'getting-started/agents/', 'foundations/icons/'].map((h) => byHref.get(h)).filter((e): e is Entry => !!e && !rec.includes(e) && e.href !== `${route.slug}/`);
      return [...(rec.length ? [{ kind: 'recent' as const, items: rec }] : []), { kind: 'start' as const, items: start.slice(0, rec.length ? 4 : 6) }];
    }
    // One hit per thing: a component whose page is a hit too is shown as its page, at the better place
    const ranked = onePerThing(searchRank(entries, query, table, score).slice(0, 40), query).slice(0, 30);
    const first = ranked[0]?.kind;
    const kinds = [...KIND_ORDER].sort((a, b) => (a === first ? -1 : b === first ? 1 : 0));
    return kinds.map((kind) => ({ kind, items: ranked.filter((r) => r.kind === kind).slice(0, kind === 'heading' || kind === 'token' ? 6 : 8) })).filter((g) => g.items.length);
  }, [entries, query, recents, route.slug]);
  const results = useMemo(() => groups.flatMap((g) => g.items), [groups]);
  useEffect(() => setActive(0), [query]);
  useEffect(() => { list.current?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' }); }, [active]);
  // As a dialog (from 744 px): as tall as the results, up to the dialog's cap; the first height at
  // once, later ones eased (CSS). The field stays put and only the results scroll (site.css), so
  // the height wanted is the field's plus the results' whole height (their scrollHeight)
  const refit = useRef<() => void>(() => {});
  useEffect(() => {
    if (!open || typeof ResizeObserver === 'undefined') return;
    const ul = list.current;
    const content = ul?.closest<HTMLElement>('.docs-search');
    const dialog = content?.closest<HTMLElement>('dialog');
    const body = content?.parentElement;
    if (!ul || !content || !dialog || !body) return;
    const mq = matchMedia('(min-width: 744px)');
    let frame = 0, later = 0;
    const fit = () => {
      if (!mq.matches) { dialog.removeAttribute('data-fit'); return; }
      const bs = getComputedStyle(body);
      const chrome = dialog.offsetHeight - body.clientHeight;
      const natural = ul.getBoundingClientRect().top - content.getBoundingClientRect().top + ul.scrollHeight;
      const want = Math.ceil(chrome + natural + parseFloat(bs.paddingTop) + parseFloat(bs.paddingBottom));
      dialog.style.setProperty('--docs-search-h', `${want}px`);
      if (!dialog.hasAttribute('data-fit')) { dialog.setAttribute('data-fit', ''); frame = requestAnimationFrame(() => dialog.setAttribute('data-fit', 'ease')); }
    };
    // A frame later, never inside the observer's own delivery (WebKit reports a loop otherwise)
    const schedule = () => { cancelAnimationFrame(later); later = requestAnimationFrame(fit); };
    refit.current = schedule;
    const ro = new ResizeObserver(schedule);
    ro.observe(content);
    mq.addEventListener('change', fit);
    return () => { refit.current = () => {}; ro.disconnect(); mq.removeEventListener('change', fit); cancelAnimationFrame(frame); cancelAnimationFrame(later); dialog.removeAttribute('data-fit'); dialog.style.removeProperty('--docs-search-h'); };
  }, [open]);
  // New results can grow under a list that is already cut (its box keeps its size): fit again
  useEffect(() => { refit.current(); }, [groups]);
  const go = (e: Entry | undefined) => {
    if (!e) return;
    onClose();
    navigate(`${BASE}${e.href}`);
  };
  let n = -1;
  const keyHints = typeof matchMedia === 'function' && matchMedia('(min-width: 900px) and (pointer: fine)').matches;
  return (
    <Sheet open={open} onClose={onClose} title="Search" closeLabel="Close" tall className="docs-search-sheet" returnFocus={returnFocus} foot={keyHints ? (
      // Pinned under the results (they scroll, the hints stay); only with a keyboard and a pointer
      <p className="docs-search__keys" aria-hidden="true"><span><kbd>↑</kbd><kbd>↓</kbd>to move</span><span><kbd>↵</kbd>to open</span><span><kbd>esc</kbd>to close</span></p>
    ) : undefined}>
      <div className="docs-search" onKeyDown={(e) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(results.length - 1, a + 1)); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
        else if (e.key === 'Enter') { e.preventDefault(); go(results[active]); }
        // Escape closes at once, also with text in the field (a search field would clear it first)
        else if (e.key === 'Escape') { e.preventDefault(); onClose(); }
      }}>
        <Search value={query} onChange={setQuery} placeholder="Components, tokens, icons" clearLabel="Clear" inputProps={{ autoFocus: true, 'aria-controls': 'docs-search-results', 'aria-activedescendant': results[active] ? `sr-${active}` : undefined, role: 'combobox', 'aria-expanded': true, 'aria-autocomplete': 'list' } as never} />
        <ul className="docs-results" id="docs-search-results" role="listbox" ref={list} aria-label="Results" onScroll={(e) => { e.currentTarget.toggleAttribute('data-scrolled', e.currentTarget.scrollTop > 0); }}>
          {!entries && <li className="docs-results__empty" role="presentation">Loading the index …</li>}
          {entries && results.length === 0 && <li className="docs-results__empty" role="presentation"><span className="docs-results__none">Nothing found for “{query}”.</span><span>Try a German or English word: “Betrag”, “toggle”, “Abstand”.</span></li>}
          {groups.map((g) => (
            <li key={g.kind} role="presentation">
              <span className="docs-results__group" id={`srg-${g.kind}`}>{g.kind === 'recent' ? 'Recent' : g.kind === 'start' ? 'Start here' : KIND_TITLE[g.kind]}</span>
              <ul role="group" aria-labelledby={`srg-${g.kind}`} className="docs-results__items">
              {g.items.map((r) => {
                const i = ++n;
                return (
                  <li key={`${g.kind}-${r.id}`} id={`sr-${i}`} role="option" aria-selected={i === active} data-active={i === active ? '' : undefined}>
                    <a href={`${BASE}${r.href}`} onClick={(e) => { e.preventDefault(); go(r); }} onMouseMove={() => { if (i !== active) setActive(i); }} tabIndex={-1}>
                      <Lead r={r} />
                      <span className="docs-results__text"><span className="docs-results__label">{r.label}</span>{detailOf(r) && <span className="docs-results__detail">{detailOf(r)}</span>}</span>
                      <Icon name="arrowRight" className="docs-results__go" />
                    </a>
                  </li>
                );
              })}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    </Sheet>
  );
}
