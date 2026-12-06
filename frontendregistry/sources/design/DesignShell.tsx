// Shell of the design language (app-foundation registry module `design`). Registry-owned: do not
// edit in an application; `frontend-registry check` fails on any change. Header (large title with
// logo, glass band when scrolled, plain bar on detail pages), tab capsule, more sheet and sidebar,
// for the slots of pwa-shell's AppShell:
//
//   <AppShell
//     topBar={<TopBar title="Bookings" collapsed={collapsed} actions={…} />}
//     nav={<TabBar label="Main" items={tabs} current={current} more={{ label: 'More', onClick: openMore }} />}
//     sidebar={<Sidebar label="Main" brand={…} sections={…} />}>
//     <LargeTitle ref={titleRef} title="Bookings" logo={<Logo>…</Logo>} actions={…} />
//     <div className="ds-content">…</div>
//   </AppShell>
//   <MoreSheet open={more} onClose={…} title="More" closeLabel="Close" tiles={…} top={…} extra={…} />
//
// The nav is never position: fixed: the capsule (.ds-dock) overlaps the scroller with a negative
// margin in the nav slot, the docked bar sits in the flow below it; --shell-nav-height stays right
// for toasts either way. Copy (labels) is the app's.
import { forwardRef, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { NavBadge } from './NavBadge.js';
import { useSlidingIndicator } from './motion.js';
import { Icon, Sheet } from './Design.js';
import type { IconName } from './design-icons.js';

const cx = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ');

/** A link component of the app's router; it receives exactly these props. */
export type LinkComponent = (props: { href: string; className: string; children: ReactNode; 'aria-current'?: 'page'; onClick?: () => void }) => ReactNode;

function Anchor({ link, href, className, current, onClick, children }: { link?: LinkComponent; href: string; className: string; current?: boolean; onClick?: () => void; children: ReactNode }) {
  const ac = current ? ('page' as const) : undefined;
  if (link) return <>{link({ href, className, children, 'aria-current': ac, onClick })}</>;
  return <a href={href} className={className} aria-current={ac} onClick={onClick}>{children}</a>;
}

// ================================================================ Header

/**
 * Collapsed when the large title has scrolled under the bar: its bottom edge is within 6 px of the
 * bar's bottom. Reads the shell's scroller (.app-shell-main).
 */
export function useLargeTitle(): { titleRef: RefObject<HTMLDivElement | null>; collapsed: boolean } {
  const titleRef = useRef<HTMLDivElement>(null);
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    const title = titleRef.current;
    const scroller = title?.closest<HTMLElement>('.app-shell-main') ?? null;
    const bar = document.querySelector<HTMLElement>('.ds-topbar__band');
    if (!title) return;
    const check = () => {
      const h1 = title.querySelector('h1') ?? title;
      const barBottom = bar?.getBoundingClientRect().bottom ?? 0;
      setCollapsed(h1.getBoundingClientRect().bottom <= barBottom + 6);
    };
    check();
    const target: HTMLElement | Window = scroller ?? window;
    target.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    return () => {
      target.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
    };
  }, []);
  return { titleRef, collapsed };
}

export interface TopBarProps {
  /** The page title (shown centred in the band once the large title is gone). */
  title: ReactNode;
  /** From useLargeTitle (pages with a large title) or from the hero's position (detail pages). */
  collapsed?: boolean;
  /** "bar": a detail page; the bar is always there, the title follows the hero (`titleFollows`). */
  mode?: 'large' | 'bar';
  /** In bar mode: hide the title until `collapsed` (the hero title scrolled away). */
  titleFollows?: boolean;
  /** Back with the previous page's name. */
  back?: { label: string; href?: string; onClick?: () => void };
  /** Header buttons (HeadButton, avatar). On a page with a large title they belong to LargeTitle. */
  actions?: ReactNode;
  /** Wide screens: tools in the band (period, currency, "as of"). */
  tools?: ReactNode;
  link?: LinkComponent;
  className?: string;
}

export function TopBar({ title, collapsed = false, mode = 'large', titleFollows, back, actions, tools, link, className }: TopBarProps) {
  const backInner = (
    <>
      <Icon name="chevL" />
      <span>{back?.label}</span>
    </>
  );
  return (
    <header className={cx('ds-topbar', mode === 'bar' && 'ds-topbar--bar', className)} data-collapsed={collapsed ? '' : undefined}>
      <div className="ds-topbar__band">
        <div className="ds-topbar__bar">
          {back && (back.href != null ? <Anchor link={link} href={back.href} className="ds-back" onClick={back.onClick}>{backInner}</Anchor> : <button type="button" className="ds-back" onClick={back.onClick}>{backInner}</button>)}
          <span className="ds-topbar__title" aria-hidden={mode === 'large' && !collapsed ? true : undefined} data-follows-hero={titleFollows ? '' : undefined}>{title}</span>
          {tools != null && <div className="ds-topbar__tools">{tools}</div>}
          {actions != null && <div className="ds-topbar__actions">{actions}</div>}
        </div>
      </div>
    </header>
  );
}

export interface LargeTitleProps {
  title: ReactNode;
  count?: ReactNode;
  /** The app logo (Logo) before the title; hidden on wide screens (the sidebar shows it). */
  logo?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  /** Focus target after navigation. */
  headingId?: string;
  className?: string;
}

export const LargeTitle = forwardRef<HTMLDivElement, LargeTitleProps>(function LargeTitle({ title, count, logo, subtitle, actions, headingId, className }, ref) {
  return (
    <div ref={ref} className={cx('ds-largetitle', className)}>
      {logo}
      <h1 id={headingId} tabIndex={-1}>
        <span>{title}</span>
        {count != null && <span className="ds-count">{count}</span>}
      </h1>
      {actions != null && <div className="ds-largetitle__actions">{actions}</div>}
      {subtitle != null && <p className="ds-largetitle__sub">{subtitle}</p>}
    </div>
  );
});

/** The app mark: a rounded square in the app colour (gradient to the partner) with a white glyph
 *  (an <svg> with fill="currentColor", or an <img>). */
export function Logo({ children, small, label }: { children: ReactNode; small?: boolean; label?: string }) {
  return (
    <span className={cx('ds-logo', small && 'ds-logo--sm')} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {children}
    </span>
  );
}

export interface HeadButtonProps {
  label: string;
  icon?: IconName | string;
  /** Instead of an icon (an Avatar). */
  children?: ReactNode;
  onClick?: () => void;
  href?: string;
  pressed?: boolean;
  badge?: { count: number; label: string };
  link?: LinkComponent;
}

/** A 44 header button (36 visible), flat. */
export function HeadButton({ label, icon, children, onClick, href, pressed, badge, link }: HeadButtonProps) {
  const inner = (
    <span className="nav-badge-anchor">
      {children ?? (icon ? <Icon name={icon} /> : null)}
      {badge && <NavBadge count={badge.count} label={badge.label} />}
    </span>
  );
  if (href != null) {
    return link ? <>{link({ href, className: 'ds-headbtn', children: <><span className="ds-sr">{label}</span>{inner}</>, onClick })}</> : (
      <a className="ds-headbtn" href={href} aria-label={label} onClick={onClick}>{inner}</a>
    );
  }
  return <button type="button" className="ds-headbtn" aria-label={label} aria-pressed={pressed} onClick={onClick}>{inner}</button>;
}

// ================================================================ Tab bar (capsule or docked)

export interface TabItem {
  id: string;
  label: string;
  icon: IconName | string;
  href?: string;
  onClick?: () => void;
  badge?: { count: number; label: string; dot?: boolean };
  /** A count inside the icon instead of a badge (a cart's "0"); `label` is its spoken text. */
  iconCount?: { count: number; label: string };
  /** Optional: one main action as a filled field in the app colour. */
  accent?: boolean;
}

export type TabBarStyle = 'capsule' | 'docked';

/** The tab bar variant from the tokens (--ds-tabbar-style, from --brand-tabbar-style), followed
 *  while a platform or app changes the brand on <html> at run time. */
function useTokenTabbarStyle(el: RefObject<HTMLElement | null>, fixed?: TabBarStyle): TabBarStyle {
  const [style, setStyle] = useState<TabBarStyle>(fixed ?? 'capsule');
  useEffect(() => {
    if (fixed) { setStyle(fixed); return; }
    const read = () => {
      const node = el.current ?? document.documentElement;
      setStyle(getComputedStyle(node).getPropertyValue('--ds-tabbar-style').trim() === 'docked' ? 'docked' : 'capsule');
    };
    read();
    if (typeof MutationObserver === 'undefined') return;
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, { attributes: true });
    return () => observer.disconnect();
  }, [el, fixed]);
  return style;
}

export interface TabBarProps {
  /** The nav's accessible name. */
  label: string;
  items: TabItem[];
  /** The id of the active tab; null when a page under More is open (see `more.active`). */
  current: string | null;
  /** The More tab (opens MoreSheet); leave out when More opens from the avatar. */
  more?: { label: string; icon?: IconName | string; onClick: () => void; active?: boolean; badge?: { count: number; label: string; dot?: boolean } };
  /** A tap on the tab that is already active (scroll to top, back to the list root). */
  onReselect?: (id: string) => void;
  /** capsule (floating glass, default) or docked (opaque, full width, a mark over the active
   *  icon). Without it the tokens decide (--ds-tabbar-style). */
  variant?: TabBarStyle;
  link?: LinkComponent;
  className?: string;
}

export function TabBar({ label, items, current, more, onReselect, variant, link, className }: TabBarProps) {
  const nav = useRef<HTMLElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const barStyle = useTokenTabbarStyle(nav, variant);
  const activeKey = more?.active ? '__more' : current;
  const { style, instant } = useSlidingIndicator(bar, '.ds-tab[aria-current="page"], .ds-tab[data-active]', barStyle === 'docked' ? null : activeKey);
  const hasLens = barStyle !== 'docked' && style.width != null;
  const tab = (t: TabItem) => {
    const active = t.id === current && !more?.active;
    const inner = (
      <>
        <span className="ds-tab__icon nav-badge-anchor">
          <Icon name={t.icon} />
          {t.badge && <NavBadge count={t.badge.count} label={t.badge.label} dot={t.badge.dot} />}
          {t.iconCount && <span className="ds-tab__count" aria-hidden="true">{t.iconCount.count}</span>}
        </span>
        <span className="ds-tab__label">{t.label}</span>
        {t.iconCount && <span className="ds-sr">{t.iconCount.label}</span>}
      </>
    );
    const cls = cx('ds-tab', t.accent && 'ds-tab--accent');
    const click = () => {
      if (active) onReselect?.(t.id);
      t.onClick?.();
    };
    if (t.href != null) {
      return link ? (
        <span key={t.id} className="ds-tab-link">{link({ href: t.href, className: cls, children: inner, 'aria-current': active ? 'page' : undefined, onClick: click })}</span>
      ) : (
        <a key={t.id} href={t.href} className={cls} aria-current={active ? 'page' : undefined} onClick={click}>{inner}</a>
      );
    }
    return <button key={t.id} type="button" className={cls} data-active={active ? '' : undefined} aria-current={active ? 'page' : undefined} onClick={click}>{inner}</button>;
  };
  return (
    <nav ref={nav} className={cx('ds-dock', className)} data-style={barStyle} aria-label={label}>
      <div ref={bar} className="ds-tabbar" data-lens={hasLens ? '' : undefined}>
        {hasLens && <span className="ds-tabbar__lens" style={style} data-instant={instant ? '' : undefined} aria-hidden="true" />}
        {items.map(tab)}
        {more && (
          <button type="button" className="ds-tab" data-active={more.active ? '' : undefined} aria-haspopup="dialog" onClick={more.onClick}>
            <span className="ds-tab__icon nav-badge-anchor">
              <Icon name={more.icon ?? 'grid'} />
              {more.badge && <NavBadge count={more.badge.count} label={more.badge.label} dot={more.badge.dot} />}
            </span>
            <span className="ds-tab__label">{more.label}</span>
          </button>
        )}
      </div>
    </nav>
  );
}

// ================================================================ More sheet

export interface MoreTile {
  id: string;
  label: string;
  icon: IconName | string;
  href?: string;
  onClick?: () => void;
  badge?: { count: number; label: string; dot?: boolean };
  current?: boolean;
}

export interface MoreSheetProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  closeLabel: string;
  /** Destinations as tiles (4 per row, 3 below 360 px, or `columns`). */
  tiles: MoreTile[];
  /** Above the tiles: the profile row or a menu anchor. */
  top?: ReactNode;
  /** Under the tiles: app sections (people, areas, settings, a status line). */
  extra?: ReactNode;
  children?: ReactNode;
  columns?: 3 | 4;
  /** Opens in the large stop (default true). */
  tall?: boolean;
  link?: LinkComponent;
}

export function MoreSheet({ open, onClose, title, closeLabel, tiles, top, extra, children, columns, tall = true, link }: MoreSheetProps) {
  const style = columns ? ({ '--ds-tiles-columns': columns } as CSSProperties) : undefined;
  return (
    <Sheet open={open} onClose={onClose} title={title} closeLabel={closeLabel} tall={tall}>
      {top != null && <div className="ds-sheet__top">{top}</div>}
      {tiles.length > 0 && (
        <ul className="ds-tiles" style={style}>
          {tiles.map((t) => {
            const inner = (
              <>
                <span className="ds-tile__glyph nav-badge-anchor">
                  <Icon name={t.icon} />
                  {t.badge && <NavBadge count={t.badge.count} label={t.badge.label} dot={t.badge.dot} />}
                </span>
                <span className="ds-tile__label" lang="de">{t.label}</span>
              </>
            );
            const go = () => { t.onClick?.(); onClose(); };
            return (
              <li key={t.id}>
                {t.href != null ? (
                  <Anchor link={link} href={t.href} className="ds-tile" current={t.current} onClick={go}>{inner}</Anchor>
                ) : (
                  <button type="button" className="ds-tile" aria-current={t.current ? 'page' : undefined} onClick={go}>{inner}</button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {extra != null && <div className="ds-sheet__extra">{extra}</div>}
      {children}
    </Sheet>
  );
}

// ================================================================ Sidebar

export interface SidebarItem {
  id: string;
  label: string;
  icon?: IconName | string;
  href?: string;
  onClick?: () => void;
  count?: number;
  /** "badge": the count in the badge red (needs attention). */
  countTone?: 'badge';
  /** The count's accessible text. */
  countLabel?: string;
  current?: boolean;
}

export interface SidebarSection {
  id: string;
  title?: string;
  /** Folding group, remembered per id. */
  collapsible?: boolean;
  items: SidebarItem[];
}

export interface SidebarProps {
  label: string;
  brand: { logo?: ReactNode; name: ReactNode };
  /** A main action on top (scan, new). */
  primary?: ReactNode;
  sections: SidebarSection[];
  /** At the bottom: status, profile. */
  foot?: ReactNode;
  link?: LinkComponent;
}

export function Sidebar({ label, brand, primary, sections, foot, link }: SidebarProps) {
  return (
    <nav className="ds-sidebar" aria-label={label}>
      <div className="ds-sidebar__brand">{brand.logo}<span>{brand.name}</span></div>
      {primary != null && <div className="ds-sidebar__primary">{primary}</div>}
      {sections.map((s) => <SidebarGroup key={s.id} section={s} link={link} />)}
      {foot != null && <div className="ds-sidebar__foot">{foot}</div>}
    </nav>
  );
}

function SidebarGroup({ section, link }: { section: SidebarSection; link?: LinkComponent }) {
  const [open, setOpen] = useState(() => {
    if (!section.collapsible) return true;
    try { return localStorage.getItem(`ds.side.${section.id}`) !== '0'; } catch { return true; }
  });
  const toggle = () => setOpen((o) => {
    try { localStorage.setItem(`ds.side.${section.id}`, o ? '0' : '1'); } catch { /* blocked */ }
    return !o;
  });
  const listId = `ds-side-${section.id}`;
  return (
    <div>
      {section.title && (section.collapsible ? (
        <button type="button" className="ds-sidebar__head" aria-expanded={open} aria-controls={listId} onClick={toggle}>
          <span>{section.title}</span><Icon name="chevD" />
        </button>
      ) : <div className="ds-sidebar__head">{section.title}</div>)}
      {open && (
        <ul id={listId}>
          {section.items.map((it) => {
            const inner = (
              <>
                {it.icon && <Icon name={it.icon} />}
                <span>{it.label}</span>
                {it.count != null && it.count > 0 && <span className="ds-sidebar__count" data-tone={it.countTone} aria-label={it.countLabel}>{it.count > 99 ? '99+' : it.count}</span>}
              </>
            );
            return (
              <li key={it.id}>
                {it.href != null ? <Anchor link={link} href={it.href} className="ds-sidebar__item" current={it.current} onClick={it.onClick}>{inner}</Anchor> : (
                  <button type="button" className="ds-sidebar__item" aria-current={it.current ? 'page' : undefined} onClick={it.onClick}>{inner}</button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
