// The general pictures of the "What's new" cards (app-foundation registry module `whats-new`): one
// drawn scene per kind of feature (a chart, a plan, a folder …) on a white card, with up to five
// words of the app in it, for a feature the app has drawn no picture of its own for (WhatsNewKit.tsx).
// Loaded with the cards and the history page only. The end state is the plain markup, whats-new.css
// animates towards it, so a still picture, reduced motion and print need nothing. Registry-owned: do
// not edit in an application; an app's own pictures go in through `scenes` of WhatsNewCards and WhatsNewPage.
import { Component, useState, type CSSProperties, type ReactNode } from 'react';
import { Icon } from './Design.js';
import { MomentContext, type Moment, type WhatsNewSceneProps } from './WhatsNewKit.js';
import type { WhatsNewScene } from './whats-new.js';

type DrawnProps = Omit<WhatsNewSceneProps, 'p'>;

// ---------------------------------------------------------------- parts
// A scene draws SVG into the window: 280 units wide, 200 high; the window's edge lies 20 units
// outside, its foot runs off the picture. `i`: when a part moves, in steps of 60 ms.

type Move = 'rise' | 'fade' | 'pop' | 'grow' | 'drop' | 'widen' | 'shrink' | 'draw' | 'move' | 'gone' | 'tap' | 'scan';
interface Anim { a?: Move; i?: number; dx?: number; dy?: number }
type Tone = 'ink' | 'muted' | 'faint' | 'tone' | 'mid' | 'soft' | 'on' | 'paper';
const vars = (v: Record<string, number | string | undefined>) => Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined)) as CSSProperties;
const cls = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

/** A moving group. */
const G = ({ a, i, dx, dy, children }: Anim & { children: ReactNode }) => <g className={cls(a && `wn-a wn-a-${a}`)} style={vars({ '--i': i, '--dx': dx, '--dy': dy })}>{children}</g>;
/** A box; `r`: its corner. */
const Box = ({ x, y, w, h, r = 8, t = 'faint', a, i }: { x: number; y: number; w: number; h: number; r?: number; t?: Tone; a?: Move; i?: number }) => (
  <rect className={cls(`wn-f-${t}`, a && `wn-a wn-a-${a}`)} x={x} y={y} width={w} height={h} rx={r} style={vars({ '--i': i })} />
);
/** A line of text nobody needs to read. */
const Bar = ({ x, y, w, h = 8, t = 'faint', a, i }: { x: number; y: number; w: number; h?: number; t?: Tone; a?: Move; i?: number }) => <Box x={x} y={y} w={w} h={h} r={h / 2} t={t} a={a} i={i} />;
const Dot = ({ x, y, r, t = 'tone', a, i, ring }: { x: number; y: number; r: number; t?: Tone; a?: Move; i?: number; ring?: boolean }) => (
  <circle className={cls(`wn-f-${t}`, ring && 'wn-ring', a && `wn-a wn-a-${a}`)} cx={x} cy={y} r={r} style={vars({ '--i': i })} />
);
const short = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s);
/** A word of the app; without one a bar of `w` stands in its place. `y` is the baseline. */
function T({ s, x, y, w = 70, max = 18, t = 'ink', size = 15, bold, mid, end }: { s?: string; x: number; y: number; w?: number; max?: number; t?: Tone; size?: 13 | 15 | 17; bold?: boolean; mid?: boolean; end?: boolean }) {
  if (!s) return <Bar x={mid ? x - w / 2 : end ? x - w : x} y={y - size * 0.62} w={w} t={t === 'on' ? 'on' : 'faint'} />;
  return <text className={cls('wn-t', `wn-t-${size}`, `wn-f-${t}`, bold && 'wn-t-bold')} x={x} y={y} textAnchor={mid ? 'middle' : end ? 'end' : undefined}>{short(s, max)}</text>;
}
/** An icon of the design's set, drawn in a square of `s` units. */
const I = ({ n, x, y, s = 18, t = 'tone' }: { n: string; x: number; y: number; s?: number; t?: Tone }) => <svg className={`wn-i wn-c-${t}`} x={x} y={y} width={s} height={s} viewBox="0 0 24 24"><Icon name={n} /></svg>;
/** A stroke; `n`: how long it draws, in steps of 60 ms. */
const Line = ({ d, w = 4, t = 'tone', a, i, n, butt }: { d: string; w?: number; t?: Tone; a?: 'draw' | 'fade'; i?: number; n?: number; butt?: boolean }) => (
  <path className={cls('wn-line', butt && 'wn-butt', `wn-s-${t}`, a && `wn-a wn-a-${a}`)} d={d} strokeWidth={w} pathLength={a === 'draw' ? 1 : undefined} style={vars({ '--i': i, '--wn-t': n && `calc(${n} * var(--ds-ms-60))` })} />
);
const Rule = ({ x = 0, y, w = 280 }: { x?: number; y: number; w?: number }) => <path className="wn-s-faint wn-hair" d={`M${x} ${y}h${w}`} />;
/** A tick in a filled circle. */
const Tick = ({ x, y, r = 11, i = 0 }: { x: number; y: number; r?: number; i?: number }) => (
  <><Dot x={x} y={y} r={r} a="pop" i={i} /><Line a="draw" i={i + 2} n={5} t="on" w={r * 0.21} d={`M${x - r * 0.4} ${y + r * 0.04}l${r * 0.3} ${r * 0.32} ${r * 0.52}-${r * 0.64}`} /></>
);
const Knob = ({ x, y, r = 15 }: { x: number; y: number; r?: number }) => <circle className="wn-knob" cx={x} cy={y} r={r} />;
/** A row: icon chip, word, value (0: none). */
const RowIn = ({ y, x = 0, s, icon, w = 90, v = 40, on, wide = 280 }: { y: number; x?: number; s?: string; icon?: string; w?: number; v?: number; on?: boolean; wide?: number }) => (
  <>
    <Box x={x} y={y} w={34} h={34} r={11} t={on ? 'tone' : 'soft'} />
    {icon ? <I n={icon} x={x + 8} y={y + 8} s={18} t={on ? 'on' : 'tone'} /> : <Dot x={x + 17} y={y + 17} r={5} t={on ? 'on' : 'mid'} />}
    <T s={s} x={x + 46} y={y + 22} w={w} bold={on} max={v ? 17 : 24} />
    {v > 0 && <Bar x={x + wide - v} y={y + 13} w={v} t={on ? 'mid' : 'faint'} />}
  </>
);
/** Whether the rows' words leave room for a value beside them: all rows show one or none. */
const fits = (words: string[]) => words.every((s) => s.length < 17);
const VAL = [44, 34, 40, 28];

const ring = (k: number, seg: number[]) => {
  const from = seg.slice(0, k).reduce((n, s) => n + s, 0);
  const at = (f: number) => [80 + 58 * Math.sin(f * 2 * Math.PI), 98 - 58 * Math.cos(f * 2 * Math.PI)].map((n) => n.toFixed(2)).join(' ');
  return `M${at(from + 0.008)}A58 58 0 0 1 ${at(from + seg[k]! - 0.008)}`;
};

// ---------------------------------------------------------------- scenes

const SCENES: Record<WhatsNewScene, (p: DrawnProps) => ReactNode> = {
  // A line that draws itself, its last value marked
  line: ({ labels: [a, b] }) => (
    <>
      <T s={a} x={0} y={14} size={17} bold w={96} max={26} />
      {[66, 112, 158].map((y) => <Rule key={y} y={y} />)}
      <G a="fade" i={13}><path className="wn-area" d="M2 150C26 148 36 128 62 126S96 138 122 118S156 98 180 100S222 72 262 58V180H2z" /></G>
      <Line a="draw" i={2} n={20} w={5} d="M2 150C26 148 36 128 62 126S96 138 122 118S156 98 180 100S222 72 262 58" />
      <Dot x={262} y={58} r={8} a="pop" i={19} ring />
      {b && <T s={b} x={280} y={34} bold t="tone" end max={16} />}
    </>
  ),
  // Bars; the last one is the point
  bars: ({ labels: [a, b] }) => (
    <>
      <T s={a} x={0} y={14} size={17} bold w={96} max={26} />
      <T s={b} x={0} y={36} t="muted" size={13} w={64} max={32} />
      {[56, 82, 48, 96, 72, 108, 132].map((h, k) => <Box key={h} x={k * 41} y={188 - h} w={30} h={h} t={k === 6 ? 'tone' : 'mid'} a="grow" i={1 + k * 1.6} />)}
    </>
  ),
  // Step by step from a start to a result
  waterfall: ({ labels: [a, b, c] }) => (
    <>
      <T s={a} x={0} y={14} size={17} bold w={110} max={26} />
      {([[36, 124, 'tone'], [36, 34, 'mid'], [70, 28, 'mid'], [98, 22, 'mid'], [120, 40, 'tone']] as const).map(([y, h, t], k) => <Box key={k} x={k * 58} y={y} w={48} h={h} r={9} t={t} a={k % 4 ? 'drop' : 'grow'} i={1 + k * 3} />)}
      <T s={b} x={0} y={184} size={13} t="muted" w={44} max={17} /><T s={c} x={280} y={184} size={13} t="muted" w={44} max={17} end />
    </>
  ),
  // Money or things running from a source to where they go
  flow: ({ labels: [a, b, c, d] }) => (
    <>
      <T s={a} x={0} y={14} bold w={70} max={24} />
      <Box x={0} y={34} w={9} h={148} r={4.5} t="tone" />
      <path className="wn-ribbon wn-a wn-a-widen" style={vars({ '--i': 2 })} d="M9 34C84 34 96 26 168 26v54C96 80 84 96 9 96z" />
      <path className="wn-ribbon wn-ribbon--2 wn-a wn-a-widen" style={vars({ '--i': 4 })} d="M9 96C84 96 96 92 168 92v40C96 132 84 142 9 142z" />
      <path className="wn-ribbon wn-ribbon--3 wn-a wn-a-widen" style={vars({ '--i': 6 })} d="M9 142C84 142 96 146 168 146v36C96 182 84 182 9 182z" />
      {([[b, 26, 54], [c, 92, 40], [d, 146, 36]] as const).map(([s, y, h], k) => <G key={y} a="fade" i={12 + k * 2}><Box x={168} y={y} w={8} h={h} r={4} t="tone" /><T s={s} x={188} y={y + h / 2 + 5} w={64} max={12} /></G>)}
    </>
  ),
  // The past as a line, the time ahead as widening bands
  forecast: ({ labels: [a, b] }) => (
    <>
      <T s={a} x={0} y={14} size={17} bold w={110} max={26} />
      {[58, 102, 146].map((y) => <Rule key={y} y={y} />)}
      <G a="widen" i={9}><path className="wn-area" d="M108 126C160 112 220 76 280 32V148C220 140 160 134 108 126z" /></G>
      <G a="widen" i={11}><path className="wn-area wn-area--2" d="M108 126C160 116 220 90 280 60V116C220 122 160 126 108 126z" /></G>
      <Line a="draw" i={1} n={20} w={5} d="M3 156C30 154 40 142 60 142S90 132 108 126C164 112 220 106 278 88" />
      <Dot x={108} y={126} r={8} a="pop" i={8} ring />
      <T s={b} x={108} y={176} size={13} t="muted" mid w={34} max={14} />
    </>
  ),
  // What a whole is made of: a ring, share after share
  parts: ({ labels }) => {
    const seg = [0.42, 0.27, 0.19, 0.12];
    const tone = ['tone', 'mid', 'soft', 'faint'] as const;
    return (
      <>
        {seg.map((s, k) => <Line key={s} a="draw" i={1 + k * 4} n={8} w={30} butt t={tone[k]} d={ring(k, seg)} />)}
        {seg.map((s, k) => <G key={s} a="fade" i={3 + k * 4}><Box x={166} y={33 + k * 38} w={13} h={13} r={4.5} t={tone[k]} /><T s={labels[k]} x={188} y={44.5 + k * 38} size={13} bold={k === 0} w={[84, 68, 76, 52][k]} max={13} /></G>)}
      </>
    );
  },
  // Rows in order, the first one the one that matters
  list: ({ labels, icon }) => (
    <>{[0, 1, 2, 3].map((k) => <G key={k} a="rise" i={1 + k * 2.5}><RowIn y={k * 50} s={labels[k]} icon={k === 0 ? icon : undefined} on={k === 0} w={[104, 80, 96, 72][k]} v={fits(labels) ? VAL[k] : 0} />{k < 3 && <Rule x={46} w={234} y={42 + k * 50} />}</G>)}</>
  ),
  // One block moves to the top, the others make room
  reorder: ({ labels, icon }) => (
    <>
      {[0, 1].map((k) => <G key={k} a="move" i={7} dy={-70}><Box x={-6} y={70 + k * 66} w={292} h={58} r={16} t="faint" /><RowIn x={8} wide={264} y={82 + k * 66} s={labels[k + 1]} w={[84, 104][k]} v={fits(labels.slice(1, 3)) ? VAL[k + 1] : 0} /></G>)}
      <G a="move" i={6} dy={134}>
        <Box x={-6} y={0} w={292} h={62} r={16} t="tone" />
        <Box x={8} y={13} w={36} h={36} r={12} t="paper" /><I n={icon} x={17} y={22} s={18} />
        <T s={labels[0]} x={58} y={36.500} size={17} bold t="on" w={96} max={22} />
      </G>
    </>
  ),
  // A plan whose steps get done one after the other
  steps: ({ labels: [a, ...rest] }) => (
    <>
      <T s={a} x={0} y={14} size={17} bold w={120} max={26} />
      {[0, 1, 2, 3].map((k) => (
        <g key={k}>
          {k < 3 && <Line a="draw" i={7 + k * 7} n={5} w={3} t="mid" d={`M12 ${63 + k * 41}v17`} />}
          <Dot x={12} y={51 + k * 41} r={12} t="faint" />
          <T s={rest[k]} x={38} y={56.500 + k * 41} w={[136, 104, 152, 92][k]} max={28} />
          <Tick x={12} y={51 + k * 41} r={12} i={3 + k * 7} />
        </g>
      ))}
    </>
  ),
  // A word typed, the matches below it
  search: ({ labels: [a, ...rest] }) => (
    <>
      <Box x={-4} y={-2} w={288} h={42} r={21} t="faint" />
      <I n="search" x={10} y={10} s={18} t="muted" />
      <G a="fade" i={3}><T s={a} x={38} y={24.500} bold w={110} max={24} /></G>
      {[0, 1, 2].map((k) => <G key={k} a="rise" i={9 + k * 2.5}><RowIn y={56 + k * 48} s={rest[k]} on={k === 0} w={[108, 84, 96][k]} v={fits(rest) ? VAL[k] : 0} /></G>)}
    </>
  ),
  // Many things, a chip chosen: the others go, the matching ones move up
  filter: ({ labels }) => (
    <>
      {[0, 1, 2].map((k) => <g key={k}><Box x={-4 + k * 98} y={0} w={92} h={36} r={18} t="faint" /><T s={labels[k]} x={42 + k * 98} y={23} size={13} mid w={48} max={11} /></g>)}
      <G a="fade" i={8}><Box x={-4} y={0} w={92} h={36} r={18} t="tone" /><T s={labels[0]} x={42} y={23} size={13} bold mid t="on" w={48} max={11} /></G>
      {[0, 1].map((k) => <G key={k} a="gone" i={10}><RowIn y={104 + k * 104} w={[76, 104][k]} v={VAL[k]} /></G>)}
      {[0, 1, 2].map((k) => <G key={k} a="move" i={12} dy={k * 52}><RowIn y={52 + k * 52} on w={[112, 88, 100][k]} v={VAL[k]} /></G>)}
      <G a="tap" i={3}><circle className="wn-touch" cx="42" cy="18" r="19" /></G>
    </>
  ),
  // A sheet goes into its folder
  folder: ({ labels: [a] }) => (
    <>
      <path className="wn-f-mid" d="M34 78a16 16 0 0 1 16-16h50a14 14 0 0 1 10 4l12 12h108a16 16 0 0 1 16 16v96H34z" />
      <G a="move" i={4} dy={-74}><Box x={78} y={18} w={124} h={140} r={12} t="paper" /><rect className="wn-edge" x="78" y="18" width="124" height="140" rx="12" /><Bar x={94} y={36} w={52} h={9} t="tone" />{[56, 72, 88].map((y, k) => <Bar key={y} x={94} y={y} w={[92, 76, 86][k]!} h={7} />)}</G>
      <Box x={26} y={102} w={228} h={104} r={18} t="tone" />
      <T s={a} x={140} y={150} mid t="on" size={17} bold w={90} max={20} />
      <G a="pop" i={15}><circle className="wn-f-paper" cx="246" cy="104" r="19" /></G><Tick x={246} y={104} r={15} i={16} />
    </>
  ),
  // A document whose facts are read out
  document: ({ labels: [a, b, c] }) => (
    <>
      <T s={a} x={0} y={14} size={17} bold w={90} max={26} />
      <Bar x={0} y={34} w={250} h={7} /><Bar x={0} y={50} w={206} h={7} /><Bar x={0} y={78} w={232} h={7} /><Bar x={0} y={94} w={180} h={7} />
      <G a="widen" i={2}><Box x={-6} y={43} w={130} h={21} r={7} t="soft" /><Bar x={0} y={50} w={118} h={7} t="tone" /></G>
      <G a="widen" i={8}><Box x={-6} y={87} w={112} h={21} r={7} t="soft" /><Bar x={0} y={94} w={100} h={7} t="tone" /></G>
      {[b, c].map((s, k) => <G key={k} a="rise" i={7 + k * 6}><Box x={-6} y={112 + k * 40} w={292} h={34} r={12} t="faint" /><Tick x={14} y={129 + k * 40} r={9} i={9 + k * 6} /><T s={s} x={34} y={134.500 + k * 40} bold w={[96, 80][k]} max={26} /></G>)}
    </>
  ),
  // A closed document opens
  unlock: ({ labels: [a] }) => (
    <>
      <T s={a} x={0} y={14} size={17} bold w={90} max={26} />
      {[36, 56, 76, 96, 116, 136, 156].map((y, k) => <G key={y} a="fade" i={12 + k}><Bar x={0} y={y} w={[264, 226, 250, 176, 240, 208, 150][k]!} h={9} /></G>)}
      <Dot x={218} y={124} r={62} t="soft" />
      <G a="move" i={7} dy={13}><Line w={11} d="M196 110V92a19 19 0 0 1 37-6" /></G>
      <Box x={180} y={106} w={76} h={60} r={16} t="tone" />
      <Dot x={218} y={130} r={7} t="on" /><Box x={215.500} y={132} w={5} h={16} r={2.500} t="on" />
    </>
  ),
  // A photo, larger under two fingers
  photo: ({ labels: [a] }) => (
    <>
      <rect className="wn-sky" x="-20" y="-20" width="320" height="260" />
      <g className="wn-a wn-a-zoom" style={vars({ '--i': 5 })}>
        <circle className="wn-f-white" cx="206" cy="48" r="22" />
        <path className="wn-ridge wn-ridge--1" d="M-60 128c24-10 42-38 68-44 22 6 34 26 56 24 28-6 48-46 76-52 26 8 42 40 70 42 24 0 38-18 58-20 26 6 48 24 72 32v130H-60z" />
        <path className="wn-ridge wn-ridge--2" d="M-60 156c36-8 60-36 90-38 26 4 44 28 74 28 34-4 58-32 88-34 32 6 58 34 86 36 22 0 42-8 62-10v104H-60z" />
        <path className="wn-ridge wn-ridge--3" d="M-60 186c50-18 100-16 156-6s140 12 244-14v80H-60z" />
      </g>
      <G a="tap" i={3}><circle className="wn-touch" cx="112" cy="128" r="18" /></G><G a="tap" i={3}><circle className="wn-touch" cx="164" cy="82" r="18" /></G>
      {a && <G a="rise" i={16}><rect className="wn-f-paper" x="0" y="0" width={Math.min(200, 36 + a.length * 9.2)} height="34" rx="17" /><T s={a} x={17} y={22.500} bold max={20} /></G>}
    </>
  ),
  // Days that get an entry
  calendar: ({ labels: [a, b] }) => (
    <>
      <T s={a} x={0} y={14} size={17} bold w={96} max={26} />
      {Array.from({ length: 28 }, (_, k) => <Dot key={k} x={14 + (k % 7) * 42} y={48 + Math.floor(k / 7) * 34} r={5} t="faint" />)}
      <G a="widen" i={3}><Box x={82} y={68} w={160} h={28} r={14} t="soft" /></G>
      {[2, 3, 4, 5].map((k, n) => <Dot key={k} x={14 + k * 42} y={82} r={8} a="pop" i={6 + n * 1.5} />)}
      <G a="rise" i={13}><Box x={-6} y={134} w={292} h={48} r={14} t="tone" /><Box x={10} y={146} w={5} h={24} r={2.500} t="on" /><T s={b} x={28} y={163.500} t="on" bold w={110} max={28} /></G>
    </>
  ),
  // A message on the locked phone
  notice: ({ labels: [a, b], icon }) => (
    <>
      <rect className="wn-f-soft" x="-20" y="-20" width="320" height="260" />
      <text className="wn-t wn-t-clock wn-f-ink" x="140" y="56" textAnchor="middle">9:41</text>
      <G a="move" i={5} dy={-190}><Box x={-6} y={86} w={292} h={78} r={22} t="paper" /><Box x={10} y={104} w={42} h={42} r={13} t="tone" /><I n={icon} x={20} y={114} s={22} t="on" />
        <T s={a} x={66} y={121} bold w={104} max={24} /><T s={b} x={66} y={142} size={13} t="muted" w={150} max={30} /></G>
    </>
  ),
  // A question and its answer
  chat: ({ labels: [a, b] }) => (
    <>
      <G a="rise" i={0}><Box x={64} y={0} w={222} h={44} r={20} t="tone" /><T s={a} x={175} y={27.500} mid t="on" bold w={130} max={25} /></G>
      <G a="rise" i={7}><Box x={-6} y={60} w={250} h={128} r={20} t="faint" /><I n="zap" x={10} y={75} s={18} /><T s={b} x={36} y={89.500} bold w={100} max={24} /></G>
      {[108, 128, 148].map((y, k) => <Bar key={y} x={12} y={y} w={[208, 186, 120][k]!} t="mid" a="widen" i={12 + k * 3} />)}
    </>
  ),
  // The old page gives way to the new one
  refresh: ({ labels: [a] }) => (
    <>
      <Box x={-6} y={0} w={292} h={64} r={18} t="faint" />
      <G a="fade" i={8}><Box x={-6} y={0} w={292} h={64} r={18} t="tone" /><T s={a} x={14} y={38} t="on" size={17} bold w={110} max={22} /></G>
      <g className="wn-a wn-a-turn" style={vars({ '--i': 1 })}><I n="refresh" x={240} y={20} s={24} t="on" /></g>
      {[0, 1, 2].map((k) => <g key={k}><Box x={0} y={78 + k * 44} w={34} h={34} r={11} t="faint" /><G a="fade" i={11 + k * 2}><RowIn y={78 + k * 44} w={[112, 88, 100][k]} v={VAL[k]} /></G></g>)}
    </>
  ),
  // Grey turns into colour
  colors: ({ labels }) => (
    <>{(['tone', 'mid', 'soft', 'ink'] as const).map((t, k) => {
      const [x, y] = [(k % 2) * 146 - 4, Math.floor(k / 2) * 96];
      return <g key={t}><Box x={x} y={y} w={140} h={86} r={18} t="faint" /><G a="fade" i={3 + k * 3}><Box x={x} y={y} w={140} h={86} r={18} t={t} /></G><T s={labels[k]} x={x + 16} y={y + 68} bold w={76} t={k === 0 ? 'on' : k === 3 ? 'paper' : 'ink'} max={13} /></g>;
    })}</>
  ),
  // The person's picture opens their settings
  profile: ({ labels: [a, b, c] }) => (
    <>
      <T s={a} x={0} y={29} size={17} bold w={110} max={22} />
      <Dot x={258} y={22} r={22} /><Dot x={258} y={16} r={7.500} t="on" /><path className="wn-f-on" d="M244 36a14 11 0 0 1 28 0 22 22 0 0 1-28 0z" />
      <G a="rise" i={9}><Box x={-6} y={58} w={292} h={150} r={20} t="faint" />{[b, c, undefined].map((s, k) => <g key={k}><Box x={8} y={70 + k * 42} w={32} h={32} r={10} t={k === 0 ? 'tone' : 'mid'} /><T s={s} x={54} y={91.500 + k * 42} w={[104, 82, 94][k]} max={24} /></g>)}</G>
      <G a="tap" i={3}><circle className="wn-touch" cx="258" cy="22" r="19" /></G>
    </>
  ),
  // A wide screen that uses its width
  columns: ({ labels: [a, b] }) => (
    <>{[a, b].map((s, c) => (
      <G key={c} a="rise" i={1 + c * 5}>
        <Box x={c * 146 - 4} y={0} w={140} h={210} r={16} t="faint" /><Box x={c * 146 - 4} y={0} w={140} h={42} r={16} t={c ? 'mid' : 'tone'} /><T s={s} x={c * 146 + 10} y={26} t={c ? 'ink' : 'on'} size={13} bold w={70} max={16} />
        {[0, 1, 2, 3].map((k) => <g key={k}><Box x={c * 146 + 6} y={54 + k * 34} w={120} h={26} r={8} t="paper" /><Bar x={c * 146 + 16} y={63.500 + k * 34} w={[84, 66, 92, 58][(k + c) % 4]!} h={7} t="mid" a="widen" i={7 + k * 2 + c * 4} /></g>)}
      </G>
    ))}</>
  ),
  // A way on the map
  route: ({ labels: [a, b] }) => (
    <>
      <rect className="wn-f-soft" x="-20" y="-20" width="320" height="260" /><path className="wn-f-mid wn-half" d="M300-20v112c-46 26-96 6-118-32-14-26-6-58 6-80zM-20 230v-68c40-20 84-8 100 26 6 14 8 28 6 42z" />
      <Line t="paper" w={11} d="M-20 92c80-24 108 34 166 26s92 22 160 34M62-20c12 64 0 98 30 142s34 76 28 118" />
      <Line a="draw" i={4} n={16} w={6} d="M50 160c6-50 36-34 52-64s52 16 86-4 34-26 42-42" />
      <Dot x={50} y={160} r={9} a="pop" i={1} ring />
      <G a="pop" i={18}><path className="wn-f-tone" d="M230 52c-16-19-23-29-23-41a23 23 0 0 1 46 0c0 12-7 22-23 41z" /><Dot x={230} y={11} r={8} t="on" /></G>
      {a && <G a="fade" i={3}><rect className="wn-f-paper" x="68" y="143" width={26 + a.length * 7.4} height="34" rx="12" /><T s={a} x={81} y={165} size={13} bold max={16} /></G>}
      {b && <G a="fade" i={20}><rect className="wn-f-paper" x={196 - (26 + b.length * 7.4)} y="-4" width={26 + b.length * 7.4} height="34" rx="12" /><T s={b} x={183} y={18} size={13} bold end max={16} /></G>}
    </>
  ),
  // A slider moves, the result follows
  slider: ({ labels: [a, b] }) => (
    <>
      <T s={a} x={0} y={14} bold w={110} max={30} />
      <Bar x={0} y={40} w={280} h={9} /><Bar x={0} y={40} w={186} h={9} t="tone" a="widen" i={5} />
      <G a="move" i={5} dx={-168}><Knob x={186} y={44.500} /></G>
      <Rule y={86} />
      <T s={b} x={0} y={118} size={17} bold w={84} max={26} />
      <Box x={0} y={136} w={280} h={34} r={11} t="faint" /><Box x={0} y={136} w={158} h={34} r={11} t="mid" a="shrink" i={5} />
    </>
  ),
  // Two things side by side
  compare: ({ labels: [a, b] }) => (
    <>{[a, b].map((s, k) => (
      <G key={k} a="rise" i={k * 4}>
        <Box x={k * 146 - 4} y={0} w={140} h={104} r={18} t={k ? 'tone' : 'faint'} />
        <Line a="draw" i={5 + k * 5} n={11} t={k ? 'on' : 'mid'} w={5} d={k ? 'M160 76c18-4 22-26 40-26s24-20 62-28' : 'M14 48c18 12 28-12 46-4s26 18 58 8'} />
        <T s={s} x={k * 146 + 2} y={132} bold w={86} max={15} />
        {[0, 1].map((n) => <Bar key={n} x={k * 146 + 2} y={150 + n * 20} w={(k ? [122, 96] : [74, 88])[n]!} t={k ? 'mid' : 'faint'} a="widen" i={9 + n * 2 + k * 5} />)}
      </G>
    ))}</>
  ),
  // Sound: a wave that runs under the play head
  sound: ({ labels: [a, b] }) => {
    const wave = [14, 26, 40, 22, 52, 66, 38, 58, 74, 46, 30, 54, 42, 62, 34, 20, 44, 28, 16, 24];
    return (
      <>
        <T s={a} x={0} y={14} size={17} bold w={130} max={26} /><T s={b} x={0} y={36} size={13} t="muted" w={90} max={34} />
        {wave.map((h, k) => <Bar key={k} x={k * 14.4} y={88 - h / 2} w={7} h={h} />)}
        {wave.slice(0, 12).map((h, k) => <rect key={k} className="wn-f-tone wn-a wn-a-fade" x={k * 14.4} y={88 - h / 2} width="7" height={h} rx="3.500" style={vars({ '--i': 3 + k * 1.5 })} />)}
        <Dot x={140} y={160} r={24} /><Box x={131} y={149} w={6} h={22} r={2.500} t="on" /><Box x={143} y={149} w={6} h={22} r={2.500} t="on" />
      </>
    );
  },
  // A paper caught by the camera
  scan: ({ labels: [a] }) => (
    <>
      <Box x={78} y={8} w={124} h={132} r={10} t="faint" /><Bar x={94} y={26} w={56} h={9} t="tone" />{[48, 64, 80, 96].map((y, k) => <Bar key={y} x={94} y={y} w={[90, 76, 86, 60][k]!} h={7} t="mid" />)}
      <G a="pop" i={1}><Line w={5} d="M60 18V4a12 12 0 0 1 12-12h14M194-8h14a12 12 0 0 1 12 12v14M220 130v14a12 12 0 0 1-12 12h-14M86 156H72a12 12 0 0 1-12-12v-14" /></G>
      <G a="scan" i={5}><Line w={4} d="M68 8h144" /></G>
      <G a="rise" i={18}><Box x={70} y={152} w={140} h={36} r={18} t="tone" /><T s={a} x={140} y={175.500} mid t="on" bold w={74} max={15} /></G>
    </>
  ),
  // Several measures filling up
  meters: ({ labels }) => (
    <>{[0, 1, 2, 3].map((k) => <g key={k}><T s={labels[k]} x={0} y={13 + k * 48} bold={k === 0} w={[104, 82, 96, 70][k]} max={28} /><Bar x={0} y={23 + k * 48} w={280} h={9} /><Bar x={0} y={23 + k * 48} w={[214, 142, 246, 88][k]!} h={9} t={k === 0 ? 'tone' : 'mid'} a="widen" i={1 + k * 2.5} /></g>)}</>
  ),
  // One list, several people
  together: ({ labels }) => (
    <>
      {([['tone', 'on'], ['mid', 'paper'], ['ink', 'paper']] as const).map(([t, on], k) => <G key={t} a="pop" i={k * 2}><Dot x={24 + k * 36} y={20} r={24} t={t} ring /><Dot x={24 + k * 36} y={14} r={7} t={on} /><path className={`wn-f-${on}`} d={`M${11 + k * 36} 33a13 11 0 0 1 26 0 22 22 0 0 1-26 0z`} /></G>)}
      {[0, 1, 2].map((k) => <g key={k}><rect className="wn-s-muted wn-box" x="1" y={63 + k * 46} width="25" height="25" rx="8" /><T s={labels[k]} x={42} y={81 + k * 46} w={[134, 98, 116][k]} max={28} />{k < 2 && <Rule x={42} w={238} y={98 + k * 46} />}</g>)}
      {[0, 1].map((k) => <g key={k}><Box x={0} y={62 + k * 46} w={27} h={27} r={9} t="tone" a="pop" i={9 + k * 6} /><Line a="draw" t="on" i={11 + k * 6} n={5} w={3} d={`M8 ${76 + k * 46}l4 4 8-9`} /></g>)}
    </>
  ),
};

/** An app's own pictures by the name in the file's `scene`, drawn from the parts of WhatsNewKit.tsx on
 *  330 × 216 units; a name of the built-in set replaces that scene. */
export type WhatsNewOwnScenes = Record<string, (p: WhatsNewSceneProps) => ReactNode>;

/** The last turn (`i`) of each general scene: its parts spread over the picture's three moments. */
const LAST: Record<WhatsNewScene, number> = {
  line: 19, bars: 11, waterfall: 13, flow: 16, forecast: 11, parts: 15, list: 9, reorder: 7, steps: 26, search: 14, filter: 12, folder: 18,
  document: 17, unlock: 18, photo: 16, calendar: 13, notice: 5, chat: 18, refresh: 15, colors: 12, profile: 9, columns: 17, route: 20, slider: 5,
  compare: 16, sound: 20, scan: 18, meters: 9, together: 17,
};

export interface WhatsNewSceneViewProps {
  scene: string;
  labels?: string[];
  icon: string;
  /** The moment shown (default the last: the finished picture). */
  p?: Moment;
  /** A general scene moves while this is set, from moment `p` at the time `run` changed; undefined: a still picture. */
  run?: number;
  /** Out of sight: the card is on its way in, or the picture is about to run again. */
  wait?: boolean;
  scenes?: WhatsNewOwnScenes;
}

/** One picture on the stage: the app's own, a general one, or the feature's icon. */
export function WhatsNewSceneView({ scene, labels = [], icon, p = 2, run, wait, scenes }: WhatsNewSceneViewProps) {
  const own = <T,>(from: Record<string, T> | undefined) => (from && Object.hasOwn(from, scene) ? from[scene] : undefined);
  const Own = own(scenes);
  const Drawn = Own ? undefined : own(SCENES as Record<string, (p: DrawnProps) => ReactNode>);
  const play = run === undefined ? undefined : wait ? 'wait' : 'run';
  const plain = <General><Plain icon={icon} /></General>;
  return (
    <div className="wn-scene" data-scene={scene} data-play={play} data-p={p} aria-hidden="true">
      <div className="wn-stage"><div className="wn-pic">
        {Own ? <Safe key={run} instead={plain}><MomentContext value={p}><Picture draw={Own} p={p} labels={labels} icon={icon} /></MomentContext></Safe>
          : Drawn ? <Safe key={run} instead={plain}><Run from={p} last={LAST[scene as WhatsNewScene]}><Picture draw={Drawn} labels={labels} icon={icon} /></Run></Safe>
            : plain}
      </div></div>
    </div>
  );
}
// Drawn as an element of its own, so that a scene that throws is caught inside the picture
const Picture = <P extends object>({ draw, ...props }: P & { draw: (p: P) => ReactNode }) => draw(props as unknown as P);

/** The white card a general scene is drawn on. */
const General = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => <div className="wnk wnk-paper wn-general" style={style}><svg viewBox="0 0 280 200">{children}</svg></div>;
/** Remembers the moment it was started from: the parts of the moments before are in place at once. */
function Run({ from, last, children }: { from: Moment; last: number; children: ReactNode }) {
  const [start] = useState(from);
  return <General style={vars({ '--wn-from': start, '--wn-last': last })}>{children}</General>;
}

/** Without a picture: the feature's icon, large. */
const Plain = ({ icon }: { icon: string }) => <><Box x={88} y={48} w={104} h={104} r={30} t="tone" /><I n={icon} x={116} y={76} s={48} t="on" /></>;

/** A picture that throws takes itself away, never the app around it. */
class Safe extends Component<{ instead: ReactNode; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() { return this.state.failed ? this.props.instead : this.props.children; }
}
