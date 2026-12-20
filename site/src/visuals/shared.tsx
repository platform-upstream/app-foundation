// Shared parts of the foundation visuals: the measured data's types (scripts/lib/visuals.mjs),
// the brand and theme of the page, a figure with its takeaway, ratio pills.
import { useEffect, useState, type ReactNode } from 'react';
import type { TokenData, TokenEntry } from '../data';
import { copyText } from '../copy';

export type Mode = 'light' | 'dark';
export interface LadderStep { token: string; role: string; hex: string; l: number; c: number; h: number; page: number; box: number; prev: number | null; need: number | null }
export interface DeriveStep { token: string; key: string | null; how: string; hex: string; l: number; c: number; h: number; check: string; need: number | null; ratio: number | null; against: string | null }
export interface Matrix { bg: { token: string; label: string; hex: string }[]; rows: { token: string; hex: string; need: number; cells: number[] }[] }
export interface CvdView { hex: string[]; meaning: { a: string; b: string; de: number }; series: { a: string; b: string; de: number }; inOut: number; box: string }
export interface Visuals {
  ladder: Record<string, LadderStep[]>;
  limits: Record<string, Record<string, number>>;
  matrix: Record<string, Matrix>;
  derive: Record<string, DeriveStep[]>;
  cvd: Record<string, { tokens: string[]; views: Record<string, CvdView> }>;
  palettes: Record<string, Record<string, string | null>>;
  keys: Record<string, { key: string; set: boolean; raw: string }[]>;
  cvdMatrices: Record<string, number[]>;
  cvdKinds: { id: string; label: string; share: string }[];
  deMin: number;
  logos: { brand: string; field: string; ink: string; ratio: number; l: number; c: number; h: number; nearest: { brand: string; de: number } }[];
}
export type VisualTokenData = TokenData & { visuals: Visuals };

/** The brand and theme on <html> (finance/light while prerendering). */
export function useSituation() {
  const [s, setS] = useState({ brand: 'finance', theme: 'light' as Mode });
  useEffect(() => {
    const root = document.documentElement;
    const read = () => setS({ brand: root.dataset.brand ?? 'finance', theme: root.dataset.theme === 'dark' ? 'dark' : 'light' });
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ['data-brand', 'data-theme'] });
    return () => mo.disconnect();
  }, []);
  return s;
}

export const BRAND_NAMES: Record<string, string> = { finance: 'Finance', paper: 'Paper', omni: 'Omni', acme: 'Acme' };
export const BRAND_GLYPHS: Record<string, string> = { finance: 'chart', paper: 'file', omni: 'sun', acme: 'leaf' };

/** A token name that copies itself as var(); long names wrap only after a hyphen. */
export function TokenName({ name, plain }: { name: string; plain?: boolean }) {
  // A long name breaks only after its group prefix (--ds-color-), never inside the part that names it
  const m = /^(--[a-z]+-[a-z]+-)(.+)$/.exec(name);
  const body = m ? <code>{m[1]}<wbr /><span className="docs-vtoken__rest">{m[2]}</span></code> : <code>{name}</code>;
  if (plain) return <span className="docs-vtoken">{body}</span>;
  return <button type="button" className="docs-token docs-vtoken" onClick={() => void copyText(`var(${name})`, name)} title="Copy as var()">{body}</button>;
}

/** A ratio with its verdict against what the pair needs. */
export function RatioPill({ value, need }: { value: number | null | undefined; need: number | null | undefined }) {
  if (value == null) return <span className="docs-muted">–</span>;
  const n = need ?? 4.5;
  const grade = value >= 7 && n >= 4.5 ? 'AAA' : value >= n ? (n >= 4.5 ? 'AA' : '3:1') : 'low';
  return (
    <span className="docs-vratio" data-grade={grade}>
      {value.toFixed(2)}
      <span className="docs-vratio__grade">{grade === 'low' ? `under ${n}` : grade}</span>
    </span>
  );
}

/** A figure: the visual, then one line on what to take away. */
export function Fig({ children, take, wide, className }: { children: ReactNode; take: ReactNode; wide?: boolean; className?: string }) {
  return (
    <figure className={['docs-vis', wide && 'docs-vis--wide', className].filter(Boolean).join(' ')}>
      <div className="docs-vis__body">{children}</div>
      <figcaption className="docs-vis__take">{take}</figcaption>
    </figure>
  );
}

export const short = (t: string) => t.replace(/^--ds-color-/, '').replace(/^--ds-/, '');
export const lch = (s: { l: number; c: number; h: number }) => `L ${Math.round(s.l * 100)} · C ${s.c.toFixed(3)} · H ${s.c < 0.01 ? '–' : `${s.h}°`}`;
export const tokenOf = (data: TokenData, name: string): TokenEntry | undefined => data.index.find((t) => t.name === name);
/** A value as the prose writes it: a space (no break) between number and unit ("6 px", "300 ms"). */
export const spaced = (v: string | null | undefined) => String(v ?? '').replace(/(\d)(px|ms|s)\b/g, '$1\u00a0$2');
export const pxOf = (v: string | null | undefined) => {
  const m = /^calc\(([\d.]+)px \* ([\d.]+)\)$/.exec(String(v ?? ''));
  return m ? +m[1]! * +m[2]! : parseFloat(String(v ?? '')) || 0;
};
