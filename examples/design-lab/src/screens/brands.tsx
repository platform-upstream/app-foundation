// The brands' own screens (start, list, detail) with made-up data: each looks like its app, all
// use only module building blocks. Names, banks and amounts are invented.
import { useState, type RefObject } from 'react';
import { toast } from '../foundation/toast.js';
import {
  Group, Row, SectionHead, StatBand, KiPlace, IconChip, Amount, Spark, Button, TextAction, Initials, ChipRow, Chip, Tabs,
  SuggestCard, MonthHead, DayHead, Status, Segment, Search, Hero, KeyValue, Progress, Field, Stamp, ContextMenu, EmptyState,
  useStoredToggle, CalendarLead, PageLead, Figure, ViewSwitch, Table, SplitView, useBreakpoint,
} from '../foundation/Design.js';
import { madeUpRows } from '../lab.js';

export type HeroRef = RefObject<HTMLHeadingElement | null>;
interface ListProps { open: () => void }

/** A long tail under every list: month heads and 30 rows, so scrolling, sticky heads and the
 *  floating layer are tested over real length. */
function LongTail({ open, words, unit, icon }: { open: () => void; words: readonly string[]; unit?: string; icon: string }) {
  const rows = madeUpRows(30, words);
  return (
    <>
      {(['Oktober 2026', 'September 2026', 'August 2026'] as const).map((month, m) => (
        <section key={month}>
          <MonthHead title={month} count={10} />
          <Group>
            {rows.slice(m * 10, m * 10 + 10).map((r) => (
              <Row key={r.id} title={r.title} subtitle={[`${r.day}. ${month.split(' ')[0]}`, 'Beispiel']} lead={<IconChip icon={icon} color={r.color} />}
                value={unit ? <Amount value={r.value} unit={unit} /> : undefined} onClick={open}
                swipe={{ end: [{ label: 'Archiv', icon: 'archive', tone: 'neutral', onAction: () => toast('Archiviert', { undo: () => toast('Zurückgeholt') }) }] }} />
            ))}
          </Group>
        </section>
      ))}
    </>
  );
}

// ---------------------------------------------------------------- Paper

export function PaperHome({ open }: ListProps) {
  return (
    <>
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
            <Row title="Rechnung Strom" subtitle={['Example Energie AG', '12.10.2026']} unread lead={<PageLead />} onClick={open}
              endAction={<Button variant="secondary" size="small" onClick={() => toast('Abgelegt')}>Ablegen</Button>} />
            <Row title="Mietvertrag Nachtrag" subtitle={['Beispiel Immobilien', '11.10.2026']} unread lead={<PageLead />} onClick={open}
              endAction={<Button variant="secondary" size="small" onClick={() => toast('Abgelegt')}>Ablegen</Button>} />
            <Row title="Krankenkasse Prämie" subtitle={['Beispiel Versicherung', '10.10.2026']} lead={<PageLead />} value={<Amount value={-412.3} unit="CHF" />} onClick={open}
              after={<SuggestCard kind="Ablage" to="Geld & Verträge › Versicherungen" actions={<><TextAction onClick={() => toast('Abgelegt')}>Ablegen</TextAction><TextAction muted>Ändern</TextAction></>} />} />
          </Group>
          <SectionHead title="Paper ist aufgefallen" />
          <Group>
            <Row title="Hausrat-Police endet bald" subtitle="Kündigungsfrist 31. Dezember" lead={<IconChip icon="shield" color={2} />} meta="in 25 Tagen" onClick={open} />
            <Row title="Zwei Rechnungen doppelt" subtitle="Example Energie AG" lead={<IconChip icon="alert" color={3} />} onClick={open} />
          </Group>
        </section>
      </div>
    </>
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
            <Row key={d.t} title={d.t} subtitle={d.s} lead={<IconChip icon={d.i} color={d.c} />} value={d.v != null ? <Amount value={d.v} unit="CHF" /> : undefined} onClick={() => pick(d.t)}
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
  return (
    <>
      <Hero titleRef={titleRef} over={<><IconChip icon="file" color={3} size="sm" /> Rechnung · Example Energie AG</>} title="Stromrechnung Dezember" sub="fällig am 4. Januar" tags={<Stamp tone="warning">offen</Stamp>} />
      <div className="ds-cols">
        <section>
          <SectionHead title="Angaben" />
          <KeyValue items={[
            { label: 'Betrag', value: <Amount value={142.3} unit="CHF" /> },
            { label: 'Fällig', value: '4. Jan. 2027', edit: true, onClick: () => toast('Datum ändern') },
            { label: 'Zahlungszweck', value: 'Kundennummer 18 4402 991, Rechnung 2026-12 für Zähler 7', stack: true },
          ]} />
        </section>
        <section>
          <SectionHead title="Verlauf" />
          <Group>
            <Row title="Eingegangen" subtitle="per Mail, 2. Dez." lead={<IconChip icon="mail" color="neutral" />} />
            <Row title="Von Paper abgelegt" subtitle="Geld & Verträge › Strom" lead={<IconChip icon="folder" color="neutral" />} />
          </Group>
        </section>
      </div>
    </>
  );
}

// ---------------------------------------------------------------- Finance

const PERIODS = [{ value: '1m', label: '1 M' }, { value: '1y', label: '1 J' }, { value: '5y', label: '5 J' }, { value: 'all', label: 'Alles' }];

export function FinanceHome({ open }: ListProps) {
  const [view, setView] = useState('uebersicht');
  const [period, setPeriod] = useState('1y');
  return (
    <>
      <ViewSwitch label="Sichten" value={view} onChange={setView} items={[{ id: 'uebersicht', label: 'Übersicht' }, { id: 'konten', label: 'Konten' }, { id: 'depot', label: 'Depot' }, { id: 'plan', label: 'Plan' }]} />
      <Figure label="Nettovermögen" tools={<Segment inline label="Zeitraum" value={period} onChange={setPeriod} options={PERIODS} />}
        value={<Amount value={170537} unit="€" hero decimals={0} />}
        delta={<><Amount value={24489} unit="€" tone="positive" signed decimals={0} /> in 12 Monaten</>}>
        <Spark values={[3, 4, 3.5, 5, 5.5, 6.2, 7, 8.4, 9.6]} area label="Verlauf 12 Monate" />
      </Figure>
      <div className="ds-cols">
      <section>
      <SectionHead title="Alltagskonten" action={<TextAction icon="check" onClick={() => toast('Alle gelesen')}>Alle gelesen</TextAction>} total={<Amount value={10817} decimals={0} />} />
      <Group>
        <Row title="Alle Buchungen" subtitle="32 ungelesen" unread lead={<IconChip icon="inbox" color="neutral" size="md" />} onClick={open} />
        <Row title="Vorgemerkt" subtitle="2 noch nicht gebucht" lead={<IconChip icon="clock" color="neutral" outline size="md" />} value={<Amount value={-255} decimals={0} />} onClick={open} />
        <Row title="Verrechnungskonto Broker" lead={<IconChip icon="chart" color={8} size="md" />} value={<Amount value={5471} decimals={0} />} onClick={open} />
        <Row title="Beispielbank" unread lead={<IconChip icon="target" color={5} size="md" />} value={<Amount value={3140} decimals={0} />} onClick={open} />
        <Row title="USD-Konto Broker" lead={<IconChip icon="chart" color={8} size="md" />} value={<Amount value={-931} decimals={0} tone="negative" />} onClick={open} />
      </Group>
      </section>
      <section>
      <SectionHead title="Budget November" />
      <Group>
        <li className="lab-pad"><Progress value={0.62} label="Budget" text="62 %" /></li>
        <li className="lab-pad"><Progress value={0.94} tone="warning" label="Essen" text="94 %" /></li>
      </Group>
      </section>
      </div>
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
      <MonthHead title="Dezember" count={24} side={<Amount value={-3120.75} unit="€" />} />
      {wide ? (
        <Table label="Buchungen Dezember" rowKey={(r) => r.id} onRow={open} rows={BOOKINGS} columns={[
          { id: 'day', head: 'Datum', cell: (r) => r.day },
          { id: 'title', head: 'Buchung', cell: (r) => r.title, wrap: true },
          { id: 'cat', head: 'Kategorie', cell: (r) => r.cat },
          { id: 'account', head: 'Konto', cell: (r) => r.account },
          { id: 'value', head: 'Betrag', num: true, cell: (r) => <Amount value={r.value} tone={r.value > 0 ? 'positive' : undefined} /> },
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
      <LongTail open={open} words={['Supermarkt', 'Tankstelle', 'Apotheke', 'Restaurant', 'Buchhandlung']} unit="€" icon="card" />
    </>
  );
}

export function FinanceDetail({ titleRef }: { titleRef: HeroRef }) {
  const [open, toggle] = useStoredToggle('lab-fin-detail', true);
  const [masked, setMasked] = useState(false);
  return (
    <>
      <Hero titleRef={titleRef} over="Beispielbank · CH93 0000 0000 0000 0" title="Privatkonto" sub={<Amount value={8240.1} unit="€" hero masked={masked} />}
        jumps={<Button size="small" variant="secondary" icon="eyeOff" onClick={() => setMasked((m) => !m)}>{masked ? 'Zeigen' : 'Tarnen'}</Button>} />
      <Spark values={[8, 7.6, 8.1, 7.9, 8.4, 8.2, 8.9, 8.24]} area label="Saldo 8 Wochen" />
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
      <SectionHead title="Konto" />
      <KeyValue label="Konto" items={[{ label: 'Inhaber', value: 'Sam Lee' }, { label: 'Abruf', value: 'täglich 06:00' }, { label: 'Notiz', value: 'Haushalt und Fixkosten', edit: true, onClick: () => toast('Notiz bearbeiten') }]} />
    </>
  );
}

// ---------------------------------------------------------------- Omni

export function OmniHome({ open }: ListProps) {
  const [tab, setTab] = useState('alle');
  return (
    <>
      <KiPlace busy={false} onClick={() => toast('Vorschläge')}>Omni hat 3 Vorschläge für heute</KiPlace>
      <Tabs label="Sichten" value={tab} onChange={setTab} items={[{ id: 'alle', label: 'Alle', count: 12 }, { id: 'ich', label: 'Ich' }, { id: 'fam', label: 'Familie' }, { id: 'arbeit', label: 'Arbeit' }, { id: 'haus', label: 'Haus' }, { id: 'auto', label: 'Auto' }]} />
      <div className="ds-cols">
      <section>
      <SectionHead title="Agenda" count={3} />
      <Group>
        <Row title="Zahnarzt" subtitle={['09:30', 'Praxis Beispiel']} lead={<IconChip icon="calendar" color={2} />} end={<Status tone="warning">bald</Status>} onClick={open} />
        <Row title="Steuererklärung abgeben" subtitle="Frist Freitag" lead={<IconChip icon="file" color={7} />} meta="2 Tage" metaTone="warning" onClick={open} />
        <Row title="Paket abholen" subtitle="Post Beispielstrasse" lead={<IconChip icon="basket" color={5} />} onClick={open} />
      </Group>
      </section>
      <section>
      <SectionHead title="Mail" count={5} action={<TextAction onClick={() => toast('Alle Mails')}>Alle</TextAction>} />
      <Group>
        <Row title="Example Verein" subtitle="Einladung zur Versammlung" unread lead={<Initials name="Example Verein" />} meta="08:12" onClick={open} />
        <Row title="Acme AG" subtitle="Ihre Bestellung ist unterwegs" lead={<Initials name="Acme AG" />} meta="gestern" onClick={open} />
      </Group>
      </section>
      </div>
    </>
  );
}

export function OmniList({ open }: ListProps) {
  const mails = [
    ['Example Verein', 'Einladung zur Versammlung', '08:12', true],
    ['Acme AG', 'Ihre Bestellung ist unterwegs', 'gestern', false],
    ['Beispiel Schule', 'Elternbrief Dezember', 'Mo', true],
    ['Bank Beispiel', 'Neue Kontoauszüge', 'So', false],
  ] as const;
  return (
    <>
      <SectionHead title="Posteingang" count={mails.length} action={<ContextMenu label="Aktionen für den Posteingang" groups={[[{ label: 'Alle gelesen', icon: 'check', onSelect: () => toast('Alle gelesen') }], [{ label: 'Leeren', icon: 'trash', tone: 'negative', onSelect: () => toast('Geleert') }]]} />} />
      <Group>
        {mails.map(([from, subject, when, unread]) => (
          <Row key={from} title={from} subtitle={subject} unread={unread} lead={<Initials name={from} />} meta={when} onClick={open}
            swipe={{ start: [{ label: 'Gelesen', icon: 'mailOpen', tone: 'accent', onAction: () => toast('Gelesen') }], end: [{ label: 'Später', icon: 'clock', tone: 'warning', onAction: () => toast('Später') }, { label: 'Archiv', icon: 'archive', tone: 'neutral', onAction: () => toast('Archiviert') }] }} />
        ))}
      </Group>
      <LongTail open={open} words={['Newsletter', 'Rechnung', 'Einladung', 'Bestellung', 'Termin']} icon="mail" />
    </>
  );
}

export function OmniDetail({ titleRef }: { titleRef: HeroRef }) {
  const [who, setWho] = useState('ich');
  const [note, setNote] = useState('');
  return (
    <>
      <Hero titleRef={titleRef} over="Aufgabe · Haushalt" title="Steuererklärung abgeben" sub="Frist Freitag, 12. Dezember" tags={<Status tone="warning" icon="clock">2 Tage</Status>} />
      <SectionHead title="Wer" />
      <Segment label="Zuständig" value={who} onChange={setWho} options={[{ value: 'ich', label: 'Ich' }, { value: 'partner', label: 'Partner' }, { value: 'beide', label: 'Beide' }]} />
      <SectionHead title="Details" />
      <KeyValue items={[{ label: 'Liste', value: 'Haushalt' }, { label: 'Erinnerung', value: 'Do 18:00', edit: true, onClick: () => toast('Erinnerung ändern') }, { label: 'Quelle', value: 'Mail von Steueramt Beispiel, 1. Dez.', stack: true }]} />
      <Field label="Notiz" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Was fehlt noch?" />
    </>
  );
}

// ---------------------------------------------------------------- Acme (example brand, own fonts)

export function AcmeHome({ open }: ListProps) {
  return (
    <>
      <StatBand hero items={[{ label: 'Offene Aufgaben', value: 23 }, { label: 'Diese Woche', value: 6, tone: 'warning' }, { label: 'Budget übrig', value: <Amount value={48200} unit="€" decimals={0} /> }]} />
      <KiPlace busy={false} pill onClick={() => toast('Frage gestellt')}>Frag nach einem Projekt …</KiPlace>
      <SectionHead title="Laufende Projekte" count={3} large />
      <Group>
        <Row title="Website-Relaunch" subtitle={['Acme Studio', '62 % erledigt']} lead={<IconChip icon="rocket" color={5} size="md" />} end={<Status tone="positive">im Plan</Status>} onClick={open} />
        <Row title="Messestand Frühjahr" subtitle={['Beispiel Messe', '18 % erledigt']} lead={<IconChip icon="building" color={2} size="md" />} end={<Status tone="warning">knapp</Status>} onClick={open} />
        <Row title="Katalog 2027" subtitle={['Druckerei Beispiel', 'Entwurf']} lead={<IconChip icon="book" color={7} size="md" />} end={<Status>Entwurf</Status>} onClick={open} />
      </Group>
      <SectionHead title="Budget" />
      <Group>
        <li className="lab-pad"><Progress value={0.62} label="Website" text="62 %" /></li>
        <li className="lab-pad"><Progress value={0.18} label="Messe" text="18 %" /></li>
      </Group>
    </>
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
