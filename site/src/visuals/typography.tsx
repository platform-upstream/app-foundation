// Foundations › Typography: the scale as a plot (size against line height), the 14 px floor, and
// tabular figures for money, measured in the browser.
import { useLayoutEffect, useRef, useState } from 'react';
import type { TokenData } from '../data';
import { Fig, pxOf } from './shared';

interface Step { size: number; lead: number; token: string }

function stepsOf(data: TokenData): Step[] {
  const lead = new Map(data.index.filter((t) => /^--ds-leading-\d+$/.test(t.name)).map((t) => [t.name.replace('leading', 'type'), pxOf(t.light)]));
  return data.index.filter((t) => /^--ds-type-\d+$/.test(t.name) && lead.has(t.name)).map((t) => ({ size: pxOf(t.light), lead: lead.get(t.name)!, token: t.name })).sort((a, b) => a.size - b.size);
}

export function TypePlot({ data }: { data: TokenData }) {
  const steps = stepsOf(data);
  const W = 340, H = 262, L = 40, R = 16, T = 14, B = 48;
  const x = (s: number) => L + ((s - 10) / (36 - 10)) * (W - L - R);
  const y = (l: number) => T + (1 - (l - 12) / (44 - 12)) * (H - T - B);
  // A guide ends at the plot's edge: ×1.4 reaches the top (44) before 36
  const ray = (k: number) => { const end = Math.min(36, 44 / k); return `M${x(10)} ${y(10 * k)} L${x(end)} ${y(end * k)}`; };
  return (
    <Fig take="Line height falls from 1.43 times the size at 14 to 1.21 at 34: small text needs more air between lines to be read, a large title less, or its lines drift apart. Every line height is a whole pixel. 12 (hollow, *) is for marks inside components only, no step of this scale.">
      <div className="docs-vtype">
        <svg className="docs-vchart docs-vtype__plot" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Font size against line height for each type step">
          {[16, 24, 32, 40].map((l) => <g key={l}><line x1={L} x2={W - R} y1={y(l)} y2={y(l)} className="docs-vchart__grid" /><text x={L - 6} y={y(l) + 5} textAnchor="end" className="docs-vchart__tick">{l}</text></g>)}
          {[12, 17, 22, 28, 34].map((s) => <text key={s} x={x(s)} y={H - 26} textAnchor="middle" className="docs-vchart__tick">{s}</text>)}
          <path d={ray(1.2)} className="docs-vchart__limit" />
          <path d={ray(1.4)} className="docs-vchart__limit" />
          <text x={x(31.5)} y={y(31.5 * 1.2) + 20} textAnchor="start" className="docs-vchart__limit-label">×1.2</text>
          <text x={x(28.5)} y={y(28.5 * 1.4) - 6} textAnchor="end" className="docs-vchart__limit-label">×1.4</text>
          {/* The line runs over the reading scale (14 up); 12, inside components only, stands apart, hollow */}
          <polyline points={steps.filter((s) => s.size >= 14).map((s) => `${x(s.size)},${y(s.lead)}`).join(' ')} className="docs-vchart__line" />
          {steps.map((s) => <circle key={s.token} cx={x(s.size)} cy={y(s.lead)} r={5.5} className="docs-vtype__dot" data-aside={s.size < 14 ? '' : undefined} />)}
          <text x={W - R} y={H - 2} textAnchor="end" className="docs-vchart__tick">size (px) →</text>
          <text x={L - 6} y={T - 2} textAnchor="start" className="docs-vchart__tick">line height ↑</text>
        </svg>
        <ol className="docs-vtype__steps">
          {[...steps].reverse().map((s) => (
            <li key={s.token}>
              <span className="docs-vtype__num">{s.size}<span className="docs-muted">/{s.lead}</span></span>
              <span className="docs-vtype__ratio" title={s.size < 14 ? 'Inside components only, not on the reading scale' : undefined}>×{(s.lead / s.size).toFixed(2)}{s.size < 14 && '*'}</span>
              <span className="docs-vtype__sample" style={{ fontSize: `var(${s.token})`, lineHeight: `var(${s.token.replace('type', 'leading')})` }}>Rechnung</span>
            </li>
          ))}
        </ol>
      </div>
    </Fig>
  );
}

const FLOOR = [
  { size: 12, verdict: 'the module\'s marks only: badges, counts, a tab label', ok: false },
  { size: 13, verdict: 'not on the scale (a tab label at most)', ok: false },
  { size: 14, verdict: 'the floor: second lines, labels, help', ok: true },
  { size: 16, verdict: 'reading text', ok: true },
];

export function TypeFloor() {
  return (
    <Fig take="14 px is the smallest size for words a person has to read. Only the module's marks go below it: 11 to 13 for a tab label under its icon, 12 for a count in a badge or a date lead's month, where the icon, the number or the place carries the meaning.">
      <ul className="docs-vfloor">
        {FLOOR.map((f) => (
          <li key={f.size} data-ok={f.ok ? '' : undefined}>
            <span className="docs-vfloor__size">{f.size}</span>
            <span className="docs-vfloor__sample" style={{ fontSize: f.size, lineHeight: 1.35 }}>Fällig am 31. Dezember, Energie Nord AG</span>
            <span className="docs-vfloor__verdict">{f.verdict}</span>
          </li>
        ))}
      </ul>
    </Fig>
  );
}

const AMOUNTS = ['1’284.50', '−86.40', '12’000.00', '−1’111.11', '250.00'];

/** One column of amounts, with a tick where each decimal point stands. */
function Column({ tabular }: { tabular: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [ticks, setTicks] = useState<number[]>([]);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const run = () => {
      const base = el.getBoundingClientRect();
      setTicks([...el.querySelectorAll('.docs-vnum__v')].map((n) => {
        const text = n.firstChild;
        if (!text) return 0;
        const i = (text.textContent ?? '').lastIndexOf('.');
        const r = document.createRange();
        r.setStart(text, i); r.setEnd(text, i + 1);
        const rr = r.getBoundingClientRect();
        return rr.left + rr.width / 2 - base.left;
      }));
    };
    run();
    void document.fonts?.ready.then(run);
    const ro = new ResizeObserver(run);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const spread = ticks.length ? Math.max(...ticks) - Math.min(...ticks) : 0;
  return (
    <div className="docs-vnum__col" role="group" aria-label={tabular ? 'Tabular figures' : 'Proportional figures'}>
      <p className="docs-vpanel__head"><span>{tabular ? 'Tabular (the kit)' : 'Proportional'}</span><span className="docs-vpanel__note">{ticks.length ? `points ${spread < 0.5 ? 'aligned' : `${spread.toFixed(1)} px apart`}` : ''}</span></p>
      <div className="docs-vnum__box" ref={box} style={{ fontVariantNumeric: tabular ? 'tabular-nums' : 'proportional-nums' }}>
        {AMOUNTS.map((a) => <span key={a} className="docs-vnum__row"><span className="docs-vnum__v">{a}</span></span>)}
        <span className="docs-vnum__ticks" aria-hidden="true">{ticks.map((t, i) => <span key={i} style={{ left: t, top: `calc(${i} * var(--docs-vnum-row))` }} />)}</span>
      </div>
    </div>
  );
}

export function Numerals() {
  return (
    <Fig take="Money is set in tabular figures: every digit has the same width, so a column of amounts aligned right also aligns its decimal points and a changing number does not jiggle. Proportional figures look fine alone and drift in a column (red ticks).">
      <div className="docs-vpair docs-vnum"><Column tabular={false} /><Column tabular /></div>
    </Fig>
  );
}
