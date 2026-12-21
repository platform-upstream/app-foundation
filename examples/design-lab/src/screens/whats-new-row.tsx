// The whats-new module in the lab: its row at the top of the More sheet (?wn=new: something unseen,
// with its dot; ?wn=seen: nothing new) and its page (?wn=page: an entry with features and fixes, a
// week of fixes only). A fixed state instead of /whats-new.json, so the dates never age.
import { WhatsNewPage, WhatsNewRow, type WhatsNewState } from '../foundation/WhatsNew.js';
import { badgeLabel, whatsNewText, type WhatsNewEntry } from '../foundation/whats-new.js';
import { toast } from '../foundation/toast.js';

const ENTRY: WhatsNewEntry = {
  id: '2026-W51', date: '2026-12-18', title: 'Belege schneller ablegen und Ordner mit Farben',
  features: [{ icon: 'folder', title: 'Ordner mit Farben', text: 'Jeder Ordner bekommt eine Farbe.' }], fixes: [],
};

const OLDER: WhatsNewEntry[] = [
  {
    id: '2026-W50', date: '2026-12-11', title: 'Suche über alle Ablagen',
    features: [
      { icon: 'search', title: 'Eine Suche für alles', text: 'Belege, Verträge und Notizen in einer Liste.' },
      { icon: 'bell', title: 'Erinnerung vor Fristen', text: 'Drei Tage vorher eine Mitteilung.' },
    ],
    fixes: [{ text: 'Lange Namen werden nicht mehr abgeschnitten.' }, { text: 'Fotos drehen sich richtig.' }],
  },
  { id: '2026-W49', date: '2026-12-04', title: 'Kleine Korrekturen', features: [], fixes: [{ text: 'Der Export enthält wieder alle Spalten.' }, { text: 'Die Suche findet Umlaute.' }] },
];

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
  return <WhatsNewPage state={state} />;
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
