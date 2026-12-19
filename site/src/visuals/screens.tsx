// Foundations › Layout: the screen templates as screenshots on a phone and a desktop
// (scripts/screens.mjs), and the shell's margins at each breakpoint as measured there.
import { useState } from 'react';
import { BASE } from '../data';
import { Fig, useSituation } from './shared';
import screens from './screens.json';

type Shot = (typeof screens.shots)[number];
/** The measures at the largest measured width up to w. */
const at = (w: number) => [...screens.margins].reverse().find((m) => m.width <= w);

function Shot({ shot, alt }: { shot: Shot; alt: string }) {
  const name = `${BASE}screens/${shot.template}-${shot.device}-${shot.theme}`;
  return (
    <picture>
      <source type="image/avif" srcSet={`${name}.avif`} />
      <img src={`${name}.webp`} width={shot.width} height={shot.height} alt={alt} loading="lazy" decoding="async" />
    </picture>
  );
}

export function ScreenShots({ arg }: { arg: string | null }) {
  const { theme } = useSituation();
  const [id, setId] = useState(arg && screens.templates.some((t) => t.id === arg) ? arg : (screens.templates.find((t) => t.id === 'overview') ?? screens.templates[0])?.id ?? '');
  if (!screens.shots.length) return <p className="docs-muted">No screenshots yet: run scripts/screens.mjs.</p>;
  const pick = (device: string) => screens.shots.find((s) => s.template === id && s.device === device && s.theme === theme)!;
  const title = screens.templates.find((t) => t.id === id)?.title ?? id;
  const phone = pick('phone'), desk = pick('desktop');
  return (
    <Fig take={<>One screen, two shapes: on the phone a tab bar, a large title and boxes {at(phone.cssWidth)?.left} from the side; on the desktop the same content beside a {at(desk.cssWidth)?.sidebar} px sidebar, {at(desk.cssWidth)?.left} from the column's edge. Nothing new is designed for the desktop; the room goes to margins and columns.</>}>
      <div className="docs-vscreens">
        <div className="docs-vgallery__cats" role="group" aria-label="Screen">
          {screens.templates.map((t) => <button key={t.id} type="button" className="docs-vgallery__cat" aria-pressed={id === t.id} onClick={() => setId(t.id)}>{t.title}</button>)}
        </div>
        <div className="docs-vscreens__pair">
          <div className="docs-vscreens__phone"><Shot shot={phone} alt={`${title} on a phone, ${phone.cssWidth} × ${phone.cssHeight}`} /></div>
          <div className="docs-vscreens__desk">
            <span className="docs-vscreens__bar" aria-hidden="true"><i /><i /><i /></span>
            <Shot shot={desk} alt={`${title} on a desktop, ${desk.cssWidth} × ${desk.cssHeight}`} />
          </div>
        </div>
        <p className="docs-muted docs-vscreens__note">Screenshots of the screen templates with demo data, {phone.cssWidth} and {desk.cssWidth} px wide at scale 2, brand Finance; they follow the page's light or dark mode.</p>
      </div>
    </Fig>
  );
}

const NAMES: Record<number, string> = { 320: 'small phone', 390: 'phone', 744: 'tablet', 900: 'desk', 1240: 'wide', 1600: 'xwide' };

export function Margins() {
  if (!screens.margins.length) return <p className="docs-muted">No measures yet: run scripts/screens.mjs.</p>;
  const max = Math.max(...screens.margins.map((m) => m.width));
  return (
    <Fig take={<>The page margin grows in steps with the screen: {screens.margins.map((m) => m.left).filter((v, i, a) => a.indexOf(v) === i).join(', ')} px from the smallest phone to {max}. From 900 the sidebar ({screens.margins.find((m) => m.sidebar)?.sidebar}–{Math.max(...screens.margins.map((m) => m.sidebar))}) takes its share and the margin drops back to {screens.margins.find((m) => m.sidebar)?.left}; the content block gets the rest, so a wider screen gives the content more room, not just the margin.</>}>
      <ul className="docs-vmargins">
        {screens.margins.map((m) => (
          <li key={m.width}>
            <span className="docs-vmargins__name"><strong>{m.width}</strong> <span className="docs-muted">{NAMES[m.width]}</span></span>
            <span className="docs-vmargins__bar" style={{ inlineSize: `${(m.width / max) * 100}%` }} aria-hidden="true">
              {m.sidebar > 0 && <span className="docs-vmargins__side" style={{ flexGrow: m.sidebar }} />}
              <span className="docs-vmargins__pad" style={{ flexGrow: m.left }} />
              <span className="docs-vmargins__block" style={{ flexGrow: m.block }} />
              <span className="docs-vmargins__pad" style={{ flexGrow: m.right }} />
            </span>
            <span className="docs-vmargins__nums">
              {m.sidebar > 0 ? <>sidebar <strong>{m.sidebar}</strong> · </> : <>tab bar · </>}
              margin <strong>{m.left}</strong>{m.right !== m.left ? <> / {m.right}</> : null} · content <strong>{m.block}</strong>
            </span>
          </li>
        ))}
      </ul>
      <p className="docs-vmargins__key docs-muted" aria-hidden="true"><span className="docs-vmargins__side" /> sidebar <span className="docs-vmargins__pad" /> page margin <span className="docs-vmargins__block" /> content</p>
    </Fig>
  );
}
