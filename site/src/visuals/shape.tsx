// Foundations › Shape, Elevation, Motion: the five rounding presets side by side on real
// components, the elevation steps in light and dark, and the easing curves as moving graphs.
import type { CSSProperties } from 'react';
import { Amount, Button, Chip, Group, IconChip, Row } from '@ds/Design';
import type { TokenData } from '../data';
import { Fig, TokenName, spaced } from './shared';

/** Inline custom properties that apply a preset to a subtree: the preset's own tokens, and every
 *  token that reads them re-declared with its expression, so it resolves again on the subtree. */
export function presetStyle(data: TokenData, preset: string): CSSProperties {
  const own = data.index.filter((t) => t.presets?.[preset] != null);
  const names = new Set(own.map((t) => t.name));
  const style: Record<string, string> = {};
  for (const t of own) style[t.name] = t.presets![preset]!;
  // Dependants, to a fixed point
  let grew = true;
  while (grew) {
    grew = false;
    for (const t of data.index) {
      if (names.has(t.name) || !t.raw) continue;
      if ([...names].some((n) => new RegExp(`var\\(${n}[,)]`).test(t.raw))) { names.add(t.name); style[t.name] = t.raw; grew = true; }
    }
  }
  return style as CSSProperties;
}

const SHAPES = ['sharp', 'medium', 'soft', 'round', 'rounder'] as const;

function Mini() {
  return (
    <div className="docs-vshape__mini">
      <Group label="Konten">
        <Row lead={<IconChip icon="landmark" color={5} />} title="Privatkonto" value={<Amount value={842.75} />} />
        <Row lead={<IconChip icon="piggy" color={2} />} title="Sparkonto" value={<Amount value={2400} />} />
      </Group>
      <div className="docs-vshape__line">
        <Button variant="primary" size="compact">Erfassen</Button>
        <Chip selected>Monat</Chip>
      </div>
    </div>
  );
}

export function ShapePresets({ data }: { data: TokenData }) {
  const box = data.index.find((t) => t.name === '--ds-radius-surface');
  const ctl = data.index.find((t) => t.name === '--ds-radius-control');
  return (
    <Fig take="The same screen in the five shape steps. Only the radii move, together: a box and the control in it keep their ratio, and the chosen row's surface stays concentric with its box. Medium is the default; a brand picks one step, a person may pick another in the settings.">
      <div className="docs-vshape" inert>
        {SHAPES.map((s) => (
          <figure key={s} className="docs-vshape__cell" style={presetStyle(data, `shape:${s}`)}>
            <Mini />
            <figcaption><strong>{s[0]!.toUpperCase() + s.slice(1)}</strong>{s === 'medium' ? ' (default)' : ''}<span className="docs-muted"> · box {spaced(box?.presets?.[`shape:${s}`])} · control {spaced(ctl?.presets?.[`shape:${s}`])}</span></figcaption>
          </figure>
        ))}
      </div>
    </Fig>
  );
}

const ELEVATIONS = ['flat', 'raised', 'medium', 'deep', 'floating'] as const;

export function ElevationSteps({ data }: { data: TokenData }) {
  return (
    <Fig take="Light mode lifts a box with a shadow from none to a long soft drop; dark mode keeps the line at every step, since a shadow on a dark page reads as dirt, not height. Flat is the default.">
      {(['light', 'dark'] as const).map((m) => (
        <div key={m} className="docs-velev" data-theme={m} role="group" aria-label={`${m} mode`} inert>
          {ELEVATIONS.map((e) => (
            <figure key={e} className="docs-velev__cell" style={presetStyle(data, `elevation:${e}`)}>
              <Group label="Konto"><Row lead={<IconChip icon="landmark" color={5} />} title="Konto" /></Group>
              <figcaption>{e}{m === 'dark' && e === 'flat' ? ' · dark' : ''}</figcaption>
            </figure>
          ))}
        </div>
      ))}
    </Fig>
  );
}

/** One easing as a graph with a dot that runs it, and a ball that moves with it. */
function Curve({ name, value, duration }: { name: string; value: string; duration: string }) {
  const W = 120, H = 90, pad = 10;
  const y = (v: number) => (H - pad) - v * (H - 2 * pad);
  const x = (t: number) => pad + t * (W - 2 * pad);
  let d = '';
  const bez = /cubic-bezier\(([^)]+)\)/.exec(value);
  const lin = /linear\(([^)]+)\)/.exec(value);
  if (bez) {
    const [a, b, c, e] = bez[1]!.split(',').map(Number) as [number, number, number, number];
    d = `M${x(0)} ${y(0)} C${x(a)} ${y(b)} ${x(c)} ${y(e)} ${x(1)} ${y(1)}`;
  } else if (lin) {
    const stops = lin[1]!.split(',').map((p) => p.trim().split(/\s+/));
    const pts = stops.map((p) => [p[1] ? parseFloat(p[1]) / 100 : NaN, parseFloat(p[0]!)] as [number, number]);
    pts[0]![0] = Number.isNaN(pts[0]![0]) ? 0 : pts[0]![0];
    pts[pts.length - 1]![0] = Number.isNaN(pts[pts.length - 1]![0]) ? 1 : pts[pts.length - 1]![0];
    for (let i = 1; i < pts.length; i++) {
      if (!Number.isNaN(pts[i]![0])) continue;
      let j = i; while (Number.isNaN(pts[j]![0])) j++;
      const from = pts[i - 1]![0], to = pts[j]![0];
      for (let k = i; k < j; k++) pts[k]![0] = from + ((to - from) * (k - i + 1)) / (j - i + 1);
    }
    d = pts.map(([t, v], i) => `${i ? 'L' : 'M'}${x(t).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  }
  const style = { '--docs-ease': `var(${name})`, '--docs-dur': duration, '--docs-w': `${W - 2 * pad}px`, '--docs-h': `${H - 2 * pad}px` } as CSSProperties;
  return (
    <li className="docs-vease" style={style}>
      <span className="docs-vease__graph" aria-hidden="true">
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
          <path d={`M${x(0)} ${y(0)} H${x(1)} M${x(0)} ${y(1)} H${x(1)}`} className="docs-vchart__grid" />
          <path d={d} className="docs-vease__path" />
        </svg>
        {/* x runs linear in time, y with the easing: the dot draws the curve */}
        <span className="docs-vease__x"><span className="docs-vease__y" /></span>
      </span>
      <span className="docs-vease__body">
        <TokenName name={name} />
        <span className="docs-vease__track" aria-hidden="true"><span className="docs-vease__ball" /></span>
        <span className="docs-muted docs-vease__val">{spaced(duration)}</span>
      </span>
    </li>
  );
}

const EASE_DURATION: Record<string, string> = {
  '--ds-ease-standard': '--ds-duration-slow', '--ds-ease-exit': '--ds-duration-fast', '--ds-ease-press': '--ds-duration-button',
  '--ds-ease-spatial': '--ds-duration-spatial', '--ds-ease-effects': '--ds-duration-effects', '--ds-ease-lens': '--ds-duration-lens',
};

export function MotionCurves({ data }: { data: TokenData }) {
  const eases = data.index.filter((t) => /^--ds-ease-/.test(t.name));
  const dur = (n: string) => data.index.find((t) => t.name === n)?.light ?? '300ms';
  return (
    <Fig take="Each curve runs at a slowed-down pace here so it can be read: the dot draws the curve (time to the right, progress up), the ball moves with it. Entrances decelerate, exits accelerate, the lens springs past its end and settles. With reduced motion everything stands still.">
      <ul className="docs-veases">
        {eases.map((t) => <Curve key={t.name} name={t.name} value={t.light ?? ''} duration={`${dur(EASE_DURATION[t.name] ?? '--ds-duration-slow')}`} />)}
      </ul>
    </Fig>
  );
}
