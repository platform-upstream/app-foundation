// The lab's command palette: each brand's pages, actions and made-up content on CommandSheet. The
// content "comes from a server" after a moment. For tests in the URL: ?find=slow (short words
// answer later than long ones), ?find=fail (the first question fails).
import { useMemo } from 'react';
import { CommandSheet, type CommandGroup, type CommandItem, type CommandSheetProps } from '../foundation/DesignCommand.js';
import { Amount, Initials, PageLead, confirmSheet, type ChipColor } from '../foundation/Design.js';
import { rank } from '../foundation/palette.js';
import { toast } from '../foundation/toast.js';
import { BRAND_NAMES, ROUTES, routeIcon, routeTitle, type BrandId, type Route, type Theme } from '../lab.js';

/** The pages' keys ("g" then the letter); App binds the same. */
export const GO_KEYS: Partial<Record<Route, string>> = { home: 's', list: 'l', form: 'f', settings: 'e', kit: 'k' };
const PAGE_WORDS: Partial<Record<Route, string[]>> = { settings: ['Profil', 'Sprache', 'Dunkelmodus'], form: ['Eingabe', 'erfassen'], states: ['Fehler', 'leer', 'laden'], kit: ['Bausteine', 'Designsystem'] };

type Found = CommandItem & { group: string };
const doc = (label: string, detail: string, amount?: number, aliases?: string[]): Found => ({ id: `doc:${label}`, group: 'Dokumente', label, detail, aliases, lead: <PageLead />, end: amount != null ? <Amount value={amount} unit="CHF" /> : undefined });
const booking = (label: string, detail: string, amount: number, icon: string, color: ChipColor): Found => ({ id: `booking:${label}:${detail}`, group: 'Buchungen', label, detail, icon, color, end: <Amount value={amount} unit="CHF" /> });
const entry = (group: string, label: string, detail: string, icon: string, color: ChipColor, aliases?: string[]): Found => ({ id: `${group}:${label}`, group, label, detail, icon, color, aliases });
const person = (label: string, detail: string): Found => ({ id: `person:${label}`, group: 'Personen', label, detail, lead: <Initials name={label} /> });

const CONTENT: Record<BrandId, readonly Found[]> = {
  paper: [
    doc('Stromrechnung Dezember', 'Example Energie AG · 2. Dez.', -142.3), doc('Stromrechnung November', 'Example Energie AG · 2. Nov.', -142.3), doc('Mietvertrag Wohnung', 'Beispiel Immobilien · 14. Nov.'),
    doc('Lohnausweis 2025', 'Acme AG · 28. Nov.', undefined, ['Steuer']), doc('Hausrat-Police', 'Beispiel Versicherung · 3. Nov.', -386, ['Versicherung']), doc('Krankenkasse Prämie', 'Beispiel Versicherung · 10. Okt.', -412.3),
    entry('Absender', 'Example Energie AG', '26 Dokumente', 'building', 'neutral', ['Strom']), entry('Absender', 'Gemeinde Oberbeispiel', '9 Dokumente', 'building', 'neutral', ['Steuern']),
  ],
  finance: [
    entry('Konten', 'Beispielbank Giro', 'Alltag', 'landmark', 1), entry('Konten', 'Tagesgeld Beispielbank', 'Sparen', 'piggy', 5),
    booking('Migros Beispiel', '6. Dez. · Lebensmittel', -86.15, 'basket', 2), booking('Example Energie AG', '3. Dez. · Strom', -142.3, 'zap', 3), booking('Lohn Acme AG', '25. Nov. · Einkommen', 6200, 'wallet', 5),
    booking('Bahn Beispiel', '22. Nov. · Mobilität', -48, 'ticket', 8), entry('Verträge', 'Strom Wohnung', 'monatlich, 142.30 CHF', 'repeat', 'neutral'), entry('Verträge', 'Mobilfunk Beispiel', 'monatlich, 29.00 CHF', 'repeat', 'neutral'),
  ],
  omni: [
    entry('Mail', 'Elternabend am 9. Dezember', 'Primarschule Oberbeispiel · 08:12', 'mail', 1), entry('Mail', 'Ihre Bestellung ist unterwegs', 'Shop Beispiel · gestern', 'mail', 1),
    entry('Aufgaben', 'Steuererklärung abgeben', 'fällig am 15. Dezember', 'listChecks', 5), entry('Aufgaben', 'Stromrechnung bezahlen', 'fällig am 4. Januar', 'listChecks', 5), entry('Termine', 'Zahnarzt', 'Di, 14:30, Praxis Beispiel', 'calendar', 4),
    person('Kim Muster', 'Familie'), person('Alex Beispiel', 'Arbeit'),
  ],
  acme: [
    entry('Projekte', 'Website-Relaunch', 'Woche 3 von 8', 'rocket', 1), entry('Projekte', 'Stromsparen im Büro', 'startet im Januar', 'zap', 3), entry('Aufgaben', 'Texte Startseite', 'Website-Relaunch · heute', 'listChecks', 5),
    entry('Aufgaben', 'Offerte Druckerei', 'Messe 2027 · Freitag', 'listChecks', 5), person('Sam Lee', 'Projektleitung'), person('Kim Muster', 'Gestaltung'),
  ],
};
const QUICK: Record<BrandId, CommandItem> = {
  paper: { id: 'action:new', label: 'Dokument scannen', icon: 'scan', color: 'accent', aliases: ['Foto', 'Beleg', 'neu'] },
  finance: { id: 'action:new', label: 'Buchung erfassen', icon: 'plus', color: 'accent', aliases: ['neu', 'Ausgabe'] },
  omni: { id: 'action:new', label: 'Neue Aufgabe', icon: 'plus', color: 'accent', aliases: ['Todo', 'erfassen'] },
  acme: { id: 'action:new', label: 'Neues Projekt', icon: 'plus', color: 'accent', aliases: ['anlegen'] },
};

let failures = 0;
const mode = () => new URLSearchParams(location.search).get('find');

export function LabCommand({ brand, theme, sheet, go, setTheme }: { brand: BrandId; theme: Theme; sheet: Pick<CommandSheetProps, 'open' | 'onClose' | 'defaultQuery'>; go: (route: Route) => void; setTheme: (theme: Theme) => void }) {
  const dark = theme === 'dark';
  const groups = useMemo<CommandGroup[]>(() => [
    { title: 'Aktionen', items: [
      { ...QUICK[brand], onSelect: () => toast(QUICK[brand].label) },
      { id: 'action:theme', label: dark ? 'Helle Darstellung' : 'Dunkle Darstellung', icon: dark ? 'sun' : 'contrast', aliases: ['Dunkelmodus', 'Theme'], onSelect: () => setTheme(dark ? 'light' : 'dark') },
      // Asks back: it runs once the palette is closed, so the question stands alone
      { id: 'action:clear', label: 'Demo-Daten löschen', detail: 'fragt vorher', icon: 'trash', typedOnly: true, onSelect: () => { void confirmSheet({ title: 'Demo-Daten löschen?', text: 'Das Lab erfindet sie beim nächsten Laden neu.', confirm: 'Löschen', danger: true }).then((yes) => { if (yes) toast('Gelöscht'); }); } },
    ] },
    { title: 'Seiten', items: [
      ...ROUTES.map((r): CommandItem => ({ id: `page:${r}`, label: routeTitle(brand, r), icon: routeIcon(brand, r), aliases: PAGE_WORDS[r], keys: GO_KEYS[r] && `g ${GO_KEYS[r]}`, href: `?brand=${brand}&route=${r}` })),
      { id: 'page:docs', label: 'Doku des Designsystems', icon: 'book', href: 'https://platform-upstream.github.io/app-foundation/', external: true },
    ] },
  ], [brand, dark, setTheme]);
  const search = async (query: string, signal: AbortSignal): Promise<CommandGroup[]> => {
    const how = mode();
    await new Promise((resolve) => setTimeout(resolve, how === 'slow' ? 2400 - Math.min(query.length, 6) * 350 : 350));
    if (signal.aborted) return [];
    if (how === 'fail' && failures++ === 0) throw new Error('lab');
    const hits = rank(CONTENT[brand], query).map(({ group, ...item }) => ({ group, item: { ...item, onSelect: () => toast(item.label) } }));
    return [...new Set(hits.map((h) => h.group))].map((title) => ({ title, items: hits.filter((h) => h.group === title).map((h) => h.item) }));
  };
  return (
    <CommandSheet {...sheet} groups={groups} search={search} recentKey={`lab-command-${brand}`} text={{ title: `In ${BRAND_NAMES[brand]} suchen` }}
      resolveRecent={(id) => { const hit = CONTENT[brand].find((c) => c.id === id); return hit && { ...hit, onSelect: () => toast(hit.label) }; }}
      onNavigate={(href) => go((new URLSearchParams(href).get('route') ?? 'home') as Route)} />
  );
}
