// The site search's ranking: the palette module's score per word, the shared synonym table
// (content/synonyms.yaml, the same table the MCP server uses) and several words scored as a sum,
// so any word may miss ("modal dialog" finds Sheet). A page or component whose title holds the word
// ranks above synonym hits; when one matches well, weak components, tokens and icons are left out. The scorer comes in as an
// argument (palette's `score`), so the Node tests can run this file as it is.

export interface SearchEntry { id: string; kind: 'page' | 'heading' | 'component' | 'token' | 'icon'; label: string; detail?: string; href: string; aliases?: string[] }
export interface SynonymEntry { words: string[]; means: string[]; note?: string }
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
/** palette's tiers this file reads: a word of the label starts with the query (and above), an alias starts with it */
const WORD_START = 800, ALIAS = 700, ALIAS_EXACT = 710;
/** A page or component title that holds the query's word beats any synonym's meaning (at most 0.9 of an exact hit):
 * "card" opens with Choice cards, not with Group, which the table lists for it */
const TITLE_BONUS = 150;
/** An alias that only starts with the query is a weak hit ("date" in "Daten" names Table):
 * it drops below the strong hits, so the filter below leaves it out next to them */
const WEAK_ALIAS = 0.7;
const STRONG = 500;

export function searchRank<T extends SearchEntry>(entries: readonly T[], query: string, table: Map<string, string[]>, score: Score): T[] {
  const parts = units(query, table);
  if (!parts.length) return [];
  const expand = parts.length > 1 || parts[0]!.means.length > 0;
  const weigh = (e: T, q: string) => { const s = score(e, q); return s >= ALIAS && s < ALIAS_EXACT ? s * WEAK_ALIAS : s; };
  const scored = entries.map((e, index) => {
    const direct = weigh(e, query);
    let s = direct >= WORD_START && (e.kind === 'page' || e.kind === 'component') ? direct + TITLE_BONUS : direct;
    if (expand) {
      let total = 0;
      for (const u of parts) {
        let best = weigh(e, u.text);
        u.means.forEach((m, i) => { best = Math.max(best, score(e, m) * meaningWeight(i)); });
        total += best;
      }
      s = Math.max(s, total);
    }
    return { e, index, s: s * KIND_WEIGHT[e.kind] };
  }).filter((x) => x.s > 0);
  scored.sort((a, b) => b.s - a.s || a.index - b.index);
  const top = scored[0]?.s ?? 0;
  // A real word finds no letters-in-order noise; a strong component or page hit drops weak
  // components, tokens and icons (a word in their description or the start of an alias)
  const strong = scored.some((x) => (x.e.kind === 'component' || x.e.kind === 'page') && x.s >= STRONG);
  return scored.filter((x) => (top <= FUZZY || x.s > FUZZY) && !(strong && x.e.kind !== 'page' && x.e.kind !== 'heading' && x.s < STRONG)).map((x) => x.e);
}

/** One hit per thing: a component and its page are one result, the page standing in at the better
 * of the two places. Its page is the page of the same name or the page its detail names
 * ("Component · Date picker"), so "date" opens with Date picker, not with DateField; a component
 * named exactly as asked ("datefield") stays itself. */
export function onePerThing<T extends SearchEntry>(ranked: readonly T[], query = ''): T[] {
  const norm = (x: string) => x.toLowerCase().replace(/\s+/g, '');
  const pages = new Map(ranked.filter((e) => e.kind === 'page').map((e) => [norm(e.label), e]));
  const asked = norm(query);
  const pageOf = (e: T) => {
    if (norm(e.label) === asked) return pages.get(asked);
    const named = /^Component · (.+)$/.exec(e.detail ?? '')?.[1];
    return pages.get(norm(e.label)) ?? (named ? pages.get(norm(named)) : undefined);
  };
  const placed = new Set<T>();
  const out: T[] = [];
  for (const e of ranked) {
    const page = e.kind === 'component' ? pageOf(e) : e.kind === 'page' ? e : undefined;
    const item = page ?? e;
    if (placed.has(item)) continue;
    placed.add(item);
    out.push(item);
  }
  return out;
}
