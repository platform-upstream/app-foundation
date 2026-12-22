// Three made-up logos of different shape (wide, tall, square): the logo lead evens them out
const svg = (w: number, h: number, body: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${body}</svg>`)}`;
const LOGOS = {
  wide: svg(120, 40, '<rect width="120" height="40" rx="6" fill="#0a5c8a"/><text x="60" y="27" font-family="sans-serif" font-size="20" font-weight="700" fill="#fff" text-anchor="middle">NORDBANK</text>'),
  tall: svg(40, 80, '<rect width="40" height="80" rx="6" fill="#7a3b9a"/><circle cx="20" cy="26" r="10" fill="#fff"/><rect x="10" y="44" width="20" height="24" rx="3" fill="#fff"/>'),
  square: svg(64, 64, '<rect width="64" height="64" rx="12" fill="#e2a514"/><path d="M16 44 32 18l16 26z" fill="#1e1915"/>'),
};

// The shared situations every app meets: a form with the keyboard, sheets of every kind with
// toasts, and the empty, error, loading and AI states. The same in every brand.
import { useEffect, useState } from 'react';
import { toast } from '../foundation/toast.js';
import {
  Group, Row, SectionHead, KiPlace, IconChip, Button, TextAction, Segment, Field, TextArea, SelectField, Slider, Sheet, ListSheet,
  EmptyState, SkeletonGroup, ContextMenu, InfoTip, Status, Stamp, KeyValue, ChipRow, Chip, useBreakpoint, FieldRow, ButtonRow, ActionBar, Tabs, IN_PAGE_SWITCH,
  Select, ChoiceCards, Banner, IconButton, LogoLead, Trend, Amount, NumberField,
} from '../foundation/Design.js';
import { PageFooter } from '../foundation/DesignShell.js';
import { DatePicker } from '../foundation/DesignForm.js';
import { viewTransition } from '../foundation/motion.js';

/** As an app router does it: page changes in a view transition (?vt=page), a switch inside the
 *  page (IN_PAGE_SWITCH) at once. */
function navigate(update: () => void, from: Element | null) {
  if (document.documentElement.dataset.labVt !== 'page' || from?.closest(IN_PAGE_SWITCH)) update();
  else void viewTransition(update, { kind: 'page' });
}

const CATEGORIES = [
  { value: 'wohnen', label: 'Wohnen', count: 12 },
  { value: 'mobil', label: 'Mobilität', count: 7 },
  { value: 'gesund', label: 'Gesundheit', count: 4 },
  { value: 'freizeit', label: 'Freizeit', count: 9 },
  { value: 'steuer', label: 'Steuern', count: 2 },
];

/** A form: text, number with unit, multi-line, a choice in a sheet, a slider, a segment; checks
 *  on save. The footer bar holds the save button (nav and footer step aside for the keyboard). */
export function FormScreen() {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState<number | null>(84.6);
  const [mail, setMail] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState('06.12.2026');
  const [account, setAccount] = useState('Privatkonto');
  const [pickAccount, setPickAccount] = useState(false);
  const bp = useBreakpoint();
  const desk = bp === 'desk' || bp === 'split' || bp === 'wide';
  const [category, setCategory] = useState('wohnen');
  const [picking, setPicking] = useState(false);
  const [share, setShare] = useState(50);
  const [repeat, setRepeat] = useState('monat');
  const [hints, setHints] = useState<'alle' | 'achtung' | 'gut'>('alle');
  const [tried, setTried] = useState(false);
  const [keep, setKeep] = useState(true);
  const [shared, setShared] = useState(false);
  const [remind, setRemind] = useState(true);
  const [auto, setAuto] = useState(false);
  const [currency, setCurrency] = useState('CHF');
  const [symbol, setSymbol] = useState<string | null>('haus');
  const [size, setSize] = useState('mittel');
  const [paidBack, setPaidBack] = useState<'ja' | 'nein' | null>(null);
  const [colour, setColour] = useState<string | null>('3');
  const [room, setRoom] = useState('alle');
  const [floor, setFloor] = useState('alle');
  const [kind, setKind] = useState('alle');
  const [effort, setEffort] = useState('mittel');
  const [days, setDays] = useState<string[]>(['mo', 'di']);
  // A segment that appears after the page (as one in a pane that loads later): it lands on its
  // place without a glide
  const [late, setLate] = useState(false);
  useEffect(() => { const t = setTimeout(() => setLate(true), 600); return () => clearTimeout(t); }, []);
  const nameError = tried && !name.trim() ? 'Bitte einen Namen eingeben.' : undefined;
  const mailError = tried && mail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail) ? 'Das sieht nicht wie eine Mail-Adresse aus.' : undefined;
  const save = () => {
    setTried(true);
    if (!name.trim() || (mail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail))) toast('Bitte die markierten Felder prüfen.', { tone: 'error' });
    else toast('Gespeichert', { tone: 'success', undo: () => toast('Rückgängig gemacht') });
  };
  return (
    // Forms keep 760 from the content edge on a desktop; save sits in the ButtonRow at the form end.
    <div className="ds-form-col">
      <SectionHead title="Ausgabe" />
      {/* Fields side by side (FieldRow): label, field and help each on their
          own grid line, so a help text under one field moves nothing beside it */}
      <FieldRow>
        <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Stromrechnung" error={nameError} autoComplete="off" enterKeyHint="next" />
        <NumberField label="Betrag" value={amount} onChange={setAmount} decimals={2} unit="CHF" invalidText="Bitte einen Betrag eingeben, z. B. 84.60." />
      </FieldRow>
      <FieldRow>
        <Field label="Mail für die Quittung" type="email" value={mail} onChange={(e) => setMail(e.target.value)} placeholder="name@example.org" error={mailError} autoComplete="email" />
        <SelectField label="Kategorie" value={CATEGORIES.find((c) => c.value === category)?.label} onOpen={() => setPicking(true)} />
      </FieldRow>
      <FieldRow>
        <Field label="Datum" value={date} onChange={(e) => setDate(e.target.value)} inputMode="numeric" help="Tag, Monat und Jahr, z. B. 06.12.2026" />
        <SelectField label="Konto" value={account} onOpen={() => setPickAccount(true)} />
      </FieldRow>
      <div className="lab-form">
        <Slider label="Anteil für mich" value={share} min={0} max={100} step={5} onChange={setShare} valueText={`${share} %`} help={`${share} % der Ausgabe`} />
        <div>
          <SectionHead title="Wiederholen" info={<InfoTip label="Was heisst Wiederholen?" title="Wiederholen">Legt die Ausgabe nach dem Speichern im gewählten Takt neu an.</InfoTip>} />
          <Segment label="Wiederholen" value={repeat} onChange={setRepeat} options={[{ value: 'nie', label: 'Nie' }, { value: 'monat', label: 'Monatlich' }, { value: 'jahr', label: 'Jährlich' }]} />
        </div>
        <TextArea label="Notiz" value={note} onChange={(e) => setNote(e.target.value)} rows={4} placeholder="Was soll man später noch wissen?" />
      </div>
      <SectionHead title="Optionen" />
      <Group>
        {/* Options are picks (select), not tasks (check): a chosen title is never struck through */}
        <Row title="Beleg aufbewahren" subtitle="10 Jahre, für die Steuer" select={{ selected: keep, onChange: setKeep }} />
        <Row title="Mit Partner teilen" select={{ selected: shared, onChange: setShared }} />
      </Group>
      <Group>
        <Row title="Erinnern vor Fälligkeit" subtitle="3 Tage vorher" toggle={{ checked: remind, onChange: setRemind }} />
        <Row title="Automatisch ablegen" toggle={{ checked: auto, onChange: setAuto }} />
      </Group>
      <Group>
        {/* A link out with an end action: the arrow stays inside the row */}
        <Row title="Unterlagen" subtitle="Buchung und Tickets" href="https://example.org/unterlagen" external
          endAction={<Button variant="secondary" onClick={() => toast('Geteilt')}>Teilen</Button>} />
        {/* An own lead at the top of a tall row: the same air above as beside it */}
        <Row leadAlign="start" lead={<span className="lab-medal" aria-hidden="true" />} title="Abzeichen für 30 Tage am Stück mit einem langen Titel, der umbricht" subtitle="Seit dem 6. Dezember" />
      </Group>
      <SectionHead title="Darstellung" />
      <Banner tone="accent" action={<TextAction onClick={() => toast('Vorlage geöffnet')}>Vorlage</TextAction>}>Ein Symbol und eine Grösse helfen, die Ausgabe in der Liste wiederzufinden.</Banner>
      <div className="lab-form">
        <Select label="Währung" value={currency} onChange={(e) => setCurrency(e.target.value)} help="Die Systemauswahl des Geräts.">
          {['CHF', 'EUR', 'USD'].map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
        <ChoiceCards label="Symbol" value={symbol} onChange={setSymbol} columns={4} options={[
          { value: 'haus', art: <IconChip icon="house" color={1} />, label: 'Haus' },
          { value: 'auto', art: <IconChip icon="fuel" color={2} />, label: 'Auto' },
          { value: 'reise', art: <IconChip icon="plane" color={5} />, label: 'Reise' },
          { value: 'essen', art: <IconChip icon="utensils" color={6} />, label: 'Essen', disabled: true },
        ]} />
        <div>
          <SectionHead title="Grösse" />
          <ChipRow label="Grösse" wrap single>
            {['klein', 'mittel', 'gross', 'sehr gross'].map((v) => <Chip key={v} selected={size === v} onClick={() => setSize(v)}>{v}</Chip>)}
          </ChipRow>
        </div>
        <ChoiceCards label="Farbe" dense value={colour} onChange={setColour} options={['1', '2', '3', '4', '5', '6', '7', '8'].map((n) => ({ value: n, art: <span className="lab-colour" data-color={n} />, label: `Farbe ${n}` }))} />
        <ChoiceCards label="Format" columns={2} value={symbol} onChange={setSymbol} options={[
          { value: 'haus', art: <IconChip icon="house" color={1} />, label: 'Quadratisch', hint: 'Wimmelbuchseiten mit Rahmenlinien' },
          { value: 'auto', art: <IconChip icon="fuel" color={2} />, label: 'Hochformat', hint: 'Bilderbuchdoppelseite' },
        ]} />
        <div className="lab-filters">
          {/* Filters side by side (bare selects): the text never runs under the chevron */}
          <Select bare label="Raum" value={room} onChange={(e) => setRoom(e.target.value)}><option value="alle">Alle Räume</option><option value="kueche">Küche</option></Select>
          <Select bare label="Stockwerk" value={floor} onChange={(e) => setFloor(e.target.value)}><option value="alle">Alle Stockwerke</option><option value="eg">Erdgeschoss</option></Select>
          <Select bare label="Art" value={kind} onChange={(e) => setKind(e.target.value)}><option value="alle">Alle Arten</option><option value="foto">Fotos</option></Select>
        </div>
        {/* design-allow: the bare control beside the bare selects, to compare their frames */}
        <textarea className="ds-input" aria-label="Nächster Schritt" placeholder="Nächster Schritt" rows={3} />
        <div className="ds-pane">
          <SectionHead title="Arbeitstage" />
          {/* A wrapping chip row in a box keeps the box's edge */}
          <ChipRow label="Arbeitstage" wrap>
            {['mo', 'di', 'mi', 'do', 'fr'].map((d) => <Chip key={d} selected={days.includes(d)} onClick={() => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d])}>{d}</Chip>)}
          </ChipRow>
        </div>
        {late && (
          <div>
            <SectionHead title="Schwierigkeit" />
            <Segment label="Schwierigkeit" value={effort} onChange={setEffort} options={[{ value: 'leicht', label: 'Leicht' }, { value: 'mittel', label: 'Mittel' }, { value: 'schwer', label: 'Schwer' }]} />
          </div>
        )}
        <div>
          <SectionHead title="Konten" />
          {/* Logos of three shapes in one frame; a trend pill beside the amount */}
          <Group>
            <Row lead={<LogoLead src={LOGOS.wide} alt="" />} title="Nordbank Privatkonto" subtitle="Girokonto" end={<span className="lab-money"><Amount value={12480.35} unit="CHF" /><Trend value={5.95} label="seit Vormonat" /></span>} />
            <Row lead={<LogoLead src={LOGOS.tall} alt="" />} title="Depot Lila" subtitle="Wertschriften" end={<span className="lab-money"><Amount value={48210} unit="CHF" /><Trend value={-2.4} label="seit Vormonat" /></span>} />
            <Row lead={<LogoLead src={LOGOS.square} alt="" />} title="Sparkonto Gelb" subtitle="Sparen" end={<span className="lab-money"><Amount value={5000} unit="CHF" /><Trend value={0} label="seit Vormonat" /></span>} />
          </Group>
        </div>
        <div>
          <SectionHead title="Hinweise" />
          {/* Three options with counts (a filter): hairlines part the options that are not chosen */}
          <Segment label="Hinweise" value={hints} onChange={setHints} options={[{ value: 'alle', label: 'Alle', count: 2 }, { value: 'achtung', label: 'Achtung', count: 1 }, { value: 'gut', label: 'Gut zu wissen', count: 1 }]} />
        </div>
        <div>
          <SectionHead title="Schon zurückbezahlt?" action={<IconButton icon="x" label="Antwort leeren" onClick={() => setPaidBack(null)} />} />
          <Segment label="Schon zurückbezahlt?" value={paidBack} onChange={setPaidBack} options={[{ value: 'ja', label: 'Ja' }, { value: 'nein', label: 'Nein' }]} />
        </div>
      </div>
      {desk && (
        // The form's own action row on a desktop, buttons by content at the right (never full width)
        <ButtonRow>
          <Button variant="secondary" onClick={() => toast('Verworfen')}>Abbrechen</Button>
          <Button variant="primary" icon="check" onClick={save}>Speichern</Button>
        </ButtonRow>
      )}
      {/* The phone's save in the shell's footer, rendered by the page itself (PageProvider) */}
      <PageFooter>
        <ActionBar phoneOnly>
          <Button variant="primary" icon="check" block onClick={save}>Speichern</Button>
        </ActionBar>
      </PageFooter>
      <ListSheet open={pickAccount} onClose={() => setPickAccount(false)} title="Konto" closeLabel="Schliessen" options={['Privatkonto', 'Gemeinschaftskonto', 'Kreditkarte'].map((a) => ({ value: a, label: a }))} value={account} onChange={(v) => setAccount(v as string)} />
      <ListSheet open={picking} onClose={() => setPicking(false)} title="Kategorie" closeLabel="Schliessen" options={CATEGORIES} value={category} onChange={(v) => setCategory(v as string)} />
    </div>
  );
}

/** Every sheet and transient message: small and tall sheet, single and multiple choice, a field
 *  inside a sheet (keyboard over a sheet), toasts with and without undo, menu and info popover. */
export function SheetsScreen() {
  const [small, setSmall] = useState(false);
  const [tall, setTall] = useState(false);
  const [single, setSingle] = useState(false);
  const [multi, setMulti] = useState(false);
  const [one, setOne] = useState('wohnen');
  const [many, setMany] = useState<string[]>(['mobil']);
  const [title, setTitle] = useState('');
  const [form, setForm] = useState(false);
  const [info, setInfo] = useState(false);
  const [paid, setPaid] = useState<string | null>('2026-11-06');
  const [fixedUntil, setFixedUntil] = useState<string | null>('2031-05-30');
  return (
    // The cases in columns: one on a phone, several on a wide screen (no 2000 px list)
    <>
      <div className="ds-cols">
      <section>
      <SectionHead title="Sheets" />
      <Group>
        <Row title="Kleines Sheet" subtitle="eine Frage, zwei Knöpfe" lead={<IconChip icon="info" color={4} />} onClick={() => setSmall(true)} />
        <Row title="Grosses Sheet" subtitle="lang, mit Textfeld" lead={<IconChip icon="maximize" color={5} />} onClick={() => setTall(true)} />
        <Row title="Auswahl" subtitle={CATEGORIES.find((c) => c.value === one)?.label} lead={<IconChip icon="check" color={6} />} onClick={() => setSingle(true)} />
        <Row title="Mehrfachauswahl" subtitle={`${many.length} gewählt`} lead={<IconChip icon="listChecks" color={7} />} onClick={() => setMulti(true)} />
        <Row title="Formular-Sheet" subtitle="Kopf mit Zeichen, Felder, eine Hauptaktion" lead={<IconChip icon="pencil" color={2} />} onClick={() => setForm(true)} />
        <Row title="Info-Sheet" subtitle="nur lesen, ohne Fuss" lead={<IconChip icon="info" color={3} />} onClick={() => setInfo(true)} />
      </Group>
      </section>
      <section>
      <SectionHead title="Meldungen" />
      <Group>
        <Row title="Kurze Meldung" lead={<IconChip icon="bell" color="neutral" />} onClick={() => toast('Abgelegt')} />
        <Row title="Mit Rückgängig" lead={<IconChip icon="undo" color="neutral" />} onClick={() => toast('Archiviert', { undo: () => toast('Zurückgeholt') })} />
        <Row title="Fehler" lead={<IconChip icon="alert" color="neutral" />} onClick={() => toast('Speichern fehlgeschlagen', { tone: 'error', detail: 'Keine Verbindung. Wird später erneut versucht.' })} />
      </Group>
      </section>
      <section>
      <SectionHead title="Menü und Erklärung" action={<ContextMenu label="Aktionen" groups={[[{ label: 'Teilen', icon: 'share', onSelect: () => toast('Geteilt') }, { label: 'Umbenennen', icon: 'pencil', onSelect: () => toast('Umbenannt') }], [{ label: 'Löschen', icon: 'trash', tone: 'negative', onSelect: () => toast('Gelöscht', { undo: () => toast('Wiederhergestellt') }) }]]} />}
        info={<InfoTip label="Was ist das?" title="Menü">Die drei Punkte öffnen ein Menü am Knopf, die Erklärung steht hinter dem Info-Knopf.</InfoTip>} />
      </section>
      </div>
      <Sheet open={small} onClose={() => setSmall(false)} title="Dokument ablegen?" closeLabel="Schliessen"
        foot={<Button variant="primary" block onClick={() => { setSmall(false); toast('Abgelegt'); }}>Ablegen</Button>}>
        <p>Paper legt die Rechnung unter Geld & Verträge › Strom ab.</p>
      </Sheet>
      <Sheet open={tall} onClose={() => setTall(false)} title="Neue Mappe" closeLabel="Schliessen" tall
        foot={<Button variant="primary" block onClick={() => { setTall(false); toast(title ? `Mappe „${title}“ angelegt` : 'Mappe angelegt'); }}>Anlegen</Button>}>
        <Field label="Titel" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="z. B. Umzug 2027" />
        <SectionHead title="Vorlagen" />
        <Group>
          {['Umzug', 'Steuer 2026', 'Auto', 'Kinder', 'Garten', 'Reisen', 'Versicherungen', 'Gesundheit', 'Haus', 'Arbeit', 'Verein', 'Archiv'].map((t, i) => (
            <Row key={t} title={t} lead={<IconChip icon="folder" color={((i % 8) + 1) as 1} />} onClick={() => setTitle(t)} />
          ))}
        </Group>
      </Sheet>
      {/* A form: the lead and a sub-line in the head, the fields, one main action (the × cancels) */}
      <Sheet open={form} onClose={() => setForm(false)} title="Darlehen: Konditionen" subtitle="Die Kontonummer in jeder Rate ordnet sie zu" lead={<IconChip icon="wallet" color={4} />} closeLabel="Schliessen"
        foot={<Button variant="primary" block onClick={() => { setForm(false); toast('Gespeichert'); }}>Speichern</Button>}>
        <Field label="Name" defaultValue="Hausbank" />
        <DatePicker label="Ausgezahlt am" value={paid} onChange={setPaid} />
        <DatePicker label="Zinsbindung bis" value={fixedUntil} onChange={setFixedUntil} quick={[]} />
        <Field label="Sollzins in %" inputMode="decimal" defaultValue="0.9" />
      </Sheet>
      <Sheet open={info} onClose={() => setInfo(false)} title="So ordnet Paper zu" closeLabel="Schliessen">
        <p>Paper liest Absender, Datum und Betrag und legt das Dokument in die passende Mappe. Was unsicher ist, bleibt im Eingang.</p>
      </Sheet>
      <ListSheet open={single} onClose={() => setSingle(false)} title="Kategorie" closeLabel="Schliessen" options={CATEGORIES} value={one} onChange={(v) => setOne(v as string)} />
      <ListSheet open={multi} onClose={() => setMulti(false)} title="Kategorien" closeLabel="Schliessen" options={CATEGORIES} value={many} onChange={(v) => setMany(v as string[])} multiple doneLabel="Fertig" />
    </>
  );
}

/** Empty, error, loading and the AI place working and done. */
export function StatesScreen() {
  const [route, setRoute] = useState('offen');
  const [loading, setLoading] = useState(false);
  const [kiBusy, setKiBusy] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [filter, setFilter] = useState<string[]>(['Archiv']);
  const reload = () => {
    setLoading(true);
    setTimeout(() => { setLoading(false); setAttempt((a) => a + 1); }, 1200);
  };
  return (
    // The states in columns: one on a phone, several on a wide screen
    <div className="ds-cols">
      <section>
      <SectionHead title="KI am Werk" action={<TextAction onClick={() => setKiBusy((b) => !b)}>{kiBusy ? 'Fertig zeigen' : 'Arbeiten zeigen'}</TextAction>} />
      <KiPlace busy={kiBusy} busyText={kiBusy ? 'Liest 3 neue Dokumente …' : undefined}>3 Vorschläge zum Ablegen</KiPlace>
      </section>
      <section>
      <SectionHead title="Laden" action={<Button size="compact" variant="secondary" icon="refresh" busy={loading} onClick={reload}>Neu laden</Button>} />
      {loading ? <SkeletonGroup rows={3} label="Buchungen werden geladen" /> : (
        <Group>
          <Row title="Supermarkt Beispiel" subtitle={`geladen (${attempt + 1}. Mal)`} lead={<IconChip icon="cart" color={3} />} end={<Status tone="positive">aktuell</Status>} />
          <Row title="Bahn" subtitle="Mobilität" lead={<IconChip icon="ticket" color={4} />} />
        </Group>
      )}
      </section>
      <section>
      <SectionHead title="Leer" />
      <ChipRow label="Filter">
        {['Archiv', 'Entwürfe'].map((c) => <Chip key={c} selected={filter.includes(c)} onRemove={filter.includes(c) ? () => setFilter((f) => f.filter((x) => x !== c)) : undefined} removeLabel={`${c} entfernen`} onClick={() => setFilter((f) => (f.includes(c) ? f : [...f, c]))}>{c}</Chip>)}
      </ChipRow>
      <EmptyState icon="inbox" title="Alles erledigt" text="Im Eingang liegt nichts mehr. Neue Dokumente erscheinen hier." action={<Button variant="tinted" icon="upload" onClick={() => toast('Hochladen')}>Dokument hochladen</Button>} />
      </section>
      <section>
      <SectionHead title="Fehler" />
      <EmptyState icon="alert" title="Konnte nicht laden" text="Der Server antwortet gerade nicht. Die zuletzt geladenen Daten bleiben stehen." action={<Button variant="secondary" icon="refresh" onClick={() => toast('Erneut versucht', { tone: 'warning' })}>Erneut versuchen</Button>} />
      </section>
      <section>
      <SectionHead title="Sichten als Routen" />
      {/* Every item has an href: a nav of links, the current one aria-current="page" (no tablist) */}
      <Tabs label="Ansicht" value={route} onChange={(id) => navigate(() => setRoute(id), document.activeElement)} items={[
        { id: 'offen', label: 'Offen', count: 4, href: '#offen' },
        { id: 'erledigt', label: 'Erledigt', href: '#erledigt' },
        { id: 'archiv', label: 'Archiv', href: '#archiv' },
      ]} />
      </section>
      <section>
      <SectionHead title="Markierungen" />
      <KeyValue items={[
        { label: 'Status', value: <Status tone="warning" icon="clock">2 Tage</Status> },
        { label: 'Stempel', value: <Stamp tone="positive">bezahlt</Stamp> },
        { label: 'Ohne Ton', value: <Status>Entwurf</Status> },
      ]} />
      </section>
    </div>
  );
}
