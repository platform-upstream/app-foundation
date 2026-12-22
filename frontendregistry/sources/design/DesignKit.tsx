// The kit page of the design language (app-foundation registry module `design`). Registry-owned:
// do not edit in an application. An app mounts it at /_kit inside its AppShell, with its brand
// file loaded, and sees every building block in its own colours, in light and dark, with the
// contrast checks of its palette. A development page: its words are German and English mixed
// labels for the person checking the look, not product copy.
//
//   function KitPage() {
//     const { titleRef, collapsed } = useLargeTitle();
//     return <AppShell topBar={<TopBar title="Kit" collapsed={collapsed} />}><DesignKit titleRef={titleRef} logo={…} /></AppShell>;
//   }
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref, type RefObject } from 'react';
import { toast } from './toast.js';
import { BOX_GAP, checkPalette, contrastRatio, lightnessGap, resolveColor, type ContrastCheck } from './design-core.js';
import {
  Amount, Badge, Button, Chip, ChipRow, ContextMenu, DayHead, Disclosure, DisclosureGroup, EmptyState, Field, Group, Hero, Icon, IconChip, InfoTip,
  Initials, KeyValue, KiPlace, ListSheet, MonthHead, Progress, Row, Search, SectionHead, Segment, SelectField, SkeletonGroup,
  Slider, Spark, Stamp, StatBand, Status, SuggestCard, Tabs, TextAction, nameColor, useStoredToggle, type ChipColor,
  useChartPalette, SwitchButton, Stage, StageControls, Inspector, ChoiceCards, AddField, Stepper, MediaTile, Shelf, TileGrid,
  Lightbox, ActionTiles, Ticks, Trend, LogoTile, SettingRow, SettingsGroup, LookPicker, NumberField,
} from './Design.js';
import { LargeTitle } from './DesignShell.js';
import { Bars, Legend, LineChart, ProgressRing, ShareBar, type ChartPoint, type SeriesColor } from './DesignChart.js';
import { CommandSheet, useCommandSheet, type CommandGroup } from './DesignCommand.js';
import { DropHint, FileButton, useFileDrop } from './DesignFile.js';
import { ApprovalCard, ChangeList, WorkPlan, sureChanges, type Change, type PlanState, type PlanStep } from './DesignAi.js';

const KINDS = [{ value: 'rechnung', label: 'Rechnung', count: 42 }, { value: 'vertrag', label: 'Vertrag', count: 7 }, { value: 'lohn', label: 'Lohnausweis', count: 12 }];

type Vars = CSSProperties & Record<`--${string}`, string | number>;

const PALETTE_TOKENS = {
  core: '--ds-color-accent',
  indicator: '--ds-color-indicator',
  onCore: '--ds-color-text-on-accent',
  text: '--ds-color-text-accent',
  soft: '--ds-color-accent-soft',
  page: '--ds-color-bg-page',
  surface: '--ds-color-bg-surface',
} as const;

function useContrast(scope: RefObject<HTMLElement | null>, key: unknown, mode: 'light' | 'dark'): ContrastCheck[] {
  const [checks, setChecks] = useState<ContrastCheck[]>([]);
  useEffect(() => {
    const el = scope.current;
    if (!el) return;
    const c = (t: string) => resolveColor(t, el);
    const p = { core: c(PALETTE_TOKENS.core), indicator: c(PALETTE_TOKENS.indicator), onCore: c(PALETTE_TOKENS.onCore), text: c(PALETTE_TOKENS.text), soft: c(PALETTE_TOKENS.soft), page: c(PALETTE_TOKENS.page), surface: c(PALETTE_TOKENS.surface) };
    const extra: ContrastCheck[] = [
      ['muted on surface', '--ds-color-text-muted', '--ds-color-bg-surface', 4.5],
      ['muted on page', '--ds-color-text-muted', '--ds-color-bg-page', 4.5],
      ['negative on surface', '--ds-color-text-negative', '--ds-color-bg-surface', 4.5],
      ['positive on surface', '--ds-color-text-positive', '--ds-color-bg-surface', 4.5],
      // The raised layer (toast, popover, menu) is the lightest ground in dark (F177)
      ['negative on raised', '--ds-color-text-negative', '--ds-color-bg-raised', 4.5],
      ['positive on raised', '--ds-color-text-positive', '--ds-color-bg-raised', 4.5],
      ['warning on surface', '--ds-color-text-warning', '--ds-color-bg-surface', 4.5],
      ['tab ink on glass', '--ds-glass-ink', '--ds-color-bg-surface', 4.5],
    ].map(([pair, fg, bg, min]) => {
      const ratio = Math.round(contrastRatio(c(fg as string), c(bg as string)) * 100) / 100;
      return { pair: pair as string, ratio, min: min as number, ok: ratio >= (min as number) };
    });
    // Box over page: the box lighter by at least 2.5 L* (light) or 5 L* (dark), never the same tone
    const gap = Math.round(lightnessGap(p.surface, p.page) * 10) / 10;
    const box: ContrastCheck = { pair: 'surface over page (ΔL*)', ratio: gap, min: BOX_GAP[mode], ok: gap >= BOX_GAP[mode] };
    setChecks([...checkPalette(p), ...extra, box]);
  }, [scope, key, mode]);
  return checks;
}

function ContrastTable({ checks, label }: { checks: ContrastCheck[]; label: string }) {
  const failed = checks.filter((c) => !c.ok).length;
  return (
    <div className="ds-kv" role="group" aria-label={label}>
      {checks.map((c) => (
        <div key={c.pair} className="ds-kv__row">
          <span className="ds-kv__label">{c.pair}</span>
          <span className="ds-kv__value"><Status tone={c.ok ? 'positive' : 'negative'} icon={c.ok ? 'check' : 'x'}>{c.ratio.toFixed(c.pair.includes('ΔL*') ? 1 : 2)} / {c.min}</Status></span>
        </div>
      ))}
      <div className="ds-kv__row"><span className="ds-kv__label">{label}</span><span className="ds-kv__value">{failed === 0 ? 'AA ok' : `${failed} unter AA`}</span></div>
    </div>
  );
}

function Swatch({ token, label }: { token: string; label: string }) {
  const style: Vars = { background: `var(${token})` };
  return <li className="ds-swatch" title={token}><span className="ds-swatch__chip" style={style} />{label}</li>;
}

const SERIES = ['--ds-color-data-1', '--ds-color-data-2', '--ds-color-data-3', '--ds-color-data-4', '--ds-color-data-5', '--ds-color-data-6', '--ds-color-data-7', '--ds-color-data-8'];

/** The series as a canvas chart gets them (useChartPalette: hex, following mode and brand). */
function ChartSwatches() {
  const palette = useChartPalette();
  if (!palette) return null;
  return (
    <div className="ds-pane">
      <ul className="ds-swatches" aria-label="Datenreihen">
        {palette.series.map((hex, i) => <li key={i} className="ds-swatch" data-hex={hex}><span className="ds-swatch__chip" style={{ background: `var(${SERIES[i]})` } as Vars} />{`${i + 1} ${hex}`}</li>)}
      </ul>
    </div>
  );
}

// ---- Charts with their edge cases (made-up values)
const DAY0 = new Date(2026, 11, 6);
/** One point per `every` days up to 6 December 2026. */
const course = (values: Array<number | null>, every = 1): ChartPoint[] => values.map((value, i) => ({ value, date: new Date(DAY0.getFullYear(), DAY0.getMonth(), DAY0.getDate() - (values.length - 1 - i) * every) }));
const WAVE = Array.from({ length: 53 }, (_, i) => Math.round(18200 + i * 118 + Math.sin(i / 3.1) * 900 + Math.sin(i * 1.7) * 260));
const COURSES = {
  year: course(WAVE, 7),
  before: course(WAVE.map((v, i) => Math.round(v * 0.86 - Math.sin(i / 4) * 700)), 7),
  gaps: course(WAVE.slice(0, 31).map((v, i) => (i >= 9 && i < 14) || i === 22 || i === 24 ? null : v)),
  crossing: course([620, 410, 180, -90, -340, -210, 60, 380, 240, -120, -460, -300, 90, 510], 7),
  negative: course([-14800, -14400, -14000, -13600, -13200, -12800, -12400], 30),
  flat: course(Array.from({ length: 12 }, () => 5000), 30),
  one: course([1215]),
};
const STEPS = [6240, 9120, 4380, 11020, 7650, 8890, 3120, 7410, 0, 10240, 8120, 6980, 9560, 7240].map((value, i) => {
  const date = new Date(2026, 10, 23 + i);
  return { value, label: String(date.getDate()), title: date.toLocaleDateString('de-CH', { weekday: 'long', day: 'numeric', month: 'long' }) };
});
const MONTHS = ['Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'];
const SHARES: Array<{ label: string; value: number; color: SeriesColor }> = [{ label: 'Wohnen', value: 1850, color: 1 }, { label: 'Lebensmittel', value: 912, color: 3 }, { label: 'Vorsorge', value: 588, color: 5 }, { label: 'Mobilität', value: 356, color: 2 }, { label: 'Übriges', value: 410, color: 'neutral' }];
const chf = (v: number) => `CHF ${v < 0 ? '−' : ''}${Math.abs(v).toLocaleString('de-CH').replace(/'/g, '’')}`;

function ChartSamples() {
  const [off, setOff] = useState<string[]>([]);
  const [bar, setBar] = useState(5);
  const parts = [{ label: 'Lohn', value: 6200, color: 1 as const }, { label: 'Nebenverdienst', value: 900, color: 3 as const }];
  return (
    <div className="ds-chart-samples">
      <section className="ds-pane"><SectionHead title="Verlauf mit Vorjahr" /><LineChart label="Vermögen" points={COURSES.year} compare={{ label: 'Vorjahr', points: COURSES.before }} area format={chf} table="visible" /></section>
      <section className="ds-pane"><SectionHead title="Mit Lücken" /><LineChart label="Zählerstand" points={COURSES.gaps} color={6} /></section>
      <section className="ds-pane"><SectionHead title="Um null, als Stufen" /><LineChart label="Saldo" points={COURSES.crossing} step area color={5} format={chf} /></section>
      <section className="ds-pane"><SectionHead title="Nur negative Werte" /><LineChart label="Autokredit" points={COURSES.negative} area color="negative" format={chf} /></section>
      <section className="ds-pane"><SectionHead title="Alle Werte gleich" /><LineChart label="Notgroschen" points={COURSES.flat} area format={chf} /></section>
      <section className="ds-pane"><SectionHead title="Ein einziger Wert" /><LineChart label="Sparkonto" points={COURSES.one} format={chf} /></section>
      <section className="ds-pane"><SectionHead title="Ohne Werte" /><LineChart label="Depot" points={[]} /></section>
      <section className="ds-pane"><SectionHead title="Getarnt" /><LineChart label="Privatkonto" points={COURSES.year} masked area /></section>
      <section className="ds-pane"><SectionHead title="Säulen mit Ziel" /><Bars label="Schritte je Tag" items={STEPS} goal={{ value: 8000, label: 'Ziel 8’000' }} color={2} /></section>
      <section className="ds-pane"><SectionHead title="Säulen wählen, plus und minus" /><Bars label="Übrig je Monat" picked={bar} onPick={setBar} format={chf} items={[740, 1210, -380, 460, -120, 1251].map((value, i) => ({ value, label: MONTHS[i] ?? '' }))} /></section>
      <section className="ds-pane ds-stack"><SectionHead title="Säulen in Teilen" /><Bars label="Einnahmen je Monat" format={chf} items={MONTHS.map((label, i) => ({ label, parts: parts.map((p, j) => ({ ...p, value: off.includes(p.label) ? 0 : p.value + (j ? (i % 3) * 420 : 0) })) }))} /><Legend items={parts.map((p) => ({ label: p.label, color: p.color, mark: 'area' }))} hidden={off} onToggle={(id) => setOff((o) => (o.includes(id) ? o.filter((x) => x !== id) : o.length ? [] : [id]))} /></section>
      <section className="ds-pane ds-stack"><SectionHead title="Anteile" /><ShareBar label="Ausgaben Dezember" parts={SHARES} /><ShareBar label="Noch keine Ausgaben" parts={[]} /></section>
      <section className="ds-pane"><SectionHead title="Fortschrittsring" />
        <div className="ds-chart-rings">
          <ProgressRing size="lg" label="Schritte heute" value={6240} max={8000} valueText="6’240 von 8’000">6’240<small>von 8’000</small></ProgressRing>
          <ProgressRing label="Budget" value={0.94} tone="warning">94 %</ProgressRing>
          <ProgressRing size="sm" label="Aufgaben" value={3} max={8} valueText="3 von 8">3/8</ProgressRing>
          <ProgressRing size="sm" label="Neues Ziel" value={0}>0 %</ProgressRing>
          <ProgressRing size="sm" label="Wasser" value={9} max={8} tone="positive"><Icon name="check" /></ProgressRing>
        </div>
      </section>
      <section className="ds-pane ds-stack"><SectionHead title="Spark mit Lücke und Farbe" /><Spark values={[3, 5, 4, null, null, 7, 9, 8, 10, 12]} area color={3} label="Verlauf mit Lücke" /><Spark values={[9, 8, 8.5, 7, null, 6, 4.5, 5, 4]} color="negative" label="Verlauf, sinkend" /></section>
    </div>
  );
}

const H = ({ children }: { children: ReactNode }) => <h3 className="ds-kit__h">{children}</h3>;

/** A sample of everything; dark and light side by side; the font override proven on a sample brand. */
function Sample({ busy }: { busy: boolean }) {
  const [seg, setSeg] = useState('month');
  return (
    <>
      <SectionHead title="Heute" count="3" total={<Amount value={-128.4} unit="CHF" />} action={<TextAction>Alle</TextAction>} />
      <Group>
        <Row lead={<IconChip icon="basket" color={2} />} title="Wocheneinkauf" subtitle={['Lebensmittel', 'Karte']} value={<Amount value={-86.15} />} meta="09:41" href="#" />
        <Row lead={<IconChip icon="wallet" color="accent" />} title="Lohn" subtitle="Eingang" value={<Amount value={6200} tone="auto" />} meta="gestern" href="#" unread />
        <Row lead={<IconChip icon="calendar" outline />} title="Miete" subtitle="geplant" value={<Amount value={-1850} tone="neutral" />} meta="1. Jan." />
      </Group>
      <div className="ds-stack" style={{ marginTop: 'var(--ds-space-16)' } as Vars}>
        <Segment label="Zeitraum" value={seg} onChange={setSeg} options={[{ value: 'week', label: 'Woche' }, { value: 'month', label: 'Monat' }, { value: 'year', label: 'Jahr' }]} />
        <div className="ds-actions--row">
          <Button variant="primary" size="compact" icon="plus">Neu</Button>
          <Button variant="tinted" size="compact">Annehmen</Button>
          <Button variant="secondary" size="compact">Später</Button>
        </div>
        <KiPlace busy={busy} busyText="Liest 3 Dokumente …">Zusammenfassung bereit</KiPlace>
      </div>
    </>
  );
}

// App icons as pictures (data URIs: the canvas may read them): a light one, a dark one, a coloured
// one, and a site's small icon on white
const svgIcon = (bg: string, fg: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 60 60"><rect width="60" height="60" fill="${bg}"/><circle cx="30" cy="30" r="14" fill="${fg}"/></svg>`)}`;
const APP_ICONS = [
  { name: 'Hell', src: svgIcon('white', 'crimson'), fill: true },
  { name: 'Dunkel', src: svgIcon('midnightblue', 'orange'), fill: true },
  { name: 'Farbig', src: svgIcon('teal', 'white'), fill: true },
  { name: 'Website', src: svgIcon('white', 'royalblue'), fill: false },
];

const TICKS = [3, 5, 0, 4, 6, 2, 7];

const KIT_COMMANDS: readonly CommandGroup[] = [
  { title: 'Seiten', items: [
    { id: 'page:start', label: 'Start', icon: 'house', aliases: ['Übersicht', 'home'], keys: 'g s', onSelect: () => toast('Start') },
    { id: 'page:contracts', label: 'Verträge', detail: 'Wohnen, Strom, Mobilfunk', icon: 'fileCheck', color: 5, aliases: ['Abos'], onSelect: () => toast('Verträge') },
    { id: 'page:docs', label: 'Doku', detail: 'Designsystem', icon: 'book', href: 'https://example.org/', external: true },
  ] },
  { title: 'Aktionen', items: [
    { id: 'action:new', label: 'Neuer Beleg', icon: 'plus', color: 'accent', keys: 'n', onSelect: () => toast('Neuer Beleg') },
  ] },
];
/** An answer after 600 ms, as a server gives it. */
const kitSearch = (q: string): Promise<CommandGroup[]> => new Promise((resolve) => setTimeout(() => resolve([{ title: 'Belege', items: [
  { id: `doc:${q}`, label: `Rechnung ${q}`, detail: 'Example Energie AG', icon: 'receipt', color: 3, end: <Amount value={-142.3} unit="CHF" />, onSelect: () => toast(`Rechnung ${q}`) },
] }]), 600));

/** Drawn backgrounds for the stage demo: light, dark and colourful, so the floating controls
 *  prove their contrast on each (the words stay ≥ 4.5:1 on their own opaque track). */
function StageArt({ kind }: { kind: 'light' | 'dark' | 'bunt' }) {
  return (
    <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {kind === 'light' && (
        <>
          <rect width="400" height="240" style={{ fill: 'var(--ds-gray-50)' }} />
          <ellipse cx="90" cy="70" rx="80" ry="28" style={{ fill: 'var(--ds-gray-0)' }} />
          <ellipse cx="300" cy="50" rx="70" ry="22" style={{ fill: 'var(--ds-gray-0)' }} />
          <rect y="170" width="400" height="70" style={{ fill: 'var(--ds-gray-200)' }} />
        </>
      )}
      {kind === 'dark' && (
        <>
          <rect width="400" height="240" style={{ fill: 'var(--ds-gray-900)' }} />
          <circle cx="60" cy="40" r="2" style={{ fill: 'var(--ds-gray-450)' }} /><circle cx="210" cy="30" r="2" style={{ fill: 'var(--ds-gray-450)' }} /><circle cx="340" cy="70" r="2" style={{ fill: 'var(--ds-gray-450)' }} />
          <rect y="180" width="400" height="60" style={{ fill: 'var(--ds-gray-850)' }} />
        </>
      )}
      {kind === 'bunt' && SERIES.slice(0, 6).map((t) => `var(${t})`).map((c, i) => (
        <rect key={c} x={i * 70 - 40} y="-40" width="70" height="340" style={{ fill: c }} transform="rotate(18 200 120)" />
      ))}
    </svg>
  );
}

function StageDemo({ kind, label }: { kind: 'light' | 'dark' | 'bunt'; label: string }) {
  const [floor, setFloor] = useState('eg');
  const [light, setLight] = useState(kind !== 'dark');
  const [open, setOpen] = useState(false);
  return (
    <Stage label={label} className="ds-kit-stage">
      <StageArt kind={kind} />
      <StageControls place="top">
        <Segment floating label={`Ansicht ${label}`} value={floor} onChange={setFloor} options={[{ value: 'eg', label: 'EG' }, { value: 'ug', label: 'UG' }, { value: '3d', label: '3D', icon: 'grid' }]} />
      </StageControls>
      <StageControls place="bottom">
        <SwitchButton floating checked={light} onChange={setLight} icon="sun">Licht</SwitchButton>
        <button type="button" className="ds-float ds-btn ds-btn--compact" onClick={() => setOpen(true)}>Details</button>
      </StageControls>
      <Inspector open={open} onClose={() => setOpen(false)} title="Küche" subtitle="Aktor 1.1.4" closeLabel="Schliessen">
        <KeyValue dense items={[{ label: 'Stromkreis', value: 'F12' }, { label: 'Kabel', value: 'NYM 3×1.5' }]} />
      </Inspector>
    </Stage>
  );
}

function LookSamples() {
  const [shape, setShape] = useState('medium');
  const [elevation, setElevation] = useState('flat');
  return (
    <>
      <H>Rundung und Schatten</H>
      <SettingsGroup title="Darstellung (Vorschau)">
        <LookPicker label="Rundung" kind="shape" value={shape} onChange={setShape}
          options={[{ value: 'sharp', label: 'Eckig' }, { value: 'medium', label: 'Knapp' }, { value: 'soft', label: 'Weich' }, { value: 'round', label: 'Rund' }, { value: 'rounder', label: 'Sehr rund' }]} />
        <LookPicker label="Schatten" kind="elevation" value={elevation} onChange={setElevation}
          options={[{ value: 'flat', label: 'Aus' }, { value: 'raised', label: 'Leise' }, { value: 'medium', label: 'Mittel' }, { value: 'deep', label: 'Tief' }, { value: 'floating', label: 'Schwe\u00adbend' }]} />
      </SettingsGroup>
    </>
  );
}

function LogoSamples() {
  return (
    <>
      <SectionHead title="App-Icons" hint="Vom eigenen Server geholt; beim Laden in Endgrösse, ohne Bild die eigene Glyphe" />
      <Group label="App-Icons">
        <Row lead={<LogoTile src={APP_ICONS[0]?.src ?? ''} fill size="md" fallback={{ icon: 'file', color: 3 }} />} title="Mit Icon" subtitle="/api/v1/apps/paper/icon" />
        <Row lead={<LogoTile src="" fill size="md" fallback={{ icon: 'chart', color: 1 }} />} title="Ohne Icon" subtitle="204 (kein Icon): die Glyphe der Liste" />
        <Row lead={<LogoTile src="" fill size="md" fallback={{ text: 'Fi', color: 5 }} />} title="Ohne Icon und Glyphe" subtitle="Die Anfangsbuchstaben" />
      </Group>
      <SectionHead title="Logo-Kacheln" hint="Wie im App Store: Icon bis zum Rand, Rand nur bei hellen" />
      <Group label="Logos">
        {APP_ICONS.map((l) => <Row key={l.name} lead={<LogoTile src={l.src} fill={l.fill} size="md" />} title={l.name} subtitle={l.fill ? 'App-Icon' : 'Website-Icon auf Weiss'} />)}
      </Group>
    </>
  );
}

function TrendSamples() {
  return (
    <>
      <H>Trend</H>
      <div data-kit="trend">
        <Group label="Veränderungen">
          <Row title="Depot" value={<Trend value={5.95} label="Rendite" context="seit Januar" />} />
          <Row title="Nebenkosten" value={<Trend value={12.4} good="down" label="Kosten" text="1’234 CHF" context="ggü. 2025" />} />
          <Row title="Hypothek" value={<Trend value={-3.1} good="down" label="Schulden" />} />
        </Group>
      </div>
    </>
  );
}

function HintSwitch() {
  const [sound, setSound] = useState(true);
  return (
    <>
      <H>Schalter mit langem Hinweis</H>
      <div data-kit="hint-switch">
        <SettingsGroup title="Einstellungen">
          <SettingRow kind="switch" label="Töne" hint="Plopp bei jedem Schritt, Fanfare am Schluss, wenn alle Sticker eines Albums gefunden sind" checked={sound} onChange={setSound} />
        </SettingsGroup>
      </div>
    </>
  );
}

function NarrowStats() {
  const [busy, setBusy] = useState(true);
  return (
    <>
      <H>Kennzahlen in schmaler Spalte</H>
      <div data-kit="narrow-stats">
        <div className="ds-kit-narrow">
          <StatBand loading={busy} items={[
            { label: 'Vermögen', value: '1’284’930 CHF', context: 'alle Konten und Depots' },
            { label: 'Monat', value: '−4’812 CHF', tone: 'negative', context: 'bis heute' },
            { label: 'Sparquote', value: '23 %', context: 'Mittel 12 Monate' },
            { label: 'Läufe', value: '42', context: 'heute', aside: <Ticks values={TICKS} /> },
          ]} />
        </div>
        <div className="ds-actions--row">
          <Button variant="secondary" size="compact" onClick={() => setBusy((b) => !b)}>{busy ? 'Daten zeigen' : 'Laden zeigen'}</Button>
        </div>
      </div>
    </>
  );
}

function StagePanel() {
  const [picked, setPicked] = useState(false);
  return (
    <>
      <H>Panel mit Stufen</H>
      <div className="ds-kit-stages">
        <Stage label="Plan mit Panel" className="ds-kit-stage">
          <StageArt kind="light" />
          <StageControls place="top">
            <button type="button" className="ds-float ds-btn ds-btn--compact" onClick={() => setPicked(true)}>Steckdose wählen</button>
          </StageControls>
          <Inspector open={picked} onClose={() => setPicked(false)} title="Steckdose Küche" subtitle="Aktor 1.1.4" closeLabel="Schliessen"
            stops={{ grow: 'Panel vergrössern', shrink: 'Panel verkleinern' }}
            rest={{ label: 'Übersicht', children: <StatBand inline items={[{ label: 'Stromkreise', value: '24' }, { label: 'Aktoren', value: '61' }, { label: 'offen', value: '3', tone: 'warning' }]} /> }}>
            <KeyValue dense items={[{ label: 'Stromkreis', value: 'F12' }, { label: 'Kabel', value: 'NYM 3×1.5' }, { label: 'Leitung', value: 'Küche Ost' }, { label: 'Gerät', value: 'Kühlschrank' }]} />
          </Inspector>
        </Stage>
      </div>
    </>
  );
}

/** F178: a figure with a chart beside it keeps its delta and context under the chart over the
 *  figure's full width (a long context of an overview: two lines, not cut). F179: a chip's letter
 *  is generated content, so a link or button named by aria-label shows no other text. */
function StatsBesideCharts() {
  return (
    <>
      <H>Kontext unter dem Diagramm</H>
      <div data-kit="f178">
        <StatBand items={[
          { label: 'Jobs', value: '12', context: 'laufen · 0 fehlgeschlagen', aside: <Ticks values={TICKS} /> },
          { label: 'Vorfälle', value: '0', context: 'offen · 0 in 7 Tagen', aside: <Ticks values={[0, 1, 0, 0, 2, 0, 0]} /> },
          { label: 'Speicher', value: '71 %', delta: '+3 % seit gestern', deltaTone: 'negative', context: 'Mittel der letzten Stunde', aside: <Spark values={[52, 60, 58, 66, 71]} />, action: <Button variant="secondary" size="small" onClick={() => toast('Geleert')}>Leeren</Button> },
        ]} />
      </div>
    </>
  );
}

function NamedChips() {
  return (
    <>
      <H>Buchstabe im Chip</H>
      <div className="ds-actions--row" data-kit="f179">
        <a className="ds-btn ds-btn--secondary" href="#color" aria-label="Color öffnen"><LogoTile src="" fill size="sm" fallback={{ text: 'C', color: 2 }} />Color</a>
        <button type="button" className="ds-btn ds-btn--secondary" aria-label="Console öffnen" onClick={() => toast('Console')}><IconChip text="Co" size="sm" color={4} />Console</button>
      </div>
    </>
  );
}

/** The command palette over the app's groups and a late answer. */
function PaletteSample() {
  const palette = useCommandSheet({ shortcut: false });
  return (
    <>
      <H>Befehlspalette</H>
      <div className="ds-actions--row">
        <Button icon="search" onClick={() => palette.show()}>Palette öffnen</Button>
        <Button variant="quiet" onClick={() => palette.show('vertraege')}>Mit Wort öffnen</Button>
      </div>
      <CommandSheet {...palette.sheet} groups={KIT_COMMANDS} search={kitSearch} />
    </>
  );
}

/** Files by button and by dropping. */
function FileSample() {
  const [names, setNames] = useState<string[]>([]);
  const add = (files: File[]) => setNames((all) => [...files.map((f) => f.name), ...all].slice(0, 3));
  const rules = { accept: '.pdf,image/*', multiple: true } as const;
  const { over } = useFileDrop(add, rules);
  return (
    <>
      <H>Dateien</H>
      <div className="ds-actions--row">
        <FileButton {...rules} onFiles={add}>Beleg hinzufügen</FileButton>
        <FileButton {...rules} onFiles={add} busy>Liest …</FileButton>
      </div>
      {names.length > 0 && <Group label="Gewählte Dateien">{names.map((n, i) => <Row key={`${n}-${i}`} title={n} lead={<IconChip icon="file" color="neutral" />} />)}</Group>}
      <DropHint show={over} title="Belege hier ablegen" text="PDF und Bilder" />
    </>
  );
}

const KIT_CHANGES: readonly Change[] = [
  { id: 'a', title: 'Acme Markt', value: <Amount value={-84.6} />, from: 'Sonstiges', to: 'Lebensmittel', reason: '14 frühere Buchungen gleich' },
  { id: 'b', title: 'Hofladen Beispiel', value: <Amount value={-31.2} />, from: 'Sonstiges', to: 'Lebensmittel', reason: '3 frühere Buchungen gleich' },
  { id: 'c', title: 'Kartenzahlung 4711', value: <Amount value={-49} />, from: 'Sonstiges', to: 'Freizeit', reason: 'Nur der Betrag passt zu einem Abo', unsure: true },
];

/** A plan step by step, an approval and changes to check; each click shows the next state. */
function AiWorkSamples() {
  const [state, setState] = useState<PlanState>('running');
  const [sent, setSent] = useState(false);
  const [picked, setPicked] = useState(() => sureChanges(KIT_CHANGES));
  const done = state === 'done';
  const steps: PlanStep[] = [
    { id: '1', title: 'Unterkünfte vergleichen', state: 'done', result: '3 Angebote' },
    { id: '2', title: 'Packliste anpassen', state: done ? 'done' : state === 'failed' ? 'failed' : 'running', result: done ? '24 Dinge' : undefined, problem: state === 'failed' ? 'Die Liste ist gerade gesperrt.' : undefined },
    { id: '3', title: 'Aufgaben anlegen', state: done ? 'done' : 'open', result: done ? '4 Aufgaben' : undefined },
  ];
  return (
    <>
      <H>KI-Plan, Freigabe, Änderungen</H>
      <div className="ds-stack">
        <WorkPlan level={3} title="Ferienwoche vorbereiten" note="Gebucht wird nichts." steps={steps} state={state} foot={done ? 'Alles erledigt' : 'Schritt 2 von 3'}
          actions={done ? <Button onClick={() => setState('running')}>Von vorn</Button> : <><Button variant="text" onClick={() => setState('failed')}>Fehler zeigen</Button><Button variant="primary" onClick={() => setState('done')}>Fertig zeigen</Button></>} />
        <ApprovalCard level={3} why="Die letzte Wartung ist 13 Monate her." title="Wartungstermin bestätigen?" facts={[{ label: 'Termin', value: 'Di, 12. Januar, 08:30' }, { label: 'Geht an', value: 'service@example.org' }]}
          effect="Es geht eine E-Mail hinaus. Das lässt sich nicht zurückholen." state={sent ? 'done' : 'waiting'} outcome={{ text: sent ? 'Gesendet um 14:32.' : 'Gilt bis heute, 18:00.' }}
          actions={sent ? undefined : <><Button>Ablehnen</Button><Button variant="primary" onClick={() => setSent(true)}>E-Mail senden</Button></>} />
      </div>
      <ChangeList changes={KIT_CHANGES} selected={picked} onChange={setPicked} />
    </>
  );
}

function BookingRows() {
  return (
    <>
      <SectionHead title="Buchungen" hint="Händler, Kategorie darunter, Betrag; ab 744 der Zweck als Spalte" />
      <Group label="Buchungen">
        <Row unread lead={<IconChip icon="cart" color={2} />} title="Migros Zürich Bahnhofstrasse" subtitle="Lebensmittel" metaLine middle="Wocheneinkauf, Karte 1234, 4. Dezember" value={<Amount value={-84.6} />} onClick={() => toast('Buchung')} />
        <Row lead={<IconChip icon="landmark" color={5} />} title="Arbeitgeber AG" subtitle="Lohn" metaLine middle="Lohn Dezember" value={<Amount value={6250} tone="positive" signed />} onClick={() => toast('Buchung')} />
      </Group>
    </>
  );
}

function TaskRows() {
  const [tasks, setTasks] = useState({ wash: false, history: true });
  return (
    <>
      <SectionHead title="Aufgaben" hint="Farbe der Person, pausiert, erledigt im Verlauf" />
      <Group label="Aufgaben">
        {/* Ring and swipe together (v1.27, F159): the ring slides with the row; the li carries the entry's id. The
            start action swaps (done, open) as finance's read and unread (F167) */}
        <Row title="Wäsche aufhängen" subtitle="Kim" checkButton={{ done: tasks.wash, onToggle: (d) => setTasks((t) => ({ ...t, wash: d })), label: 'Wäsche aufhängen erledigt', color: 'var(--ds-color-data-3)' }} onClick={() => toast('Aufgabe')}
          liProps={{ className: 'kit-task', 'data-task': 'wash' }}
          swipe={{ start: [tasks.wash ? { label: 'Offen', icon: 'refresh', tone: 'neutral', onAction: () => setTasks((t) => ({ ...t, wash: false })) } : { label: 'Erledigt', icon: 'check', tone: 'positive', onAction: () => setTasks((t) => ({ ...t, wash: true })) }], end: [{ label: 'Morgen', icon: 'calendar', tone: 'neutral', onAction: () => toast('Auf morgen verschoben') }] }} />
        <Row title="Pflanzen giessen" subtitle="Pausiert bis 3. Januar" checkButton={{ done: false, paused: true, label: 'Pflanzen giessen, pausiert' }} onClick={() => toast('Aufgabe')} />
        <Row title="Altpapier" subtitle="Heute erledigt, 8:12" checkButton={{ done: tasks.history, onToggle: (d) => setTasks((t) => ({ ...t, history: d })), label: 'Altpapier zurücknehmen', color: 'var(--ds-color-data-5)' }} />
        <Row title="Kehricht" subtitle="Erledigt, gestern" checkButton={{ done: true, label: 'Kehricht erledigt' }} />
      </Group>
    </>
  );
}

function LockedChoice() {
  const [method, setMethod] = useState<string | null>('foto');
  return (
    <>
      <SectionHead title="Motiv finden" hint="Eine Methode ist gerade nicht verfügbar" />
      <Group choice={{ value: method, onChange: setMethod, label: 'Methode' }}>
        <Row option="foto" title="Foto" subtitle="Ausschnitt aus dem Bild" />
        <Row option="comic" title="Comic" subtitle="Nur für runde Formen" disabled />
        <Row option="frei" title="Freisteller" subtitle="Hintergrund weg" />
      </Group>
    </>
  );
}

function ChoiceTiles() {
  const [effort, setEffort] = useState<string | null>('kurz');
  const [prio, setPrio] = useState<string | null>(null);
  return (
    <>
      <H>Kacheln zur Wahl</H>
      <div className="ds-stack">
        <ChoiceCards compact allowEmpty label="Aufwand" value={effort} onChange={setEffort} columns={4} options={[{ value: 'kurz', icon: 'timer', label: 'Kurz', hint: 'nebenbei' }, { value: 'mittel', icon: 'clock', label: 'Mittel', hint: 'ein Block' }, { value: 'lang', icon: 'calendar', label: 'Lang', hint: 'halber Tag' }, { value: 'gross', icon: 'briefcase', label: 'Gross', hint: 'mehrere Tage' }]} />
        <ChoiceCards compact allowEmpty label="Wie wichtig" value={prio} onChange={setPrio} columns={3} options={[{ value: 'tief', icon: 'leaf', label: 'Tief' }, { value: 'normal', icon: 'bell', label: 'Normal' }, { value: 'hoch', icon: 'flame', label: 'Hoch' }]} />
      </div>
    </>
  );
}

function AddSamples() {
  const [draft, setDraft] = useState('');
  const [items, setItems] = useState<string[]>(['Milch']);
  // An add that fails for the word "Fehler": the text comes back into the field
  const add = async (text: string) => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    if (/fehler/i.test(text)) { toast('Nicht gespeichert', { tone: 'error' }); throw new Error('failed'); }
    setItems((xs) => [...xs, text]);
    toast(`Eingetragen: ${text}`, { action: { label: 'Anzeigen', run: () => toast(`Angezeigt: ${text}`) } });
  };
  return (
    <>
      <H>Eintragen mit Antwort vom Server</H>
      <div className="ds-stack">
        <AddField label="Einkauf" placeholder="Was fehlt? („Fehler“ scheitert)" addLabel="Hinzufügen" value={draft} onChange={setDraft} optimistic onAdd={add} />
        <p className="ds-kit-note">{items.join(' · ')}</p>
      </div>
    </>
  );
}

function StatsWithIcons() {
  const [loading, setLoading] = useState(false);
  return (
    <>
      <H>Kennzahlen mit Icon, Verlauf und Aktion</H>
      <div className="ds-stack">
        <StatBand loading={loading} items={[
          { label: 'Läufe', icon: 'refresh', value: '42', context: 'heute', aside: <Ticks values={TICKS} />, href: '#' },
          { label: 'Fehler', icon: 'alert', value: '2', tone: 'negative', context: 'seit 8 Uhr', action: <Button variant="secondary" size="small" onClick={() => toast('Übersprungen')}>Überspringen</Button> },
          { label: 'Auslastung', icon: 'cpu', value: '63 %', context: 'Mittel der letzten Stunde', wide: true, aside: <Spark values={[40, 52, 48, 70, 63]} /> },
        ]} />
        <div className="ds-actions--row">
          <Button variant="secondary" size="compact" onClick={() => setLoading((l) => !l)}>{loading ? 'Daten zeigen' : 'Laden zeigen'}</Button>
        </div>
      </div>
    </>
  );
}

function WindowPanel() {
  const [panel, setPanel] = useState(false);
  return (
    <>
      <H>Panel am Fensterrand</H>
      <div className="ds-actions--row">
        <Button variant="secondary" size="compact" onClick={() => setPanel(true)}>Panel am Fensterrand</Button>
      </div>
      <Inspector window open={panel} onClose={() => setPanel(false)} lead={<IconChip icon="zap" color={4} />} title="Steckdose Küche" subtitle="Aktor 1.1.4 · Kanal A3" closeLabel="Schliessen">
        <KeyValue dense items={[{ label: 'Stromkreis', value: 'F12' }, { label: 'Kabel', value: 'NYM 3×1.5' }]} />
      </Inspector>
    </>
  );
}

function StageSamples() {
  return (
    <>
      <H>Schwebende Bedienung auf Bild und Canvas</H>
      <div className="ds-kit-stages">
        <StageDemo kind="light" label="Bühne hell" />
        <StageDemo kind="dark" label="Bühne dunkel" />
        <StageDemo kind="bunt" label="Bühne bunt" />
      </div>
    </>
  );
}

function ChoiceRows() {
  const [view, setView] = useState<string | null>('liste');
  const [picks, setPicks] = useState<string[]>(['milch']);
  const [done, setDone] = useState(false);
  const [notify, setNotify] = useState(true);
  const toggle = (v: string) => setPicks((ps) => (ps.includes(v) ? ps.filter((x) => x !== v) : [...ps, v]));
  return (
    <>
      <SectionHead title="Ansicht" icon="sliders" status={<Status tone="positive">live</Status>} hint="Eine Wahl in der Gruppe, Pfeiltasten wechseln" />
      <Group choice={{ value: view, onChange: setView, label: 'Ansicht' }}>
        <Row option="liste" title="Liste" subtitle="Zeilen untereinander" />
        <Row option="kacheln" title="Kacheln" subtitle="Bilder im Raster" />
      </Group>
      <SectionHead title="Einkauf" count={String(picks.length)} hint="Mehrfachwahl: der Haken am Ende" />
      <Group>
        {([['milch', 'Milch'], ['eier', 'Eier'], ['brot', 'Brot']] as const).map(([v, l]) => (
          <Row key={v} lead={<IconChip icon="basket" color={3} />} title={l} select={{ selected: picks.includes(v), onChange: () => toggle(v) }} />
        ))}
      </Group>
      <Group>
        <Row title="Steuererklärung" subtitle="bis 31. März" checkButton={{ done, onToggle: setDone, label: 'Steuererklärung erledigt', ring: 'warning' }} tags={<><Stamp>Familie</Stamp><Stamp tone="warning">Frist</Stamp></>} middle="31. März" value="hoch" href="#" />
        <Row title="Mitteilungen" subtitle="SwitchButton als Knopf" end={<SwitchButton checked={notify} onChange={setNotify} size="compact">Ein</SwitchButton>} />
      </Group>

    </>
  );
}

function SmallInputs() {
  const [mins, setMins] = useState<'2' | '10' | '60' | null>('10');
  const [count, setCount] = useState(4);
  const [items, setItems] = useState<string[]>(['Brot']);
  return (
    <>
      <H>Kleine Eingaben</H>
      <div className="ds-stack">
        <ChoiceCards compact allowEmpty label="Erinnern" value={mins} onChange={setMins} columns={4} options={[{ value: '2', icon: 'timer', label: '2 Min' }, { value: '10', icon: 'timer', label: '10 Min' }, { value: '60', icon: 'clock', label: '1 Std' }]} />
        <Stepper label="Portionen" value={count} min={1} max={12} onChange={setCount} less="Eine Portion weniger" more="Eine Portion mehr" text={(v) => `${v} Portionen`} />
        <AddField label="Neuer Eintrag" placeholder="Was fehlt?" addLabel="Hinzufügen" onAdd={(t) => setItems((xs) => [...xs, t])} />
        <p className="ds-kit-note">{items.join(' · ')}</p>
      </div>
    </>
  );
}

function PlainValues() {
  return (
    <>
      <H>Kennzahlen und Werte in einer Zeile</H>
      <div className="ds-stack">
        <StatBand inline items={[{ label: 'offen', value: '4', href: '#' }, { label: 'heute', value: '2', context: 'seit 8 Uhr' }, { label: 'überfällig', value: '1', tone: 'negative' }]} />
        <KeyValue dense items={[{ label: 'Gerät', value: 'Küche' }, { label: 'Kanal', value: 'A3' }, { label: 'Sicherung', value: 'F12' }]} />
      </div>
    </>
  );
}

function MenuSamples() {
  const [sheet, setSheet] = useState(false);
  const [sheetValue, setSheetValue] = useState('a');
  const [sort, setSort] = useState('neu');
  return (
    <>
      <H>Liste, Menü, Toast</H>
      <div className="ds-actions--row">
        <Button variant="secondary" size="compact" onClick={() => setSheet(true)}>Liste mit Unterzeile</Button>
        <ContextMenu label="Sortieren" sections={[{ title: 'Sortieren nach', items: [{ label: 'Neueste', checked: sort === 'neu', onSelect: () => setSort('neu') }, { label: 'Name', checked: sort === 'name', onSelect: () => setSort('name') }] }, { items: [{ label: 'Löschen', icon: 'trash', tone: 'negative', onSelect: () => toast('Gelöscht') }] }]} />
        <Button variant="secondary" size="compact" onClick={() => toast('Gespeichert', { detail: '3 Einträge, eben jetzt' })}>Toast mit Detail</Button>
      </div>
      <ListSheet open={sheet} onClose={() => setSheet(false)} title="Konto" closeLabel="Schliessen" value={sheetValue} onChange={(v) => { setSheetValue(v as string); setSheet(false); }} options={[{ value: 'a', label: 'Privat', hint: 'Lohnkonto, Karte' }, { value: 'b', label: 'Gemeinsam', hint: 'Haushalt, 2 Personen' }]} />
    </>
  );
}

function MediaSamples() {
  const [shown, setShown] = useState(false);
  return (
    <>
      <H>Regale, Personen, Vorlagen</H>
      <Shelf label="Zuletzt gehört">
        {['Herbst', 'Nacht', 'Meer', 'Wald', 'Stadt'].map((t, i) => (
          <MediaTile key={t} art={<span className="ds-kit-art" style={{ background: `var(${SERIES[i % 8]})` }} />} title={t} subtitle="Album" badge={i === 0 ? 'neu' : undefined} onClick={() => setShown(true)} />
        ))}
      </Shelf>
      <TileGrid label="Personen">
        {['Anna', 'Ben', 'Cleo'].map((t, i) => <MediaTile key={t} round art={<span className="ds-kit-art" style={{ background: `var(${SERIES[i + 3]})` }} />} title={t} />)}
      </TileGrid>
      <ActionTiles label="Übliche Mahlzeiten" onSelect={(id) => toast(`Eingetragen: ${id}`)} items={[{ id: 'Müesli', title: 'Müesli', numbers: '420 kcal · 14 g', icon: 'wheat' }, { id: 'Salat', title: 'Salat', numbers: '310 kcal · 22 g', icon: 'leaf' }, { id: 'Suppe', title: 'Suppe', numbers: '280 kcal · 9 g', icon: 'soup' }]} />
      <Lightbox open={shown} onClose={() => setShown(false)} src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 3'%3E%3Crect width='4' height='3' fill='steelblue'/%3E%3C/svg%3E" alt="Albumbild gross" caption="Herbst" closeLabel="Schliessen" />
      <Shelf label="Hörspiele">
        {['Weihnachtsgeschichten', 'Schatzinsel', 'Wintermärchen'].map((t, i) => (
          <MediaTile key={t} art={<span className="ds-kit-art" style={{ background: `var(${SERIES[(i + 2) % 8]})` }} />} title={t} subtitle="Hörspiel" onClick={() => toast(t)} />
        ))}
      </Shelf>
    </>
  );
}

/** The chapters of the page, by what a block is for; the jump bar follows this order. */
const CHAPTERS = [
  ['modes', 'Modi'], ['colour', 'Farbe'], ['rows', 'Zeilen'], ['actions', 'Knöpfe'], ['inputs', 'Eingaben'], ['numbers', 'Zahlen'],
  ['charts', 'Diagramme'], ['overlays', 'Sheets'], ['media', 'Bilder'], ['states', 'Leer'],
] as const;

function Chapter({ id, title, children }: { id: (typeof CHAPTERS)[number][0]; title: string; children: ReactNode }) {
  return (
    <section className="ds-kit__chapter" aria-labelledby={`kit-${id}`}>
      <h2 id={`kit-${id}`} tabIndex={-1} className="ds-kit__title">{title}</h2>
      {children}
    </section>
  );
}

/** Links, not a filter: an app's router keeps its address, so the jump scrolls and moves the focus itself. */
function Jumps() {
  const jump = (e: { preventDefault(): void }, id: string) => {
    e.preventDefault();
    const head = document.getElementById(`kit-${id}`);
    head?.scrollIntoView({ block: 'start' });
    head?.focus({ preventScroll: true });
  };
  return (
    <nav className="ds-kit__jumps" aria-label="Kapitel">
      {CHAPTERS.map(([id, label]) => <a key={id} href={`#kit-${id}`} onClick={(e) => jump(e, id)}>{label}</a>)}
    </nav>
  );
}

export interface DesignKitProps {
  /** The app's Logo, shown before the title. */
  logo?: ReactNode;
  title?: ReactNode;
  /** The sample brand that proves the font override (no font is loaded: local fonts only). */
  fontSample?: { display: string; body?: string; numeric?: string };
  /** From useLargeTitle(): the top bar shows the title once the large title scrolls away. */
  titleRef?: Ref<HTMLDivElement>;
  /** The person's appearance as the app keeps it (the profile store: useTheme(), profile.theme).
   *  With onThemeChange the kit shows a mode switch that writes through the app; the kit itself
   *  never sets data-theme or color-scheme (profile-theme.js keeps color-scheme in step). */
  theme?: KitTheme;
  onThemeChange?: (theme: KitTheme) => void;
  /** App content shown right after the mode switch (e.g. the app's look switches). */
  extra?: ReactNode;
}

export type KitTheme = 'light' | 'dark' | 'system';

/** The kit page of an app (`/_kit`): every block, the palette with its contrast and the presets
 *  in the app's own brand, light and dark. */
export function DesignKit({ logo, title = 'Kit', titleRef, theme, onThemeChange, extra, fontSample = { display: "'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif", numeric: "ui-monospace, 'SF Mono', Menlo, monospace" } }: DesignKitProps) {
  const lightRef = useRef<HTMLDivElement>(null);
  const darkRef = useRef<HTMLDivElement>(null);
  const lightChecks = useContrast(lightRef, theme, 'light');
  const darkChecks = useContrast(darkRef, theme, 'dark');
  const [busy, setBusy] = useState(true);
  const [tab, setTab] = useState('alle');
  const [query, setQuery] = useState('');
  const [chips, setChips] = useState<string[]>(['offen']);
  const [sheet, setSheet] = useState(false);
  const [kind, setKind] = useState('rechnung');
  const [amount, setAmount] = useState<number | null>(120);
  const [rate, setRate] = useState(40);
  const [wage, setWage] = useState(1.5);
  const [wageSaves, setWageSaves] = useState(0);
  const [fold, toggleFold] = useStoredToggle('kit-accounts', true);
  const chipColors: ChipColor[] = [1, 2, 3, 4, 5, 6, 7, 8];
  const fontStyle: Vars = { '--ds-font-display': fontSample.display, ...(fontSample.body ? { '--ds-font': fontSample.body, fontFamily: fontSample.body } : {}), ...(fontSample.numeric ? { '--ds-font-numeric': fontSample.numeric } : {}) };
  const toggleChip = (c: string) => setChips((cs) => (cs.includes(c) ? cs.filter((x) => x !== c) : [...cs, c]));

  return (
    <>
      <LargeTitle ref={titleRef} title={title} logo={logo} subtitle="Designsprache: Tokens, Bausteine, Modi und Kontrast dieser App" />
      <div className="ds-content">
        <Jumps />
        {onThemeChange && (
          <>
            <H>Modus</H>
            <Segment label="Modus" value={theme ?? 'system'} onChange={onThemeChange} options={[{ value: 'light', label: 'Hell' }, { value: 'dark', label: 'Dunkel' }, { value: 'system', label: 'System' }]} />
          </>
        )}
        {extra}

        <Chapter id="modes" title="Hell, dunkel, Kontrast">
          <H>Hell und dunkel nebeneinander</H>
          <div className="ds-kit-modes">
            <div ref={lightRef} data-theme="light" className="ds-kit-mode"><Sample busy={busy} /></div>
            <div ref={darkRef} data-theme="dark" className="ds-kit-mode"><Sample busy={busy} /></div>
          </div>

          <H>Kontrast (WCAG AA)</H>
          <div className="ds-stack">
            <ContrastTable checks={lightChecks} label="Hell" />
            <ContrastTable checks={darkChecks} label="Dunkel" />
          </div>

          <LookSamples />
        </Chapter>

        <Chapter id="colour" title="Farbe und Schrift">
          {/* Swatches and chips stand in a box: on a tinted page (Omni's sand) they keep their edges */}
          <H>Marke und Rollen</H>
          <div className="ds-pane">
          <ul className="ds-swatches">
            <Swatch token="--ds-color-accent" label="core" />
            <Swatch token="--ds-color-energy-1" label="partner" />
            <Swatch token="--ds-color-text-accent" label="text" />
            <Swatch token="--ds-color-accent-soft" label="soft" />
            <Swatch token="--ds-color-accent-wash" label="wash" />
            <Swatch token="--ds-color-bg-page" label="page" />
            <Swatch token="--ds-color-bg-surface" label="surface" />
            <Swatch token="--ds-color-bg-fill" label="fill" />
            <Swatch token="--ds-color-line" label="line" />
            <Swatch token="--ds-color-text-muted" label="muted" />
            <Swatch token="--ds-color-negative" label="negative" />
            <Swatch token="--ds-color-positive" label="positive" />
          </ul>
          </div>
          <H>Datenfarben und Icon-Chips</H>
          <div className="ds-pane ds-actions--row">
            {chipColors.map((c) => <IconChip key={c} icon="tag" color={c} label={`data-${c}`} />)}
            <IconChip icon="tag" color="neutral" label="neutral" />
            <IconChip text="AM" color={5} round label="Monogramm" />
            <IconChip icon="calendar" outline label="geplant" />
            <IconChip icon="landmark" size="md" color={1} label="md" />
            <IconChip icon="landmark" size="lg" color="accent" label="lg" />
            <Initials name="Anna Muster" />
            <IconChip icon="tag" color={3} soft label="soft" />
            <Initials name="Anna Muster" color={nameColor('Anna Muster')} />
          </div>

          <H>Diagramm (chartPalette)</H>
          <ChartSwatches />

          <H>Schrift (Beispielmarke mit eigener Display- und Zahlenschrift)</H>
          <div className="ds-pane" style={fontStyle}>
            <h3 className="ds-hero__title">Eigene Schrift ohne Komponentenänderung</h3>
            <StatBand items={[{ label: 'Saldo', value: <Amount value={12480.5} unit="CHF" /> }, { label: 'Offen', value: '4', tone: 'warning' }]} />
          </div>
        </Chapter>

        <Chapter id="rows" title="Köpfe und Zeilen">
          <H>Kopf, Abschnitte, Zeilen</H>
          <section>{/* the month head sticks within its month */}
          <MonthHead title="Dezember" count="24" side={<Amount value={-3120.75} unit="CHF" />} />
          <SectionHead title="Konten" count="3" info={<InfoTip label="Was zählt hier?" title="Konten">Alle Konten mit Saldo heute; Kredite stehen unter Verpflichtungen.</InfoTip>} total={<Amount value={18240.1} />} fold={{ open: fold, onToggle: toggleFold, controls: 'kit-accounts' }} />
          {fold && (
            <div id="kit-accounts">
              <Group lead40>
                <Row lead={<IconChip size="md" logo={<Icon name="landmark" />} label="Bank" />} title="Privatkonto" subtitle={['Bank', 'CH93 …']} value={<Amount value={8240.1} />} href="#" />
                <Row lead={<Initials name="Alex Beispiel" />} title="Alex" subtitle="Gemeinsam" value={<Amount value={10000} />} end={<ContextMenu label="Aktionen für Alex" groups={[[{ label: 'Umbenennen', icon: 'pencil', onSelect: () => toast('Umbenennen') }], [{ label: 'Entfernen', icon: 'trash', tone: 'negative', onSelect: () => toast('Entfernt') }]]} />} />
                <Row title="Wischen (links und rechts)" subtitle="Touch: Zeile ziehen" swipe={{ start: [{ label: 'Erledigt', icon: 'check', tone: 'positive', onAction: () => toast('Erledigt') }], end: [{ label: 'Morgen', icon: 'clock', tone: 'warning', onAction: () => toast('Morgen') }, { label: 'Löschen', icon: 'trash', tone: 'negative', onAction: () => toast('Gelöscht') }] }} />
                <Row title="Rechnung Strom" subtitle="fällig in 3 Tagen" metaLine={<span>Energie AG · 4. Jan.</span>} value={<Amount value={-142.3} />} actions={<><TextAction inline>Bezahlt</TextAction><TextAction inline muted>Später</TextAction></>} />
              </Group>
            </div>
          )}
          <DayHead title="Montag, 1. Dezember" sum={<Amount value={-42} />} />
          </section>

          <BookingRows />
          <TaskRows />
          <ChoiceRows />
          <LockedChoice />
          <H>Aufklappen</H>
          <Disclosure icon="book" title="Grundlagen und Grenzen" summary="Annahmen, Quellen und was die Rechnung nicht kann">
            <p className="ds-prose">Die Rechnung nimmt heutige Werte, ohne Teuerung. Renten aus der ersten Säule kommen aus der Skala des Vorjahres.</p>
            {/* A box inside: its shadow has room in the clip at every elevation step (F172) */}
            <Group label="Quellen">
              <Row title="Skala 44" value="2026" />
              <Row title="Steuertarif" value="2025" />
            </Group>
          </Disclosure>
          <DisclosureGroup label="Fragen">
            <Disclosure icon="help" title="Wie wird gerundet?" summary="Auf ganze Franken" defaultOpen>
              <p className="ds-prose">Beträge auf ganze Franken, Anteile auf eine Stelle.</p>
            </Disclosure>
            <Disclosure icon="shield" title="Was ist versichert?">
              <p className="ds-prose">Tod und Invalidität bis zum ordentlichen Rentenalter.</p>
            </Disclosure>
            <Disclosure title="Ohne Symbol">
              <p className="ds-prose">Ein Kopf ohne Chip beginnt an der Textkante.</p>
            </Disclosure>
          </DisclosureGroup>

          <H>Detailkopf und Werte</H>
          <Hero over={<><IconChip icon="receipt" color={3} size="sm" />Rechnung · Energie AG</>} title="Stromrechnung Dezember" sub="fällig am 4. Januar" tags={<><Stamp tone="warning">offen</Stamp></>} jumps={<><Button variant="secondary" size="small" icon="share">Teilen</Button></>} />
          <KeyValue items={[{ label: 'Betrag', value: <Amount value={142.3} unit="CHF" /> }, { label: 'Fällig', value: '4. Jan. 2027', onClick: () => toast('Fällig ändern'), edit: true }, { label: 'Zahlungszweck', value: 'Kundennummer 18 4402 991, Rechnung 2026-12 für Zähler 7', stack: true }]} />
        </Chapter>

        <Chapter id="actions" title="Knöpfe und Status">
          <H>Knöpfe</H>
          <div className="ds-actions">
            <Button variant="primary" block>Speichern</Button>
            <Button variant="ink" block icon="check">Erledigt</Button>
            <div className="ds-actions--row">
              <Button variant="secondary" size="compact">Abbrechen</Button>
              <Button variant="tinted" size="compact">Als Fokus</Button>
              <Button variant="quiet">Weiter</Button>
              <Button variant="danger-quiet">Löschen</Button>
              <Button variant="primary" size="compact" busy>Lädt</Button>
            </div>
          </div>

          <NamedChips />
          <H>Status, Stempel, Badge</H>
          <div className="ds-actions--row">
            <Status tone="positive" icon="checkCircle">Bezahlt</Status>
            <Status tone="warning">Bald fällig</Status>
            <Status tone="negative">Überfällig</Status>
            <Stamp tone="accent">Jahre › 2026</Stamp>
            <Stamp tone="negative">Gekündigt</Stamp>
            <Badge count={7} label="7 neu" />
            <Badge count={3} label="3" tone="accent" />
          </div>

          <H>KI-Ort und Vorschlag</H>
          <div className="ds-stack">
            <Button variant="secondary" size="small" onClick={() => setBusy((b) => !b)}>{busy ? 'KI fertig' : 'KI arbeitet'}</Button>
            <KiPlace busy={busy} busyText="Paper liest 3 Dokumente …" href="#">3 neue Dokumente abgelegt</KiPlace>
            <KiPlace busy={busy} busyText="Antwort läuft …" pill>Frag nach einem Dokument</KiPlace>
            <SuggestCard kind="Vorschlag" from="Sonstiges" to="Versicherung" source="aus dem Absender" actions={<><Button variant="tinted" size="small">Übernehmen</Button><Button variant="quiet" size="small">Ändern</Button></>} />
          </div>
          <AiWorkSamples />
        </Chapter>

        <Chapter id="inputs" title="Eingaben">
          <H>Filter, Reiter, Suche</H>
          <Search value={query} onChange={setQuery} placeholder="Dokumente durchsuchen" clearLabel="Leeren" cancelLabel="Abbrechen" />
          <ChipRow label="Filter">
            {['offen', 'bezahlt', 'Steuer', 'Versicherung', 'Auto', 'Haus'].map((c) => <Chip key={c} selected={chips.includes(c)} count={c === 'offen' ? 4 : undefined} onClick={() => toggleChip(c)}>{c}</Chip>)}
            <Chip menu onClick={() => setSheet(true)}>Art</Chip>
            <Chip onRemove={() => toast('entfernt')} removeLabel="Suchwort 2024 entfernen">2024</Chip>
          </ChipRow>
          <Tabs label="Sichten" value={tab} onChange={setTab} items={[{ id: 'alle', label: 'Alle', count: 128 }, { id: 'analyse', label: 'Analyse' }, { id: 'investments', label: 'Investments' }, { id: 'plan', label: 'Plan' }, { id: 'steuern', label: 'Steuern' }, { id: 'vorsorge', label: 'Vorsorge' }]} />

          <H>Felder</H>
          <div className="ds-pane">
            {/* Text with the decimal keypad, never type="number": "1234,50", "1.234,50" and "1'234.50" all read 1234.5 */}
            <NumberField label="Betrag" unit="CHF" decimals={2} value={amount} onChange={setAmount} invalidText="Bitte einen Betrag eingeben, z. B. 1’234.50." />
            <Field label="Notiz" help="Erscheint nur bei dir." />
            <Field label="IBAN" error="Die Prüfziffer stimmt nicht." defaultValue="CH00" />
            <SelectField label="Art" value={kind} options={KINDS} onOpen={() => setSheet(true)} />
            <Slider label="Sparquote" min={0} max={100} value={rate} onChange={setRate} valueText={`${rate} %`} />
            {/* A save that answers late (600 ms): the slider keeps the value, nothing jumps back */}
            <Slider
              label="Lohnentwicklung pro Jahr" min={0} max={4} step={0.1} value={wage} format={(v) => `${v.toFixed(1)} %`} scale mark={1}
              stepper={{ less: 'Lohnentwicklung tiefer', more: 'Lohnentwicklung höher' }}
              help={<>Standard 1 %. Gespeichert beim Loslassen: <span data-testid="slider-saves">{wageSaves}</span></>}
              onCommit={(v) => setTimeout(() => { setWage(v); setWageSaves((n) => n + 1); }, 600)}
            />
          </div>

          <ChoiceTiles />
          <AddSamples />
          <SmallInputs />
          <HintSwitch />
        </Chapter>

        <Chapter id="numbers" title="Zahlen">
          <H>Kennzahlen, Verlauf, Fortschritt</H>
          <StatBand items={[{ label: 'Einnahmen', value: <Amount value={7400} /> }, { label: 'Ausgaben', value: <Amount value={-5120} />, tone: 'neutral' }, { label: 'Quote', value: '31 %', delta: '+4 %', deltaTone: 'positive' }]} />
          <div className="ds-pane ds-stack" style={{ marginTop: 'var(--ds-space-12)' } as Vars}>
            <Spark values={[3, 5, 4, 6, 8, 7, 9, 11, 10, 12]} area label="Verlauf" />
            <Progress value={0.62} label="Budget" text={<><span>Budget</span><span>62 %</span></>} />
            <Progress value={3} max={8} thin label="Schritt 3 von 8" text="3 von 8" />
          </div>

          <StatsWithIcons />
          <StatsBesideCharts />
          <NarrowStats />
          <PlainValues />
          <TrendSamples />
        </Chapter>

        <Chapter id="charts" title="Diagramme">
          <H>Diagramme zum Ablesen</H>
          <ChartSamples />
        </Chapter>

        <Chapter id="overlays" title="Sheets, Menüs, Dateien">
          <PaletteSample />
          <MenuSamples />
          <FileSample />
          <WindowPanel />
        </Chapter>

        <Chapter id="media" title="Bilder und Bühne">
          <MediaSamples />
          <LogoSamples />
          <StageSamples />
          <StagePanel />
        </Chapter>

        <Chapter id="states" title="Leer und Laden">
          <EmptyState icon="inbox" title="Alles erledigt" text="Neue Dokumente erscheinen hier." action={<Button variant="secondary" size="compact">Scannen</Button>} />
          <SkeletonGroup rows={3} label="Lädt Buchungen" />
        </Chapter>

        <ListSheet open={sheet} onClose={() => setSheet(false)} title="Art" closeLabel="Schliessen" value={kind} onChange={(v) => setKind(v as string)} options={KINDS} />
      </div>
    </>
  );
}

