// Building blocks of the design language (app-foundation registry module `design`). Registry-owned:
// do not edit in an application; `frontend-registry check` fails on any change. They render the
// classes of design.css and hold no look values: sizes, colours and timing are tokens. Copy is the
// app's: every visible or accessible word comes in as a prop.
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type InputHTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type RefObject,
  type TextareaHTMLAttributes,
} from 'react';
import { ICONS, type IconName } from './design-icons.js';
import {
  LONG_PRESS_MS,
  MASKED_AMOUNT,
  SWIPE_SLOP,
  formatAmount,
  placeAt,
  readToggle,
  resolveLength,
  swipeOffset,
  swipeRelease,
  writeToggle,
  type AmountTone,
} from './design-core.js';
import { useScrollEdges } from './scroll-edges.js';
import { useSheet, useSheetDrag } from './useSheet.js';
import { ToastRegion } from './ToastRegion.js';

const cx = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ');
type Vars = CSSProperties & Record<`--${string}`, string | number>;

// ================================================================ Icon

export interface IconProps {
  name: IconName | string;
  /** Extra classes (size and colour come from the surrounding component). */
  className?: string;
  /** Makes the icon an image with this name; without it the icon is decorative. */
  label?: string;
  /** App-owned glyphs in the same format (SVG inner markup), looked up before the set. */
  extra?: Record<string, string>;
}

/** A Lucide stroke icon (design-icons.ts). Markup is from the static set, never from data. */
export function Icon({ name, className, label, extra }: IconProps) {
  const inner = extra?.[name] ?? (ICONS as Record<string, string>)[name] ?? '';
  return (
    <svg
      className={cx('ds-i', className)}
      viewBox="0 0 24 24"
      focusable="false"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      dangerouslySetInnerHTML={{ __html: inner }}
    />
  );
}

// ================================================================ Amount

export interface AmountProps {
  value: number;
  /** The unit ("CHF", "€", "pro Monat"); smaller and muted. */
  unit?: ReactNode;
  /** The unit before the number. Default: before for a three-letter currency code ("CHF 320.00"),
   *  after for a symbol or a word ("320,00 €", "12 pro Monat"). */
  unitFirst?: boolean;
  /** positive | negative | neutral | accent; "auto" makes income positive (the app decides). */
  tone?: AmountTone | 'auto';
  /** Privacy: dots instead of digits (the unit stays). */
  masked?: boolean;
  /** A second line, e.g. the foreign currency. */
  alt?: ReactNode;
  hero?: boolean;
  decimals?: number;
  signed?: boolean;
  locale?: string;
  className?: string;
  /** Render the number yourself (an app's own roles), the frame stays. */
  children?: (text: string) => ReactNode;
}

export function Amount({ value, unit, unitFirst, tone, masked = false, alt, hero = false, decimals, signed, locale, className, children }: AmountProps) {
  const first = unitFirst ?? (typeof unit === 'string' && /^[A-Z]{3}$/.test(unit));
  const text = masked ? MASKED_AMOUNT : formatAmount(value, { decimals, signed, locale });
  const resolved = tone === 'auto' ? (value > 0 ? 'positive' : undefined) : tone;
  return (
    <span className={cx('ds-amount', hero && 'ds-amount--hero', className)} data-tone={masked ? undefined : resolved} data-masked={masked ? '' : undefined}>
      {unit != null && first && <span className="ds-amount__unit ds-amount__unit--first">{unit}</span>}
      <span className="ds-amount__value">{children ? children(text) : text}</span>
      {unit != null && !first && <span className="ds-amount__unit">{unit}</span>}
      {alt != null && <span className="ds-amount__alt">{alt}</span>}
    </span>
  );
}

// ================================================================ Icon chip, initials, avatar

export type ChipColor = 'accent' | 'neutral' | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface IconChipProps {
  icon?: IconName | string;
  /** Text instead of an icon (initials, a number); white on the fill. */
  text?: string;
  /** A data slot, accent or neutral; or `fill` (a CSS colour token, e.g. var(--area-3)) with `on`. */
  color?: ChipColor;
  fill?: string;
  on?: string;
  size?: 'sm' | 'md' | 'lg';
  round?: boolean;
  /** Not yet there (planned): an outline instead of the fill. */
  outline?: boolean;
  /** A third party's logo (an <img> or <svg>): white box with a hairline ring. */
  logo?: ReactNode;
  /** The logo fills the box instead of sitting at 64 %. */
  logoFill?: boolean;
  label?: string;
  className?: string;
  extraIcons?: Record<string, string>;
}

export function IconChip({ icon, text, color, fill, on, size, round, outline, logo, logoFill, label, className, extraIcons }: IconChipProps) {
  const style: Vars | undefined = fill ? { '--ds-ichip-bg': fill, ...(on ? { '--ds-ichip-fg': on } : {}) } : undefined;
  return (
    <span
      className={cx('ds-ichip', size && `ds-ichip--${size}`, round && 'ds-ichip--round', outline && 'ds-ichip--outline', logo != null && 'ds-ichip--logo', className)}
      data-color={color != null && !fill && !logo ? String(color) : undefined}
      data-fill={logo != null && logoFill ? '' : undefined}
      style={style}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {logo ?? (icon ? <Icon name={icon} extra={extraIcons} /> : text)}
    </span>
  );
}

/** First letters of the first and last word ("Anna Muster" → "AM"). */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  const first = [...words[0]][0] ?? '';
  const last = words.length > 1 ? [...words[words.length - 1]][0] ?? '' : '';
  return (first + last).toUpperCase();
}

/** A person in a list: round, neutral, 40 (a colour through `fill`/`on` tokens if the app has one). */
export function Initials({ name, fill, on, className }: { name: string; fill?: string; on?: string; className?: string }) {
  const style: Vars | undefined = fill ? { '--ds-initials-bg': fill, ...(on ? { '--ds-initials-fg': on } : {}) } : undefined;
  return <span className={cx('ds-initials', className)} style={style} aria-hidden="true">{initialsOf(name)}</span>;
}

/** The signed-in person in the header: photo or initials in the container tone. */
export function Avatar({ name, photo, large = false, className }: { name: string; photo?: string; large?: boolean; className?: string }) {
  const [broken, setBroken] = useState(false);
  return (
    // Initials as generated content: the header button's name ("Profile") is not contradicted by
    // visible text (axe label-content-name-mismatch).
    <span className={cx('ds-avatar', large && 'ds-avatar--lg', className)} aria-hidden="true" data-initials={photo && !broken ? undefined : initialsOf(name)}>
      {photo && !broken && <img src={photo} alt="" onError={() => setBroken(true)} />}
    </span>
  );
}

// ================================================================ Groups and rows

export interface GroupProps {
  children: ReactNode;
  /** Separators from the row edge (rows without a lead). */
  flush?: boolean;
  /** Lead column 40 (people, logos) instead of 44. */
  lead40?: boolean;
  /** Rows at least 60 high. */
  tall?: boolean;
  label?: string;
  className?: string;
}

/** A calm surface of rows (a <ul>; Row renders the <li>). Nothing in a group is a card again. */
export function Group({ children, flush, lead40, tall, label, className }: GroupProps) {
  return (
    <ul className={cx('ds-group', flush && 'ds-group--flush', lead40 && 'ds-group--lead-40', tall && 'ds-group--60', className)} aria-label={label}>
      {children}
    </ul>
  );
}

export interface SwipeAction {
  label: string;
  icon?: IconName | string;
  tone?: 'negative' | 'positive' | 'accent' | 'warning' | 'neutral';
  onAction: () => void;
}

export type Tone = 'positive' | 'negative' | 'warning' | 'neutral';

export interface RowProps {
  title: ReactNode;
  /** One line under the title; an array joins with " · " and only the last part shortens. */
  subtitle?: ReactNode | ReactNode[];
  lead?: ReactNode;
  value?: ReactNode;
  valueTone?: Tone;
  meta?: ReactNode;
  metaTone?: Tone;
  /** Anything at the end instead of value/meta (a switch, a button, a stamp). */
  end?: ReactNode;
  href?: string;
  onClick?: () => void;
  /** A chevron at the end; default on for links and buttons, off when `end` is given. */
  chevron?: boolean;
  /** Bold title and a dot before it. */
  unread?: boolean;
  /** Title over up to three lines. */
  wrap?: boolean;
  size?: 'double' | 'media' | 'tall';
  /** Two-line grid: value top right, `metaLine` under title and value to the end. */
  metaLine?: ReactNode;
  /** The row opens something in place (aria-expanded). */
  expanded?: boolean;
  /** Text actions on a line under the row. */
  actions?: ReactNode;
  /** A slot under the row (a suggestion). */
  after?: ReactNode;
  /** Actions behind the row: `end` shows on a swipe to the left, `start` on a swipe to the right.
   *  A full swipe runs the first action of that side. */
  swipe?: { start?: SwipeAction[]; end?: SwipeAction[] };
  /** Separator from the row edge for this row. */
  flush?: boolean;
  /** The "show all" row at the end of a shortened list: title in the link colour. */
  more?: boolean;
  /** A link component of the app's router (gets href, className, children). */
  link?: (props: { href: string; className: string; children: ReactNode }) => ReactNode;
  className?: string;
  id?: string;
}

export function Row(props: RowProps) {
  const { title, subtitle, lead, value, valueTone, meta, metaTone, end, href, onClick, unread, wrap, size, metaLine, expanded, actions, after, swipe, flush, more, link, className, id } = props;
  const interactive = href != null || onClick != null;
  const chevron = props.chevron ?? (interactive && end == null && expanded == null);
  const subtitleParts = Array.isArray(subtitle) ? subtitle.filter((p) => p != null && p !== '') : subtitle != null ? [subtitle] : [];
  const rowClass = cx('ds-row', lead == null && 'ds-row--nolead', size && `ds-row--${size}`, metaLine != null && 'ds-row--grid', unread && 'ds-row--unread', more && 'ds-row--more', className);
  const content = (
    <>
      {lead != null && <span className="ds-row__lead">{lead}</span>}
      <span className="ds-row__body">
        <span className={cx('ds-row__title', wrap && 'ds-row__title--wrap')}>
          {unread && <span className="ds-dot" aria-hidden="true" />}
          <span>{title}</span>
        </span>
        {subtitleParts.length > 0 && metaLine == null && (
          <span className="ds-row__subtitle">{subtitleParts.map((p, i) => <span key={i}>{p}</span>)}</span>
        )}
      </span>
      {end != null ? (
        <span className="ds-row__end">{end}</span>
      ) : value != null || meta != null ? (
        <span className="ds-row__end">
          {value != null && <span className="ds-row__value" data-tone={valueTone}>{value}</span>}
          {meta != null && metaLine == null && <span className="ds-row__meta" data-tone={metaTone}>{meta}</span>}
        </span>
      ) : null}
      {chevron && <Icon name="chevR" className="ds-row__chev" />}
      {metaLine != null && <span className="ds-row__meta-line">{subtitleParts.map((p, i) => <span key={i}>{p}</span>)}{metaLine}</span>}
    </>
  );
  let row: ReactNode;
  if (href != null && link) row = link({ href, className: rowClass, children: content });
  else if (href != null) row = <a href={href} className={rowClass} id={id} onClick={onClick}>{content}</a>;
  else if (onClick != null) row = <button type="button" className={rowClass} id={id} onClick={onClick} aria-expanded={expanded}>{content}</button>;
  else row = <div className={rowClass} id={id}>{content}</div>;

  const swipeRef = useRef<HTMLLIElement>(null);
  useSwipe(swipeRef, swipe);
  return (
    <li ref={swipeRef} className={cx(flush && 'ds-li--flush', swipe && 'ds-li--swipe')}>
      {swipe?.start && swipe.start.length > 0 && <SwipeActs side="start" actions={swipe.start} />}
      {swipe?.end && swipe.end.length > 0 && <SwipeActs side="end" actions={swipe.end} />}
      {row}
      {(actions != null || after != null) && (
        <div className="ds-row-after">
          {actions != null && <div className="ds-row-actions">{actions}</div>}
          {after}
        </div>
      )}
    </li>
  );
}

function SwipeActs({ side, actions }: { side: 'start' | 'end'; actions: SwipeAction[] }) {
  return (
    <div className={cx('ds-swipe__acts', side === 'start' && 'ds-swipe__acts--start')} data-side={side}>
      {actions.map((a) => (
        <button key={a.label} type="button" className="ds-swipe__btn" data-tone={a.tone} tabIndex={-1} onClick={a.onAction}>
          {a.icon && <Icon name={a.icon} />}
          <span>{a.label}</span>
        </button>
      ))}
    </div>
  );
}

/**
 * Swipe on a row's <li>: horizontal touch drags move the row (--ds-swipe-x), vertical ones scroll.
 * The actions are buttons behind the row; keyboard and screen reader users reach the same actions
 * through the row's own menu or detail page (the swipe is a shortcut, never the only way).
 */
export function useSwipe(ref: RefObject<HTMLLIElement | null>, swipe: RowProps['swipe']): void {
  const actions = useRef(swipe);
  actions.current = swipe;
  const enabled = !!(swipe?.start?.length || swipe?.end?.length);
  useEffect(() => {
    const li = ref.current;
    if (!li || !enabled) return;
    let start: { x: number; y: number; t: number; id: number; base: number } | null = null;
    let decided: 'x' | 'y' | null = null;
    let offset = 0;
    let last = { x: 0, t: 0 };
    const widths = () => {
      const s = li.querySelector<HTMLElement>('[data-side="start"]');
      const e = li.querySelector<HTMLElement>('[data-side="end"]');
      return { startWidth: s?.offsetWidth ?? 0, endWidth: e?.offsetWidth ?? 0 };
    };
    const set = (x: number) => {
      offset = x;
      li.style.setProperty('--ds-swipe-x', `${x}px`);
      li.toggleAttribute('data-open', x !== 0);
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' || (e.target as Element).closest('.ds-swipe__acts')) return;
      start = { x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId, base: offset };
      last = { x: e.clientX, t: e.timeStamp };
      decided = null;
    };
    const move = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (!decided) {
        if (Math.abs(dx) < SWIPE_SLOP && Math.abs(dy) < SWIPE_SLOP) return;
        decided = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        if (decided === 'x') {
          li.setAttribute('data-swiping', '');
          li.setPointerCapture(e.pointerId);
        }
      }
      if (decided !== 'x') return;
      set(swipeOffset(start.base + dx, widths()));
      last = { x: e.clientX, t: e.timeStamp };
    };
    const up = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      const wasX = decided === 'x';
      const dt = Math.max(1, e.timeStamp - last.t);
      const velocity = (e.clientX - last.x) / dt;
      start = null;
      li.removeAttribute('data-swiping');
      if (!wasX) return;
      const w = widths();
      const result = swipeRelease(offset, velocity, { ...w, rowWidth: li.offsetWidth });
      if (result.commit) {
        set(0);
        const list = result.commit === 'end' ? actions.current?.end : actions.current?.start;
        list?.[0]?.onAction();
        return;
      }
      set(result.open === 'end' ? -w.endWidth : result.open === 'start' ? w.startWidth : 0);
    };
    const clickCapture = (e: MouseEvent) => {
      // A tap on the open row closes it instead of following the row's link.
      if (offset !== 0 && !(e.target as Element).closest('.ds-swipe__acts')) {
        e.preventDefault();
        e.stopPropagation();
        set(0);
      }
    };
    li.addEventListener('pointerdown', down);
    li.addEventListener('pointermove', move);
    li.addEventListener('pointerup', up);
    li.addEventListener('pointercancel', up);
    li.addEventListener('click', clickCapture, true);
    return () => {
      li.removeEventListener('pointerdown', down);
      li.removeEventListener('pointermove', move);
      li.removeEventListener('pointerup', up);
      li.removeEventListener('pointercancel', up);
      li.removeEventListener('click', clickCapture, true);
    };
  }, [ref, enabled]);
}

// ================================================================ Section, month and day heads

/** A remembered open/closed state for a folding head (localStorage under `key`). */
export function useStoredToggle(key: string, initial = true): [boolean, () => void] {
  const [open, setOpen] = useState(() => readToggle(key, initial));
  const toggle = useCallback(() => setOpen((o) => { writeToggle(key, !o); return !o; }), [key]);
  return [open, toggle];
}

export interface SectionHeadProps {
  title: ReactNode;
  count?: ReactNode;
  /** An InfoTip after the title. */
  info?: ReactNode;
  /** A TextAction or a small Segment at the end. */
  action?: ReactNode;
  /** A sum that ends on the amount edge of the rows below. */
  total?: ReactNode;
  totalTone?: 'positive' | 'negative';
  /** Folding: the title becomes the button; the app shows or hides the group. */
  fold?: { open: boolean; onToggle: () => void; controls?: string };
  /** 22 instead of 16 (a page's main lists). */
  large?: boolean;
  id?: string;
  className?: string;
}

export function SectionHead({ title, count, info, action, total, totalTone, fold, large, id, className }: SectionHeadProps) {
  const heading = (
    <>
      <span>{title}</span>
      {count != null && <span className="ds-count">{count}</span>}
    </>
  );
  return (
    <div className={cx('ds-section', large && 'ds-section--lg', className)}>
      <h2 id={id}>
        {fold ? (
          <button type="button" className="ds-section__fold" aria-expanded={fold.open} aria-controls={fold.controls} onClick={fold.onToggle}>
            <Icon name="chevD" />
            {heading}
          </button>
        ) : heading}
        {info}
      </h2>
      {(total != null || action != null) && (
        <div className="ds-section__end">
          {action}
          {total != null && <span className="ds-section__total" data-tone={totalTone}>{total}</span>}
        </div>
      )}
    </div>
  );
}

export function MonthHead({ title, count, side, className }: { title: ReactNode; count?: ReactNode; side?: ReactNode; className?: string }) {
  return (
    <div className={cx('ds-monthhead', className)}>
      <h2>{title}</h2>
      {count != null && <span className="ds-count">{count}</span>}
      {side != null && <span className="ds-monthhead__side">{side}</span>}
    </div>
  );
}

export function DayHead({ title, sum, className }: { title: ReactNode; sum?: ReactNode; className?: string }) {
  return (
    <h3 className={cx('ds-dayhead', className)}>
      <span>{title}</span>
      {sum != null && <span className="ds-dayhead__sum">{sum}</span>}
    </h3>
  );
}

// ================================================================ Chips, tabs, segment, search

export function ChipRow({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollEdges(ref);
  return (
    <div className="ds-chips-wrap">
      <div ref={ref} className={cx('ds-chips', 'edge-fade', className)} role="group" aria-label={label}>{children}</div>
    </div>
  );
}

export interface ChipProps {
  children: ReactNode;
  selected?: boolean;
  count?: ReactNode;
  icon?: IconName | string;
  /** Opens a choice (a list sheet): a chevron after the text. */
  menu?: boolean;
  /** A removable chip (a recognised search word); the label names the action. */
  onRemove?: () => void;
  removeLabel?: string;
  onClick?: () => void;
}

export function Chip({ children, selected, count, icon, menu, onRemove, removeLabel, onClick }: ChipProps) {
  const removable = onRemove != null;
  return (
    <button
      type="button"
      className={cx('ds-chip', removable && 'ds-chip--remove')}
      aria-pressed={removable || menu ? undefined : !!selected}
      aria-haspopup={menu ? 'dialog' : undefined}
      aria-label={removable ? removeLabel : undefined}
      data-selected={(removable || menu) && selected ? '' : undefined}
      onClick={removable ? onRemove : onClick}
    >
      <span className="ds-chip__pill">
        {icon && <Icon name={icon} />}
        <span>{children}</span>
        {count != null && <span className="ds-chip__count">{count}</span>}
        {menu && <Icon name="chevD" />}
        {removable && <Icon name="x" />}
      </span>
    </button>
  );
}

export interface TabsItem { id: string; label: ReactNode; count?: ReactNode; href?: string }

/** Text tabs for views (a tablist with arrow keys); the app renders the panel with
 *  role=tabpanel and aria-labelledby = `${idBase}-${id}`. */
export function Tabs({ items, value, onChange, label, idBase }: { items: TabsItem[]; value: string; onChange: (id: string) => void; label: string; idBase?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const auto = useId();
  const base = idBase ?? auto;
  useScrollEdges(ref);
  useEffect(() => {
    // Only the tab list scrolls (scrollIntoView would also scroll the page to the tabs).
    const list = ref.current;
    const tab = list?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!list || !tab) return;
    const l = list.getBoundingClientRect();
    const t = tab.getBoundingClientRect();
    if (t.left < l.left) list.scrollLeft += t.left - l.left;
    else if (t.right > l.right) list.scrollLeft += t.right - l.right;
  }, [value]);
  const key = (e: ReactKeyboardEvent) => {
    const i = items.findIndex((t) => t.id === value);
    const next = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : null;
    if (next == null) return;
    e.preventDefault();
    const t = items[(next + items.length) % items.length];
    onChange(t.id);
    requestAnimationFrame(() => document.getElementById(`${base}-${t.id}`)?.focus());
  };
  return (
    <div className="ds-tabs-wrap">
      <div ref={ref} className="ds-tabs edge-fade" role="tablist" aria-label={label} onKeyDown={key}>
        {items.map((t) => (
          <button key={t.id} id={`${base}-${t.id}`} type="button" role="tab" className="ds-tabs__tab" aria-selected={t.id === value} tabIndex={t.id === value ? 0 : -1} onClick={() => onChange(t.id)}>
            <span>{t.label}</span>
            {t.count != null && <span className="ds-tabs__count">{t.count}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

export interface SegmentProps<T extends string> {
  options: Array<{ value: T; label: ReactNode }>;
  value: T;
  onChange: (value: T) => void;
  label: string;
  /** In a section head: smaller pill, same 44 target. */
  small?: boolean;
  /** Many options (up to 7): tighter, almost edge to edge below 360. */
  wide?: boolean;
  className?: string;
}

export function Segment<T extends string>({ options, value, onChange, label, small, wide, className }: SegmentProps<T>) {
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const style: Vars = { '--ds-seg-n': options.length, '--ds-seg-i': index };
  return (
    <div className={cx('ds-segment', small && 'ds-segment--sm', wide && 'ds-segment--wide', className)} role="group" aria-label={label} style={style}>
      <span className="ds-segment__thumb" aria-hidden="true" />
      {options.map((o) => (
        <button key={o.value} type="button" className="ds-segment__option" aria-pressed={o.value === value} onClick={() => onChange(o.value)}><span className="ds-segment__label">{o.label}</span></button>
      ))}
    </div>
  );
}

export interface SearchProps {
  value: string;
  onChange: (value: string) => void;
  /** Placeholder as a sentence ("Search documents"); also the field's name. */
  placeholder: string;
  clearLabel: string;
  /** Shows a cancel text button while focused (iOS); its word. */
  cancelLabel?: string;
  onCancel?: () => void;
  sticky?: boolean;
  onFocus?: () => void;
  inputProps?: InputHTMLAttributes<HTMLInputElement>;
}

export function Search({ value, onChange, placeholder, clearLabel, cancelLabel, onCancel, sticky, onFocus, inputProps }: SearchProps) {
  const input = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  return (
    <div className={cx('ds-search', sticky && 'ds-search--sticky')} role="search">
      <div className="ds-search__box">
        <label className="ds-search__field">
          <Icon name="search" />
          <input
            ref={input}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            value={value}
            placeholder={placeholder}
            aria-label={placeholder}
            onChange={(e) => onChange(e.target.value)}
            onFocus={() => { setFocused(true); onFocus?.(); }}
            onBlur={() => setFocused(false)}
            {...inputProps}
          />
        </label>
        {value !== '' && (
          <button type="button" className="ds-search__clear" aria-label={clearLabel} onClick={() => { onChange(''); input.current?.focus(); }}>
            <Icon name="xCircle" />
          </button>
        )}
      </div>
      {cancelLabel && (focused || value !== '') && (
        <button type="button" className="ds-search__cancel" onMouseDown={(e) => e.preventDefault()} onClick={() => { onChange(''); input.current?.blur(); onCancel?.(); }}>
          {cancelLabel}
        </button>
      )}
    </div>
  );
}

// ================================================================ Fields

interface FieldFrame { label: ReactNode; help?: ReactNode; error?: ReactNode; className?: string }

function FieldShell({ id, label, help, error, className, children }: FieldFrame & { id: string; children: ReactNode }) {
  return (
    <div className={cx('ds-field', className)}>
      <label className="ds-field__label" htmlFor={id}>{label}</label>
      {children}
      {help != null && !error && <p className="ds-field__help" id={`${id}-help`}>{help}</p>}
      {error != null && error !== false && (
        <p className="ds-field__error" id={`${id}-error`}><Icon name="alert" />{error}</p>
      )}
    </div>
  );
}

export type FieldProps = FieldFrame & InputHTMLAttributes<HTMLInputElement> & {
  /** A unit inside the field's end (number fields: "CHF", "%"). */
  unit?: ReactNode;
};

export function Field({ label, help, error, unit, className, id, ...input }: FieldProps) {
  const auto = useId();
  const fid = id ?? auto;
  const described = error ? `${fid}-error` : help ? `${fid}-help` : undefined;
  return (
    <FieldShell id={fid} label={label} help={help} error={error} className={className}>
      <div className="ds-field__control">
        <input id={fid} aria-invalid={error ? true : undefined} aria-describedby={described} inputMode={input.type === 'number' ? 'decimal' : undefined} {...input} />
        {unit != null && <span className="ds-field__unit" aria-hidden="true">{unit}</span>}
      </div>
    </FieldShell>
  );
}

export function TextArea({ label, help, error, className, id, ...area }: FieldFrame & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <FieldShell id={fid} label={label} help={help} error={error} className={className}>
      <textarea id={fid} aria-invalid={error ? true : undefined} aria-describedby={error ? `${fid}-error` : help ? `${fid}-help` : undefined} {...area} />
    </FieldShell>
  );
}

/** A choice that opens a list sheet: looks like a field, is a button. */
export function SelectField({ label, value, placeholder, onOpen, help, error, className }: FieldFrame & { value?: ReactNode; placeholder?: ReactNode; onOpen: () => void }) {
  const fid = useId();
  return (
    <FieldShell id={fid} label={label} help={help} error={error} className={className}>
      <button id={fid} type="button" className="ds-field__select" aria-haspopup="dialog" onClick={onOpen}>
        <span>{value ?? placeholder}</span>
        <Icon name="chevD" />
      </button>
    </FieldShell>
  );
}

export function Slider({ label, value, min, max, step, onChange, valueText, help, className }: FieldFrame & { value: number; min: number; max: number; step?: number; onChange: (v: number) => void; valueText?: string }) {
  const fid = useId();
  const style: Vars = { '--ds-range': max > min ? (value - min) / (max - min) : 0 };
  return (
    <FieldShell id={fid} label={label} help={help} className={className}>
      <input id={fid} type="range" min={min} max={max} step={step} value={value} aria-valuetext={valueText} style={style} onChange={(e) => onChange(Number(e.target.value))} />
    </FieldShell>
  );
}

// ================================================================ Buttons

export type ButtonVariant = 'primary' | 'ink' | 'secondary' | 'tinted' | 'quiet' | 'danger' | 'danger-quiet';

type ButtonOwn = { variant?: ButtonVariant; size?: 'compact' | 'small'; block?: boolean; icon?: IconName | string; busy?: boolean; children?: ReactNode };

export function Button({ variant = 'secondary', size, block, icon, busy, className, children, type = 'button', ...rest }: ButtonOwn & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={cx('ds-btn', `ds-btn--${variant}`, size && `ds-btn--${size}`, block && 'ds-btn--block', className)} aria-busy={busy || undefined} {...rest}>
      {busy ? <Icon name="loader" className="ds-spin" /> : icon && <Icon name={icon} />}
      {children}
    </button>
  );
}

export function ButtonLink({ variant = 'secondary', size, block, icon, className, children, ...rest }: Omit<ButtonOwn, 'busy'> & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a className={cx('ds-btn', `ds-btn--${variant}`, size && `ds-btn--${size}`, block && 'ds-btn--block', className)} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
    </a>
  );
}

export function TextAction({ icon, muted, inline, className, children, href, onClick }: { icon?: IconName | string; muted?: boolean; inline?: boolean; className?: string; children: ReactNode; href?: string; onClick?: () => void }) {
  const cls = cx('ds-textaction', muted && 'ds-textaction--muted', inline && 'ds-textaction--inline', className);
  const inner = <>{icon && <Icon name={icon} />}<span>{children}</span></>;
  return href != null ? <a className={cls} href={href} onClick={onClick}>{inner}</a> : <button type="button" className={cls} onClick={onClick}>{inner}</button>;
}

/** Detail pages: a slot above (what comes next) and two or three buttons, in the AppShell footer. */
export function ActionBar({ above, children, className }: { above?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cx('ds-actionbar', className)}>
      {above != null && <div className="ds-actionbar__above">{above}</div>}
      <div className="ds-actionbar__buttons">{children}</div>
    </div>
  );
}

// ================================================================ Marks: badge, status, stamp

export function Badge({ count, label, tone }: { count: number; label: string; tone?: 'accent' | 'neutral' }) {
  if (!(count > 0)) return null;
  return <span className={cx('ds-badge', tone && `ds-badge--${tone}`)} role="img" aria-label={label}>{count > 99 ? '99+' : count}</span>;
}

export function Status({ tone, icon, children }: { tone?: 'accent' | Tone; icon?: IconName | string; children: ReactNode }) {
  return <span className="ds-status" data-tone={tone}>{icon && <Icon name={icon} />}{children}</span>;
}

export function Stamp({ tone, children }: { tone?: 'accent' | Tone; children: ReactNode }) {
  return <span className="ds-stamp" data-tone={tone}>{children}</span>;
}

// ================================================================ Figures

export interface StatItem { label: ReactNode; value: ReactNode; tone?: Tone; delta?: ReactNode; deltaTone?: Tone }

export function StatBand({ items, hero, className }: { items: StatItem[]; hero?: boolean; className?: string }) {
  return (
    <dl className={cx('ds-stats', hero && 'ds-stats--hero', className)}>
      {items.map((s, i) => (
        <div key={i} className="ds-stat">
          <dt className="ds-stat__label">{s.label}</dt>
          <dd className="ds-stat__value" data-tone={s.tone}>{s.value}</dd>
          {s.delta != null && <dd className={cx('ds-stat__delta', s.deltaTone && `ds-tone-${s.deltaTone}`)}>{s.delta}</dd>}
        </div>
      ))}
    </dl>
  );
}

/** A small course line (and area) without axes; charts with axes stay the app's. The line is
 *  drawn in a stretched 100 × 100 box; the end dot is an element, so it stays round. */
export function Spark({ values, area = false, zero = false, dot = true, label, className }: { values: number[]; area?: boolean; zero?: boolean; dot?: boolean; label?: string; className?: string }) {
  if (values.length < 2) return null;
  const min = Math.min(...values, zero ? 0 : Infinity);
  const max = Math.max(...values, zero ? 0 : -Infinity);
  const span = max - min || 1;
  const x = (i: number) => (i / (values.length - 1)) * 100;
  const y = (v: number) => 100 - ((v - min) / span) * 100;
  const line = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(2)},${y(v).toFixed(2)}`).join('');
  const end: Vars = { left: '100%', top: `${y(values[values.length - 1])}%` };
  return (
    <span className={cx('ds-spark', className)} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {area && <path className="ds-spark__area" d={`${line}L100,100L0,100Z`} />}
        {zero && min < 0 && max > 0 && <line className="ds-spark__zero" x1="0" x2="100" y1={y(0)} y2={y(0)} />}
        <path className="ds-spark__line" d={line} />
      </svg>
      {dot && <span className="ds-spark__dot" style={end} />}
    </span>
  );
}

export function Progress({ value, max = 1, tone, thin, label, text, className }: { value: number; max?: number; tone?: Tone; thin?: boolean; label: string; text?: ReactNode; className?: string }) {
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const style: Vars = { '--ds-progress': ratio };
  return (
    <div className={className}>
      {text != null && <div className="ds-progress__label">{text}</div>}
      <span className={cx('ds-progress', thin && 'ds-progress--thin')} data-tone={tone} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} style={style}>
        <span />
      </span>
    </div>
  );
}

// ================================================================ Key-value

export interface KeyValueItem {
  label: ReactNode;
  value: ReactNode;
  /** Long values: label above, value below, left aligned. */
  stack?: boolean;
  /** A pen instead of a chevron: the row edits the value. */
  edit?: boolean;
  onClick?: () => void;
  href?: string;
}

export function KeyValue({ items, label, className }: { items: KeyValueItem[]; label?: string; className?: string }) {
  return (
    <div className={cx('ds-kv', className)} role={label ? 'group' : undefined} aria-label={label}>
      {items.map((it, i) => {
        const cls = cx('ds-kv__row', it.stack && 'ds-kv__row--stack');
        const inner = (
          <>
            <span className="ds-kv__label">{it.label}</span>
            <span className="ds-kv__value">{it.value}</span>
            {(it.onClick || it.href) && <Icon name={it.edit ? 'pencil' : 'chevR'} className="ds-kv__edit" />}
          </>
        );
        if (it.href) return <a key={i} className={cls} href={it.href}>{inner}</a>;
        if (it.onClick) return <button key={i} type="button" className={cls} onClick={it.onClick}>{inner}</button>;
        return <div key={i} className={cls}>{inner}</div>;
      })}
    </div>
  );
}

// ================================================================ Empty, loading

export function EmptyState({ icon = 'inbox', title, text, action }: { icon?: IconName | string; title?: ReactNode; text: ReactNode; action?: ReactNode }) {
  return (
    <div className="ds-empty">
      <Icon name={icon} />
      {title != null && <p className="ds-empty__title">{title}</p>}
      <p className="ds-empty__text">{text}</p>
      {action}
    </div>
  );
}

/** Grey shapes while nothing is there yet. Where an old picture exists, keep it instead. */
export function Skeleton({ variant = 'text', width }: { variant?: 'text' | 'hero' | 'chip' | 'block'; width?: string }) {
  const style: Vars | undefined = width ? { '--ds-skel-w': width } : undefined;
  return <span className={cx('ds-skel', variant !== 'block' && `ds-skel--${variant}`)} style={style} aria-hidden="true" />;
}

/** A group of skeleton rows (lead chip, two lines). `label` is announced ("Loading bookings"). */
export function SkeletonGroup({ rows = 3, label }: { rows?: number; label: string }) {
  return (
    <div className="ds-group" role="status" aria-label={label}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="ds-skel-row">
          <Skeleton variant="chip" />
          <div><Skeleton width="62%" /><Skeleton width="38%" /></div>
        </div>
      ))}
    </div>
  );
}

// ================================================================ Popover and context menu

function usePlacement(open: boolean, anchor: RefObject<HTMLElement | null>, pop: RefObject<HTMLElement | null>, align: 'start' | 'end', point?: { x: number; y: number } | null) {
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const p = pop.current;
      const a = anchor.current;
      if (!p) return;
      const r = point ? { top: point.y, left: point.x, width: 0, height: 0 } : a?.getBoundingClientRect();
      if (!r) return;
      const margin = resolveLength('--ds-page-margin') || 0;
      const gap = resolveLength('--ds-space-8') || 0;
      const at = placeAt(
        { top: r.top, left: r.left, width: r.width, height: r.height },
        { width: p.offsetWidth, height: p.offsetHeight },
        { width: window.innerWidth, height: window.innerHeight },
        { margin, gap, align },
      );
      p.style.top = `${at.top}px`;
      p.style.left = `${at.left}px`;
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, anchor, pop, align, point]);
}

/** An explanation behind an info button (instead of a sentence on the page). */
export function InfoTip({ label, title, children }: { label: string; title?: ReactNode; children: ReactNode }) {
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const id = useId();
  useEffect(() => {
    const p = pop.current;
    if (!p) return;
    const toggle = (e: Event) => setOpen((e as ToggleEvent).newState === 'open');
    p.addEventListener('toggle', toggle);
    return () => p.removeEventListener('toggle', toggle);
  }, []);
  usePlacement(open, btn, pop, 'start');
  return (
    <>
      <button ref={btn} type="button" className="ds-infotip" aria-label={label} aria-expanded={open} aria-controls={id} onClick={() => pop.current?.togglePopover()}>
        <Icon name="info" />
      </button>
      <div ref={pop} id={id} className="ds-popover" popover="auto" role="note">
        {title != null && <strong className="ds-popover__title">{title}</strong>}
        {children}
      </div>
    </>
  );
}

export interface MenuItem {
  label: string;
  icon?: IconName | string;
  /** negative for a destructive entry (red, at the end). */
  tone?: 'negative';
  disabled?: boolean;
  onSelect: () => void;
}

export interface ContextMenuProps {
  /** The menu button's accessible name ("More actions for …"). */
  label: string;
  /** Groups of entries, separated by a line. */
  groups: MenuItem[][];
  /** Also open on long press, right click and Shift+F10 / the menu key on this element. */
  target?: RefObject<HTMLElement | null>;
  /** The button's content (default: the ellipsis icon). */
  trigger?: ReactNode;
  className?: string;
}

/**
 * A menu at a ⋯ button (and optionally on long press of a row): entries 44 high, groups with a
 * line, a destructive entry in red; arrows, Home, End, Escape; focus returns to the button.
 */
export function ContextMenu({ label, groups, target, trigger, className }: ContextMenuProps) {
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);
  const id = useId();
  const show = useCallback((at: { x: number; y: number } | null) => {
    setPoint(at);
    pop.current?.showPopover();
  }, []);
  useEffect(() => {
    const p = pop.current;
    if (!p) return;
    const toggle = (e: Event) => {
      const now = (e as ToggleEvent).newState === 'open';
      setOpen(now);
      if (now) requestAnimationFrame(() => p.querySelector<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])')?.focus());
    };
    p.addEventListener('toggle', toggle);
    return () => p.removeEventListener('toggle', toggle);
  }, []);
  useEffect(() => {
    const el = target?.current;
    if (!el) return;
    let timer = 0;
    const context = (e: MouseEvent) => { e.preventDefault(); show({ x: e.clientX, y: e.clientY }); };
    const key = (e: KeyboardEvent) => { if ((e.shiftKey && e.key === 'F10') || e.key === 'ContextMenu') { e.preventDefault(); show(null); } };
    const down = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return;
      const at = { x: e.clientX, y: e.clientY };
      timer = window.setTimeout(() => show(at), LONG_PRESS_MS);
    };
    const cancel = () => window.clearTimeout(timer);
    el.addEventListener('contextmenu', context);
    el.addEventListener('keydown', key);
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', cancel);
    el.addEventListener('pointermove', cancel);
    el.addEventListener('pointercancel', cancel);
    return () => {
      cancel();
      el.removeEventListener('contextmenu', context);
      el.removeEventListener('keydown', key);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointerup', cancel);
      el.removeEventListener('pointermove', cancel);
      el.removeEventListener('pointercancel', cancel);
    };
  }, [target, show]);
  usePlacement(open, btn, pop, 'end', point);
  const close = () => {
    pop.current?.hidePopover();
    btn.current?.focus();
  };
  const onKey = (e: ReactKeyboardEvent) => {
    const items = [...(pop.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    const next = e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowUp' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : null;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'Tab') { close(); return; }
    if (next == null || items.length === 0) return;
    e.preventDefault();
    items[(next + items.length) % items.length].focus();
  };
  return (
    <>
      <button ref={btn} type="button" className={cx('ds-headbtn', className)} aria-label={label} aria-haspopup="menu" aria-expanded={open} aria-controls={id} onClick={() => (open ? close() : show(null))}>
        {trigger ?? <Icon name="ellipsis" />}
      </button>
      <div ref={pop} id={id} className="ds-menu" popover="auto" role="menu" aria-label={label} onKeyDown={onKey}>
        {groups.map((g, gi) => (
          <div key={gi} className="ds-menu__group" role="group">
            {g.map((it) => (
              <button key={it.label} type="button" role="menuitem" className="ds-menu__item" data-tone={it.tone} aria-disabled={it.disabled || undefined} tabIndex={-1} onClick={() => { close(); it.onSelect(); }}>
                <span>{it.label}</span>
                {it.icon && <Icon name={it.icon} />}
              </button>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

// ================================================================ Sheet and list sheet

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  closeLabel: string;
  /** Opens in the large stop (92 % of the screen). */
  tall?: boolean;
  children: ReactNode;
  /** Fixed buttons under the scrolling body. */
  foot?: ReactNode;
  className?: string;
}

/** The glass sheet on the sheet module's <dialog> (focus, scroll lock, Escape, drag to close). */
export function Sheet({ open, onClose, title, closeLabel, tall, children, foot, className }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  // Drag to close where the sheet sits at the bottom (below the wide breakpoint token).
  const [below] = useState(() => (typeof document === 'undefined' ? undefined : resolveLength('--ds-bp-wide') || undefined));
  useSheet(ref, open, onClose);
  useSheetDrag(ref, { onClose, below });
  return (
    <dialog ref={ref} className={cx('ds-sheet', tall && 'ds-sheet--tall', className)} data-sheet="" aria-labelledby={titleId}>
      <div className="ds-sheet__grab" data-sheet-handle="" aria-hidden="true"><span /></div>
      <header className="ds-sheet__head" data-sheet-handle="">
        <h2 id={titleId} tabIndex={-1}>{title}</h2>
        <button type="button" className="ds-sheet__close" aria-label={closeLabel} onClick={onClose}><Icon name="x" /></button>
      </header>
      <div className="ds-sheet__body">{children}</div>
      {foot != null && <div className="ds-sheet__foot">{foot}</div>}
    </dialog>
  );
}

export interface ListOption { value: string; label: ReactNode; count?: ReactNode }

/** A choice as a sheet: one (closes on pick) or many (a done button in the foot). */
export function ListSheet({ open, onClose, title, closeLabel, options, value, onChange, multiple, doneLabel }: {
  open: boolean; onClose: () => void; title: ReactNode; closeLabel: string; options: ListOption[];
  value: string | string[]; onChange: (value: string | string[]) => void; multiple?: boolean; doneLabel?: string;
}) {
  const selected = new Set(Array.isArray(value) ? value : [value]);
  const pick = (v: string) => {
    if (!multiple) { onChange(v); onClose(); return; }
    const next = new Set(selected);
    if (next.has(v)) next.delete(v); else next.add(v);
    onChange([...next]);
  };
  return (
    <Sheet open={open} onClose={onClose} title={title} closeLabel={closeLabel} foot={multiple && doneLabel ? <Button variant="primary" block onClick={onClose}>{doneLabel}</Button> : undefined}>
      <div className="ds-group" role="listbox" aria-multiselectable={multiple || undefined}>
        {options.map((o) => (
          <button key={o.value} type="button" role="option" className="ds-option" aria-selected={selected.has(o.value)} onClick={() => pick(o.value)}>
            <span className="ds-option__label">{o.label}</span>
            {o.count != null && <span className="ds-option__count">{o.count}</span>}
            <Icon name="check" className="ds-option__check" />
          </button>
        ))}
      </div>
    </Sheet>
  );
}

// ================================================================ AI, suggestion, hero, prose, toasts

export interface KiPlaceProps {
  /** The AI works right now (from the app's state: a running job, an open run); the light edge
   *  shows only then. */
  busy: boolean;
  /** Words while it works ("Paper reads 3 documents"); without it the done words stay. */
  busyText?: ReactNode;
  /** Words when done (the result or the way in). */
  children: ReactNode;
  icon?: IconName | string;
  href?: string;
  onClick?: () => void;
  /** A slim pill (an input or a link) instead of a card. */
  pill?: boolean;
  className?: string;
}

export function KiPlace({ busy, busyText, children, icon = 'zap', href, onClick, pill, className }: KiPlaceProps) {
  const inner = (
    <>
      <Icon name={icon} />
      {busyText != null && <span data-ki-busy="">{busyText}</span>}
      <span data-ki-done={busyText != null ? '' : undefined}>{children}</span>
    </>
  );
  return (
    <div className={cx('ds-ki', pill && 'ds-ki--pill', className)} aria-busy={busy} aria-live="polite">
      <span className="ds-ki__edge" aria-hidden="true" />
      {href != null ? <a className="ds-ki__card" href={href}>{inner}</a> : onClick ? <button type="button" className="ds-ki__card" onClick={onClick}>{inner}</button> : <div className="ds-ki__card">{inner}</div>}
    </div>
  );
}

export function SuggestCard({ kind, unsure, from, to, source, actions, className }: { kind: ReactNode; unsure?: boolean; from?: ReactNode; to: ReactNode; source?: ReactNode; actions: ReactNode; className?: string }) {
  return (
    <div className={cx('ds-suggest', className)}>
      <span className="ds-suggest__kind" data-unsure={unsure ? '' : undefined}><Icon name={unsure ? 'alert' : 'zap'} />{kind}</span>
      <span className="ds-suggest__change">{from != null && <><s>{from}</s><Icon name="arrowRight" /></>}<strong>{to}</strong></span>
      {source != null && <span className="ds-suggest__source">{source}</span>}
      <div className="ds-actions--row">{actions}</div>
    </div>
  );
}

/** The head of a pushed detail page; the title takes the focus after navigation (tabIndex -1). */
export function Hero({ over, title, sub, tags, jumps, titleRef, className }: { over?: ReactNode; title: ReactNode; sub?: ReactNode; tags?: ReactNode; jumps?: ReactNode; titleRef?: RefObject<HTMLHeadingElement | null>; className?: string }) {
  return (
    <header className={cx('ds-hero', className)}>
      {over != null && <div className="ds-hero__over">{over}</div>}
      <h1 ref={titleRef} className="ds-hero__title" tabIndex={-1}>{title}</h1>
      {sub != null && <div className="ds-hero__sub">{sub}</div>}
      {tags != null && <div className="ds-hero__tags">{tags}</div>}
      {jumps != null && <div className="ds-hero__jumps">{jumps}</div>}
    </header>
  );
}

export function Prose({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('ds-prose', className)}>{children}</div>;
}

/** The toast module's region in this look. */
export function Toasts({ label }: { label: string }) {
  return <ToastRegion className="ds-toasts" toastClassName="ds-toast" label={label} />;
}
