// The site search's ranking: the palette module's score per word, the shared synonym table
// (content/synonyms.yaml, the same table the MCP server uses) and several words scored as a sum,
// so any word may miss ("modal dialog" finds Sheet). Components rank above pages, tokens and icons;
// when a component matches, weak token and icon hits are left out. The scorer comes in as an
// argument (palette's `score`), so the Node tests can run this file as it is.

export interface SearchEntry { id: string; kind: 'page' | 'heading' | 'component' | 'token' | 'icon'; label: string; detail?: string; href: string; aliases?: string[] }
export interface SynonymEntry { words: string[]; means: string[] }
type Score = (item: { label: string; detail?: string; aliases?: readonly string[] }, query: string) => number;

/** Lower case, accents and German spellings folded, punctuation as space (like Fold in designdocs). */
export function fold(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/ß/g, 'ss')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');
}

/** The table as folded phrase → what it means. */
export function synonymTable(entries: readonly SynonymEntry[]): Map<string, string[]> {
  const table = new Map<string, string[]>();
  for (const e of entries) for (const w of e.words) { const f = fold(String(w)); table.set(f, [...(table.get(f) ?? []), ...e.means.map(String)]); }
  return table;
}

const MAX_PHRASE = 3;
interface Unit { text: string; means: string[] }

/** The query's words, the longest phrases of the table joined. */
export function units(query: string, table: Map<string, string[]>): Unit[] {
  const words = fold(query).split(' ').filter(Boolean);
  const out: Unit[] = [];
  for (let i = 0; i < words.length;) {
    let n = 1;
    let means: string[] = [];
    for (let k = Math.min(MAX_PHRASE, words.length - i); k >= 1; k--) {
      const m = table.get(words.slice(i, i + k).join(' '));
      if (m) { n = k; means = m; break; }
    }
    out.push({ text: words.slice(i, i + n).join(' '), means });
    i += n;
  }
  return out;
}

/** The share of a direct hit that the i-th meaning of a synonym scores (as meaningWeight in designdocs). */
const meaningWeight = (i: number) => (i === 0 ? 0.9 : Math.max(0.5, 0.75 - 0.05 * i));

const KIND_WEIGHT: Record<SearchEntry['kind'], number> = { component: 1, page: 1, heading: 0.8, token: 0.7, icon: 0.6 };
/** palette's fuzzy tier: letters in order with gaps */
const FUZZY = 200;

export function searchRank<T extends SearchEntry>(entries: readonly T[], query: string, table: Map<string, string[]>, score: Score): T[] {
  const parts = units(query, table);
  if (!parts.length) return [];
  const expand = parts.length > 1 || parts[0]!.means.length > 0;
  const scored = entries.map((e, index) => {
    let s = score(e, query);
    if (expand) {
      let total = 0;
      for (const u of parts) {
        let best = score(e, u.text);
        u.means.forEach((m, i) => { best = Math.max(best, score(e, m) * meaningWeight(i)); });
        total += best;
      }
      s = Math.max(s, total);
    }
    return { e, index, s: s * KIND_WEIGHT[e.kind] };
  }).filter((x) => x.s > 0);
  scored.sort((a, b) => b.s - a.s || a.index - b.index);
  const top = scored[0]?.s ?? 0;
  // A real word finds no letters-in-order noise; a component hit drops weak tokens and icons
  const component = scored.some((x) => x.e.kind === 'component' && x.s >= 500);
  return scored.filter((x) => (top <= FUZZY || x.s > FUZZY) && !(component && (x.e.kind === 'token' || x.e.kind === 'icon') && x.s < 500)).map((x) => x.e);
}

/** One hit per thing: a component and its page (same name) are one result. The page stands in for
 * the component, at the better of the two places, so "datum" opens with Date picker even though
 * the page alone scores lower than the component did. */
export function onePerThing<T extends SearchEntry>(ranked: readonly T[]): T[] {
  const norm = (x: string) => x.toLowerCase().replace(/\s+/g, '');
  const pages = new Map(ranked.filter((e) => e.kind === 'page').map((e) => [norm(e.label), e]));
  const placed = new Set<T>();
  const out: T[] = [];
  for (const e of ranked) {
    const page = e.kind === 'component' ? pages.get(norm(e.label)) : e.kind === 'page' ? e : undefined;
    const item = page ?? e;
    if (placed.has(item)) continue;
    placed.add(item);
    out.push(item);
  }
  return out;
}
