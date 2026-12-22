// The site frame: a header (menu, search, brand, theme), the navigation (a sidebar from 900 with
// one expandable block per section, a sheet on a phone with the sections as a strip of chips) and
// the page. Built from the module's components and tokens (site.css reads --ds-* only).
import { useEffect, useMemo, useRef, useState } from 'react';
import { useScrollEdges } from '@ds/scroll-edges';
import { Icon, Search, Segment, Sheet, Toasts } from '@ds/Design';
import { createShortcutHandler, isApplePlatform } from '@ds/shortcuts';
import { configureToasts } from '@ds/toast';
import { GROUP_ICON, meta, nav } from './data';
import { Link, useRouter } from './router';
import { PrefsContext, usePrefs, type BrandId, type Theme } from './prefs';
import { BrandSwitch } from './BrandSwitch';
import { pointOf, revealChange } from './reveal';
import { rememberVisit, SearchSheet } from './Search';
import { DocPage, NotFound } from './DocPage';
import { Home } from './Home';
import { SectionPage } from './SectionPage';
import { SectionChip, sectionHref, sectionOf } from './sections';

// The examples speak German: the toast's undo shorthand too
configureToasts({ undoLabel: 'Rückgängig' });

const REPO = 'https://github.com/platform-upstream/app-foundation';
type NavSection = { id: string; title: string; pages: { slug: string; title: string; group: string | null; badge: string | null }[] };

/** A section's pages without its own overview page (that one is the section's intro). */
const pageCount = (section: NavSection) => section.pages.filter((p) => p.slug !== `${section.id}/overview`).length;

function PageList({ section, current, onPick }: { section: NavSection; current: string; onPick?: () => void }) {
  const groups = section.id === 'components' ? nav.groups.filter((g) => section.pages.some((p) => p.group === g)) : [null];
  return (
    <>
      {groups.map((g) => (
        <div key={g ?? 'all'} className="docs-nav__group">
          {g && <h3 className="docs-nav__group-title"><Icon name={GROUP_ICON[g] ?? 'grid'} />{g}</h3>}
          <ul>
            {section.pages.filter((p) => !g || p.group === g).map((p) => (
              <li key={p.slug}>
                <Link to={`${p.slug}/`} aria-current={current === p.slug ? 'page' : undefined} onClick={onPick}>
                  {current === p.slug && <span className="docs-nav__mark" aria-hidden="true" />}
                  <span className="docs-nav__label">{p.title}</span>
                  {p.badge && <span className="docs-nav__badge" data-badge={p.badge.toLowerCase()}>{p.badge}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}

/** The sidebar: Overview, then one block per section; the current section stands open. */
function SideNav({ current }: { current: string }) {
  const active = sectionOf(current);
  const [open, setOpen] = useState<Set<string>>(() => new Set(active ? [active] : []));
  useEffect(() => { if (active) setOpen((o) => (o.has(active) ? o : new Set(o).add(active))); }, [active]);
  return (
    <nav className="docs-nav" aria-label="Documentation">
      <ul className="docs-nav__top">
        <li><Link to="" className="docs-nav__title" aria-current={current === '' ? 'page' : undefined}>{current === '' && <span className="docs-nav__mark" aria-hidden="true" />}<span className="docs-nav__home" aria-hidden="true"><Icon name="house" /></span><span className="docs-nav__label">Overview</span></Link></li>
      </ul>
      {(nav.nav as NavSection[]).map((section) => {
        if (!section.pages.length) return null;
        const single = section.pages.length === 1;
        const isOpen = !single && open.has(section.id);
        const toggle = () => setOpen((o) => { const n = new Set(o); if (n.has(section.id)) n.delete(section.id); else n.add(section.id); return n; });
        return (
          <div className="docs-nav__section" key={section.id} data-open={isOpen ? '' : undefined} data-here={active === section.id ? '' : undefined}>
            <div className="docs-nav__head">
              <Link to={sectionHref(section.id)} className="docs-nav__title" aria-current={current === section.id || (single && current === section.pages[0]!.slug) ? 'page' : undefined}>
                {(current === section.id || (single && current === section.pages[0]!.slug)) && <span className="docs-nav__mark" aria-hidden="true" />}
                <SectionChip id={section.id} />
                <span className="docs-nav__label">{section.title}</span>
              </Link>
              {!single && (
                <button type="button" className="docs-nav__toggle" aria-expanded={isOpen} aria-controls={`nav-${section.id}`} onClick={toggle}>
                  <span className="docs-sr">{section.title}: {isOpen ? 'hide pages' : 'show pages'}</span>
                  <span className="docs-nav__count" aria-hidden="true">{pageCount(section)}</span>
                  <Icon name="chevR" className="docs-nav__chev" />
                </button>
              )}
            </div>
            {!single && (
              <div className="docs-nav__pages" id={`nav-${section.id}`} inert={!isOpen}>
                <div className="docs-nav__pages-inner"><PageList section={section} current={current} /></div>
              </div>
            )}
          </div>
        );
      })}
      <div className="docs-nav__foot">
        <Link to="getting-started/changelog/" className="docs-nav__version"><span className="docs-nav__version-dot" aria-hidden="true" />Version {meta.version.release}</Link>
        {meta.version.short && <a href={`${REPO}/commit/${meta.version.commit}`} className="docs-nav__commit">{meta.version.short}</a>}
      </div>
    </nav>
  );
}

function ThemeToggle({ theme, onChange }: { theme: Theme; onChange: (t: Theme) => void }) {
  const dark = theme === 'dark';
  return (
    <button type="button" className="docs-theme" aria-label={dark ? 'Light mode' : 'Dark mode'} title={dark ? 'Light mode' : 'Dark mode'} onClick={(e) => revealChange(pointOf(e), () => onChange(dark ? 'light' : 'dark'), undefined, e.currentTarget)}>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="docs-theme__glyph">
        <mask id="docs-theme-mask"><rect width="24" height="24" fill="#fff" /><circle className="docs-theme__bite" cx="25" cy="3" r="8" fill="#000" /></mask>
        <circle className="docs-theme__core" cx="12" cy="12" r="5" mask="url(#docs-theme-mask)" fill="currentColor" />
        <path className="docs-theme__rays" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    </button>
  );
}

function MenuButton({ open, onClick }: { open: boolean; onClick: () => void }) {
  return (
    <button type="button" className="docs-menu-btn" aria-label="Menu" aria-expanded={open} aria-haspopup="dialog" onClick={onClick}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5h16" /><path d="M4 15.5h10" /></svg>
    </button>
  );
}

export const GithubMark = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="ds-i"><path fill="currentColor" stroke="none" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" /></svg>
);

/** The phone's menu: search, the sections as chips, the chosen section's pages, the look. */
function MenuSheet({ open, onClose, current, onSearch, brand, setBrand, theme, setTheme }: { open: boolean; onClose: () => void; current: string; onSearch: (q?: string) => void; brand: BrandId; setBrand: (b: BrandId, at?: { clientX: number; clientY: number } | null) => void; theme: Theme; setTheme: (t: Theme) => void }) {
  const here = sectionOf(current);
  const sections = (nav.nav as NavSection[]).filter((s) => s.pages.length);
  const [shown, setShown] = useState(here ?? 'getting-started');
  const [dir, setDir] = useState<'next' | 'prev' | null>(null);
  useEffect(() => { if (open) { setShown(here ?? 'getting-started'); setDir(null); } }, [open, here]);
  const section = sections.find((s) => s.id === shown) ?? sections[0]!;
  const strip = useRef<HTMLDivElement>(null);
  const look = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useScrollEdges(strip);
  const pick = (id: string, chip?: HTMLElement) => {
    const a = sections.findIndex((s) => s.id === shown), b = sections.findIndex((s) => s.id === id);
    setDir(b >= a ? 'next' : 'prev');
    setShown(id);
    // Another section's pages start at their top
    if (list.current) { list.current.scrollTop = 0; list.current.removeAttribute('data-scrolled'); }
    // The chosen chip comes into the middle of the strip, so its neighbours stay in reach
    chip?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  // Light and dark change with the same circle as the header's toggle, from the segment
  const changeTheme = (t: Theme) => {
    const r = look.current?.querySelector('.ds-segment')?.getBoundingClientRect();
    revealChange(r ? { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 } : null, () => setTheme(t));
  };
  return (
    <Sheet open={open} onClose={onClose} title="Menu" closeLabel="Close" tall className="docs-menu-sheet" foot={
      <div className="docs-menu-look" role="group" aria-label="Brand and appearance" ref={look}>
        <BrandSwitch brand={brand} onChange={setBrand} />
        <Segment label="Appearance" value={theme} onChange={changeTheme} options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} />
      </div>
    }>
      <button type="button" className="docs-menu-search" onClick={() => { onClose(); onSearch(); }}><Icon name="search" /><span>Search pages, tokens, icons</span></button>
      <div className="docs-menu-sections edge-fade" role="group" aria-label="Sections" ref={strip}>
        {sections.map((s) => (
          <button key={s.id} type="button" className="docs-menu-chip" aria-pressed={shown === s.id} onClick={(e) => pick(s.id, e.currentTarget)} data-here={here === s.id ? '' : undefined}>
            <SectionChip id={s.id} /><span>{s.title}</span>
          </button>
        ))}
      </div>
      {/* Search and the chips stay at the top; only the pages (and the links under them) scroll */}
      <div className="docs-menu-scroll" ref={list} onScroll={(e) => { e.currentTarget.toggleAttribute('data-scrolled', e.currentTarget.scrollTop > 0); }}>
      <div className="docs-menu-pages" key={section.id} data-dir={dir ?? undefined}>
        <Link to={sectionHref(section.id)} className="docs-menu-overview" onClick={onClose} aria-current={current === section.id || (section.pages.length === 1 && current === section.pages[0]!.slug) ? 'page' : undefined}>
          <SectionChip id={section.id} size="md" />
          <span className="docs-menu-overview__text">
            <span className="docs-menu-overview__title">{section.title}</span>
            <span className="docs-menu-overview__sub">{section.pages.length === 1 ? 'One page' : `Overview · ${pageCount(section)} pages`}</span>
          </span>
          <Icon name="chevR" className="docs-menu-overview__chev" />
        </Link>
        {section.pages.length > 1 && <nav className="docs-nav docs-nav--sheet" aria-label={section.title}><PageList section={section} current={current} onPick={onClose} /></nav>}
      </div>
      <p className="docs-menu-foot">
        <Link to="" onClick={onClose}><Icon name="house" />Overview</Link>
        <Link to="getting-started/changelog/" onClick={onClose}><Icon name="tag" />{meta.version.release}</Link>
        <a href={REPO}><GithubMark />Source</a>
      </p>
      </div>
    </Sheet>
  );
}

export function App() {
  const { route, loaded, pending } = useRouter();
  const prefs = usePrefs();
  const { brand, theme, setTheme } = prefs;
  const setBrand = (b: BrandId, at?: { clientX: number; clientY: number } | null) => revealChange(at ?? null, () => prefs.setBrand(b));
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mac, setMac] = useState(true);
  // The search gives the focus back to what had it, else to the header's search button (the field
  // inside has it while open)
  const searchFrom = useRef<HTMLElement | null>(null);
  const searchOpen = useRef(false);
  searchOpen.current = search;
  const openSearch = () => {
    const a = document.activeElement;
    searchFrom.current = a instanceof HTMLElement && a !== document.body && !a.closest('dialog') ? a : document.querySelector<HTMLElement>('.docs-search-btn');
    setSearch(true);
  };
  const openRef = useRef(openSearch);
  openRef.current = openSearch;
  useEffect(() => {
    setMac(isApplePlatform());
    const handler = createShortcutHandler({ primary: { k: () => { if (searchOpen.current) setSearch(false); else openRef.current(); return true; } }, primaryInDialog: true, keys: { '/': () => { if (!searchOpen.current) openRef.current(); return true; } } });
    const on = (e: KeyboardEvent) => { if (handler(e)) e.preventDefault(); };
    addEventListener('keydown', on);
    return () => removeEventListener('keydown', on);
  }, []);
  // The menu closes when the page changes; a visited page is offered again in the empty search
  useEffect(() => { if (loaded.page) rememberVisit(loaded.page.slug, loaded.page.title); }, [loaded.page]);
  useEffect(() => setMenu(false), [route.slug]);
  useEffect(() => {
    if (!menu) return;
    const frame = requestAnimationFrame(() => {
      const strip = document.querySelector<HTMLElement>('.docs-menu-sections');
      const chip = strip?.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (strip && chip) strip.scrollLeft = chip.offsetLeft - (strip.clientWidth - chip.offsetWidth) / 2;
      // The current page's row comes into view only when the list hides it; the list scrolls under
      // the search and the chips, which stay in view (site.css)
      const body = document.querySelector<HTMLElement>('.docs-menu-sheet .docs-menu-scroll');
      const row = body?.querySelector<HTMLElement>('.docs-nav [aria-current="page"]');
      if (body && row) {
        const b = body.getBoundingClientRect(), r = row.getBoundingClientRect();
        if (r.top < b.top || r.bottom > b.bottom) body.scrollTop += r.top - b.top - (b.height - r.height) / 2;
        body.toggleAttribute('data-scrolled', body.scrollTop > 0);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [menu]);

  // The sidebar shows the current page: scrolled (only the sidebar) so its entry sits in view
  useEffect(() => {
    const t = setTimeout(() => {
      const side = document.querySelector<HTMLElement>('.docs-side');
      const item = side?.querySelector<HTMLElement>('.docs-nav__pages [aria-current="page"]');
      if (!side || !item) return;
      const s = side.getBoundingClientRect(), r = item.getBoundingClientRect();
      if (r.top >= s.top && r.bottom <= s.bottom) return;
      // The entry about in the middle; the top then starts at a row (the first one that would show
      // whole), never with half a row under the header
      const want = side.scrollTop + r.top - s.top - (s.height - r.height) / 2;
      const rows = [...side.querySelectorAll<HTMLElement>('.docs-nav a, .docs-nav__group-title')].map((el) => el.getBoundingClientRect()).filter((b) => b.height > 0).map((b) => ({ top: side.scrollTop + b.top - s.top, bottom: side.scrollTop + b.bottom - s.top }));
      const first = rows.find((b) => b.top >= want);
      const above = first ? rows.filter((b) => b.bottom <= first.top).reduce((m, b) => Math.max(m, b.bottom), 0) : 0;
      side.scrollTo({ top: first ? Math.max(above, first.top - 8) : want });
    }, 280);
    return () => clearTimeout(t);
  }, [route.slug]);

  const body = useMemo(() => {
    if (!route.slug) return <Home />;
    if (loaded.section) return <SectionPage key={loaded.section} id={loaded.section} />;
    if (!loaded.page) return <NotFound />;
    return <DocPage key={loaded.page.slug} />;
  }, [route.slug, loaded]);

  return (
    <PrefsContext.Provider value={prefs}>
    <div className="docs" data-pending={pending ? '' : undefined} data-home={route.slug === '' ? '' : undefined}>
      <a className="docs-skip" href="#main">Skip to content</a>
      <header className="docs-header">
        <div className="docs-header__start">
          <MenuButton open={menu} onClick={() => setMenu(true)} />
          <Link to="" className="docs-logo" aria-label="Design system, overview">
            <span className="docs-logo__mark" aria-hidden="true"><span /><span /><span /><span /></span>
            <span className="docs-logo__name">Design system</span>
          </Link>
          <Link to="getting-started/changelog/" className="docs-version" title={`Built from ${meta.version.describe}`}>{meta.version.release}</Link>
        </div>
        <button type="button" className="docs-search-btn" onClick={openSearch} aria-keyshortcuts={mac ? 'Meta+K' : 'Control+K'}>
          <Icon name="search" />
          <span className="docs-search-btn__text">Search</span>
          <kbd aria-hidden="true">{mac ? '⌘' : 'Ctrl'} K</kbd>
        </button>
        <div className="docs-header__end">
          <div className="docs-header__brand"><BrandSwitch brand={brand} onChange={setBrand} /></div>
          <ThemeToggle theme={theme} onChange={setTheme} />
          <a className="docs-gh" href={REPO} aria-label="Source on GitHub" title="Source on GitHub"><GithubMark /></a>
        </div>
      </header>
      <div className="docs-body">
        <aside className="docs-side" aria-label="Pages">
          <SideNav current={route.slug} />
        </aside>
        <main id="main" className="docs-main">{body}</main>
      </div>
      <MenuSheet open={menu} onClose={() => setMenu(false)} current={route.slug} onSearch={(q) => { setSearchQuery(q ?? ''); openSearch(); }} brand={brand} setBrand={setBrand} theme={theme} setTheme={setTheme} />
      <SearchSheet open={search} initialQuery={searchQuery} returnFocus={searchFrom} onClose={() => { setSearch(false); setSearchQuery(''); }} />
      <Toasts label="Notifications" />
    </div>
    </PrefsContext.Provider>
  );
}
