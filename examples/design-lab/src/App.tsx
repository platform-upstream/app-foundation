// The design lab: one app shell with every building block in the situations real apps meet,
// switchable between four brands, light, dark and system, and text size +2.
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppShell } from './foundation/AppShell.js';
import { toast } from './foundation/toast.js';
import { TopBar, LargeTitle, Logo, HeadButton, TabBar, MoreSheet, Sidebar, SidebarProfile, SkipLink, useLargeTitle, usePageFocus, PageProvider, PageHead, PageTopBar, type TabItem, type MoreTile } from './foundation/DesignShell.js';
import { lazyPage } from './foundation/lazyPage.js';
import { AppInfo } from './foundation/DesignAppInfo.js';
import { labVersionRoutes } from './version-routes.js';
import { Group, Row, SectionHead, Button, Initials, Icon, Segment, Avatar, ActionBar, Toasts, useBreakpoint } from './foundation/Design.js';
import { BRAND_NAMES, BRAND_LOGOS, ROUTES, SCREEN_NAMES, routeTitle, routeIcon, useLab, type BrandId, type Route } from './lab.js';
import { PaperHome, PaperList, PaperDetail, FinanceHome, FinanceList, FinanceDetail, OmniHome, OmniList, OmniDetail, AcmeHome, AcmeList, AcmeDetail, type HeroRef } from './screens/brands.js';
import { FormScreen, SheetsScreen, StatesScreen } from './screens/situations.js';
import { SettingsScreen } from './screens/settings.js';
import { LabWhatsNewCards, LabWhatsNewLive, LabWhatsNewPage, LabWhatsNewRow, LabWhatsNewScenes } from './screens/whats-new-row.js';
import { BenchList } from './screens/bench.js';
import { Probe } from './screens/probe.js';
import { LabVariants } from './screens/variants.js';
import { useCommandSheet } from './foundation/DesignCommand.js';
import { createShortcutHandler } from './foundation/shortcuts.js';
import { GO_KEYS, LabCommand } from './screens/command.js';

// The kit is its own chunk (pwa-shell lazyPage): once preloaded a switch to it renders at once
let kitModule: typeof import('./foundation/DesignKit.js') | undefined;
/** The kit's loader; main.tsx awaits it before the first render when the URL opens the kit. */
export const loadKit = Object.assign(() => import('./foundation/DesignKit.js').then((m) => (kitModule = m)), { loaded: () => kitModule });
const DesignKit = lazyPage(loadKit, 'DesignKit');
// The controls page is its own chunk too: React Aria comes with it, not in the first bundle
const ControlsScreen = lazyPage(() => import('./screens/controls.js'), 'ControlsScreen');

const SCREENS: Record<BrandId, { home: (p: { open: () => void }) => ReactNode; list: (p: { open: () => void }) => ReactNode; detail: (p: { titleRef: HeroRef; actions?: ReactNode }) => ReactNode }> = {
  paper: { home: PaperHome, list: PaperList, detail: PaperDetail },
  finance: { home: FinanceHome, list: FinanceList, detail: FinanceDetail },
  omni: { home: OmniHome, list: OmniList, detail: OmniDetail },
  acme: { home: AcmeHome, list: AcmeList, detail: AcmeDetail },
};
const TAB_ROUTES = ['home', 'list', 'form', 'kit'] as const;
const LIST_COUNT: Partial<Record<BrandId, number>> = { omni: 5 };
/** The brand's main action in the desktop page head (one button kind per level: text buttons). */
const NEW_ACTION: Record<BrandId, { label: string; icon: string }> = {
  paper: { label: 'Scannen', icon: 'scan' }, finance: { label: 'Buchung', icon: 'plus' }, omni: { label: 'Neue Aufgabe', icon: 'plus' }, acme: { label: 'Projekt', icon: 'plus' },
};
/** More destinations: tiles in the More sheet on a phone, sidebar entries on a desktop. */
const MORE_PLACES = [
  { id: 'wallet', label: 'Wallet', icon: 'wallet' },
  { id: 'folders', label: 'Mappen', icon: 'folder' },
  { id: 'senders', label: 'Absender', icon: 'building', dot: { label: 'Neuer Absender', tone: 'accent' } },
  { id: 'contracts', label: 'Verträge & Abos', icon: 'fileCheck', count: 3, countLabel: '3 fällig' },
  { id: 'import', label: 'Daten & Import', icon: 'database', count: 12, countLabel: '12 neue Dateien' },
  { id: 'retention', label: 'Aufbewahrung', icon: 'shield', dot: { label: 'Frist überschritten', tone: 'warning' } },
] as const;
/** ?tiles=long: long German single words as More tiles; a label never breaks inside a word, the
 *  grid fits instead (smaller labels, then fewer columns). */
const LONG_TILES = [
  { id: 'household', label: 'Haushaltsbuch', icon: 'book' },
  { id: 'notifications', label: 'Benachrichtigungen', icon: 'bell' },
  { id: 'preferences', label: 'Einstellungen', icon: 'settings' },
] as const;
/** A More place's badge on its tile: its count (red), or its dot (accent, a warning in red). */
const placeBadge = (p: (typeof MORE_PLACES)[number]): MoreTile['badge'] => ('count' in p ? { count: p.count, label: p.countLabel }
  : 'dot' in p ? { count: 1, label: p.dot.label, dot: true, tone: p.dot.tone === 'warning' ? 'danger' : 'accent' } : undefined);

/** The lab's signed-in person for AppInfo: the session ends eight hours after the page loaded. */
const LAB_SESSION = { name: 'Sam Lee', email: 'sam@example.org', expires: new Date(Date.now() + 8 * 3_600_000) };

/** True once the scroller is past `px` (the detail bar shows its title then). */
function useScrolledPast(px: number, key: unknown) {
  const [past, setPast] = useState(false);
  useEffect(() => {
    const main = document.querySelector('.app-shell-main');
    if (!main) return;
    const on = () => setPast(main.scrollTop > px);
    on();
    main.addEventListener('scroll', on, { passive: true });
    return () => main.removeEventListener('scroll', on);
  }, [px, key]);
  return past;
}

export function App() {
  const lab = useLab();
  const { brand, route, go } = lab;
  // Load the kit's chunk after the first paint, so the tab switch to it does not wait
  useEffect(() => { const id = setTimeout(DesignKit.preload, 300); return () => clearTimeout(id); }, []);
  // The search: ⌘K/Ctrl+K, "/" and the button at the top right; "g" then a letter jumps to a page
  const palette = useCommandSheet({ slash: true });
  useEffect(() => {
    const handle = createShortcutHandler({ go: Object.fromEntries(Object.entries(GO_KEYS).map(([r, k]) => [k, () => go(r as Route)])) });
    const down = (e: KeyboardEvent) => { if (handle(e)) e.preventDefault(); };
    addEventListener('keydown', down);
    return () => removeEventListener('keydown', down);
  }, [go]);
  const setTheme = useCallback((theme: typeof lab.theme) => lab.set({ theme }), [lab.set]);
  const [more, setMore] = useState(lab.more);
  // Browser back closes the More sheet (it has no history entry of its own)
  useEffect(() => {
    const back = () => setMore(false);
    addEventListener('popstate', back);
    return () => removeEventListener('popstate', back);
  }, []);
  const { titleRef, collapsed } = useLargeTitle();
  const bp = useBreakpoint();
  const desk = bp === 'desk' || bp === 'split' || bp === 'wide';
  const topNav = brand === 'omni';
  const heroRef = useRef<HTMLHeadingElement>(null);
  const past = useScrolledPast(60, route);
  const logo = <Logo label={BRAND_NAMES[brand]}><Icon name={BRAND_LOGOS[brand]} /></Logo>;
  const open = useCallback(() => go('detail', 'push'), [go]);
  const title = routeTitle(brand, route);
  usePageFocus(`${brand}/${route}`, `${title} · ${BRAND_NAMES[brand]}`);
  const isDetail = route === 'detail';
  const isForm = route === 'form' || route === 'controls';
  const current = isDetail ? 'list' : route;
  // "Zustände" renders its own head inside .ds-content (PageHead), as apps whose route components
  // draw their title do; the shell's bar learns title and collapse from it (PageHeadProvider).
  const pageHead = route === 'states';
  const listBadge = LIST_COUNT[brand];
  // The same counts as the tab bar: Paper's start (8 new), a list's unread
  const sideCount = (id: Route) => (id === 'home' && brand === 'paper' ? { count: 8, countTone: 'badge' as const, countLabel: '8 neue' }
    : id === 'list' && listBadge ? { count: listBadge, countTone: 'badge' as const, countLabel: `${listBadge} ungelesen` } : {});

  const tabs: TabItem[] = TAB_ROUTES.map((id) => ({
    id, label: routeTitle(brand, id), icon: routeIcon(brand, id), onClick: () => go(id),
    // Acme shows its count inside the icon (docked bar), the others as a badge.
    iconCount: id === 'list' && brand === 'acme' ? { count: 2, label: '2 heute fällig' } : undefined,
    badge: id === 'home' && brand === 'paper' ? { count: 8, label: '8 neue' } : id === 'list' && listBadge ? { count: listBadge, label: `${listBadge} ungelesen` }
      // A dot for "new here" (accent by default)
      : id === 'kit' ? { count: 1, label: 'Neue Bausteine', dot: true } : undefined,
  }));
  // ?tabaccent=on: the brand's main action as an accent tab in the middle (Paper's Scannen)
  if (lab.v.tabaccent === 'on') tabs.splice(2, 0, { id: 'new', label: NEW_ACTION[brand].label, icon: NEW_ACTION[brand].icon, accent: true, onClick: () => toast(NEW_ACTION[brand].label) });
  const tiles: MoreTile[] = [
    { id: 'detail', label: 'Detail', icon: routeIcon(brand, 'detail'), onClick: () => { setMore(false); go('detail'); } },
    { id: 'sheets', label: 'Sheets', icon: routeIcon(brand, 'sheets'), onClick: () => { setMore(false); go('sheets'); } },
    { id: 'states', label: 'Zustände', icon: routeIcon(brand, 'states'), badge: { count: 2, label: '2 neu' }, onClick: () => { setMore(false); go('states'); } },
    { id: 'kit', label: 'Kit', icon: 'sliders', onClick: () => { setMore(false); go('kit'); } },
    ...MORE_PLACES.map((p) => ({ id: p.id, label: p.label, icon: p.icon, badge: placeBadge(p), onClick: () => toast(p.label) })),
    ...(lab.v.tiles === 'long' ? LONG_TILES.map((p) => ({ ...p, onClick: () => toast(p.label) })) : []),
  ];

  const detailActions = <><Button variant="secondary" icon="share" onClick={() => toast('Geteilt')}>Teilen</Button><Button variant="secondary" onClick={() => toast('Später')}>Später</Button><Button variant="primary" icon="check" onClick={() => toast('Erledigt')}>Erledigt</Button></>;
  // Pages reached from the More sheet (not a tab): More is the active tab
  const fromMore = !(TAB_ROUTES as readonly string[]).includes(current);
  // Omni's AI button in the head, as in the app today (top bar on a desktop, head buttons on a phone)
  const kiButton = brand === 'omni' ? <Button variant="secondary" icon="sparkles" onClick={() => toast('KI fragen')}>KI</Button> : null;
  // Components, not calls: each screen keeps its own hooks.
  const { home: Home, list: List, detail: Detail } = SCREENS[brand];
  // ?bench=1000: the list route shows that many rows (perf benchmark)
  const bench = Math.min(5000, Number(new URLSearchParams(location.search).get('bench')) || 0);
  const wn = new URLSearchParams(location.search).get('wn');
  // The long list as one stable element: opening a sheet (state up here) re-renders the shell,
  // not the 1000 rows (perf: the sheet over the list paints in half the time)
  const benchList = useMemo(() => (bench ? <BenchList count={bench} open={open} /> : null), [bench, open]);
  const probe = new URLSearchParams(location.search).get('probe');
  let body: ReactNode;
  if (probe) body = <Probe kind={probe} />;
  else if (route === 'home') body = <Home open={open} />;
  else if (route === 'list') body = benchList ?? <List open={open} />;
  // Desktop: the page's actions at the title block in the standard height (Hero), not at the window edge
  else if (route === 'detail') body = <Detail titleRef={heroRef} actions={desk ? detailActions : undefined} />;
  else if (route === 'form') body = <FormScreen />;
  else if (route === 'controls') body = <ControlsScreen />;
  else if (route === 'sheets') body = <SheetsScreen />;
  else if (route === 'states') body = <StatesScreen />;
  else if (route === 'settings') body = <SettingsScreen onSettings={() => go('settings')} />;
  // ?wn=page: the whats-new module's history page in place of the route's content
  if (wn === 'page') body = <LabWhatsNewPage name={BRAND_NAMES[brand]} />;
  // ?wn=scenes: every picture of its cards; ?wn=cards: the cards over the route
  if (wn === 'scenes') body = <LabWhatsNewScenes />;
  if (wn === 'cards') body = <>{body}<LabWhatsNewCards name={BRAND_NAMES[brand]} /></>;
  // ?wn=live: the module with the file and this device's record
  if (wn === 'live') body = <>{body}<LabWhatsNewLive name={BRAND_NAMES[brand]} /></>;

  // The page head's actions: desktop text buttons (one kind per level; a form saves in its own
  // action row at the form's end), phone round head buttons
  const headActions = desk
    ? (isForm || route === 'settings' ? undefined : <><Button variant="secondary" icon="search" onClick={() => palette.show()}>Suchen</Button><Button variant="primary" icon={NEW_ACTION[brand].icon} onClick={() => toast(NEW_ACTION[brand].label)}>{NEW_ACTION[brand].label}</Button></>)
    : <>{brand === 'omni' && <HeadButton label="KI fragen" icon="sparkles" onClick={() => toast('KI fragen')} />}<HeadButton label="Suchen" icon="search" onClick={() => palette.show()} /><HeadButton label="Profil und Mehr" onClick={() => setMore(true)}><Avatar name="Sam Lee" /></HeadButton></>;
  const content = route === 'kit' ? (
    <>
      {/* The round-2 alternatives in the kit's slot, right after the mode switch (URL only) */}
      <Suspense fallback={null}>
        <DesignKit logo={logo} titleRef={titleRef} theme={lab.theme} onThemeChange={(theme) => lab.set({ theme })}
          extra={<div className="lab-kit-variants"><SectionHead title="Varianten zum Vergleich" /><LabVariants value={lab.v} onChange={lab.setVariant} /></div>} />
      </Suspense>
    </>
  ) : (
    <>
      {!isDetail && !pageHead && <LargeTitle ref={titleRef} title={title} logo={logo} count={route === 'list' && brand !== 'finance' ? 24 : undefined} actions={headActions} />}
      {/* key: a brand switch starts each screen fresh (its own filters and tabs). */}
      <div className="ds-content" key={`${brand}-${route}`}>{pageHead && <PageHead title={title} logo={logo} actions={headActions} />}{body}</div>
    </>
  );

  return (
    // The form route renders its own phone footer (PageFooter); the shell takes it from here
    <PageProvider>{({ footer }) => (<>
      <SkipLink />
      <AppShell
        topBar={isDetail
          ? <TopBar mode="bar" title={title} titleFollows collapsed={past} back={{ label: routeTitle(brand, 'list'), onClick: () => (history.length > 1 ? history.back() : go('list')) }} actions={desk ? undefined : <HeadButton label="Teilen" icon="share" onClick={() => toast('Geteilt')} />} />
          : pageHead ? <PageTopBar title={title} /> : <TopBar title={title} collapsed={collapsed} />}
        nav={<TabBar label="Navigation" items={tabs} current={fromMore ? null : current} more={{ label: 'Mehr', icon: 'grid', onClick: () => setMore(true), active: fromMore, badge: { count: 3, label: '3 neu' } }} />}
        footer={isDetail ? (
          <ActionBar phoneOnly>
            <Button variant="secondary" onClick={() => toast('Später')}>Später</Button>
            <Button variant="primary" icon="check" onClick={() => toast('Erledigt')}>Erledigt</Button>
          </ActionBar>
        ) : footer}
        sidebar={(
          // Every destination is an entry (no More button); the profile row at the bottom opens the
          // sheet with the person's settings (here the lab's switches).
          <Sidebar label="Seiten" brand={{ logo, name: BRAND_NAMES[brand] }}
            sections={topNav ? [
              // A top bar (Omni) holds the main destinations only, as the app does today
              { id: 'app', items: (['home', 'list', 'form', 'sheets', 'states', 'settings', 'kit'] as const).map((id) => ({ id, label: routeTitle(brand, id), icon: routeIcon(brand, id), current: route === id || (id === 'list' && isDetail), onClick: () => go(id), ...sideCount(id) })) },
            ] : [
              // The detail under a short name (a sidebar entry is never cut: "Stromrechnung", not "Stromrechnung De…")
              { id: 'app', items: (['home', 'list', 'detail'] as const).map((id) => ({ id, label: id === 'detail' ? SCREEN_NAMES[brand].detail.short ?? routeTitle(brand, id) : routeTitle(brand, id), icon: routeIcon(brand, id), current: route === id, onClick: () => go(id), ...sideCount(id) })) },
              // Not "Ablage": Paper's list is called that (owner point 32)
              { id: 'places', title: 'Bereiche', items: MORE_PLACES.map((p) => ({ id: p.id, label: p.label, icon: p.icon, onClick: () => toast(p.label), ...('count' in p ? { count: p.count, countLabel: p.countLabel } : {}), ...('dot' in p ? { dot: p.dot } : {}) })) },
              { id: 'lab', title: 'Situationen', items: ROUTES.filter((id): id is Exclude<Route, 'home' | 'list' | 'detail'> => !['home', 'list', 'detail'].includes(id)).map((id) => ({ id, label: routeTitle(brand, id), icon: routeIcon(brand, id), current: route === id, onClick: () => go(id) })) },
            ]}
            foot={kiButton ? <span className="lab-headtools">{kiButton}<SidebarProfile name="Sam Lee" detail="Profil und Anzeige" onClick={() => setMore(true)} /></span> : <SidebarProfile name="Sam Lee" detail="Profil und Anzeige" onClick={() => setMore(true)} />} />
        )}
        mainProps={{ id: 'main-content', tabIndex: -1, className: 'no-pan-x' }}
      >
        {content}
      </AppShell>
      <MoreSheet open={more} onClose={() => setMore(false)} title="Mehr" closeLabel="Schliessen" tiles={tiles}
        top={(<>
          {/* ?wn=new|seen: the whats-new module's row first, as an app puts it */}
          {(wn === 'new' || wn === 'seen') && <LabWhatsNewRow mode={wn} name={BRAND_NAMES[brand]} />}
          <div className="lab-switch">
            <Segment label="Marke" value={brand} onChange={(b) => lab.set({ brand: b })} options={[{ value: 'paper', label: 'Paper' }, { value: 'finance', label: 'Finance' }, { value: 'omni', label: 'Omni' }, { value: 'acme', label: 'Acme' }]} />
            <Segment label="Modus" value={lab.theme} onChange={(theme) => lab.set({ theme })} options={[{ value: 'light', label: 'Hell' }, { value: 'dark', label: 'Dunkel' }, { value: 'system', label: 'System' }]} />
            <Segment label="Tab-Leiste" value={lab.bar} onChange={(bar) => lab.set({ bar })} options={[{ value: 'brand', label: 'Wie Marke' }, { value: 'capsule', label: 'Kapsel' }, { value: 'docked', label: 'Fest' }]} />
            <Segment label="Textgrösse" value={lab.large ? 'large' : 'normal'} onChange={(v) => lab.set({ large: v === 'large' })} options={[{ value: 'normal', label: 'Text normal' }, { value: 'large', label: 'Text +2' }]} />
            <LabVariants value={lab.v} onChange={lab.setVariant} />
          </div>
        </>)}
        extra={<><SectionHead title="Personen" /><Group><Row title="Sam Lee" lead={<Initials name="Sam Lee" />} value="3" /><Row title="Kim Muster" lead={<Initials name="Kim Muster" />} value="4" /><Row title="Alex Beispiel" lead={<Initials name="Alex Beispiel" />} value="4" /></Group>
          {/* Last in the More sheet: the app's versions (AppInfo; labVersionRoutes) */}
          <AppInfo name={BRAND_NAMES[brand]} {...labVersionRoutes()} base="./" session={LAB_SESSION} push
            links={[{ label: 'Was ist neu', icon: 'gift', badge: { count: 1, label: 'Neues seit dem letzten Besuch', dot: true }, onSelect: () => toast('Was ist neu') }]} /></>} />
      <LabCommand brand={brand} theme={lab.theme} sheet={palette.sheet} go={go} setTheme={setTheme} />
      <Toasts label="Meldungen" />
    </>)}</PageProvider>
  );
}
