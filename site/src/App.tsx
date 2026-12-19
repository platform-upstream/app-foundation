// The site frame: a header (search, brand, theme), the navigation (a column from 900, a sheet on a
// phone), the page and its "On this page" column from 1240. Built from the module's components
// and tokens (site.css reads --ds-* only).
import { useEffect, useMemo, useState } from 'react';
import { Icon, IconButton, Sheet, Toasts } from '@ds/Design';
import { createShortcutHandler, isApplePlatform } from '@ds/shortcuts';
import { configureToasts } from '@ds/toast';

// The examples speak German: the toast's undo shorthand too
configureToasts({ undoLabel: 'Rückgängig' });
import { meta, nav } from './data';
import { Link, useRouter } from './router';
import { BRANDS, usePrefs, type BrandId } from './prefs';
import { SearchSheet } from './Search';
import { DocPage, NotFound } from './DocPage';
import { Home } from './Home';

function NavTree({ current, onPick }: { current: string; onPick?: () => void }) {
  return (
    <nav className="docs-nav" aria-label="Documentation">
      {onPick && <ul className="docs-nav__home"><li><Link to="" aria-current={current === '' ? 'page' : undefined} onClick={onPick}>Overview</Link></li></ul>}
      {nav.nav.map((section) => {
        if (!section.pages.length) return null;
        const groups = section.id === 'components' ? nav.groups.filter((g) => section.pages.some((p) => p.group === g)) : [null];
        return (
          <div className="docs-nav__section" key={section.id}>
            <h2 className="docs-nav__title">{section.title}</h2>
            {groups.map((g) => (
              <div key={g ?? 'all'} className="docs-nav__group">
                {g && <h3 className="docs-nav__group-title">{g}</h3>}
                <ul>
                  {section.pages.filter((p) => !g || p.group === g).map((p) => (
                    <li key={p.slug}>
                      <Link to={`${p.slug}/`} aria-current={current === p.slug ? 'page' : undefined} onClick={onPick}>{p.title}{p.badge && <span className="docs-nav__badge" data-badge={p.badge.toLowerCase()}>{p.badge}</span>}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        );
      })}
      <p className="docs-nav__version"><Link to="getting-started/changelog/" onClick={onPick}>Version {meta.version.release}</Link>{meta.version.short && <> · <a href={`https://github.com/platform-upstream/app-foundation/commit/${meta.version.commit}`}>{meta.version.short}</a></>}</p>
    </nav>
  );
}

function BrandPicker({ brand, onChange }: { brand: BrandId; onChange: (b: BrandId) => void }) {
  return (
    <label className="docs-brand">
      <span className="docs-sr">Brand</span>
      <span className="docs-brand__dot" aria-hidden="true" />
      <select value={brand} onChange={(e) => onChange(e.target.value as BrandId)} aria-label="Brand of the examples">
        {BRANDS.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
      </select>
      <Icon name="chevD" className="docs-brand__chev" />
    </label>
  );
}

export function App() {
  const { route, loaded, pending } = useRouter();
  const { brand, theme, setBrand, setTheme } = usePrefs();
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const [mac, setMac] = useState(true);
  useEffect(() => {
    setMac(isApplePlatform());
    const handler = createShortcutHandler({ primary: { k: () => { setSearch((s) => !s); return true; } }, primaryInDialog: true, keys: { '/': () => { setSearch(true); return true; } } });
    const on = (e: KeyboardEvent) => { if (handler(e)) e.preventDefault(); };
    addEventListener('keydown', on);
    return () => removeEventListener('keydown', on);
  }, []);
  // The menu closes when the page changes, and opens at the current page
  useEffect(() => setMenu(false), [route.slug]);
  useEffect(() => {
    if (!menu) return;
    const frame = requestAnimationFrame(() => document.querySelector('.docs-menu-sheet [aria-current="page"]')?.scrollIntoView({ block: 'center' }));
    return () => cancelAnimationFrame(frame);
  }, [menu]);

  // The sidebar shows the current page: scrolled (only the sidebar) so its entry sits in view
  useEffect(() => {
    const side = document.querySelector<HTMLElement>('.docs-side');
    const item = side?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!side || !item) return;
    const s = side.getBoundingClientRect(), r = item.getBoundingClientRect();
    if (r.top < s.top || r.bottom > s.bottom) side.scrollTop += r.top - s.top - (s.height - r.height) / 2;
  }, [route.slug]);

  const body = useMemo(() => {
    if (!route.slug) return <Home />;
    if (!loaded.page) return <NotFound />;
    return <DocPage key={loaded.page.slug} />;
  }, [route.slug, loaded]);

  return (
    <div className="docs" data-pending={pending ? '' : undefined}>
      <a className="docs-skip" href="#main">Skip to content</a>
      <header className="docs-header">
        <div className="docs-header__start">
          <IconButton icon="grid" label="Menu" className="docs-menu-btn" onClick={() => setMenu(true)} aria-expanded={menu} />
          <Link to="" className="docs-logo">
            <span className="docs-logo__mark" aria-hidden="true"><Icon name="grid" /></span>
            <span className="docs-logo__name">Design system</span>
          </Link>
          <Link to="getting-started/changelog/" className="docs-version" title={`Built from ${meta.version.describe}`}>{meta.version.release}</Link>
        </div>
        <button type="button" className="docs-search-btn" onClick={() => setSearch(true)}>
          <Icon name="search" />
          <span>Search</span>
          <kbd aria-hidden="true">{mac ? '⌘K' : 'Ctrl K'}</kbd>
        </button>
        <div className="docs-header__end">
          <BrandPicker brand={brand} onChange={setBrand} />
          <IconButton icon={theme === 'dark' ? 'sun' : 'contrast'} label={theme === 'dark' ? 'Light mode' : 'Dark mode'} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} />
          <a className="docs-gh" href="https://github.com/platform-upstream/app-foundation" aria-label="Source on GitHub" title="Source on GitHub">
            <svg viewBox="0 0 16 16" aria-hidden="true" className="ds-i"><path fill="currentColor" stroke="none" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" /></svg>
          </a>
        </div>
      </header>
      <div className="docs-body">
        <aside className="docs-side" aria-label="Pages">
          <NavTree current={route.slug} />
        </aside>
        <main id="main" className="docs-main">{body}</main>
      </div>
      <Sheet open={menu} onClose={() => setMenu(false)} title="Pages" closeLabel="Close" tall className="docs-menu-sheet">
        <NavTree current={route.slug} onPick={() => setMenu(false)} />
      </Sheet>
      <SearchSheet open={search} onClose={() => setSearch(false)} />
      <Toasts label="Notifications" />
    </div>
  );
}
