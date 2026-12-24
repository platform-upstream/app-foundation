// The whats-new module in the lab: its row at the top of the More sheet (?wn=new: something unseen,
// with its dot; ?wn=seen: nothing new) and its page (?wn=page: an entry with features and fixes, a
// week of fixes only), its cards after an update (?wn=cards, opened by itself, auto) and every
// picture with words (?wn=scenes; &still: the finished pictures). A fixed state instead of /whats-new.json,
// so the dates never age; only ?wn=live reads the file (a test answers it) and keeps this device's record.
import { useEffect, useState } from 'react';
import { useWhatsNew, WhatsNewCards, WhatsNewPage, WhatsNewRow, type WhatsNewState } from '../foundation/WhatsNew.js';
import { WhatsNewSceneView } from '../foundation/WhatsNewScenes.js';
import { badgeLabel, cardsOf, WHATS_NEW_SCENES, whatsNewText, type WhatsNewEntry, type WhatsNewScene } from '../foundation/whats-new.js';
import { toast } from '../foundation/toast.js';

const ENTRY: WhatsNewEntry = {
  id: '2026-W51', date: '2026-12-18', title: 'Belege schneller ablegen und Ordner mit Farben',
  features: [{ icon: 'folder', title: 'Ordner mit Farben', text: 'Jeder Ordner bekommt eine Farbe.' }], fixes: [],
};

const OLDER: WhatsNewEntry[] = [
  {
    id: '2026-W50', date: '2026-12-11', title: 'Suche über alle Ablagen',
    features: [
      { icon: 'search', title: 'Eine Suche für alles', text: 'Belege, Verträge und Notizen in einer Liste.', points: [{ icon: 'file', lead: 'Belege', text: 'und Verträge in einer Liste' }, { icon: 'pencil', lead: 'Notizen', text: 'werden mitgelesen' }, { icon: 'clock', lead: 'Zuletzt gesucht', text: 'steht gleich bereit' }], scene: 'search', short: 'Suche', labels: ['Mietvertrag', 'Mietvertrag 2024', 'Nebenkosten', 'Notiz Hausverwaltung'] },
      { icon: 'folder', title: 'Verschieben in einen Ordner', text: 'Neben dem Ort eines Belegs wählst du einen anderen Ordner.', points: [{ icon: 'folder', lead: 'Ordner wählen', text: 'direkt am Beleg' }, { icon: 'refresh', lead: 'Rückgängig', text: 'mit einem Tipp' }], scene: 'move', short: 'Ordner', steps: ['Du tippst beim Beleg auf den Ordner', 'Alle Ordner stehen zur Wahl', 'Der Beleg liegt sofort im neuen Ordner'] },
      { icon: 'listChecks', title: 'Schritte im Ablauf', text: 'Ein Ablauf zeigt jeden Schritt, seinen Stand und bei einem Fehler, was schiefging.', points: [{ icon: 'check', lead: 'Stand', text: 'zu jedem Schritt' }, { icon: 'alert', lead: 'Fehler', text: 'mit ihrer Ursache' }, { icon: 'refresh', lead: 'Neustart', text: 'ab dem Schritt, der fehlschlug' }], scene: 'plan', short: 'Ablauf', steps: ['Erledigte Schritte haben einen Haken', 'Ein Fehler nennt seine Ursache', 'Danach läuft der Rest weiter'] },
      { icon: 'bell', title: 'Erinnerung vor Fristen', text: 'Drei Tage vorher eine Mitteilung.' },
    ],
    fixes: [{ text: 'Lange Namen werden nicht mehr abgeschnitten.' }, { text: 'Fotos drehen sich richtig.' }],
  },
  { id: '2026-W49', date: '2026-12-04', title: 'Kleine Korrekturen', features: [], fixes: [{ text: 'Der Export enthält wieder alle Spalten.' }, { text: 'Die Suche findet Umlaute.' }] },
];

/** The lab's own pictures, loaded with the cards. */
const scenes = () => import('./whats-new-scenes.js');

/** Every picture with words an app could give it. */
const WORDS: Record<WhatsNewScene, string[]> = {
  line: ['Schritte', '9’400'], bars: ['Schritte', 'letzte 7 Tage'], waterfall: ['Vom Einkommen zur Steuer', 'Einkommen', 'Nachzahlung'],
  flow: ['Einnahmen', 'Wohnen', 'Alltag', 'Gespart'], forecast: ['Vermögen in 10 Jahren', 'heute'], parts: ['Welt', 'Europa', 'Schwellen', 'Bargeld'],
  list: ['Girokonto', 'Tagesgeld', 'Kreditkarte', 'Depot'], reorder: ['Konten', 'Gespart', 'Vermögen'], steps: ['Behebungsplan', 'Dienst anhalten', 'Daten sichern', 'Version zurück', 'Prüfen'],
  search: ['Mietvertrag', 'Mietvertrag 2024', 'Nebenkosten', 'Notiz'], filter: ['Offen', 'Bezahlt', 'Alle'], folder: ['Verträge'], document: ['Rechnung', '14. Januar', '128.40'],
  unlock: ['Lohnausweis'], photo: ['Sommer'], calendar: ['August', 'Bretagne'], notice: ['Beleg erkannt', 'In Verträge abgelegt'], chat: ['Was steht heute an?', 'Drei Termine'],
  refresh: ['Neu geladen'], colors: ['Training', 'Schritte', 'Essen', 'Schlaf'], profile: ['Einstellungen', 'Benachrichtigung', 'Aussehen'], columns: ['Heute', 'Diese Woche'],
  route: ['Start', 'Hütte'], slider: ['Einzahlung in die 3. Säule', 'Steuer im Jahr'], compare: ['Vorher', 'Nachher'], sound: ['Kapitel 4', 'noch 12 Minuten'], scan: ['Erkannt'],
  meters: ['Speicher', 'Rechenzeit', 'Festplatte', 'Netz'], together: ['Milch', 'Brot', 'Geschenk für Oma'],
};

/** The pictures side by side; each runs once a second after the page opened. */
export function LabWhatsNewScenes() {
  const still = new URLSearchParams(location.search).has('still');
  const [run, setRun] = useState(false);
  useEffect(() => { const id = setTimeout(() => setRun(true), 1000); return () => clearTimeout(id); }, []);
  return (
    <div className="lab-scenes">
      {WHATS_NEW_SCENES.map((s) => <figure key={s} className="lab-scene"><div><WhatsNewSceneView scene={s} labels={WORDS[s]} icon="wallet" run={still ? undefined : 0} wait={!run} p={still ? 2 : 0} /></div><figcaption>{s}</figcaption></figure>)}
    </div>
  );
}

/** The overlay as the shell mounts it: due once, opened by itself. */
export function LabWhatsNewCards({ name }: { name: string }) {
  const text = whatsNewText('de');
  const [state] = useState<WhatsNewState>(() => {
    let due = cardsOf(OLDER);
    return {
      status: 'ready', entries: OLDER, unseen: OLDER.slice(0, 1), hasNew: true, badge: undefined, dot: undefined, name, language: 'de', text,
      markSeen: () => toast('Gesehen'), takeDue: () => due, showCard: () => { due = []; }, reload: () => {},
      link: (onSelect) => ({ label: text.title, icon: 'gift', onSelect }),
    };
  });
  return <WhatsNewCards state={state} auto scenes={scenes} />;
}

/** The module as an app has it: the file, this device's record, the cards; the event `lab-hold` switches `hold`. */
export function LabWhatsNewLive({ name }: { name: string }) {
  const state = useWhatsNew({ app: 'lab', name });
  const [hold, setHold] = useState(false);
  useEffect(() => {
    const on = () => setHold((h) => !h);
    addEventListener('lab-hold', on);
    return () => removeEventListener('lab-hold', on);
  }, []);
  return <><WhatsNewCards state={state} auto hold={hold} />{new URLSearchParams(location.search).has('page') && <WhatsNewPage state={state} />}</>;
}

/** The history page with one new entry, one with features and fixes, and a week of fixes only. */
export function LabWhatsNewPage({ name }: { name: string }) {
  const text = whatsNewText('de');
  const label = badgeLabel(1, text);
  const state: WhatsNewState = {
    status: 'ready', entries: [ENTRY, ...OLDER], unseen: [ENTRY], hasNew: true,
    badge: { count: 1, label, dot: true, tone: 'accent' }, dot: { label, tone: 'accent' },
    name, language: 'de', text, markSeen: () => {}, reload: () => {},
    link: (onSelect) => ({ label: text.title, icon: 'gift', onSelect }),
  };
  return <WhatsNewPage state={state} scenes={scenes} />;
}

export function LabWhatsNewRow({ mode, name }: { mode: 'new' | 'seen'; name: string }) {
  const text = whatsNewText('de');
  const fresh = mode === 'new';
  const label = badgeLabel(1, text);
  const state: WhatsNewState = {
    status: 'ready', entries: [ENTRY], unseen: fresh ? [ENTRY] : [], hasNew: fresh,
    badge: fresh ? { count: 1, label, dot: true, tone: 'accent' } : undefined,
    dot: fresh ? { label, tone: 'accent' } : undefined,
    name, language: 'de', text, markSeen: () => {}, reload: () => {},
    link: (onSelect) => ({ label: text.title, icon: 'gift', onSelect }),
  };
  return <WhatsNewRow state={state} onOpen={() => toast(text.title)} />;
}
