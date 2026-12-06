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
  Slider, Spark, Stamp, StatBand, Status, SuggestCard, Tabs, TextAction, useStoredToggle, type ChipColor,
  useChartPalette,
} from './Design.js';
import { LargeTitle } from './DesignShell.js';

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

const H = ({ children }: { children: ReactNode }) => <h2 className="ds-kit__h">{children}</h2>;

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
        {onThemeChange && (
          <>
            <H>Modus</H>
            <Segment label="Modus" value={theme ?? 'system'} onChange={onThemeChange} options={[{ value: 'light', label: 'Hell' }, { value: 'dark', label: 'Dunkel' }, { value: 'system', label: 'System' }]} />
          </>
        )}
        {extra}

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
        </div>

        <H>Diagramm (chartPalette)</H>
        <ChartSwatches />

        <H>Schrift (Beispielmarke mit eigener Display- und Zahlenschrift)</H>
        <div className="ds-pane" style={fontStyle}>
          <h3 className="ds-hero__title">Eigene Schrift ohne Komponentenänderung</h3>
          <StatBand items={[{ label: 'Saldo', value: <Amount value={12480.5} unit="CHF" /> }, { label: 'Offen', value: '4', tone: 'warning' }]} />
        </div>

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

        <H>Kennzahlen, Verlauf, Fortschritt</H>
        <StatBand items={[{ label: 'Einnahmen', value: <Amount value={7400} /> }, { label: 'Ausgaben', value: <Amount value={-5120} />, tone: 'neutral' }, { label: 'Quote', value: '31 %', delta: '+4 %', deltaTone: 'positive' }]} />
        <div className="ds-pane ds-stack" style={{ marginTop: 'var(--ds-space-12)' } as Vars}>
          <Spark values={[3, 5, 4, 6, 8, 7, 9, 11, 10, 12]} area label="Verlauf" />
          <Progress value={0.62} label="Budget" text={<><span>Budget</span><span>62 %</span></>} />
          <Progress value={3} max={8} thin label="Schritt 3 von 8" text="3 von 8" />
        </div>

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
          <Field label="Betrag" unit="CHF" type="number" defaultValue="120.00" />
          <Field label="Notiz" help="Erscheint nur bei dir." />
          <Field label="IBAN" error="Die Prüfziffer stimmt nicht." defaultValue="CH00" />
          <SelectField label="Art" value={kind} onOpen={() => setSheet(true)} />
          <Slider label="Sparquote" min={0} max={100} value={rate} onChange={setRate} valueText={`${rate} %`} />
          {/* A save that answers late (600 ms): the slider keeps the value, nothing jumps back */}
          <Slider
            label="Lohnentwicklung pro Jahr" min={0} max={4} step={0.1} value={wage} format={(v) => `${v.toFixed(1)} %`} scale mark={1}
            stepper={{ less: 'Lohnentwicklung tiefer', more: 'Lohnentwicklung höher' }}
            help={<>Standard 1 %. Gespeichert beim Loslassen: <span data-testid="slider-saves">{wageSaves}</span></>}
            onCommit={(v) => setTimeout(() => { setWage(v); setWageSaves((n) => n + 1); }, 600)}
          />
        </div>

        <H>Aufklappen</H>
        <Disclosure icon="book" title="Grundlagen und Grenzen" summary="Annahmen, Quellen und was die Rechnung nicht kann">
          <p className="ds-prose">Die Rechnung nimmt heutige Werte, ohne Teuerung. Renten aus der ersten Säule kommen aus der Skala des Vorjahres.</p>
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

        <H>Detailkopf und Werte</H>
        <Hero over={<><IconChip icon="receipt" color={3} size="sm" />Rechnung · Energie AG</>} title="Stromrechnung Dezember" sub="fällig am 4. Januar" tags={<><Stamp tone="warning">offen</Stamp></>} jumps={<><Button variant="secondary" size="small" icon="share">Teilen</Button></>} />
        <KeyValue items={[{ label: 'Betrag', value: <Amount value={142.3} unit="CHF" /> }, { label: 'Fällig', value: '4. Jan. 2027', onClick: () => toast('Fällig ändern'), edit: true }, { label: 'Zahlungszweck', value: 'Kundennummer 18 4402 991, Rechnung 2026-12 für Zähler 7', stack: true }]} />

        <H>Leer und Laden</H>
        <EmptyState icon="inbox" title="Alles erledigt" text="Neue Dokumente erscheinen hier." action={<Button variant="secondary" size="compact">Scannen</Button>} />
        <SkeletonGroup rows={3} label="Lädt Buchungen" />

        <ListSheet open={sheet} onClose={() => setSheet(false)} title="Art" closeLabel="Schliessen" value={kind} onChange={(v) => setKind(v as string)} options={[{ value: 'rechnung', label: 'Rechnung', count: 42 }, { value: 'vertrag', label: 'Vertrag', count: 7 }, { value: 'lohn', label: 'Lohnausweis', count: 12 }]} />
      </div>
    </>
  );
}

