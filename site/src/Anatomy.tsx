// "Anatomy and tokens": the live example with a numbered mark on each part, and per mark the
// element, what it is for and the tokens its CSS reads (from components.css and tokens-index.json).
import { useLayoutEffect, useRef, useState, type ComponentType } from 'react';
import { HeadingLevel } from '@ds/Design';
import { copyText } from './copy';
import type { AnatomyData } from './data';

export function Anatomy({ data, Component, title }: { data: AnatomyData; Component: ComponentType | undefined; title: string }) {
  const stage = useRef<HTMLDivElement>(null);
  const [marks, setMarks] = useState<{ n: number; x: number; y: number }[]>([]);
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const place = () => {
      const box = el.getBoundingClientRect();
      const out: { n: number; x: number; y: number }[] = [];
      for (const p of data.parts) {
        const target = el.querySelector(`.${p.class}`);
        if (!target) continue;
        const r = target.getBoundingClientRect();
        // The mark sits just outside the part's top-left corner; one that would cover another moves right
        let x = Math.max(12, r.left - box.left - 8);
        const y = Math.max(12, r.top - box.top - 2);
        while (out.some((m) => Math.abs(m.x - x) < 24 && Math.abs(m.y - y) < 24)) x += 26;
        out.push({ n: p.n, x, y });
      }
      setMarks(out);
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
        {marks.map((m) => <span key={m.n} className="docs-anatomy__mark" aria-hidden="true" style={{ insetBlockStart: m.y, insetInlineStart: m.x }}>{m.n}</span>)}
      </div>
      <ol className="docs-anatomy__parts">
        {data.parts.map((p) => (
          <li key={p.n}>
            <span className="docs-anatomy__num" aria-hidden="true">{p.n}</span>
            <div>
              <p className="docs-anatomy__name"><strong>{p.name}</strong> <code>.{p.class}</code></p>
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
