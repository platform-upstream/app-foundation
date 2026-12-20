// A section's overview (components/, foundations/ …): every page as a card with a preview. The
// previews of components, patterns and templates are their first example, rendered to HTML by
// the prerender (no script, no example code here); foundations and the rest get a small drawing
// built from the tokens. Components can be filtered by name and jumped to by group.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Icon, IconChip, Search } from '@ds/Design';
import { useScrollEdges } from '@ds/scroll-edges';
import { GROUP_ICON, groupId, meta, nav, SECTION_INFO, type NavPage } from './data';
import { Link, useRouter } from './router';
import { SectionChip } from './sections';
import { useThumbFit } from './thumbfit';
import { fold, synonymTable, units } from './searchRank';
import { Shot, useBrandAfterMount } from './shot';
import glance from './generated/glance.json';

/** Templates with a captured phone screen (scripts/screens.mjs): the card shows the real screen. */
const SCREEN_OF: Record<string, string> = {
  'templates/overview-page': 'overview', 'templates/list': 'list', 'templates/list-detail': 'list-detail',
  'templates/form': 'form', 'templates/settings': 'settings', 'templates/first-start': 'first-start',
};

function TemplateScreen({ name }: { name: string }) {
  const brand = useBrandAfterMount();
  return <span className="docs-card__screen"><Shot name={name} kind="phone" brand={brand} /></span>;
}

const PAGE_ICON: Record<string, string> = {
  'getting-started/apps': 'rocket', 'getting-started/agents': 'cpu', 'getting-started/changelog': 'clock', 'getting-started/contributing': 'users',
  'content/language': 'pencil', 'content/numbers': 'euro', accessibility: 'shield',
};

/** A small terminal: commands, their indented arguments, results; lines break only between chunks. */
function Term({ lines }: { lines: { kind: 'cmd' | 'arg' | 'ok'; chunks: string[] }[] }) {
  return (
    <span className="docs-tile__term docs-art--term">
      {lines.map((l, i) => (
        <span key={i} className={l.kind === 'cmd' ? 'docs-tile__line' : l.kind === 'arg' ? 'docs-tile__arg' : 'docs-tile__line docs-tile__ok'}>
          {l.chunks.map((c, k) => <span key={c}>{k === 0 && l.kind !== 'arg' && <b>{l.kind === 'cmd' ? '$' : '✓'} </b>}{c}</span>)}
        </span>
      ))}
    </span>
  );
}

/** Getting started: what each page sets up, as the terminal or file it ends in. */
const START_ART: Record<string, ReactNode> = {
  'getting-started/apps': <Term lines={[{ kind: 'cmd', chunks: ['frontend-registry'] }, { kind: 'arg', chunks: ['install'] }, { kind: 'ok', chunks: ['design', 'installed'] }]} />,
  'getting-started/agents': <Term lines={[{ kind: 'cmd', chunks: ['design-mcp'] }, { kind: 'arg', chunks: ['search', '"betrag"'] }, { kind: 'ok', chunks: ['AmountField'] }]} />,
  'getting-started/changelog': <div className="docs-art docs-art--versions"><span data-new="">{meta.version.release}</span><span /><span /></div>,
  'getting-started/contributing': <Term lines={[{ kind: 'cmd', chunks: ['ci/check.sh'] }, { kind: 'ok', chunks: ['go test'] }, { kind: 'ok', chunks: ['pnpm check'] }]} />,
};

/** A small drawing of a foundation, from the tokens (it follows the brand and theme). */
export function FoundationArt({ slug }: { slug: string }) {
  const name = slug.split('/').pop() ?? '';
  const art: Record<string, ReactNode> = {
    colour: <div className="docs-art docs-art--colour">{['accent', 'positive', 'warning', 'negative', 'neutral'].map((c) => <span key={c} data-c={c} />)}</div>,
    typography: <div className="docs-art docs-art--type"><span className="docs-art__aa">Aa</span><span className="docs-art__lines"><i /><i /><i /></span></div>,
    spacing: <div className="docs-art docs-art--spacing">{[4, 8, 12, 16, 24].map((n) => <span key={n} style={{ '--n': n } as CSSProperties} />)}</div>,
    shape: <div className="docs-art docs-art--shape"><span /><span /><span /></div>,
    elevation: <div className="docs-art docs-art--elevation"><span /><span /><span /></div>,
    motion: <div className="docs-art docs-art--motion"><svg viewBox="0 0 120 60" aria-hidden="true"><path d="M6 54 C 46 54, 50 6, 114 6" /></svg><span /></div>,
    icons: <div className="docs-art docs-art--icons">{['heart', 'bell', 'wallet', 'calendar', 'search', 'cart', 'leaf', 'mail', 'zap'].map((i) => <Icon key={i} name={i} />)}</div>,
    layout: <div className="docs-art docs-art--layout"><span /><span /><span /><span /></div>,
    tokens: <div className="docs-art docs-art--tokens"><code>--ds-space-16</code><code>--ds-radius-full</code><code>--ds-color-accent</code></div>,
    brands: <div className="docs-art docs-art--brands">{['#1f6feb', '#d9381e', '#e9a114', '#0f7b6c'].map((c) => <span key={c} style={{ '--swatch': c } as CSSProperties} />)}</div>,
    numbers: <div className="docs-art docs-art--figure"><span>1’284.50</span></div>,
    language: <div className="docs-art docs-art--words"><span>Speichern</span><span>Rechnung senden</span></div>,
  };
  if (art[name]) return <>{art[name]}</>;
  if (START_ART[slug]) return <>{START_ART[slug]}</>;
  const icon = PAGE_ICON[slug];
  const section = nav.pages.find((p) => p.slug === slug)?.section ?? '';
  return <div className="docs-art docs-art--icon">{icon ? <IconChip icon={icon} color={(SECTION_INFO[section]?.color ?? 1) as 1} size="lg" /> : <SectionChip id={section} size="lg" />}</div>;
}

/** A number stays on the line of its unit ("14 px", "20 px", "200 ms"): a no-break space between them. */
export const keepUnits = (text: string) => text.replace(/(\d) (?=(?:px|ms|s|%|KB|MB|pt)(?![\p{L}\d]))/gu, '$1\u00a0');

/** A page's card: preview (or drawing), title, one line. */
export function PageCard({ page, thumb, compact }: { page: NavPage; thumb?: string; compact?: boolean }) {
  const screen = SCREEN_OF[page.slug];
  const badge = nav.nav.find((s) => s.id === page.section)?.pages.find((p) => p.slug === page.slug)?.badge;
  return (
    <Link to={`${page.slug}/`} className="docs-card" data-section={page.section} data-compact={compact ? '' : undefined}>
      <span className="docs-card__stage" data-kind={screen ? 'screen' : thumb ? 'live' : 'art'}>
        {screen ? <TemplateScreen name={screen} /> : thumb
          ? <span className="docs-thumb" aria-hidden="true" inert dangerouslySetInnerHTML={{ __html: thumb }} />
          : <span className="docs-card__art" aria-hidden="true"><FoundationArt slug={page.slug} /></span>}
      </span>
      <span className="docs-card__body">
        <span className="docs-card__title">{page.title}{badge && <span className="docs-nav__badge" data-badge={badge.toLowerCase()}>{badge}</span>}</span>
        {!compact && <span className="docs-card__text">{keepUnits(page.blurb)}</span>}
      </span>
    </Link>
  );
}

/** The search's synonym table (content/synonyms.yaml), loaded with the search index on the first filter word. */
let synonyms: Map<string, string[]> | null = null;

/**
 * Whether a page matches the filter: every word (or phrase of the synonym table) is in its text,
 * or one of the word's meanings is its title, group or one of its components, or, on a page
 * without components (a pattern), starts a word of its text ("liste" finds Row, "betrag" finds Money).
 */
function matches(p: NavPage, q: string, table: Map<string, string[]> | null): boolean {
  const text = fold([p.title, p.blurb, p.summary, p.group ?? '', ...p.components].join(' '));
  if (text.includes(fold(q))) return true;
  if (!table) return false;
  const names = new Set([p.title, p.group ?? '', ...p.components].map(fold));
  const words = p.components.length ? '' : ` ${text}`;
  return units(q, table).every((u) => text.includes(u.text) || u.means.some((m) => names.has(fold(m)) || (!!words && words.includes(` ${fold(m)}`))));
}

export function SectionPage({ id }: { id: string }) {
  const { loaded } = useRouter();
  const thumbs = loaded.thumbs ?? {};
  const info = SECTION_INFO[id]!;
  const title = nav.sections.find((s) => s.id === id)?.title ?? id;
  // The section's own intro page is this page's lead, not a card
  const pages = nav.pages.filter((p) => p.section === id && p.slug !== `${id}/overview`);
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const [table, setTable] = useState(synonyms);
  useEffect(() => {
    if (!q || table) return;
    void import('./generated/search.json').then((m) => { synonyms ??= synonymTable((m.default as unknown as { synonyms: { words: string[]; means: string[] }[] }).synonyms); setTable(synonyms); }, () => setTable(new Map()));
  }, [q, table]);
  const shown = useMemo(() => (q ? pages.filter((p) => matches(p, q, table)) : pages), [pages, q, table]);
  const groups = id === 'components' ? nav.groups.filter((g) => shown.some((p) => p.group === g)) : [null];
  const filterable = id === 'components' || id === 'patterns';
  const root = useRef<HTMLDivElement>(null);
  useThumbFit(root, `${id} ${shown.length}`);
  // The group chips scroll sideways on a phone: the edge with more fades out
  const jump = useRef<HTMLElement>(null);
  useScrollEdges(jump);
  return (
    <div className="docs-section" data-section={id} ref={root}>
      <header className="docs-section__head">
        <nav className="docs-crumbs" aria-label="Breadcrumb"><ol><li><Link to="">Overview</Link></li><li aria-current="page">{title}</li></ol></nav>
        <div className="docs-section__title">
          <SectionChip id={id} size="lg" />
          <h1 tabIndex={-1}>{title}</h1>
        </div>
        <p className="docs-lead">{keepUnits(info.blurb)}</p>
        {filterable && (
          <div className="docs-section__tools">
            <Search value={query} onChange={setQuery} placeholder={`Filter ${pages.length} ${title.toLowerCase()}`} clearLabel="Clear" />
            {id === 'components' && !q && (
              <nav className="docs-section__jump edge-fade" aria-label="Groups" ref={jump}>
                {groups.map((g) => g && <a key={g} href={`#${groupId(g)}`} className="docs-jump"><Icon name={GROUP_ICON[g] ?? 'grid'} />{g}<span className="docs-jump__n">{pages.filter((p) => p.group === g).length}</span></a>)}
              </nav>
            )}
            {q && shown.length > 0 && <p className="docs-section__found" aria-live="polite">{shown.length} of {pages.length}</p>}
          </div>
        )}
      </header>
      {shown.length === 0 && table && <p className="docs-section__empty">Nothing matches “{query}”. <button type="button" className="docs-linkbtn" onClick={() => setQuery('')}>Show all</button></p>}
      {groups.map((g) => {
        const list = shown.filter((p) => !g || p.group === g);
        if (!list.length) return null;
        return (
          <section key={g ?? 'all'} className="docs-section__group" aria-labelledby={g ? groupId(g) : undefined}>
            {g && <h2 id={groupId(g)} className="docs-section__group-title"><Icon name={GROUP_ICON[g] ?? 'grid'} />{g}<span className="docs-section__count">{list.length}</span></h2>}
            <ul className="docs-cards" data-kind={id}>
              {list.map((p) => <li key={p.slug}><PageCard page={p} thumb={thumbs[p.slug]} /></li>)}
            </ul>
          </section>
        );
      })}
      {id === 'content' && !q && <Glance />}
    </div>
  );
}

/** The content section's pages at a glance: each one's table of right and wrong ways, as pairs. */
function Glance() {
  const tables = glance as { slug: string; title: string; rows: { what: string | null; good: string; bad: string }[] }[];
  if (!tables.length) return null;
  return (
    <section className="docs-section__group docs-glance" aria-labelledby="glance">
      <h2 id="glance" className="docs-section__group-title"><Icon name="checkCircle" />Write this, not that</h2>
      <div className="docs-glance__cols">
        {tables.map((t) => (
          <section key={t.slug} className="docs-glance__card" aria-labelledby={`glance-${groupId(t.title)}`}>
            <h3 id={`glance-${groupId(t.title)}`}><Link to={`${t.slug}/`}>{t.title}<Icon name="chevR" /></Link></h3>
            <ul>
              {t.rows.map((r, i) => (
                <li key={i}>
                  {r.what && <span className="docs-glance__what" dangerouslySetInnerHTML={{ __html: r.what }} />}
                  <span className="docs-glance__good"><Icon name="check" /><span dangerouslySetInnerHTML={{ __html: r.good }} /></span>
                  <span className="docs-glance__bad"><Icon name="x" /><span className="docs-sr">Not: </span><span dangerouslySetInnerHTML={{ __html: r.bad }} /></span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}
