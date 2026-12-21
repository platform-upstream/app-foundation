// The brands' own screens (start, list, detail) with made-up data: each looks like its app, all
// use only module building blocks. Names, banks and amounts are invented.
import { Fragment, useMemo, useState, type ReactNode, type RefObject } from 'react';
import { toast, type ToastOptions } from '../foundation/toast.js';
import {
  Group, Row, SectionHead, StatBand, KiPlace, IconChip, Amount, Button, TextAction, Initials, ChipRow, Chip, Tabs,
  SuggestCard, MonthHead, DayHead, Status, Segment, Search, Hero, KeyValue, Progress, Field, ContextMenu, EmptyState,
  type ChipColor, useStoredToggle, Icon, registerIcons, CalendarLead, PageLead, PagePreview, Figure, ViewSwitch, Table, SplitView, PageLayout, Stacks, useBreakpoint,
} from '../foundation/Design.js';
import { Bars, LineChart, ShareBar, type ChartReading, type SeriesColor } from '../foundation/DesignChart.js';
import { formatAmount } from '../foundation/design-core.js';
import { DropHint, FileButton, useFileDrop } from '../foundation/DesignFile.js';
import { madeUpRows } from '../lab.js';
import { PERIOD_WORDS, account, netWorth, type Period } from './courses.js';
import { BOOKINGS, CATEGORIES, dayName, groupBy, monthName, shortDay, sum, tone, type Booking } from './finance-data.js';

/** Archiving several rows in a row is one message with one undo. */
const ARCHIVED: ToastOptions = { undo: () => toast('Zurückgeholt', { group: { key: 'back', text: (n) => `${n} zurückgeholt` } }), group: { key: 'archive', text: (n) => `${n} archiviert` } };

// The AI mark and two weather glyphs the module does not ship (Lucide, ISC, like the module's set)
registerIcons({
  sparkles: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/><path d="M4 17v2"/><path d="M5 18H3"/>',
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
  cloudRain: '<path d="M4 14.9A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.24"/><path d="M16 14v6"/><path d="M8 14v6"/><path d="M12 16v6"/>',
});

export type HeroRef = RefObject<HTMLHeadingElement | null>;
/** A detail: the title takes the focus; on a desktop the page's actions sit at the title block. */
interface DetailProps { titleRef: HeroRef; actions?: ReactNode }
interface ListProps { open: () => void }

/** A long tail under every list: month heads and 30 rows, so scrolling, sticky heads and the
 *  floating layer are tested over real length. */
/** What a made-up entry is, by its first word: one icon and one colour per kind, as in the apps. */
const SIGNS: Record<string, { icon: string; color: ChipColor }> = {
  Rechnung: { icon: 'receipt', color: 3 }, Police: { icon: 'shield', color: 2 }, Bescheid: { icon: 'landmark', color: 8 }, Quittung: { icon: 'cart', color: 6 }, Vertrag: { icon: 'fileCheck', color: 5 },
  Newsletter: { icon: 'newspaper', color: 6 }, Einladung: { icon: 'gift', color: 4 }, Bestellung: { icon: 'basket', color: 2 }, Termin: { icon: 'calendar', color: 1 },
  Entwurf: { icon: 'pencil', color: 5 }, Abnahme: { icon: 'checkCircle', color: 2 }, Korrektur: { icon: 'refresh', color: 3 }, Angebot: { icon: 'file', color: 1 },
};

function LongTail({ open, words, unit, icon, soft, table }: { open: () => void; words: readonly string[]; unit?: string; icon: string; soft?: boolean; table?: boolean }) {
  const rows = madeUpRows(30, words);
  return (
    <>
      {(['Oktober 2026', 'September 2026', 'August 2026'] as const).map((month, m) => (
        <section key={month}>
          <MonthHead title={month} count={10} />
          {table ? (
            // Beside the sidebar a table like the month above it (one presentation per page)
            <Table label={`Buchungen ${month}`} rowKey={(r) => r.id} onRow={open} rows={rows.slice(m * 10, m * 10 + 10).sort((a, b) => b.day - a.day)} columns={[
              { id: 'day', head: 'Datum', width: 'date', cell: (r) => `${r.day}. ${month.split(' ')[0].slice(0, 3)}.` },
              { id: 'title', head: 'Buchung', cell: (r) => r.title, wrap: true },
              { id: 'cat', head: 'Kategorie', width: 'medium', drop: 2, cell: () => 'Beispiel' },
              { id: 'account', head: 'Konto', width: 'short', drop: 1, cell: () => 'Karte' },
              { id: 'value', head: 'Betrag', num: true, width: 'amount', cell: (r) => <Amount value={r.value} unit={unit} /> },
            ]} />
          ) : (
          <Group>
            {rows.slice(m * 10, m * 10 + 10).sort((a, b) => b.day - a.day).map((r) => (
              <Row key={r.id} title={r.title} subtitle={[`${r.day}. ${month.split(' ')[0]}`, 'Beispiel']} lead={<IconChip soft={soft} {...(SIGNS[r.title.split(' ')[0]!] ?? { icon, color: 'neutral' })} />}
                value={unit ? <Amount value={Math.abs(r.value)} unit={unit} /> : undefined} onClick={open}
                swipe={{ end: [{ label: 'Archiv', icon: 'archive', tone: 'neutral', onAction: () => toast('Archiviert', ARCHIVED) }] }} />
            ))}
          </Group>
          )}
        </section>
      ))}
    </>
  );
}

// ---------------------------------------------------------------- Paper

const PAPER_MONTHS = [['Juli', 410], ['Aug.', 366], ['Sept.', 742], ['Okt.', 508], ['Nov.', 487], ['Dez.', 612]].map(([label, value]) => ({ label: label as string, value: value as number }));

export function PaperHome({ open }: ListProps) {
  // Overview: the main column (figures, AI place, two columns of boxes) and a side column with what
  // Paper noticed; one column on a phone, the side column under the main.
  // New documents by button or dropped anywhere on the page: on top of the inbox, read for a moment
  const [added, setAdded] = useState<{ id: number; name: string }[]>([]);
  const [reading, setReading] = useState(false);
  const add = (files: File[]) => {
    setReading(true);
    setAdded((all) => [...files.map((f, i) => ({ id: all.length + files.length - i, name: f.name })), ...all]);
    setTimeout(() => { setReading(false); toast(files.length === 1 ? 'Dokument gelesen' : `${files.length} Dokumente gelesen`); }, 900);
  };
  const rules = { accept: '.pdf,image/*', multiple: true } as const;
  const { over } = useFileDrop(add, { ...rules, disabled: reading });
  return (
    <PageLayout
      main={<>
        <StatBand hero boxed items={[{ label: 'Im Eingang', value: 8, tone: 'neutral', icon: 'inbox', color: 1 }, { label: 'Diese Woche', value: 2, tone: 'neutral', icon: 'calendar', color: 5 }, { label: 'Überfällig', value: 1, tone: 'negative', icon: 'alert', color: 'accent' }]} />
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
            <SectionHead title="Eingang" count={8 + added.length} large action={<Button variant="secondary" size="small" icon="check" onClick={() => toast('8 abgelegt')}>8 ablegen</Button>} />
            <Group>
              {added.map((d) => <Row key={d.id} title={d.name} subtitle={['heute', 'von diesem Gerät']} unread lead={<PageLead />} onClick={open} />)}
              <Row title="Rechnung Strom" subtitle={['12.10.', 'Example Energie AG']} unread lead={<PageLead />} onClick={open}
                endAction={<Button variant="secondary" size="small" onClick={() => toast('Abgelegt')}>Ablegen</Button>} />
              <Row title="Mietvertrag Nachtrag" subtitle={['11.10.', 'Beispiel Immobilien']} unread lead={<PageLead />} onClick={open}
                endAction={<Button variant="secondary" size="small" onClick={() => toast('Abgelegt')}>Ablegen</Button>} />
              <Row title="Krankenkasse Prämie" subtitle={['10.10.', 'Beispiel Versicherung']} lead={<PageLead />} value={<Amount value={412.3} unit="CHF" />} onClick={open}
                after={<SuggestCard kind="Ablage" to="Geld & Verträge › Versicherungen" actions={<><Button variant="primary" size="small" onClick={() => toast('Abgelegt')}>Ablegen</Button><Button variant="text" size="small" onClick={() => toast('Ändern')}>Ändern</Button></>} />} />
            </Group>
            <div className="lab-addfiles">
              <FileButton {...rules} onFiles={add} busy={reading}>{reading ? 'Paper liest …' : 'Dokument hinzufügen'}</FileButton>
              <span className="lab-addfiles__or">oder hierher ziehen</span>
            </div>
            <DropHint show={over} title="Dokumente hier ablegen" text="PDF und Bilder. Paper liest sie und schlägt die Ablage vor." />
          </section>
          {/* Two more blocks: a wide screen (27") shows four columns instead of empty space */}
          <section>
            <SectionHead title="Zu prüfen" count={3} large />
            <Group>
              <Row title="Steuerbescheid 2025" subtitle={['Steueramt Beispiel', 'Betrag weicht ab']} lead={<IconChip icon="landmark" color={8} />} meta="seit 2 Tagen" metaTone="warning" onClick={open} />
              <Row title="Nebenkosten 2025" subtitle={['Beispiel Immobilien', 'Nachzahlung']} lead={<IconChip icon="house" color={5} />} value={<Amount value={-218.4} unit="CHF" />} onClick={open} />
              <Row title="Zahnarzt Rechnung" subtitle={['Praxis Beispiel', 'an die Kasse?']} lead={<IconChip icon="heart" color={4} />} value={<Amount value={-180} unit="CHF" />} onClick={open} />
            </Group>
          </section>
          <section>
            <SectionHead title="Zuletzt abgelegt" count={3} large />
            <Group>
              <Row title="Lohnausweis 2025" subtitle={['Steuern › 2025', 'vor 1 Std.']} lead={<IconChip icon="receipt" color={6} />} onClick={open} />
              <Row title="Hausrat-Police" subtitle={['Versicherungen', 'gestern']} lead={<IconChip icon="shield" color={2} />} onClick={open} />
              <Row title="Mietvertrag Wohnung" subtitle={['Wohnen › Miete', 'Mo']} lead={<IconChip icon="house" color={5} />} onClick={open} />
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
          <SectionHead title="Rechnungen je Monat" total={<Amount value={612} unit="CHF" decimals={0} />} />
          <div className="ds-pane"><Bars label="Rechnungen je Monat" color={3} format={(v) => `CHF ${formatAmount(v, { decimals: 0 })}`} items={PAPER_MONTHS} /></div>
        </section>
        <section>
          <SectionHead title="Verträge" count={2} />
          <Group>
            <Row title="Mobilfunk Beispiel" subtitle="verlängert sich am 1. März" lead={<IconChip icon="send" color={6} />} value={<Amount value={-29} unit="CHF" />} onClick={open} />
            <Row title="Streaming Beispiel" subtitle="monatlich kündbar" lead={<IconChip icon="tv" color={5} />} value={<Amount value={-12.9} unit="CHF" />} onClick={open} />
          </Group>
        </section>
      </>} />
  );
}

const PAPER_DOCS = [
  { t: 'Stromrechnung Dezember', s: ['Example Energie AG', 'Rechnung'], v: 142.3, c: 3 as const, i: 'zap', in: '2. Dez.', via: 'per Mail', due: '4. Jan. 2027', folder: 'Geld & Verträge › Strom', pages: 2, status: { tone: 'warning' as const, text: 'offen' },
    summary: 'Abschlag für Dezember, Zähler 7. Der Betrag ist gleich wie im November; die Zahlung ist bis 4. Januar fällig und noch nicht im Konto gebucht.' },
  { t: 'Mietvertrag Wohnung', s: ['Beispiel Immobilien', 'Vertrag'], c: 5 as const, i: 'house', in: '14. Nov.', via: 'gescannt', folder: 'Wohnen › Miete', pages: 12, status: { tone: 'positive' as const, text: 'gültig' },
    summary: 'Unbefristeter Vertrag für die 3½-Zimmer-Wohnung, Kündigungsfrist drei Monate auf Ende März, Juni oder September. Nebenkosten pauschal.' },
  { t: 'Lohnausweis 2025', s: ['Acme AG', 'Steuer'], c: 6 as const, i: 'receipt', in: '28. Nov.', via: 'per Mail', folder: 'Steuern › 2025', pages: 1,
    summary: 'Jahreslohn mit Spesen und Pensionskassen-Beiträgen. Paper hat ihn der Steuererklärung 2025 zugeordnet.' },
  { t: 'Hausrat-Police', s: ['Beispiel Versicherung', 'Versicherung'], v: 386, c: 2 as const, i: 'shield', in: '3. Nov.', via: 'gescannt', due: '31. Dez. 2026', folder: 'Versicherungen › Hausrat', pages: 4, status: { tone: 'warning' as const, text: 'endet bald' },
    summary: 'Hausrat und Privathaftpflicht, Versicherungssumme 80’000. Der Vertrag endet am 31. Dezember, wenn er nicht verlängert wird.' },
];

export function PaperList({ open }: ListProps) {
  const bp = useBreakpoint();
  const split = bp === 'split' || bp === 'wide';
  const [picked, setPicked] = useState('Stromrechnung Dezember');
  const [q, setQ] = useState('');
  const [chips, setChips] = useState(['offen']);
  const toggle = (c: string) => setChips((cs) => (cs.includes(c) ? cs.filter((x) => x !== c) : [...cs, c]));
  const docs = PAPER_DOCS.filter((d) => d.t.toLowerCase().includes(q.toLowerCase()));
  const doc = PAPER_DOCS.find((d) => d.t === picked) ?? PAPER_DOCS[0];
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
              swipe={{ start: [{ label: 'Erledigt', icon: 'check', tone: 'positive', onAction: () => toast('Erledigt') }], end: [{ label: 'Archiv', icon: 'archive', tone: 'neutral', onAction: () => toast('Archiviert', ARCHIVED) }] }} />
          ))}
        </Group>
      ) : <EmptyState icon="search" title="Nichts gefunden" text="Andere Wörter oder weniger Filter versuchen." />}
      <MonthHead title="November 2026" count={2} />
      <Group>
        <Row title="Zahnarzt Rechnung" subtitle={['Praxis Beispiel', 'Gesundheit']} lead={<IconChip icon="heart" color={4} />} value={<Amount value={180} unit="CHF" />} onClick={open} />
        <Row title="Parkbewilligung" subtitle={['Stadt Beispiel', 'Amtliches']} lead={<IconChip icon="landmark" color={8} />} onClick={open} />
      </Group>
      <LongTail open={open} words={['Rechnung', 'Police', 'Bescheid', 'Quittung', 'Vertrag']} unit="CHF" icon="file" />
    </>
  );
  // From the split breakpoint the chosen document stays beside the list
  return (
    // ?split=panes: list and detail as two columns with their own scrollers (a reader, v1.25)
    <SplitView label="Gewähltes Dokument" panes={new URLSearchParams(location.search).get('split') === 'panes'} list={list} detail={(
      <>
        <Hero over={<><IconChip icon={doc.i} color={doc.c} size="sm" /> {doc.s[1]}</>} title={doc.t} sub={`eingegangen am ${doc.in}`} tags={doc.status ? <Status pill tone={doc.status.tone}>{doc.status.text}</Status> : undefined}
          actions={<><Button variant="secondary" icon="share" onClick={() => toast('Geteilt')}>Teilen</Button><Button variant="primary" icon="check" onClick={() => toast('Erledigt')}>Erledigt</Button></>} />
        {/* The detail's own columns by its width: one beside a narrow list, the facts beside the
            text on a wide screen, the history as a third column on 27" */}
        <PageLayout variant="detail"
          main={<><PagePreview src={doc.t.startsWith('Stromrechnung') ? './doc-invoice.svg' : undefined} label={`${doc.t} öffnen`} note={doc.pages === 1 ? '1 Seite' : `${doc.pages} Seiten`} onClick={() => toast('Dokument')} /><p className="lab-prose">{doc.summary}</p></>}
          aside={<section>
            <SectionHead title="Angaben" />
            <KeyValue items={[
              { label: 'Absender', value: doc.s[0] },
              { label: 'Art', value: doc.s[1] },
              ...(doc.v != null ? [{ label: 'Betrag', value: <Amount value={doc.v} unit="CHF" /> }] : []),
              ...(doc.due ? [{ label: 'Fällig', value: doc.due }] : []),
              { label: 'Ablage', value: doc.folder },
              { label: 'Seiten', value: String(doc.pages) },
            ]} />
          </section>}
          extra={<section>
            <SectionHead title="Verlauf" />
            <Group>
              <Row title="Eingegangen" subtitle={[doc.in, doc.via]} lead={<IconChip icon={doc.via === 'per Mail' ? 'mail' : 'scan'} color="neutral" />} />
              <Row title="Von Paper abgelegt" subtitle={doc.folder} lead={<IconChip icon="folder" color="neutral" />} />
            </Group>
          </section>} />
      </>
    )} />
  );
}

export function PaperDetail({ titleRef, actions }: DetailProps) {
  // Detail alone: the head and the document in the reading column (its actions end on its edge),
  // the facts beside it, links and history as a third block.
  return (
    <>
      <PageLayout variant="detail"
        main={<>
          <Hero titleRef={titleRef} over={<><IconChip icon="file" color={3} size="sm" /> Rechnung · Example Energie AG</>} title="Stromrechnung Dezember" value={<Amount value={142.3} unit="CHF" />} sub="fällig am 4. Januar" tags={<Status pill tone="accent">offen</Status>} actions={actions} />
          <PagePreview src="./doc-invoice.svg" label="Stromrechnung Dezember öffnen, Seite 1 von 2" note="2 Seiten" onClick={() => toast('Dokument')} />
          <section>
            <SectionHead title="Zusammenfassung" />
            <Group><li className="lab-pad lab-prose">Abschlag für Dezember, Zähler 7. Der Betrag ist gleich wie im November; die Zahlung ist bis 4. Januar fällig und noch nicht im Konto gebucht. Paper hat die Rechnung dem Vertrag „Strom Wohnung“ zugeordnet.</li></Group>
          </section>
          <section>
            <SectionHead title="Rechnungen davor" count={3} action={<TextAction onClick={() => toast('Vergleich')}>Vergleichen</TextAction>} />
            <Group>
              <Row title="Stromrechnung November" subtitle={['2. Nov.', 'bezahlt']} lead={<PageLead />} value={<Amount value={142.3} unit="CHF" />} onClick={() => toast('November')} />
              <Row title="Stromrechnung Oktober" subtitle={['1. Okt.', 'bezahlt']} lead={<PageLead />} value={<Amount value={138.9} unit="CHF" />} onClick={() => toast('Oktober')} />
              <Row title="Jahresabrechnung 2025" subtitle={['15. Jan.', 'Gutschrift']} lead={<PageLead />} value={<Amount value={64.2} unit="CHF" tone="positive" />} onClick={() => toast('Jahresabrechnung')} />
            </Group>
          </section>
        </>}
        aside={(<>
          <section>
            <SectionHead title="Angaben" />
            <KeyValue items={[
              { label: 'Absender', value: 'Example Energie AG' },
              { label: 'Betrag', value: <Amount value={142.3} unit="CHF" /> },
              { label: 'Fällig', value: '4. Jan. 2027', edit: true, onClick: () => toast('Datum ändern') },
              { label: 'Ablage', value: 'Geld & Verträge › Strom' },
              { label: 'Konto', value: 'Privatkonto' },
              { label: 'Zahlungszweck', value: 'Kundennummer 18 4402 991, Rechnung Dezember 2026 für Zähler 7', stack: true },
            ]} />
          </section>
        </>)}
        // Links and history: under the facts beside the text, a third column on 27"
        extra={(<>
          <section>
            <SectionHead title="Verknüpft" count={2} />
            <Group>
              <Row title="Strom Wohnung" subtitle="Vertrag, monatlich" lead={<IconChip icon="zap" color={3} />} onClick={() => toast('Vertrag')} />
              <Row title="Dauerauftrag Strom" subtitle="Privatkonto, am 3." lead={<IconChip icon="repeat" color={1} />} onClick={() => toast('Dauerauftrag')} />
            </Group>
          </section>
          <section>
            <SectionHead title="Verlauf" />
            <Group>
              <Row title="Eingegangen" subtitle="per Mail, 2. Dez." lead={<IconChip icon="mail" color="neutral" />} />
              <Row title="Von Paper abgelegt" subtitle="Geld & Verträge › Strom" lead={<IconChip icon="folder" color="neutral" />} />
            </Group>
          </section>
        </>)} />
    </>
  );
}

// ---------------------------------------------------------------- Finance

const PERIODS: Array<{ value: Period; label: string }> = [{ value: '1m', label: '1 M' }, { value: '1y', label: '1 J' }, { value: '5y', label: '5 J' }, { value: 'all', label: 'Alles' }];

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

const euro = (v: number) => `${formatAmount(v, { decimals: 0 })} €`;
const longDay = (d: Date) => d.toLocaleDateString('de-CH', { day: 'numeric', month: 'long', year: 'numeric' });

/** The net worth and its course. A component of its own: a finger on the course redraws the figure
 *  and the chart, not the page's lists. */
function WealthFigure() {
  const [period, setPeriod] = useState<Period>('1y');
  const [read, setRead] = useState<ChartReading | null>(null);
  const points = useMemo(() => netWorth(period), [period]);
  const now = points[points.length - 1]!.value!, change = now - points[0]!.value!;
  return (
    <Figure label="Nettovermögen" tools={<Segment inline label="Zeitraum" value={period} onChange={(p) => setPeriod(p as Period)} options={PERIODS} />}
      value={<Amount value={read?.value ?? now} unit="€" hero decimals={0} />}
      delta={read ? longDay(read.date) : <><Amount value={change} unit="€" tone={change < 0 ? 'negative' : 'positive'} signed decimals={0} /> {PERIOD_WORDS[period]}</>}>
      <LineChart label="Nettovermögen" points={points} area format={euro} onRead={setRead} />
    </Figure>
  );
}

const FINANCE_BUDGETS = [{ cat: 'Lebensmittel', spent: 101, of: 420 }, { cat: 'Ausgehen', spent: 141, of: 150 }, { cat: 'Mobilität', spent: 20, of: 170 }];
/** A month's everyday expenses by category (without housing), the largest first (month as in Date). */
const spentBy = (month: number) => Object.keys(CATEGORIES).map((label) => ({ label, value: -Math.round(sum(BOOKINGS.filter((b) => b.cat === label && b.value < 0 && b.date.getMonth() === month))), color: CATEGORIES[label]!.color as SeriesColor }))
  .filter((p) => p.value > 0 && p.label !== 'Wohnen').sort((a, b) => b.value - a.value);

export function FinanceHome({ open }: ListProps) {
  const [view, setView] = useState('uebersicht');
  // Like the app today: all account groups in the main column (everyday, savings, depot and
  // pension), the month's free budget and the next payments beside it.
  return (
    <>
      <ViewSwitch label="Sichten" value={view} onChange={setView} items={[{ value: 'uebersicht', label: 'Gesamt' }, { value: 'konten', label: 'Konten' }, { value: 'depot', label: 'Depot' }, { value: 'plan', label: 'Plan' }]} />
      <PageLayout
        main={<>
          <WealthFigure />
          {/* The AI's suggestion as in Paper: the main action filled, the second a clear text button */}
          <SuggestCard kind="Kategorie" from="Sonstiges" to="Mobilität › Bahn" source="2 Buchungen von Bahn"
            actions={<><Button variant="primary" size="small" onClick={() => toast('Übernommen')}>Übernehmen</Button><Button variant="text" size="small" onClick={() => toast('Ändern')}>Ändern</Button></>} />
          {/* All account groups in columns balanced by height: one beside the sidebar, more on a
              wide screen (no 1800 px list), every column level at the top */}
          <Stacks>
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
              <Row title="Depot Broker" subtitle="5 ETF · Kurse bis 06.12.2026" lead={<IconChip icon="trending" color={1} />} value={<Amount value={98420} decimals={0} />} meta="+1,2 % heute" metaTone="positive" onClick={open} />
              <Row title="Pensionskasse Beispiel" subtitle="Stand 31.12.2025" lead={<IconChip icon="landmark" color={5} />} value={<Amount value={41980} decimals={0} />} onClick={open} />
              <Row title="Säule 3a Beispiel" subtitle="2 Konten" lead={<IconChip icon="piggy" color={4} />} value={<Amount value={10263} decimals={0} />} onClick={open} />
            </Group>
          </section>
          <section>
            <SectionHead title="Kredite" total={<Amount value={-12400} decimals={0} />} />
            <Group>
              <Row title="Autokredit Beispiel" subtitle="noch 31 Raten" lead={<IconChip icon="fuel" color={3} />} value={<Amount value={-12400} decimals={0} />} onClick={open} />
            </Group>
          </section>
          </Stacks>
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
            <SectionHead title="Alltag im November" total={<Amount value={sum(BOOKINGS.filter((b) => b.date.getMonth() === 10 && b.value < 0 && b.cat !== 'Wohnen'))} decimals={0} />} />
            <div className="ds-pane"><ShareBar label="Ausgaben November ohne Wohnen" parts={spentBy(10)} format={(v, p) => `${formatAmount(v, { decimals: 0 })} € · ${p} %`} /></div>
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
              {FINANCE_BUDGETS.map((b) => (
                <Row key={b.cat} title={b.cat} subtitle={`noch ${formatAmount(b.of - b.spent, { decimals: 0 })} €`} lead={<IconChip {...CATEGORIES[b.cat]!} />} value={<Amount value={b.spent} decimals={0} />} meta={`von ${b.of}`} onClick={open}
                  after={<Progress value={b.spent / b.of} tone={b.spent / b.of > 0.9 ? 'warning' : undefined} label={`${b.cat}, ausgegeben`} />} />
              ))}
            </Group>
          </section>
        </>} />
    </>
  );
}

const FINANCE_TABS = [
  { id: 'alle', label: 'Alle', has: () => true },
  { id: 'ein', label: 'Einnahmen', has: (b: Booking) => b.value > 0 },
  { id: 'aus', label: 'Ausgaben', has: (b: Booking) => b.value < 0 },
  { id: 'fix', label: 'Fixkosten', has: (b: Booking) => b.cat === 'Wohnen' },
  { id: 'fun', label: 'Freizeit', has: (b: Booking) => b.cat === 'Freizeit' || b.cat === 'Ausgehen' },
];

export function FinanceList({ open }: ListProps) {
  const [tab, setTab] = useState('alle');
  const bp = useBreakpoint();
  const wide = bp !== 'phone' && bp !== 'tablet';
  const rows = BOOKINGS.filter(FINANCE_TABS.find((t) => t.id === tab)!.has);
  const months = groupBy(rows, (b) => monthName(b.date));
  // The last month that is over: its figures are whole
  const november = BOOKINGS.filter((b) => b.date.getMonth() === 10);
  const income = sum(november.filter((b) => b.value > 0));
  const spent = sum(november.filter((b) => b.value < 0));
  const december = BOOKINGS.filter((b) => b.date.getMonth() === 11);
  const total = -sum(december);
  const share = (of: 'cat' | 'account') => [...new Set(december.map((b) => b[of]))].map((name) => {
    const mine = december.filter((b) => b[of] === name);
    return { name, count: mine.length, value: sum(mine) };
  }).sort((a, b) => a.value - b.value);
  const side = wide && (
    // A page with one list: beside it the month by category and account (a wide screen shows a
    // column of its own instead of a 1600 px table)
    <>
      <section>
        <SectionHead title="Kategorien Dezember" />
        <Group>
          {share('cat').map((c) => <Row key={c.name} title={c.name} subtitle={`${Math.round((-c.value / total) * 100)} %`} lead={<IconChip {...CATEGORIES[c.name]!} />} value={<Amount value={-c.value} decimals={0} />} after={<Progress value={-c.value / total} label={c.name} />} />)}
        </Group>
      </section>
      <section>
        <SectionHead title="Konten Dezember" />
        <Group>
          {share('account').map((a) => <Row key={a.name} title={a.name} subtitle={a.count === 1 ? '1 Buchung' : `${a.count} Buchungen`} lead={<IconChip icon={a.name === 'Karte' ? 'card' : 'landmark'} color={a.name === 'Karte' ? 1 : 5} />} value={<Amount value={a.value} decimals={0} />} onClick={open} />)}
        </Group>
      </section>
    </>
  );
  const month = <>
      <Tabs label="Sichten" value={tab} onChange={setTab} items={FINANCE_TABS.map((t) => ({ id: t.id, label: t.label, count: t.id === 'alle' ? BOOKINGS.length : undefined }))} />
      <StatBand boxed items={[{ label: 'Einnahmen Nov.', icon: 'arrowDownLeft', color: 2, value: <Amount value={income} decimals={0} />, tone: 'neutral' }, { label: 'Ausgaben Nov.', icon: 'arrowUpRight', color: 3, value: <Amount value={spent} decimals={0} />, tone: 'neutral' }, { label: 'Gespart', icon: 'piggy', color: 1, tone: 'neutral', value: `${Math.round(((income + spent) / income) * 100)} %` }]} />
      {months.map((m) => (
        <section key={m.name}>
          <MonthHead title={m.name} count={m.rows.length} side={<Amount value={sum(m.rows)} unit="€" tone={tone(sum(m.rows))} />} />
          {wide ? (
            <Table label={`Buchungen ${m.name}`} rowKey={(r) => r.id} onRow={open} rows={m.rows} columns={[
              { id: 'day', head: 'Datum', width: 'date', cell: (r) => shortDay(r.date) },
              { id: 'title', head: 'Buchung', cell: (r) => r.title, wrap: true },
              { id: 'cat', head: 'Kategorie', width: 'medium', drop: 2, cell: (r) => <span className="lab-cat"><IconChip {...CATEGORIES[r.cat]!} size="sm" />{r.cat}</span> },
              { id: 'account', head: 'Konto', width: 'short', drop: 1, cell: (r) => r.account },
              { id: 'value', head: 'Betrag', num: true, width: 'amount', cell: (r) => <Amount value={r.value} unit="€" tone={tone(r.value)} /> },
            ]} />
          ) : groupBy(m.rows, (b) => dayName(b.date)).map((d) => (
            <Fragment key={d.name}>
              <DayHead title={d.name} sum={d.rows.length > 1 ? <Amount value={sum(d.rows)} /> : undefined} />
              <Group>
                {d.rows.map((b) => (
                  <Row key={b.id} title={b.title} subtitle={[b.cat, b.account]} lead={<IconChip icon={CATEGORIES[b.cat]!.icon} color={CATEGORIES[b.cat]!.color} />}
                    value={<Amount value={b.value} tone={tone(b.value)} />} meta={b.time} onClick={open}
                    swipe={{ end: [{ label: 'Archiv', icon: 'archive', tone: 'neutral', onAction: () => toast('Archiviert', ARCHIVED) }] }} />
                ))}
              </Group>
            </Fragment>
          ))}
        </section>
      ))}
    </>;
  return side ? <PageLayout main={month} aside={side} /> : month;
}

/** The account's head and course: balance, day and period follow the finger. */
function AccountHead({ titleRef, actions, masked, setMasked }: DetailProps & { masked: boolean; setMasked: (on: boolean) => void }) {
  const [period, setPeriod] = useState<Period>('1y');
  const [read, setRead] = useState<ChartReading | null>(null);
  const points = useMemo(() => account(period), [period]);
  const now = points[points.length - 1]!.value!;
  return (
    <>
      <Hero titleRef={titleRef} over="Beispielbank · CH93 0000 0000 0000 0" title="Privatkonto" value={<Amount value={read?.value ?? now} unit="€" masked={masked} />} sub={read ? longDay(read.date) : 'Saldo heute'} actions={actions}
        jumps={<Button size="small" variant="secondary" icon="eyeOff" onClick={() => setMasked(!masked)}>{masked ? 'Zeigen' : 'Tarnen'}</Button>} />
      <section className="lab-course">
        <LineChart label="Saldo Privatkonto" points={points} step area masked={masked} format={(v) => `${formatAmount(v)} €`} onRead={setRead} />
        <Segment label="Zeitraum" value={period} onChange={(p) => setPeriod(p as Period)} options={PERIODS.filter((p) => p.value !== 'all')} />
      </section>
    </>
  );
}

export function FinanceDetail({ titleRef, actions }: DetailProps) {
  const [open, toggle] = useStoredToggle('lab-fin-detail', true);
  const [masked, setMasked] = useState(false);
  return (
    // The title in the main column: the side column starts at the title's height; a detail page
    // keeps the reading column (no 1800 px booking list on a wide screen)
    <PageLayout variant="detail"
        main={<>
          <AccountHead titleRef={titleRef} actions={actions} masked={masked} setMasked={setMasked} />
          <section>
            <SectionHead title="Letzte Buchungen" count={3} fold={{ open, onToggle: toggle, controls: 'lab-fin-rows' }} total={<Amount value={-188.9} />} totalTone="negative" />
            {open && (
              <div id="lab-fin-rows">
                <Group>
                  <Row title="Supermarkt Beispiel" subtitle="Lebensmittel" lead={<IconChip icon="cart" color={3} />} value={<Amount value={-42.1} masked={masked} />} />
                  <Row title="Apotheke" subtitle="Gesundheit" lead={<IconChip icon="heart" color={2} />} value={<Amount value={-26.8} masked={masked} />} />
                  <Row title="Strom" subtitle="Wohnen" lead={<IconChip icon="zap" color={6} />} value={<Amount value={-120} masked={masked} />} />
                </Group>
              </div>
            )}
          </section>
        </>}
        aside={<>
          <section>
            <SectionHead title="Konto" />
            <KeyValue label="Konto" items={[{ label: 'Inhaber', value: 'Sam Lee' }, { label: 'Abruf', value: 'täglich 06:00' }, { label: 'Notiz', value: 'Haushalt und Fixkosten', edit: true, onClick: () => toast('Notiz bearbeiten') }]} />
          </section>
          <section>
            <SectionHead title="Übrig je Monat" total={<Amount value={sum(BOOKINGS.filter((b) => b.date.getMonth() === 10))} decimals={0} signed />} />
            <div className="ds-pane"><Bars label="Übrig je Monat" color={2} format={euro} items={[7, 8, 9, 10].map((m) => ({ label: new Date(2026, m, 1).toLocaleDateString('de-CH', { month: 'short' }), value: Math.round(sum(BOOKINGS.filter((b) => b.date.getMonth() === m))) }))} /></div>
          </section>
          <section>
            <SectionHead title="Regelmässig" count={3} />
            <Group>
              <Row title="Lohn" subtitle="am 25." lead={<IconChip {...CATEGORIES.Einkommen!} />} value={<Amount value={6200} decimals={0} tone="positive" masked={masked} />} />
              <Row title="Miete" subtitle="am 1." lead={<IconChip {...CATEGORIES.Wohnen!} />} value={<Amount value={-1850} decimals={0} masked={masked} />} />
              <Row title="Strom" subtitle="am 14." lead={<IconChip icon="zap" color={6} />} value={<Amount value={-142} decimals={0} masked={masked} />} />
            </Group>
          </section>
        </>} />
  );
}

// ---------------------------------------------------------------- Omni

// Omni's week: Monday 30 Nov to Sunday 6 Dec, today Sunday. Each day its timed entries (the free
// windows between them follow), the all-day ones and whether a focus step or something due is on it.
interface OmniEntry { time?: string; until?: string; title: string; where?: string }
interface OmniDay { id: string; short: string; long: string; n: string; entries: OmniEntry[]; step?: boolean; due?: boolean }
const OMNI_WEEK: OmniDay[] = [
  { id: 'mo', short: 'Mo', long: 'Montag, 30. Nov.', n: '30', step: true, entries: [{ time: '08:30', until: '09:15', title: 'Elterngespräch', where: 'Schule Beispiel' }, { time: '17:00', until: '18:00', title: 'Lauftreff', where: 'Sportplatz' }] },
  { id: 'di', short: 'Di', long: 'Dienstag, 1. Dez.', n: '1', entries: [{ time: '12:00', until: '13:00', title: 'Mittag mit Alex' }] },
  { id: 'mi', short: 'Mi', long: 'Mittwoch, 2. Dez.', n: '2', due: true, entries: [{ title: 'Kehrichtabfuhr' }, { time: '19:00', until: '21:00', title: 'Chorprobe', where: 'Gemeindesaal' }] },
  { id: 'do', short: 'Do', long: 'Donnerstag, 3. Dez.', n: '3', entries: [] },
  { id: 'fr', short: 'Fr', long: 'Freitag, 4. Dez.', n: '4', step: true, entries: [{ time: '09:30', until: '10:15', title: 'Zahnarzt', where: 'Praxis Beispiel' }, { time: '16:00', until: '16:30', title: 'Paket abholen', where: 'Post Beispielstrasse' }] },
  { id: 'sa', short: 'Sa', long: 'Samstag, 5. Dez.', n: '5', entries: [{ time: '10:00', until: '12:00', title: 'Markt' }] },
  { id: 'so', short: 'So', long: 'Sonntag, 6. Dez.', n: '6', due: true, entries: [{ title: 'Teamsitzung Quartalsplanung' }, { title: 'Schwimmkurs' }, { time: '11:09', title: 'Jetzt' }, { time: '15:30', until: '18:00', title: 'Elternabend', where: 'Schule Beispiel' }] },
];
const OMNI_TODAY = 'so';

/** The day as a time line: all-day entries, then the timed ones with the free windows between them
 *  (from 08:00 to 21:00), today with a Now line. */
function DayLine({ day, open }: { day: OmniDay; open: () => void }) {
  const allDay = day.entries.filter((e) => !e.time);
  const timed = day.entries.filter((e) => e.time);
  const rows: Array<{ key: string; time: string; kind: 'entry' | 'now' | 'free'; e?: OmniEntry; until?: string; text?: string }> = [];
  const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const span = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} Std${m % 60 ? ` ${m % 60} Min` : ''}` : `${m} Min`);
  let at = mins(timed[0]?.title === 'Jetzt' ? timed[0].time! : '08:00');
  for (const e of timed) {
    const from = mins(e.time!);
    if (from - at >= 60) rows.push({ key: `f${at}`, time: fmt(at), kind: 'free', text: `${span(from - at)} frei`, until: fmt(from) });
    // Now: the free time starts at the next half hour (Omni rounds the same way)
    if (e.title === 'Jetzt') { rows.push({ key: 'now', time: e.time!, kind: 'now' }); at = Math.ceil(from / 30) * 30; continue; }
    rows.push({ key: e.title, time: e.time!, kind: 'entry', e });
    at = Math.max(at, mins(e.until ?? e.time!));
  }
  if (21 * 60 - at >= 60) rows.push({ key: 'fend', time: fmt(at), kind: 'free', text: `${span(21 * 60 - at)} frei`, until: '21:00' });
  return (
    <Group className="lab-daygroup" label={day.long}>
      {allDay.map((e) => <Row key={e.title} title={e.title} lead={<span className="lab-time">Ganztägig</span>} onClick={open} />)}
      {rows.map((r) => r.kind === 'now' ? <Row key={r.key} title={<span className="lab-now">Jetzt</span>} lead={<span className="lab-time lab-time--now">{r.time}</span>} />
        : r.kind === 'free' ? <Row key={r.key} title={r.text} lead={<span className="lab-time">{r.time}</span>} meta={`bis ${r.until}`} metaTone="warning" />
          : <Row key={r.key} title={r.e!.title} subtitle={[r.e!.until ? `bis ${r.e!.until}` : null, r.e!.where].filter(Boolean)} lead={<span className="lab-time">{r.time}</span>} onClick={open} />)}
      {!allDay.length && !timed.length && <li className="lab-pad lab-muted">Keine Termine, der ganze Tag ist frei.</li>}
    </Group>
  );
}

/** Monday to Sunday as buttons: the weekday, the date, the number of entries and the marks (focus
 *  step, something due); the chosen day shows in the day line, today in the accent. */
function WeekStrip({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  return (
    <>
      <div className="lab-week" role="group" aria-label="Woche wählen">
        {OMNI_WEEK.map((d) => {
          const n = d.entries.filter((e) => e.title !== 'Jetzt').length;
          return (
            // design-allow: a day of the week strip, no block of the kit. The name starts with the visible text (Mo 30 2), the rest for screen readers
            <button key={d.id} type="button" className="lab-week__day" aria-pressed={d.id === value} aria-current={d.id === OMNI_TODAY ? 'date' : undefined} onClick={() => onChange(d.id)}>
              <span>{d.short}</span>
              <b>{d.n}</b>
              <span className="lab-week__count">{n || '–'}</span>
              <span className="lab-week__marks" aria-hidden="true">{d.step && <i />}{d.due && <i data-due="" />}</span>
              <span className="ds-sr">{`: ${d.long}, ${n === 1 ? '1 Termin' : `${n} Termine`}${d.step ? ', Fokus-Schritt' : ''}${d.due ? ', etwas fällig' : ''}`}</span>
            </button>
          );
        })}
      </div>
      <p className="lab-week__legend"><span><span className="lab-week__count">2</span>Termine</span><span><i />Fokus-Schritt</span><span><i data-due="" />Fällig</span></p>
    </>
  );
}

// Who a task is for: the filter Alle / Ich / Familie / Arbeit / Haus / Auto counts and filters these
const OMNI_REVIEW = [
  { id: 'steuer', title: 'Steuererklärung einreichen', sub: 'Belege für die Nebenkosten fehlen', icon: 'file', color: 3, meta: 'Frist Freitag', area: 'ich' },
  { id: 'auto', title: 'Autoservice-Termin vereinbaren', sub: 'Garage Beispiel', icon: 'fuel', color: 1, area: 'auto' },
  { id: 'dach', title: 'Offerte für die Dachrinne einholen', sub: 'zwei Firmen angefragt', icon: 'house', color: 2, area: 'haus' },
] as const;
const OMNI_NEXT = [
  { id: 'strom', title: 'Stromanbieter wechseln', sub: 'Drei Offerten vergleichen', area: 'haus' },
  { id: 'geschenke', title: 'Weihnachtsgeschenke planen', sub: 'Liste für die Familie schreiben', area: 'fam' },
  { id: 'winter', title: 'Winter vorbereiten', sub: 'Heizung entlüften, Gartenschlauch versorgen', area: 'haus' },
  { id: 'velo', title: 'Velo in den Service bringen', sub: 'aus KW 48', area: 'ich' },
  { id: 'abschluss', title: 'Jahresabschluss vorbereiten', sub: 'Belege an die Treuhand', area: 'arbeit' },
] as const;
const OMNI_AREAS = [
  { id: 'alle', label: 'Alle' }, { id: 'ich', label: 'Ich' }, { id: 'fam', label: 'Familie' }, { id: 'arbeit', label: 'Arbeit' }, { id: 'haus', label: 'Haus' }, { id: 'auto', label: 'Auto' },
] as const;

/** The filter over Today: chips (a clear filter, the default) or text tabs with counts (?omnifilter=tabs). */
function OmniFilter({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const kind = new URLSearchParams(location.search).get('omnifilter') === 'tabs' ? 'tabs' : 'chips';
  const all = [...OMNI_REVIEW, ...OMNI_NEXT];
  const count = (id: string) => (id === 'alle' ? all.length : all.filter((t) => t.area === id).length);
  return kind === 'tabs' ? (
    <Tabs label="Für wen" value={value} onChange={onChange} items={OMNI_AREAS.map((a) => ({ id: a.id, label: a.label, count: count(a.id) }))} />
  ) : (
    <ChipRow label="Für wen">
      {OMNI_AREAS.map((a) => <Chip key={a.id} selected={value === a.id} count={count(a.id)} icon={a.id === 'alle' ? 'listChecks' : undefined} onClick={() => onChange(a.id)}>{a.label}</Chip>)}
    </ChipRow>
  );
}

/** The day on a phone, first thing on the page: the date, the weather, what comes next, the week. */
function TodayHead({ day, setDay }: { day: string; setDay: (id: string) => void }) {
  const d = OMNI_WEEK.find((x) => x.id === day) ?? OMNI_WEEK[6];
  const [weekday, date] = d.long.split(', ');
  const next = d.entries.find((e) => e.time && e.title !== 'Jetzt' && (day !== OMNI_TODAY || e.time > '11:09')) ?? d.entries[0];
  return (
    <section className="ds-pane lab-today" aria-label={d.long}>
      <div className="lab-today__head">
        <p className="lab-today__date"><b>{weekday}</b><span>{date.replace('Nov.', 'November').replace('Dez.', 'Dezember')}</span></p>
        <p className="lab-today__weather"><Icon name="cloudRain" /><b>7°</b><span className="ds-sr">Regen, 11° / 3°</span></p>
      </div>
      <p className="lab-today__next">{next ? <><b>{next.time ?? 'Ganztägig'}</b><span>{next.title}{next.where ? `, ${next.where}` : ''}</span></> : <span>Keine Termine, der ganze Tag ist frei.</span>}</p>
      <WeekStrip value={day} onChange={setDay} />
    </section>
  );
}

export function OmniHome({ open }: ListProps) {
  const [area, setArea] = useState('alle');
  const [day, setDay] = useState(OMNI_TODAY);
  const [done, setDone] = useState<Record<string, boolean>>({ strom: true, geschenke: true });
  const flip = (k: string) => (v: boolean) => setDone((d) => ({ ...d, [k]: v }));
  const shown = <T extends { area: string }>(list: readonly T[]) => list.filter((t) => area === 'alle' || t.area === area);
  const review = shown(OMNI_REVIEW);
  const next = shown(OMNI_NEXT);
  const picked = OMNI_NEXT.filter((t) => done[t.id]).length;
  const d = OMNI_WEEK.find((x) => x.id === day) ?? OMNI_WEEK[6];
  const bp = useBreakpoint();
  const small = bp === 'phone' || bp === 'tablet';
  // `start`: the day column on the left once it stands beside the main; on a phone after the week's blocks (Omni)
  // Like the app today: the day on the left (372: the chosen day's time line, weather, the week
  // strip), the rest on the right (no focus yet, review, next week, agenda, mail). Made-up data.
  return (
    <>
    {small && <TodayHead day={day} setDay={setDay} />}
    <PageLayout start
      aside={<>
        <section>
          <SectionHead title={day === OMNI_TODAY ? 'Der Tag' : d.long} count={day === OMNI_TODAY ? 'jetzt 11:09' : undefined}
            action={day !== OMNI_TODAY ? <TextAction onClick={() => setDay(OMNI_TODAY)}>Heute</TextAction> : undefined} />
          <DayLine day={d} open={open} />
        </section>
        {!small && <>
        <section>
          <SectionHead title="KW 49" count="30. Nov – 6. Dez" />
          <Group>
            <li className="lab-pad lab-weekpad"><WeekStrip value={day} onChange={setDay} /></li>
          </Group>
        </section>
        <section>
          <SectionHead title="Wetter" />
          <Group>
            <li className="lab-pad">
              <div className="lab-weather"><Icon name="cloudRain" /><span className="lab-weather__temp">7°</span><span><strong>Regen</strong><span className="lab-muted">11° / 3°, Regen 60 %</span></span></div>
              <ol className="lab-days" aria-label="Die nächsten Tage">
                {[['Mo', 'cloud', '10°'], ['Di', 'cloudRain', '9°'], ['Mi', 'cloud', '8°'], ['Do', 'sun', '6°']].map(([dd, i, t]) => (
                  <li key={dd}><span>{dd}</span><span><Icon name={i} />{t}</span></li>
                ))}
              </ol>
            </li>
          </Group>
        </section>
        </>}
      </>}
      main={<>
        <OmniFilter value={area} onChange={setArea} />
        {/* All blocks in columns balanced by height: each section stays whole and goes under the
            column that ends highest (no hole under a short block beside a tall one, every column
            level at the top), one on a phone, more on a wide screen */}
        <Stacks>
        {review.length > 0 && (
          <section>
            <SectionHead title="Rückblick KW 49" count={`${review.length} offen`} action={<Button variant="secondary" size="small" onClick={() => toast('Durchgehen')}>Durchgehen</Button>} />
            <Group>
              {review.map((t) => <Row key={t.id} title={t.title} subtitle={t.sub} lead={<IconChip icon={t.icon} color={t.color} soft />} meta={'meta' in t ? t.meta : undefined} metaTone="warning" onClick={open} />)}
            </Group>
          </section>
        )}
        {next.length > 0 && (
          <section>
            {/* The actions do not fit beside the head on a phone: they are the box's foot (Omni today) */}
            {/* The count of chosen tasks in the head (its sum place): the foot keeps its two buttons on one line */}
            <SectionHead title="Deine nächste Woche" count="7.–13. Dez" total={`${Math.min(picked, 3)} von 3`} />
            <Group foot={<>
              <Button variant="primary" size="small" icon="target" onClick={() => toast('Als Fokus übernommen')}>Als Fokus übernehmen</Button>
              <Button variant="quiet" size="small" onClick={() => toast('Anpassen')}>Anpassen</Button>
            </>}>
              {next.map((t) => <Row key={t.id} title={t.title} subtitle={t.sub} check={{ checked: !!done[t.id], onChange: flip(t.id) }} />)}
            </Group>
          </section>
        )}
        <section>
          <SectionHead title="Kein Fokus diese Woche" />
          <Group>
            <li className="lab-pad lab-empty">
              <p className="lab-muted">Wähle bis zu drei Aufgaben für die Woche, und ein Agent bereitet für jede den nächsten Schritt vor.</p>
              <div className="lab-actions">
                <Button variant="primary" icon="target" onClick={() => toast('Fokus wählen')}>Fokus wählen</Button>
                <Button variant="secondary" icon="sparkles" onClick={() => toast('Woche wird geplant')}>Meine Woche planen</Button>
              </div>
            </li>
          </Group>
        </section>
        {!review.length && !next.length && <EmptyState icon="check" title="Nichts für diese Auswahl" text="Für diesen Filter ist diese Woche nichts offen." />}
          <section>
            <SectionHead title="Agenda" count={3} />
            <Group>
              <Row title="Zahnarzt" subtitle={['Fr 09:30', 'Praxis Beispiel']} lead={<IconChip icon="heart" color={4} soft />} end={<Status tone="warning">bald</Status>} onClick={open} />
              <Row title="Paket abholen" subtitle={['Fr 16:00', 'Post Beispielstrasse']} lead={<IconChip icon="basket" color={2} soft />} onClick={open} />
              <Row title="Elternabend" subtitle={['15:30', 'Schule Beispiel']} lead={<IconChip icon="users" color={5} soft />} onClick={open} />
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
          <section>
            <SectionHead title="Agents" count="letzte Runs" />
            <Group>
              <Row title="Planner" subtitle="Schritt für den Autoservice vorbereitet" lead={<IconChip icon="target" color={7} soft />} meta="08:09" onClick={open} />
              <Row title="Mail-Sortierer" subtitle="7 Mails als Vorschlag abgelegt" lead={<IconChip icon="mail" color={6} soft />} meta="07:30" onClick={open} />
            </Group>
          </section>
        </Stacks>
      </>} />
    </>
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
            swipe={{ start: [{ label: 'Gelesen', icon: 'mailOpen', tone: 'accent', onAction: () => toast('Gelesen') }], end: [{ label: 'Später', icon: 'clock', tone: 'warning', onAction: () => toast('Später') }, { label: 'Archiv', icon: 'archive', tone: 'neutral', onAction: () => toast('Archiviert', ARCHIVED) }] }} />
        ))}
      </Group>
      <LongTail open={open} words={['Newsletter', 'Rechnung', 'Einladung', 'Bestellung', 'Termin']} icon="mail" soft />
    </>
  );
  // From the split breakpoint the mail opens beside the list (wide split: list and reader about even)
  return (
    <SplitView variant="wide" label="Gewählte Mail" list={list} detail={(
      <>
        <Hero title={mail.subject}
          actions={<><Button variant="secondary" onClick={() => toast('Als Aufgabe')}>Als Aufgabe</Button><Button variant="primary" icon="reply" onClick={() => toast('Antworten')}>Antworten</Button></>} />
        <div className="lab-sender"><Initials name={mail.from} /><p><b>{mail.from}</b><span className="lab-muted">an dich, {mail.when}</span></p></div>
        <div className="lab-prose lab-letter">
          <p>Guten Tag</p>
          <p>Wir laden Sie herzlich zur Versammlung am Donnerstag um 19 Uhr ein. Sie findet im Gemeindesaal statt, der Eingang ist auf der Hofseite.</p>
          <p>Auf der Liste stehen die Rechnung 2026, das Budget für das neue Jahr und die Wahl von zwei Mitgliedern in den Vorstand. Die Unterlagen folgen eine Woche vorher per Mail.</p>
          <p>Freundliche Grüsse<br />Der Vorstand</p>
        </div>
        <SectionHead title="Aus dieser Mail" />
        <Group>
          <Row title="Termin Donnerstag, 19:00" subtitle="Versammlung" lead={<IconChip icon="calendarPlus" color={1} soft />} endAction={<Button variant="secondary" size="small" onClick={() => toast('Hinzugefügt')}>Hinzufügen</Button>} />
          <Row title="Gemeindesaal" subtitle="Eingang auf der Hofseite" lead={<IconChip icon="mapPin" color={4} soft />} onClick={() => toast('Karte')} />
        </Group>
        <SectionHead title="Anhang" count={1} />
        <Group><Row title="Einladung.pdf" subtitle="2 Seiten" lead={<PageLead />} onClick={() => toast('Anhang')} /></Group>
      </>
    )} />
  );
}

export function OmniDetail({ titleRef, actions }: DetailProps) {
  const [who, setWho] = useState('ich');
  const [note, setNote] = useState('');
  const [steps, setSteps] = useState([{ t: 'Lohnausweis ablegen', s: 'erledigt am 28. Nov.', done: true }, { t: 'Zinsausweise sammeln', s: 'zwei von zwei Banken', done: true }, { t: 'Nebenkosten bei der Verwaltung anfragen', s: 'Antwort bis Mittwoch', done: false }, { t: 'Online einreichen', s: 'eTax, etwa 40 Minuten', done: false }]);
  return (
    <>
      <PageLayout variant="detail"
        main={<>
          <Hero titleRef={titleRef} over="Aufgabe · Haushalt" title="Steuererklärung abgeben" sub="Frist Freitag, 11. Dezember" tags={<Status pill tone="warning" icon="clock">5 Tage</Status>} actions={actions} />
          <section>
            <SectionHead title="Schritte" count={`${steps.filter((x) => x.done).length} von ${steps.length}`} />
            <Group>
              {steps.map((x, i) => <Row key={x.t} title={x.t} subtitle={x.s} check={{ checked: x.done, onChange: (v) => setSteps((all) => all.map((y, j) => (j === i ? { ...y, done: v } : y))) }} />)}
            </Group>
          </section>
          <section>
            <SectionHead title="Belege" count={3} action={<TextAction icon="plus" onClick={() => toast('Beleg')}>Beleg</TextAction>} />
            <Group>
              <Row title="Lohnausweis 2025" subtitle={['Acme AG', 'PDF']} lead={<PageLead />} meta="28. Nov." onClick={() => toast('Lohnausweis')} />
              <Row title="Zinsausweis Beispielbank" subtitle={['Bank Beispiel', 'PDF']} lead={<PageLead />} meta="6. Dez." onClick={() => toast('Zinsausweis')} />
              <Row title="Nebenkosten 2025" subtitle="fehlt noch, bei der Verwaltung angefragt" lead={<IconChip icon="clock" outline />} onClick={() => toast('Nebenkosten')} />
            </Group>
          </section>
          <section>
            <SectionHead title="Wer" />
            <Segment label="Zuständig" value={who} onChange={setWho} options={[{ value: 'ich', label: 'Ich' }, { value: 'partner', label: 'Partner' }, { value: 'beide', label: 'Beide' }]} />
          </section>
          <section>
            <Field label="Notiz" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Was fehlt noch?" />
          </section>
        </>}
        aside={(<>
          <section>
            <SectionHead title="Details" />
            <KeyValue items={[{ label: 'Liste', value: 'Haushalt' }, { label: 'Erinnerung', value: 'Do 18:00', edit: true, onClick: () => toast('Erinnerung ändern') }, { label: 'Quelle', value: 'Mail von Steueramt Beispiel, 1. Dez.', stack: true }]} />
          </section>
          <section>
            <SectionHead title="Verlauf" />
            <Group>
              <Row title="Nebenkosten angefragt" subtitle="Mail an die Verwaltung" lead={<IconChip icon="send" color={1} soft />} meta="Fr" />
              <Row title="Zinsausweis erkannt" subtitle="aus einer Mail abgelegt" lead={<IconChip icon="mail" color={6} soft />} meta="So" />
              <Row title="Aufgabe erstellt" subtitle="aus der Mail vom Steueramt" lead={<IconChip icon="plus" color={7} soft />} meta="1. Dez." />
            </Group>
          </section>
        </>)} />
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
        <div className="ds-cols">
        <section>
          <SectionHead title="Laufende Projekte" count={3} large />
          <Group>
            <Row title="Website-Relaunch" subtitle={['Acme Studio', '62 % erledigt']} lead={<IconChip icon="rocket" color={5} size="md" />} end={<Status tone="positive">im Plan</Status>} onClick={open} />
            <Row title="Messestand Frühjahr" subtitle={['Beispiel Messe', '18 % erledigt']} lead={<IconChip icon="building" color={2} size="md" />} end={<Status tone="warning">knapp</Status>} onClick={open} />
            <Row title="Katalog 2027" subtitle={['Druckerei Beispiel', 'Entwurf']} lead={<IconChip icon="book" color={7} size="md" />} end={<Status>Entwurf</Status>} onClick={open} />
          </Group>
        </section>
          <section>
            <SectionHead title="Diese Woche" count={3} />
            <Group>
              <Row title="Startseite abnehmen" subtitle={['Website-Relaunch', 'Kim']} lead={<CalendarLead month="Dez" day="8" label="8. Dezember" />} meta="Di" onClick={open} />
              <Row title="Standplan an die Messe" subtitle={['Messestand Frühjahr', 'Alex']} lead={<CalendarLead month="Dez" day="10" label="10. Dezember" />} meta="Do" onClick={open} />
              <Row title="Druckfreigabe Umschlag" subtitle={['Katalog 2027', 'Sam']} lead={<CalendarLead month="Dez" day="11" label="11. Dezember" />} meta="Fr" onClick={open} />
            </Group>
          </section>
          <section>
            <SectionHead title="Team" count={3} />
            <Group>
              <Row title="Kim Muster" subtitle="Website-Relaunch" lead={<Initials name="Kim Muster" />} meta="6 offen" onClick={open} />
              <Row title="Alex Beispiel" subtitle="Messestand Frühjahr" lead={<Initials name="Alex Beispiel" />} meta="4 offen" onClick={open} />
              <Row title="Sam Lee" subtitle="Katalog 2027" lead={<Initials name="Sam Lee" />} meta="3 offen" onClick={open} />
            </Group>
          </section>
        </div>
      </>}
      aside={(
        <section>
          <SectionHead title="Budget" />
          <Group>
            <li className="lab-pad"><Progress value={0.62} label="Website-Relaunch" text="Website-Relaunch 62 %" /></li>
            <li className="lab-pad"><Progress value={0.18} label="Messestand Frühjahr" text="Messestand Frühjahr 18 %" /></li>
          </Group>
        </section>
      )} />
  );
}

export function AcmeList({ open }: ListProps) {
  const [q, setQ] = useState('');
  const [chips, setChips] = useState<string[]>([]);
  const toggle = (c: string) => setChips((cs) => (cs.includes(c) ? cs.filter((x) => x !== c) : [...cs, c]));
  const bp = useBreakpoint();
  const side = bp !== 'phone' && bp !== 'tablet' && (
    // A page with one list: the projects and who is blocked beside it on a desktop
    <>
      <section>
        <SectionHead title="Nach Projekt" count={3} />
        <Group>
          <Row title="Website-Relaunch" subtitle="14 offen" lead={<IconChip icon="rocket" color={5} />} onClick={open} />
          <Row title="Messestand Frühjahr" subtitle="6 offen" lead={<IconChip icon="building" color={2} />} onClick={open} />
          <Row title="Katalog 2027" subtitle="3 offen" lead={<IconChip icon="book" color={7} />} onClick={open} />
        </Group>
      </section>
      <section>
        <SectionHead title="Blockiert" count={1} />
        <Group>
          <Row title="Druckdaten Umschlag" subtitle={['Katalog 2027', 'wartet auf Freigabe']} lead={<Initials name="Sam Lee" />} end={<Status tone="warning">blockiert</Status>} onClick={open} />
        </Group>
      </section>
    </>
  );
  const list = <>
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
    </>;
  return side ? <PageLayout main={list} aside={side} /> : list;
}

export function AcmeDetail({ titleRef, actions }: DetailProps) {
  return (
    <>
      <Hero titleRef={titleRef} over="Projekt · Acme Studio" title="Website-Relaunch" sub="Abgabe 30. Januar" tags={<Status pill tone="positive">im Plan</Status>} actions={actions} />
      <StatBand items={[{ label: 'Erledigt', value: '62 %' }, { label: 'Offen', value: 14 }, { label: 'Budget', value: <Amount value={21400} unit="€" decimals={0} /> }]} />
      <KeyValue items={[{ label: 'Leitung', value: 'Kim Muster' }, { label: 'Kunde', value: 'Example Holding' }, { label: 'Ziel', value: 'Neue Startseite, Shop und Hilfe in einem Auftritt', stack: true }]} />
    </>
  );
}
