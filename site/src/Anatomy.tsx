// "Anatomy and tokens": the live example with a numbered mark beside each part (in a gutter, a line
// to the part, so no mark covers the content), and per mark the
// element, what it is for and the tokens its CSS reads (from components.css and tokens-index.json).
import { useLayoutEffect, useRef, useState, type ComponentType } from 'react';
import { HeadingLevel } from '@ds/Design';
import { copyText } from './copy';
import type { AnatomyData } from './data';
import { breakable } from './Inline';

/** Where a part is on the stage: the element of its class, or the words inside it (`text`). */
function partRect(el: Element, text: boolean): DOMRect | null {
  if (!text) return el.getBoundingClientRect();
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent?.trim() && !n.parentElement?.closest('svg, .ds-i') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
  const first = walker.nextNode();
  if (!first) return null;
  let last = first;
  for (let n = walker.nextNode(); n; n = walker.nextNode()) last = n;
  const range = document.createRange();
  range.setStart(first, 0);
  range.setEnd(last, last.textContent?.length ?? 0);
  return range.getBoundingClientRect();
}

type Mark = { n: number; x: number; y: number; to: { x: number; y: number } };
const MARK = 22;

export function Anatomy({ data, Component, title }: { data: AnatomyData; Component: ComponentType | undefined; title: string }) {
  const stage = useRef<HTMLDivElement>(null);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const place = () => {
      const box = el.getBoundingClientRect();
      const inner = el.querySelector<HTMLElement>('.docs-preview__inner');
      if (!box.width || !inner) return;
      const gutter = parseFloat(getComputedStyle(inner).paddingInlineStart) || 36;
      // Each mark in the gutter on the side nearer to its part, at the part's middle. Marks that
      // would touch form a cluster, stacked around their middle: the part whose edge is nearest
      // takes the middle slot (a straight line), the deeper ones the slots above and below, so
      // their lines run to a corner and never cross. A line ends just outside the part's edge.
      const found: { n: number; r: DOMRect; side: 'start' | 'end'; mid: number; depth: number }[] = [];
      for (const p of data.parts) {
        const target = inner.querySelector(`.${p.class}`);
        const r = target && partRect(target, p.text);
        if (!r || !r.width) continue;
        const side = r.left - box.left <= box.right - r.right ? 'start' : 'end';
        found.push({ n: p.n, r, side, mid: r.top - box.top + r.height / 2, depth: side === 'start' ? r.left - box.left : box.right - r.right });
      }
      const step = MARK + 4;
      const out: Mark[] = [];
      for (const side of ['start', 'end'] as const) {
        const list = found.filter((f) => f.side === side).sort((a, b) => a.mid - b.mid);
        const clusters: (typeof list)[] = [];
        for (const f of list) {
          const last = clusters.at(-1);
          if (last && f.mid - last.at(-1)!.mid < step) last.push(f); else clusters.push([f]);
        }
        let floor = MARK / 2 + 4;
        for (const c of clusters) {
          const centre = c.reduce((n, f) => n + f.mid, 0) / c.length;
          const top = Math.max(floor, centre - ((c.length - 1) * step) / 2);
          // Slots from the middle outwards: middle, above, below, …
          const mid = Math.floor((c.length - 1) / 2);
          const order = c.map((_, i) => mid + (i % 2 ? -Math.ceil(i / 2) : Math.ceil(i / 2))).map((i) => Math.min(Math.max(i, 0), c.length - 1));
          const used = new Set<number>();
          [...c].sort((a, b) => a.depth - b.depth).forEach((f, i) => {
            let slot = order[i]!;
            while (used.has(slot)) slot = (slot + 1) % c.length;
            used.add(slot);
            const y = Math.min(top + slot * step, box.height - MARK / 2 - 4);
            const x = side === 'start' ? gutter / 2 : box.width - gutter / 2;
            const edge = side === 'start' ? f.r.left - box.left - 3 : f.r.right - box.left + 3;
            out.push({ n: f.n, x, y, to: { x: edge, y: Math.min(Math.max(y, f.r.top - box.top + 2), f.r.bottom - box.top - 2) } });
          });
          floor = top + c.length * step;
        }
      }
      setMarks(out.sort((a, b) => a.n - b.n));
      setSize({ w: box.width, h: box.height });
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    return () => ro.disconnect();
  }, [data]);
  return (
    <section className="docs-anatomy" aria-labelledby="anatomy">
      <h2 id="anatomy"><a className="docs-anchor" href="#anatomy" aria-hidden="true" tabIndex={-1}>#</a>Anatomy and tokens</h2>
      <p className="docs-muted">The parts of {title} marked on a live example, the element of each and the tokens its CSS reads. Click a token to copy it.</p>
      <div className="docs-anatomy__stage docs-preview" ref={stage} inert>
        <div className="docs-preview__inner" lang="de"><HeadingLevel level={3}>{Component ? <Component /> : null}</HeadingLevel></div>
        {marks.length > 0 && (
          <svg className="docs-anatomy__lines" aria-hidden="true" width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`}>
            {marks.map((m) => {
              const dir = m.to.x > m.x ? 1 : -1;
              return <g key={m.n}><line x1={m.x + dir * (MARK / 2)} y1={m.y} x2={m.to.x} y2={m.to.y} /><circle cx={m.to.x} cy={m.to.y} r={2.5} /></g>;
            })}
          </svg>
        )}
        {marks.map((m) => <span key={m.n} className="docs-anatomy__mark" aria-hidden="true" style={{ top: m.y, left: m.x }}>{m.n}</span>)}
      </div>
      <ol className="docs-anatomy__parts">
        {data.parts.map((p) => (
          <li key={p.n}>
            <span className="docs-anatomy__num" aria-hidden="true">{p.n}</span>
            <div>
              <p className="docs-anatomy__name"><strong>{p.name}</strong> <code>{breakable(`.${p.class}`)}</code></p>
              {p.what && <p className="docs-anatomy__what">{p.what}</p>}
              {shown(p.tokens).length > 0 && (
                <ul className="docs-anatomy__tokens">
                  {shown(p.tokens).map((t) => (
                    <li key={`${t.prop} ${t.token}`}>
                      <span className="docs-anatomy__prop">{t.prop}</span>
                      <button type="button" className="docs-token" onClick={() => void copyText(`var(${t.token})`, t.token)} title="Copy as var()">{t.token}</button>
                      {t.light && <span className="docs-anatomy__value">{plain(t.light)}{t.dark && t.dark !== t.light ? ` / ${plain(t.dark)}` : ''}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        ))}
      </ol>
      {data.tokens.length > 0 && (
        <>
          <h3 className="docs-anatomy__own">Component tokens</h3>
          <ul className="docs-anatomy__tokens docs-anatomy__tokens--own">
            {data.tokens.map((t) => (
              <li key={t.token}>
                <button type="button" className="docs-token" onClick={() => void copyText(`var(${t.token})`, t.token)} title="Copy as var()">{t.token}</button>
                {t.light && <span className="docs-anatomy__value">{plain(t.light)}{t.dark && t.dark !== t.light ? ` / ${plain(t.dark)}` : ''}</span>}
                {t.description && <span className="docs-anatomy__desc">{t.description}</span>}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/** The tokens worth showing on a part: with a value (not set at run time) and not zero. */
function shown<T extends { light?: string | null }>(tokens: T[]): T[] {
  return tokens.filter((t) => t.light && !/^0(px)?$/.test(t.light.trim()));
}

/** "calc(14px * 1)" as "14px": the scale factor 1 says nothing on a docs page. */
function plain(v: string): string {
  return v.replace(/^calc\((\d+(?:\.\d+)?px) \* 1\)$/, '$1');
}
