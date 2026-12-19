// "Anatomy and tokens": the live example with a numbered mark on each part, and per mark the
// element, what it is for and the tokens its CSS reads (from components.css and tokens-index.json).
import { useLayoutEffect, useRef, useState, type ComponentType } from 'react';
import { HeadingLevel } from '@ds/Design';
import { copyText } from './copy';
import type { AnatomyData } from './data';

export function Anatomy({ data, Component, title }: { data: AnatomyData; Component: ComponentType | undefined; title: string }) {
  const stage = useRef<HTMLDivElement>(null);
  const [marks, setMarks] = useState<{ n: number; x: number; y: number; ly: number }[]>([]);
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const place = () => {
      const box = el.getBoundingClientRect();
      setMarks(data.parts.flatMap((p) => {
        const target = el.querySelector(`.${p.class}`);
        if (!target) return [];
        const r = target.getBoundingClientRect();
        // The mark stands in the stage's left gutter, a leader line runs to the part's edge
        return [{ n: p.n, x: r.left - box.left, y: r.top - box.top + Math.min(r.height / 2, 14) }];
      }).sort((a, b) => a.y - b.y).reduce<{ n: number; x: number; y: number; ly: number }[]>((out, m) => {
        // Marks never sit on each other: one under the other, 26 apart
        const prev = out[out.length - 1];
        return [...out, { ...m, ly: m.y, y: prev ? Math.max(m.y, prev.y + 26) : m.y }];
      }, []));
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
        <div className="docs-preview__inner"><HeadingLevel level={3}>{Component ? <Component /> : null}</HeadingLevel></div>
        {/* Leader lines run behind the example: they show in the gutter and in gaps, never across text */}
        <svg className="docs-anatomy__leads" aria-hidden="true">
          {marks.map((m) => <path key={m.n} d={`M30 ${m.y} H36 L42 ${m.ly} H${Math.max(42, m.x)}`} />)}
        </svg>
        {marks.map((m) => <span key={m.n} className="docs-anatomy__mark" aria-hidden="true" style={{ insetBlockStart: m.y }}>{m.n}</span>)}
      </div>
      <ol className="docs-anatomy__parts">
        {data.parts.map((p) => (
          <li key={p.n}>
            <span className="docs-anatomy__num" aria-hidden="true">{p.n}</span>
            <div>
              <p className="docs-anatomy__name"><strong>{p.name}</strong> <code>.{p.class}</code></p>
              {p.what && <p className="docs-anatomy__what">{p.what}</p>}
              {p.tokens.length > 0 && (
                <ul className="docs-anatomy__tokens">
                  {p.tokens.map((t) => (
                    <li key={`${t.prop} ${t.token}`}>
                      <span className="docs-anatomy__prop">{t.prop}</span>
                      <button type="button" className="docs-token" onClick={() => void copyText(`var(${t.token})`, t.token)} title="Copy as var()">{t.token}</button>
                      {t.light && <span className="docs-anatomy__value">{t.light}{t.dark && t.dark !== t.light ? ` / ${t.dark}` : ''}</span>}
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
                {t.light && <span className="docs-anatomy__value">{t.light}{t.dark && t.dark !== t.light ? ` / ${t.dark}` : ''}</span>}
                {t.description && <span className="docs-anatomy__desc">{t.description}</span>}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
