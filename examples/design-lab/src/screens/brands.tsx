// The brands' own screens (start, list, detail) with made-up data: each looks like its app, all
// use only module building blocks. Names, banks and amounts are invented.
import { useState, type RefObject } from 'react';
import { toast } from '../foundation/toast.js';
import {
  Group, Row, SectionHead, StatBand, KiPlace, IconChip, Amount, Spark, Button, TextAction, Initials, ChipRow, Chip, Tabs,
  SuggestCard, MonthHead, DayHead, Status, Segment, Search, Hero, KeyValue, Progress, Field, Stamp, ContextMenu, EmptyState,
  useStoredToggle, Icon, registerIcons, CalendarLead, PageLead, Figure, ViewSwitch, Table, SplitView, PageLayout, useBreakpoint,
} from '../foundation/Design.js';
import { madeUpRows } from '../lab.js';

// Two weather glyphs the module does not ship (Lucide, ISC, like the module's set)
registerIcons({
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
  cloudRain: '<path d="M4 14.9A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.24"/><path d="M16 14v6"/><path d="M8 14v6"/><path d="M12 16v6"/>',
});

export type HeroRef = RefObject<HTMLHeadingElement | null>;
interface ListProps { open: () => void }

/** A long tail under every list: month heads and 30 rows, so scrolling, sticky heads and the
 *  floating layer are tested over real length. */
function LongTail({ open, words, unit, icon, neutral, table }: { open: () => void; words: readonly string[]; unit?: string; icon: string; neutral?: boolean; table?: boolean }) {
  const rows = madeUpRows(30, words);
  return (
    <>
      {(['Oktober 2026', 'September 2026', 'August 2026'] as const).map((month, m) => (
        <section key={month}>
          <MonthHead title={month} count={10} />
          {table ? (
            // Beside the sidebar a table like the month above it (one presentation per page)
            <Table label={`Buchungen ${month}`} rowKey={(r) => r.id} onRow={open} rows={rows.slice(m * 10, m * 10 + 10)} columns={[
              { id: 'day', head: 'Datum', cell: (r) => `${r.day}. ${month.split(' ')[0].slice(0, 3)}.` },
              { id: 'title', head: 'Buchung', cell: (r) => r.title, wrap: true },
              { id: 'cat', head: 'Kategorie', cell: () => 'Beispiel' },
              { id: 'account', head: 'Konto', cell: () => 'Karte' },
              { id: 'value', head: 'Betrag', num: true, cell: (r) => <Amount value={r.value} unit={unit} /> },
            ]} />
          ) : (
          <Group>
            {rows.slice(m * 10, m * 10 + 10).map((r) => (
              <Row key={r.id} title={r.title} subtitle={[`${r.day}. ${month.split(' ')[0]}`, 'Beispiel']} lead={<IconChip icon={icon} color={neutral ? 'neutral' : r.color} />}
                value={unit ? <Amount value={r.value} unit={unit} /> : undefined} onClick={open}
                swipe={{ end: [{ label: 'Archiv', icon: 'archive', tone: 'neutral', onAction: () => toast('Archiviert', { undo: () => toast('Zurückgeholt') }) }] }} />
            ))}
          </Group>
          )}
        </section>
      ))}
    </>
  );
}

// ---------------------------------------------------------------- Paper

export function PaperHome({ open }: ListProps) {
  // Overview: the main column (figures, AI place, two columns of boxes) and a side column with what
  // Paper noticed; one column on a phone, the side column under the main.
  return (
    <PageLayout
      main={<>
        <StatBand hero items={[{ label: 'Im Eingang', value: 8 }, { label: 'Diese Woche fällig', value: 2, tone: 'warning' }, { label: 'Überfällig', value: 1, tone: 'negative' }]} />
        <KiPlace busy busyText="Paper liest 8 neue Dokumente …">8 Dokumente gelesen</KiPlace>
        <div className="ds-cols">
          <section>
            <SectionHead title="Demnächst" count={13} large />
            <Group>
              <Row title="Abfall- und Wassergebühren" subtitle="Gemeinde Oberbeispiel" lead={<CalendarLead month="Nov" day="22" label="22. November" />} value={<Amount value={320} unit="CHF" />} meta="14 Tage überfällig" metaTone="negative"
                actions={<><TextAction onClick={() => toast('Erledigt')}>Fertig</TextAction><TextAction muted onClick={() => toast('Ausgeblendet')}>Nicht für mich</TextAction></>}
                swipe={{ end: [{ label: 'Fertig', icon: 'check', tone: 'positive', onAction: () => toast('Erledigt') }] }} onClick={open} />
              <Row title="Einladung Elternabend" subtitle="Primarschule Oberbeispiel" lead={<CalendarLead month="Dez" day="9" label="9. Dezember" />} meta="in 3 Tagen" metaTone="warning" onClick={open} />
              <Row title="Example Fitness Club" subtitle="Kündigungsfrist läuft ab" lead={<CalendarLead month="Dez" day="9" label="9. Dezember" />} meta="in 3 Tagen" metaTone="warning" onClick={open} />
              <Row title="Alle 13 zeigen" more onClick={() => toast('Liste')} />
            </Group>
          </section>
          <section>
            <SectionHead title="Eingang" count={8} large action={<Button variant="secondary" size="small" icon="check" onClick={() => toast('8 abgelegt')}>8 ablegen</Button>} />
            <Group>
              <Row title="Rechnung Strom" subtitle={['12.10.', 'Example Energie AG']} unread lead={<PageLead />} onClick={open}
                endAction={<Button variant="secondary" size="small" onClick={() => toast('Abgelegt')}>Ablegen</Button>} />
              <Row title="Mietvertrag Nachtrag" subtitle={['11.10.', 'Beispiel Immobilien']} unread lead={<PageLead />} onClick={open}
                endAction={<Button variant="secondary" size="small" onClick={() => toast('Abgelegt')}>Ablegen</Button>} />
              <Row title="Krankenkasse Prämie" subtitle={['10.10.', 'Beispiel Versicherung']} lead={<PageLead />} value={<Amount value={-412.3} unit="CHF" />} onClick={open}
                after={<SuggestCard kind="Ablage" to="Geld & Verträge › Versicherungen" actions={<><TextAction onClick={() => toast('Abgelegt')}>Ablegen</TextAction><TextAction muted>Ändern</TextAction></>} />} />
            </Group>
          </section>
        </div>
      </>}
      aside={<>
        <section>
          <SectionHead title="Paper ist aufgefallen" />
          <Group>
            <Row title="Hausrat endet bald" subtitle="Frist 31. Dezember" lead={<IconChip icon="shield" color={2} />} meta="in 25 Tagen" onClick={open} />
            <Row title="Zwei Rechnungen doppelt" subtitle="Example Energie AG" lead={<IconChip icon="alert" color={3} />} onClick={open} />
          </Group>
        </section>
        <section>
          <SectionHead title="Verträge" count={3} />
          <Group>
            <Row title="Mobilfunk Beispiel" subtitle="verlängert sich am 1. März" lead={<IconChip icon="fileCheck" color="neutral" />} value={<Amount value={-29} unit="CHF" />} onClick={open} />
            <Row title="Streaming Beispiel" subtitle="monatlich kündbar" lead={<IconChip icon="tv" color="neutral" />} value={<Amount value={-12.9} unit="CHF" />} onClick={open} />
          </Group>
        </section>
      </>} />
  );
}

export function PaperList({ open }: ListProps) {
  const bp = useBreakpoint();
  const split = bp === 'split' || bp === 'wide';
  const [picked, setPicked] = useState('Stromrechnung Dezember');
  const [q, setQ] = useState('');
  const [chips, setChips] = useState(['offen']);
  const toggle = (c: string) => setChips((cs) => (cs.includes(c) ? cs.filter((x) => x !== c) : [...cs, c]));
  const docs = [
    { t: 'Stromrechnung Dezember', s: ['Example Energie AG', 'Rechnung'], v: -142.3, c: 3 as const, i: 'zap' },
    { t: 'Mietvertrag Wohnung', s: ['Beispiel Immobilien', 'Vertrag'], c: 5 as const, i: 'house' },
    { t: 'Lohnausweis 2025', s: ['Acme AG', 'Steuer'], c: 7 as const, i: 'receipt' },
    { t: 'Hausrat-Police', s: ['Beispiel Versicherung', 'Versicherung'], c: 2 as const, i: 'shield' },
  ].filter((d) => d.t.toLowerCase().includes(q.toLowerCase()));
  const pick = (t: string) => (split ? setPicked(t) : open());
  const list = (
    <>
      <Search value={q} onChange={setQ} placeholder="Dokumente durchsuchen" clearLabel="Suche leeren" sticky />
      <ChipRow label="Filter">
        {['offen', 'bezahlt', 'Steuer', 'Versicherung', 'Verträge'].map((c) => <Chip key={c} selected={chips.includes(c)} onClick={() => toggle(c)}>{c}</Chip>)}
      </ChipRow>
      <MonthHead title="Dezember 2026" count={docs.length} />
      {docs.length ? (
        <Group>
          {docs.map((d) => (
            <Row key={d.t} title={d.t} subtitle={d.s} lead={<IconChip icon={d.i} color={d.c} />} value={d.v != null ? <Amount value={d.v} unit="CHF" /> : undefined} selected={split && d.t === picked} onClick={() => pick(d.t)}
              swipe={{ start: [{ label: 'Erledigt', icon: 'check', tone: 'positive', onAction: () => toast('Erledigt') }], end: [{ label: 'Archiv', icon: 'archive', tone: 'neutral', onAction: () => toast('Archiviert') }] }} />
          ))}
        </Group>
      ) : <EmptyState icon="search" title="Nichts gefunden" text="Andere Wörter oder weniger Filter versuchen." />}
      <MonthHead title="November 2026" count={2} />
      <Group>
        <Row title="Zahnarzt Rechnung" subtitle={['Praxis Beispiel', 'Gesundheit']} lead={<IconChip icon="heart" color={4} />} value={<Amount value={-180} unit="CHF" />} onClick={open} />
        <Row title="Parkbewilligung" subtitle={['Stadt Beispiel', 'Amtliches']} lead={<IconChip icon="landmark" color={8} />} onClick={open} />
      </Group>
      <LongTail open={open} words={['Rechnung', 'Police', 'Bescheid', 'Quittung', 'Vertrag']} unit="CHF" icon="file" />
    </>
  );
  // From the split breakpoint the chosen document stays beside the list
  return (
    <SplitView label="Gewähltes Dokument" list={list} detail={(
      <>
        <Hero over={<><IconChip icon="file" color={3} size="sm" /> Dokument</>} title={picked} sub="eingegangen am 2. Dez." />
        <KeyValue items={[{ label: 'Absender', value: 'Example Energie AG' }, { label: 'Art', value: 'Rechnung' }, { label: 'Ablage', value: 'Geld & Verträge › Strom' }]} />
      </>
    )} />
  );
}

export function PaperDetail({ titleRef }: { titleRef: HeroRef }) {
  // Detail alone: the document and its history in the main column, the facts beside it.
  return (
    <>
      <Hero titleRef={titleRef} over={<><IconChip icon="file" color={3} size="sm" /> Rechnung · Example Energie AG</>} title="Stromrechnung Dezember" sub="fällig am 4. Januar" tags={<Stamp tone="warning">offen</Stamp>} />
      <PageLayout
        main={<>
          <section>
            <SectionHead title="Zusammenfassung" />
            <Group><li className="lab-pad lab-prose">Abschlag für Dezember, Zähler 7. Der Betrag ist gleich wie im November; die Zahlung ist bis 4. Januar fällig und noch nicht im Konto gebucht.</li></Group>
          </section>
          <section>
            <SectionHead title="Verlauf" />
            <Group>
              <Row title="Eingegangen" subtitle="per Mail, 2. Dez." lead={<IconChip icon="mail" color="neutral" />} />
              <Row title="Von Paper abgelegt" subtitle="Geld & Verträge › Strom" lead={<IconChip icon="folder" color="neutral" />} />
            </Group>
          </section>
        </>}
        aside={(
          <section>
            <SectionHead title="Angaben" />
            <KeyValue items={[
              { label: 'Betrag', value: <Amount value={142.3} unit="CHF" /> },
              { label: 'Fällig', value: '4. Jan. 2027', edit: true, onClick: () => toast('Datum ändern') },
              { label: 'Zahlungszweck', value: 'Kundennummer 18 4402 991, Rechnung Dezember 2026 für Zähler 7', stack: true },
            ]} />
          </section>
        )} />
    </>
  );
}

// ---------------------------------------------------------------- Finance

const PERIODS = [{ value: '1m', label: '1 M' }, { value: '1y', label: '1 J' }, { value: '5y', label: '5 J' }, { value: 'all', label: 'Alles' }];

const DAILY = [
  { t: 'Alle Buchungen', s: '32 ungelesen', unread: true, icon: 'inbox' },
  { t: 'Vorgemerkt', s: '2 noch nicht gebucht', v: -255, icon: 'clock' },
  { t: 'Verrechnungskonto Broker', v: 5470 },
  { t: 'Beispielbank Giro', v: 3140, unread: true },
  { t: 'Verrechnungskonto Direktbank', v: 1700 },
  { t: 'USD-Konto Broker', v: -931 },
  { t: 'Gemeinschaftskonto', s: 'Stand 30.11.2026', v: 640, unread: true },
  { t: 'CHF-Konto Direktbank', v: 338 },
  { t: 'Privatkonto Bergbank', v: 313 },
  { t: 'USD-Konto Direktbank', v: 272 },
  { t: 'Kreditkarte Beispiel', s: 'Stand 30.11.2026', v: -125 },
] as const;
const SAVINGS = [
  { t: 'Tagesgeld Beispielbank', s: '2,1 % Zins', v: 4210 },
  { t: 'Muster P2P Plattform', v: 3133 },
  { t: 'Sparkonto Kinder', s: 'zwei Konten', v: 1215 },
  { t: 'Notgroschen', s: 'Ziel 6’000', v: 500 },
] as const;

export function FinanceHome({ open }: ListProps) {
  const [view, setView] = useState('uebersicht');
  const [period, setPeriod] = useState('1y');
  // Like the app today: all account groups in the main column (everyday, savings, depot and
  // pension), the month's free budget and the next payments beside it.
  return (
    <>
      <ViewSwitch label="Sichten" value={view} onChange={setView} items={[{ id: 'uebersicht', label: 'Übersicht' }, { id: 'konten', label: 'Konten' }, { id: 'depot', label: 'Depot' }, { id: 'plan', label: 'Plan' }]} />
      <PageLayout
        main={<>
          <Figure label="Nettovermögen" tools={<Segment inline label="Zeitraum" value={period} onChange={setPeriod} options={PERIODS} />}
            value={<Amount value={170537} unit="€" hero decimals={0} />}
            delta={<><Amount value={24489} unit="€" tone="positive" signed decimals={0} /> in 12 Monaten</>}>
            <Spark values={[3, 4, 3.5, 5, 5.5, 6.2, 7, 8.4, 9.6]} area label="Verlauf 12 Monate" />
          </Figure>
          <section>
            <SectionHead title="Alltagskonten" action={<TextAction icon="check" onClick={() => toast('Alle gelesen')}>Alle gelesen</TextAction>} total={<Amount value={10816} decimals={0} />} />
            <Group>
              {DAILY.map((r) => (
                <Row key={r.t} title={r.t} subtitle={'s' in r ? r.s : undefined} unread={'unread' in r}
                  lead={'icon' in r ? <IconChip icon={r.icon} color="neutral" outline={r.icon === 'clock'} size="md" /> : <Initials name={r.t} />}
                  value={'v' in r ? <Amount value={r.v} decimals={0} tone={r.v < 0 && r.t !== 'Vorgemerkt' ? 'negative' : undefined} /> : undefined} onClick={open} />
              ))}
            </Group>
          </section>
          <section>
            <SectionHead title="Sparen" total={<Amount value={9058} decimals={0} />} />
            <Group>
              {SAVINGS.map((r) => <Row key={r.t} title={r.t} subtitle={'s' in r ? r.s : undefined} lead={<Initials name={r.t} />} value={<Amount value={r.v} decimals={0} />} onClick={open} />)}
            </Group>
          </section>
          <section>
            <SectionHead title="Depot und Vorsorge" total={<Amount value={150663} decimals={0} />} />
            <Group>
              <Row title="Depot Broker" subtitle="5 ETF · Kurse bis 06.12.2026" lead={<IconChip icon="chart" color={8} size="md" />} value={<Amount value={98420} decimals={0} />} meta="+1,2 % heute" metaTone="positive" onClick={open} />
              <Row title="Pensionskasse Beispiel" subtitle="Stand 31.12.2025" lead={<IconChip icon="landmark" color="neutral" size="md" />} value={<Amount value={41980} decimals={0} />} onClick={open} />
              <Row title="Säule 3a Beispiel" subtitle="2 Konten" lead={<IconChip icon="piggy" color="neutral" size="md" />} value={<Amount value={10263} decimals={0} />} onClick={open} />
            </Group>
          </section>
        </>}
        aside={<>
          <section>
            <SectionHead title="Dezember, noch frei" action={<TextAction onClick={() => toast('Monat')}>Monat</TextAction>} />
            <Group>
              <li className="lab-pad lab-budget">
                <Amount value={1251} unit="€" hero decimals={0} />
                <p className="lab-muted">von 1’867 €, Durchschnitt 6 Monate</p>
                <Progress value={616 / 1867} label="Ausgegeben" text="616 € ausgegeben" />
              </li>
            </Group>
          </section>
          <section>
            <SectionHead title="Nächste Zahlungen" count={3} action={<TextAction onClick={() => toast('Verträge')}>Verträge</TextAction>} />
            <Group>
              <Row title="Kita Beispiel" subtitle="monatlich" lead={<CalendarLead month="Dez" day="9" label="9. Dezember" />} value={<Amount value={-180} decimals={0} />} meta="in 3 Tagen" onClick={open} />
              <Row title="Streamingdienst" subtitle="monatlich" lead={<CalendarLead month="Dez" day="9" label="9. Dezember" />} value={<Amount value={-14} decimals={0} />} meta="in 3 Tagen" onClick={open} />
              <Row title="Musikschule Beispiel" subtitle="monatlich" lead={<CalendarLead month="Dez" day="11" label="11. Dezember" />} value={<Amount value={-64} decimals={0} />} meta="in 5 Tagen" onClick={open} />
            </Group>
          </section>
          <section>
            <SectionHead title="Budget Dezember" />
            <Group>
              <li className="lab-pad"><Progress value={0.33} label="Lebensmittel" text="Lebensmittel 33 %" /></li>
              <li className="lab-pad"><Progress value={0.94} tone="warning" label="Ausgehen" text="Ausgehen 94 %" /></li>
              <li className="lab-pad"><Progress value={0.12} label="Mobilität" text="Mobilität 12 %" /></li>
            </Group>
          </section>
        </>} />
    </>
  );
}

const BOOKINGS = [
  { id: 'b1', day: '1. Dez.', title: 'Supermarkt Beispiel', cat: 'Lebensmittel', account: 'Karte', value: -42.1 },
  { id: 'b2', day: '1. Dez.', title: 'Bahn', cat: 'Mobilität', account: 'Karte', value: -20.3 },
  { id: 'b3', day: '28. Nov.', title: 'Lohn', cat: 'Einkommen', account: 'Privatkonto', value: 6200 },
  { id: 'b4', day: '28. Nov.', title: 'Miete', cat: 'Wohnen', account: 'Privatkonto', value: -1850 },
];

export function FinanceList({ open }: ListProps) {
  const [tab, setTab] = useState('alle');
  const bp = useBreakpoint();
  const wide = bp !== 'phone' && bp !== 'tablet';
  return (
    <>
      <Tabs label="Sichten" value={tab} onChange={setTab} items={[{ id: 'alle', label: 'Alle', count: 128 }, { id: 'ein', label: 'Einnahmen' }, { id: 'aus', label: 'Ausgaben' }, { id: 'fix', label: 'Fixkosten' }, { id: 'steuer', label: 'Steuern' }, { id: 'plan', label: 'Plan' }]} />
      <StatBand items={[{ label: 'Einnahmen', value: <Amount value={7400} decimals={0} />, tone: 'positive' }, { label: 'Ausgaben', value: <Amount value={-5120} decimals={0} />, tone: 'neutral' }, { label: 'Quote', value: '31 %', delta: '+4 %', deltaTone: 'positive' }]} />
      <MonthHead title="Dezember 2026" count={24} side={<Amount value={-3120.75} unit="€" />} />
      {wide ? (
        <Table label="Buchungen Dezember" rowKey={(r) => r.id} onRow={open} rows={BOOKINGS} columns={[
          { id: 'day', head: 'Datum', cell: (r) => r.day },
          { id: 'title', head: 'Buchung', cell: (r) => r.title, wrap: true },
          { id: 'cat', head: 'Kategorie', cell: (r) => r.cat },
          { id: 'account', head: 'Konto', cell: (r) => r.account },
          { id: 'value', head: 'Betrag', num: true, cell: (r) => <Amount value={r.value} unit="€" tone={r.value > 0 ? 'positive' : undefined} /> },
        ]} />
      ) : <>
      <DayHead title="Montag, 1. Dezember" sum={<Amount value={-62.4} unit="€" />} />
      <Group>
        <Row title="Supermarkt Beispiel" subtitle={['Lebensmittel', 'Karte']} lead={<IconChip icon="cart" color={3} />} value={<Amount value={-42.1} />} meta="09:41" onClick={open} />
        <Row title="Bahn" subtitle="Mobilität" lead={<IconChip icon="ticket" color={4} />} value={<Amount value={-20.3} />} onClick={open} />
      </Group>
      <DayHead title="Freitag, 28. November" sum={<Amount value={6200} unit="€" tone="positive" />} />
      <Group>
        <Row title="Lohn" subtitle="Acme AG" unread lead={<IconChip icon="wallet" color="accent" />} value={<Amount value={6200} tone="positive" />} meta="gestern" onClick={open} />
        <Row title="Miete" subtitle="geplant" lead={<IconChip icon="calendar" outline color="neutral" />} value={<Amount value={-1850} />} meta="1. Jan." onClick={open} />
      </Group>
      </>}
      <LongTail open={open} words={['Supermarkt', 'Tankstelle', 'Apotheke', 'Restaurant', 'Buchhandlung']} unit="€" icon="card" table={wide} />
    </>
  );
}

export function FinanceDetail({ titleRef }: { titleRef: HeroRef }) {
  const [open, toggle] = useStoredToggle('lab-fin-detail', true);
  const [masked, setMasked] = useState(false);
  return (
    // The title in the main column: the side column starts at the title's height
    <PageLayout
        main={<>
          <Hero titleRef={titleRef} over="Beispielbank · CH93 0000 0000 0000 0" title="Privatkonto" sub={<Amount value={8240.1} unit="€" hero masked={masked} />}
            jumps={<Button size="small" variant="secondary" icon="eyeOff" onClick={() => setMasked((m) => !m)}>{masked ? 'Zeigen' : 'Tarnen'}</Button>} />
          <Spark values={[8, 7.6, 8.1, 7.9, 8.4, 8.2, 8.9, 8.24]} area label="Saldo 8 Wochen" />
          <section>
            <SectionHead title="Letzte Buchungen" count={3} fold={{ open, onToggle: toggle, controls: 'lab-fin-rows' }} total={<Amount value={-188.9} />} totalTone="negative" />
            {open && (
              <div id="lab-fin-rows">
                <Group>
                  <Row title="Supermarkt Beispiel" subtitle="Lebensmittel" lead={<IconChip icon="cart" color={3} />} value={<Amount value={-42.1} masked={masked} />} />
                  <Row title="Apotheke" subtitle="Gesundheit" lead={<IconChip icon="heart" color={2} />} value={<Amount value={-26.8} masked={masked} />} />
                  <Row title="Strom" subtitle="Wohnen" lead={<IconChip icon="zap" color={7} />} value={<Amount value={-120} masked={masked} />} />
                </Group>
              </div>
            )}
          </section>
        </>}
        aside={(
          <section>
            <SectionHead title="Konto" />
            <KeyValue label="Konto" items={[{ label: 'Inhaber', value: 'Sam Lee' }, { label: 'Abruf', value: 'täglich 06:00' }, { label: 'Notiz', value: 'Haushalt und Fixkosten', edit: true, onClick: () => toast('Notiz bearbeiten') }]} />
          </section>
        )} />
  );
}

// ---------------------------------------------------------------- Omni

const WEEK = [['Mo', '30'], ['Di', '1'], ['Mi', '2'], ['Do', '3'], ['Fr', '4'], ['Sa', '5'], ['So', '6']] as const;

export function OmniHome({ open }: ListProps) {
  const [tab, setTab] = useState('alle');
  const [done, setDone] = useState<Record<string, boolean>>({ strom: true, geschenke: true });
  const flip = (k: string) => (v: boolean) => setDone((d) => ({ ...d, [k]: v }));
  // Like the app today: the day on the left (372: the day's timeline, weather, the week), the rest
  // on the right (review, next week, agenda, mail); neutral icon tiles. Made-up data only.
  return (
    <PageLayout start
      aside={<>
        <section>
          <SectionHead title="Der Tag" count="jetzt 11:09" />
          <Group className="lab-daygroup">
            <Row title="Teamsitzung Quartalsplanung" subtitle="Büro" lead={<span className="lab-time">Ganztägig</span>} onClick={open} />
            <Row title="Schwimmkurs" subtitle="Hallenbad Beispiel" lead={<span className="lab-time">Ganztägig</span>} onClick={open} />
            <Row title={<span className="lab-now">Jetzt</span>} lead={<span className="lab-time lab-time--now">11:09</span>} />
            <Row title="2 Std 30 Min frei" lead={<span className="lab-time">13:00</span>} meta="bis 15:30" metaTone="warning" />
            <Row title="Elternabend" subtitle="Schule Beispiel" lead={<span className="lab-time">18:00</span>} onClick={open} />
            <Row title="1 Std 30 Min frei" lead={<span className="lab-time">19:30</span>} meta="bis 21:00" metaTone="warning" />
          </Group>
        </section>
        <section>
          <SectionHead title="Wetter" />
          <Group>
            <li className="lab-pad">
              <div className="lab-weather"><Icon name="cloudRain" /><span className="lab-weather__temp">7°</span><span><strong>Regen</strong><span className="lab-muted">11° / 3°, Regen 60 %</span></span></div>
              <ol className="lab-days" aria-label="Die nächsten Tage">
                {[['Mo', 'cloud', '10°'], ['Di', 'cloudRain', '9°'], ['Mi', 'cloud', '8°'], ['Do', 'sun', '6°']].map(([d, i, t]) => (
                  <li key={d}><span>{d}</span><span><Icon name={i} />{t}</span></li>
                ))}
              </ol>
            </li>
          </Group>
        </section>
        <section>
          <SectionHead title="KW 49" count="30. Nov – 6. Dez" />
          <Group>
            <li className="lab-pad">
              <ol className="lab-week" aria-label="Diese Woche">
                {WEEK.map(([d, n]) => <li key={d} aria-current={n === '6' ? 'date' : undefined}><span>{d}</span><span>{n}</span></li>)}
              </ol>
              <p className="lab-muted">4 Termine, 6 Aufgaben, 2 erledigt</p>
            </li>
          </Group>
        </section>
      </>}
      main={<>
        <Tabs label="Sichten" value={tab} onChange={setTab} items={[{ id: 'alle', label: 'Alle', count: 12 }, { id: 'ich', label: 'Ich' }, { id: 'fam', label: 'Familie' }, { id: 'arbeit', label: 'Arbeit' }, { id: 'haus', label: 'Haus' }, { id: 'auto', label: 'Auto' }]} />
        <KiPlace busy={false} onClick={() => toast('Vorschläge')}>Omni hat 3 Vorschläge für heute</KiPlace>
        <section>
          <SectionHead title="Rückblick KW 49" count="3 offen" action={<Button variant="secondary" size="small" onClick={() => toast('Durchgehen')}>Durchgehen</Button>} />
          <Group>
            <Row title="Steuererklärung 2025 einreichen" subtitle="Belege für die Nebenkosten fehlen" lead={<IconChip icon="file" color="neutral" />} meta="Frist Freitag" metaTone="warning" onClick={open} />
            <Row title="Autoservice-Termin vereinbaren" subtitle="Garage Beispiel" lead={<IconChip icon="fuel" color="neutral" />} onClick={open} />
            <Row title="Offerte für die Dachrinne einholen" subtitle="zwei Firmen angefragt" lead={<IconChip icon="house" color="neutral" />} onClick={open} />
          </Group>
        </section>
        <section>
          <SectionHead title="Deine nächste Woche" count="7.–13. Dez" action={<Button variant="primary" size="small" icon="target" onClick={() => toast('Als Fokus')}>Als Fokus</Button>} />
          <Group>
            <Row title="Stromanbieter wechseln" subtitle="Drei Offerten vergleichen" check={{ checked: !!done.strom, onChange: flip('strom') }} />
            <Row title="Weihnachtsgeschenke planen" subtitle="Liste für die Familie schreiben" check={{ checked: !!done.geschenke, onChange: flip('geschenke') }} />
            <Row title="Winter vorbereiten" subtitle="Heizung entlüften, Gartenschlauch versorgen" check={{ checked: !!done.winter, onChange: flip('winter') }} />
            <Row title="Velo in den Service bringen" subtitle="aus KW 48" check={{ checked: !!done.velo, onChange: flip('velo') }} />
          </Group>
        </section>
        <div className="ds-cols">
          <section>
            <SectionHead title="Agenda" count={3} />
            <Group>
              <Row title="Zahnarzt" subtitle={['09:30', 'Praxis Beispiel']} lead={<IconChip icon="calendar" color="neutral" />} end={<Status tone="warning">bald</Status>} onClick={open} />
              <Row title="Paket abholen" subtitle="Post Beispielstrasse" lead={<IconChip icon="basket" color="neutral" />} onClick={open} />
              <Row title="Elternabend" subtitle={['18:00', 'Schule Beispiel']} lead={<IconChip icon="users" color="neutral" />} onClick={open} />
            </Group>
          </section>
          <section>
            <SectionHead title="Mail" count={5} action={<TextAction onClick={() => toast('Alle Mails')}>Alle</TextAction>} />
            <Group>
              <Row title="Example Verein" subtitle="Einladung zur Versammlung" unread lead={<Initials name="Example Verein" />} meta="08:12" onClick={open} />
              <Row title="Acme AG" subtitle="Ihre Bestellung ist unterwegs" lead={<Initials name="Acme AG" />} meta="gestern" onClick={open} />
              <Row title="Beispiel Schule" subtitle="Elternbrief Dezember" unread lead={<Initials name="Beispiel Schule" />} meta="Mo" onClick={open} />
            </Group>
          </section>
        </div>
      </>} />
  );
}

const MAILS = [
  { from: 'Example Verein', subject: 'Einladung zur Versammlung', when: '08:12', unread: true },
  { from: 'Acme AG', subject: 'Ihre Bestellung ist unterwegs', when: 'gestern', unread: false },
  { from: 'Beispiel Schule', subject: 'Elternbrief Dezember', when: 'Mo', unread: true },
  { from: 'Bank Beispiel', subject: 'Neue Kontoauszüge', when: 'So', unread: false },
] as const;

export function OmniList({ open }: ListProps) {
  const bp = useBreakpoint();
  const split = bp === 'split' || bp === 'wide';
  const [picked, setPicked] = useState<string>(MAILS[0].from);
  const mail = MAILS.find((m) => m.from === picked) ?? MAILS[0];
  const list = (
    <>
      <SectionHead title="Posteingang" count={MAILS.length} action={<ContextMenu label="Aktionen für den Posteingang" groups={[[{ label: 'Alle gelesen', icon: 'check', onSelect: () => toast('Alle gelesen') }], [{ label: 'Leeren', icon: 'trash', tone: 'negative', onSelect: () => toast('Geleert') }]]} />} />
      <Group>
        {MAILS.map((m) => (
          <Row key={m.from} title={m.from} subtitle={m.subject} unread={m.unread} lead={<Initials name={m.from} />} meta={m.when} selected={split && m.from === picked} onClick={() => (split ? setPicked(m.from) : open())}
            swipe={{ start: [{ label: 'Gelesen', icon: 'mailOpen', tone: 'accent', onAction: () => toast('Gelesen') }], end: [{ label: 'Später', icon: 'clock', tone: 'warning', onAction: () => toast('Später') }, { label: 'Archiv', icon: 'archive', tone: 'neutral', onAction: () => toast('Archiviert') }] }} />
        ))}
      </Group>
      <LongTail open={open} words={['Newsletter', 'Rechnung', 'Einladung', 'Bestellung', 'Termin']} icon="mail" neutral />
    </>
  );
  // From the split breakpoint the mail opens beside the list (wide split: list and reader about even)
  return (
    <SplitView variant="wide" label="Gewählte Mail" list={list} detail={(
      <>
        <Hero over={mail.from} title={mail.subject} sub={`erhalten ${mail.when}`}
          actions={<><Button variant="secondary" onClick={() => toast('Als Aufgabe')}>Als Aufgabe</Button><Button variant="primary" icon="reply" onClick={() => toast('Antworten')}>Antworten</Button></>} />
        <p className="lab-prose">Guten Tag, wir laden Sie herzlich zur Versammlung am Donnerstag um 19 Uhr ein. Die Unterlagen folgen eine Woche vorher per Mail.</p>
        <SectionHead title="Aus dieser Mail" />
        <Group>
          <Row title="Termin Donnerstag, 19:00" subtitle="Versammlung" lead={<IconChip icon="calendarPlus" color="neutral" />} endAction={<Button variant="secondary" size="small" onClick={() => toast('Hinzugefügt')}>Hinzufügen</Button>} />
        </Group>
      </>
    )} />
  );
}

export function OmniDetail({ titleRef }: { titleRef: HeroRef }) {
  const [who, setWho] = useState('ich');
  const [note, setNote] = useState('');
  return (
    <>
      <Hero titleRef={titleRef} over="Aufgabe · Haushalt" title="Steuererklärung abgeben" sub="Frist Freitag, 12. Dezember" tags={<Status tone="warning" icon="clock">2 Tage</Status>} />
      <PageLayout
        main={<>
          <section>
            <SectionHead title="Wer" />
            <Segment label="Zuständig" value={who} onChange={setWho} options={[{ value: 'ich', label: 'Ich' }, { value: 'partner', label: 'Partner' }, { value: 'beide', label: 'Beide' }]} />
          </section>
          <section>
            <Field label="Notiz" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Was fehlt noch?" />
          </section>
        </>}
        aside={(
          <section>
            <SectionHead title="Details" />
            <KeyValue items={[{ label: 'Liste', value: 'Haushalt' }, { label: 'Erinnerung', value: 'Do 18:00', edit: true, onClick: () => toast('Erinnerung ändern') }, { label: 'Quelle', value: 'Mail von Steueramt Beispiel, 1. Dez.', stack: true }]} />
          </section>
        )} />
    </>
  );
}

// ---------------------------------------------------------------- Acme (example brand, own fonts)

export function AcmeHome({ open }: ListProps) {
  return (
    <PageLayout
      main={<>
        <StatBand hero items={[{ label: 'Offene Aufgaben', value: 23 }, { label: 'Diese Woche', value: 6, tone: 'warning' }, { label: 'Budget übrig', value: <Amount value={48200} unit="€" decimals={0} /> }]} />
        <KiPlace busy={false} pill onClick={() => toast('Frage gestellt')}>Frag nach einem Projekt …</KiPlace>
        <section>
          <SectionHead title="Laufende Projekte" count={3} large />
          <Group>
            <Row title="Website-Relaunch" subtitle={['Acme Studio', '62 % erledigt']} lead={<IconChip icon="rocket" color={5} size="md" />} end={<Status tone="positive">im Plan</Status>} onClick={open} />
            <Row title="Messestand Frühjahr" subtitle={['Beispiel Messe', '18 % erledigt']} lead={<IconChip icon="building" color={2} size="md" />} end={<Status tone="warning">knapp</Status>} onClick={open} />
            <Row title="Katalog 2027" subtitle={['Druckerei Beispiel', 'Entwurf']} lead={<IconChip icon="book" color={7} size="md" />} end={<Status>Entwurf</Status>} onClick={open} />
          </Group>
        </section>
      </>}
      aside={(
        <section>
          <SectionHead title="Budget" />
          <Group>
            <li className="lab-pad"><Progress value={0.62} label="Website" text="62 %" /></li>
            <li className="lab-pad"><Progress value={0.18} label="Messe" text="18 %" /></li>
          </Group>
        </section>
      )} />
  );
}

export function AcmeList({ open }: ListProps) {
  const [q, setQ] = useState('');
  const [chips, setChips] = useState<string[]>([]);
  const toggle = (c: string) => setChips((cs) => (cs.includes(c) ? cs.filter((x) => x !== c) : [...cs, c]));
  return (
    <>
      <Search value={q} onChange={setQ} placeholder="Aufgaben durchsuchen" clearLabel="Suche leeren" />
      <ChipRow label="Filter">
        {['Meine', 'Diese Woche', 'Blockiert', 'Erledigt'].map((c) => <Chip key={c} selected={chips.includes(c)} onClick={() => toggle(c)}>{c}</Chip>)}
      </ChipRow>
      <SectionHead title="Heute" count={2} />
      <Group>
        <Row title="Startseite abnehmen" subtitle={['Website-Relaunch', 'Kim']} lead={<Initials name="Kim Muster" />} meta="17:00" metaTone="warning" onClick={open}
          swipe={{ start: [{ label: 'Erledigt', icon: 'check', tone: 'positive', onAction: () => toast('Erledigt') }] }} />
        <Row title="Standplan an die Messe" subtitle={['Messestand Frühjahr', 'Alex']} lead={<Initials name="Alex Beispiel" />} onClick={open} />
      </Group>
      <LongTail open={open} words={['Entwurf', 'Abnahme', 'Korrektur', 'Termin', 'Angebot']} icon="listChecks" />
    </>
  );
}

export function AcmeDetail({ titleRef }: { titleRef: HeroRef }) {
  return (
    <>
      <Hero titleRef={titleRef} over="Projekt · Acme Studio" title="Website-Relaunch" sub="Abgabe 30. Januar" tags={<Status tone="positive">im Plan</Status>} />
      <StatBand items={[{ label: 'Erledigt', value: '62 %' }, { label: 'Offen', value: 14 }, { label: 'Budget', value: <Amount value={21400} unit="€" decimals={0} /> }]} />
      <KeyValue items={[{ label: 'Leitung', value: 'Kim Muster' }, { label: 'Kunde', value: 'Example Holding' }, { label: 'Ziel', value: 'Neue Startseite, Shop und Hilfe in einem Auftritt', stack: true }]} />
    </>
  );
}
