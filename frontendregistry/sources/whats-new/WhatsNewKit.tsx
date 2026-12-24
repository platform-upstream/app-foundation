// The parts of a "What's new" picture (app-foundation registry module `whats-new`): an app draws a
// small copy of its own screen from them, one per feature worth it, and passes the pictures as
// `scenes` (a file of its own, loaded with the cards only). A picture is 330 units wide and 216 high
// and has three moments (0, 1, 2) that tell what the feature does in under two seconds. Every place is
// given in units; a value of three is one per moment and moves in between, `in` and `out` say from
// which moment a part is there or gone. Colours are roles of the design module, so light, dark and
// every brand fit. Registry-owned: do not edit in an application.
import { createContext, useContext, type CSSProperties, type ReactNode } from 'react';
import { Icon } from './Design.js';

/** What a picture gets: the moment, up to five short words of the app and the feature's icon. */
export interface WhatsNewSceneProps { p: Moment; labels: string[]; icon: string }
export type Moment = 0 | 1 | 2;
export const MomentContext = createContext<Moment>(2);

/** One value, or one per moment. */
export type Val<T = number> = T | readonly [T, T, T];
/** A role of the design module (`accent`: the app's colour, `on`: what stands on it, `link`: words in it; `teal`, `orange`, `violet`, `rose`, `blue`,
 *  `green`, `ochre`: data colours), or any CSS colour, best a token. */
export type Tone = 'ink' | 'muted' | 'line' | 'faint' | 'paper' | 'on' | 'link' | 'accent' | 'mid' | 'soft' | 'good' | 'bad' | 'warn' | 'blue' | 'teal' | 'orange' | 'violet' | 'rose' | 'green' | 'ochre' | (string & {});
const TONES = /^(ink|muted|line|faint|paper|on|link|accent|mid|soft|good|bad|warn|blue|teal|orange|violet|rose|green|ochre)$/;
const colour = (t: Tone) => (TONES.test(t) ? `var(--wn-c-${t})` : t);
const now = <T,>(v: Val<T>, p: Moment): T => (Array.isArray(v) ? (v as readonly T[])[p]! : v as T);
const u = (n: number) => `calc(${n} * var(--wn-u))`;

export interface PlaceProps {
  /** Left and top edge inside the part around it. */
  x?: Val;
  y?: Val;
  /** The moment it appears (1 or 2); without it it is there from the start. */
  in?: 1 | 2;
  /** The moment it leaves (1 or 2). */
  out?: 1 | 2;
  /** Later within its moment, in steps of 90 ms: rows that come one after the other. */
  late?: number;
}
interface PartProps extends PlaceProps { kind: string; w?: Val; h?: Val; style?: CSSProperties; children?: ReactNode }

function Part({ kind, x = 0, y = 0, w, h, in: from, out, late, style, children }: PartProps) {
  const p = useContext(MomentContext);
  const gone = (from !== undefined && p < from) || (out !== undefined && p >= out);
  return (
    <div className={`wnk wnk-${kind}`} data-gone={gone ? '' : undefined}
      style={{ translate: `${u(now(x, p))} ${u(now(y, p))}`, width: w === undefined ? undefined : u(now(w, p)), height: h === undefined ? undefined : u(now(h, p)), ...(late && !gone ? { transitionDelay: `calc(${late} * 1.5 * var(--ds-ms-60))` } : {}), ...style }}>
      {children}
    </div>
  );
}

/** A white card, the frame of what the picture shows; what is inside is placed from its corner. */
export function Paper({ w = 300, h = 206, r = 14, c = 'paper', clip, children, ...at }: PlaceProps & { w?: Val; h?: Val; r?: number; c?: Tone; clip?: boolean; children?: ReactNode }) {
  return <Part kind="paper" w={w} h={h} {...at} style={{ borderRadius: u(r), background: colour(c), overflow: clip ? 'clip' : undefined }}>{children}</Part>;
}
/** Parts that come, go or move together. */
export function Bunch({ children, ...at }: PlaceProps & { children: ReactNode }) {
  return <Part kind="bunch" {...at}>{children}</Part>;
}
/** A plain shape: a bar, a dot (`r` 99), a field, the bone of a text nobody needs to read. `line`: an outline in this colour. */
export function Shape({ w, h, r = 4, c = 'faint', line, clip, lift, children, ...at }: PlaceProps & { w: Val; h: Val; r?: number; c?: Val<Tone>; line?: Tone; clip?: boolean; lift?: boolean; children?: ReactNode }) {
  const p = useContext(MomentContext);
  return (
    <Part kind={lift ? 'shape wnk-lift' : 'shape'} w={w} h={h} {...at}
      style={{ borderRadius: r >= 99 ? 'var(--ds-radius-full)' : u(r), background: colour(now<Tone>(c, p)), overflow: clip ? 'clip' : undefined, ...(line ? { boxShadow: `inset 0 0 0 ${u(1.5)} ${colour(line)}` } : {}) }}>
      {children}
    </Part>
  );
}
/** Words. 12 units high unless `size` says otherwise; `w` cuts them and is the room for `end` and `mid`. */
export function Words({ w, size = 12, b, c = 'ink', end, mid, strike, wrap, children, ...at }: PlaceProps & { w?: number; size?: Val; b?: boolean; c?: Val<Tone>; end?: boolean; mid?: boolean; strike?: boolean; wrap?: boolean; children: ReactNode }) {
  const p = useContext(MomentContext);
  return (
    <Part kind={wrap ? 'words wnk-wrap' : w ? 'words wnk-cut' : 'words'} w={w} {...at}
      style={{ fontSize: u(now(size, p)), color: colour(now<Tone>(c, p)), fontWeight: b ? 'var(--ds-weight-semibold)' : undefined, textAlign: end ? 'end' : mid ? 'center' : undefined, textDecoration: strike ? 'line-through' : undefined }}>
      {children}
    </Part>
  );
}
/** A small pill that names what happened: `good`, `bad`, `warn`, `accent` (tinted), `solid` (the app's colour) or `plain`. */
export function Tag({ tone = 'accent', icon, children, ...at }: PlaceProps & { tone?: 'good' | 'bad' | 'warn' | 'accent' | 'solid' | 'plain'; icon?: string; children: ReactNode }) {
  return <Part kind={`tag wnk-tag--${tone}`} {...at}>{icon && <Icon name={icon} />}{children}</Part>;
}
/** An icon of the design module's set; `box`: on a tinted square of this size. */
export function Sign({ name, size = 18, box, c = 'link', on, r = 9, ...at }: PlaceProps & { name: string; size?: number; box?: number; c?: Tone; on?: Tone; r?: number }) {
  const s = box ?? size;
  return (
    <Part kind="sign" w={s} h={s} {...at} style={{ color: colour(c), padding: box ? u((box - size) / 2) : undefined, borderRadius: u(r), background: box ? on ? colour(on) : `color-mix(in oklab, ${colour(c)} var(--ds-alpha-13), var(--wn-c-paper))` : undefined }}>
      <Icon name={name} />
    </Part>
  );
}
/** A round mark: done, failed or (`wait`) still open; one per moment when it changes. */
export function Mark({ is = 'done', size = 20, ...at }: PlaceProps & { is?: Val<'done' | 'fail' | 'wait' | 'busy'>; size?: number }) {
  const p = useContext(MomentContext);
  const what = now(is, p);
  return (
    <Part kind={`mark wnk-mark--${what}`} w={size} h={size} {...at}>
      {what === 'done' && <svg viewBox="0 0 20 20"><path d="M5.200 10.400l3.100 3.100 6.500-6.800" /></svg>}
      {what === 'fail' && <svg viewBox="0 0 20 20"><path d="M6.500 6.500l7 7M13.500 6.500l-7 7" /></svg>}
    </Part>
  );
}
/** A switch. */
export function Toggle({ on, ...at }: PlaceProps & { on: Val<boolean> }) {
  const p = useContext(MomentContext);
  return <Part kind="toggle" w={36} h={22} {...at}><i data-on={now(on, p) ? '' : undefined} /></Part>;
}
/** A finger that taps at this point (its middle) in one moment. */
export function Finger({ at: when, ...at }: { x: Val; y: Val; at: Moment }) {
  const p = useContext(MomentContext);
  return <Part kind="finger" w={0} h={0} {...at}>{p === when && <i />}</Part>;
}
/** A drawing in the picture's units: any SVG, `Stroke` for a line that draws itself. */
export function Drawing({ w, h, children, ...at }: PlaceProps & { w: number; h: number; children: ReactNode }) {
  return <Part kind="drawing" w={w} h={h} {...at}><svg viewBox={`0 0 ${w} ${h}`}>{children}</svg></Part>;
}
/** A line inside a Drawing; `in`: it draws itself at that moment. */
export function Stroke({ d, c = 'accent', w = 3, in: from, dash, fill }: { d: string; c?: Tone; w?: number; in?: 1 | 2; dash?: string; fill?: Tone }) {
  const p = useContext(MomentContext);
  const gone = from !== undefined && p < from;
  return <path className={dash ? 'wnk-dash' : 'wnk-stroke'} data-gone={gone ? '' : undefined} d={d} pathLength={dash ? undefined : 1} style={{ stroke: colour(c), strokeWidth: w, strokeDasharray: dash, fill: fill ? colour(fill) : 'none' }} />;
}
/** A filled area inside a Drawing that fades in. */
export function Area({ d, c = 'accent', strength = 0.16, in: from, out }: { d: string; c?: Tone; strength?: number; in?: 1 | 2; out?: 1 | 2 }) {
  const p = useContext(MomentContext);
  const gone = (from !== undefined && p < from) || (out !== undefined && p >= out);
  return <path className="wnk-area" d={d} style={{ fill: colour(c), opacity: gone ? 0 : strength }} />;
}
