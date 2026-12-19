# Icons

> One outline icon set by name, sized and stroked by the slot it sits in, with a way to add an app's own glyphs.

Source: https://platform-upstream.github.io/app-foundation/foundations/icons/

The module ships one outline set (`design-icons.ts`, Lucide, ISC; a Feather part MIT). Every
`icon` prop takes a name (`icon="plus"`); the slot decides size and stroke, so a glyph looks the
same in a button, a tab, a row lead and the sidebar. Icons are line drawings; icon chips are
filled with an outline only for "planned".

Every icon by category (99 in 7 categories); on the page with search and a detail view of each glyph on its 24 grid.

| Slot | Size | Stroke | Line on screen | Where |
|---|---|---|---|---|
| `--ds-icon-sm` | 16 px | `--ds-stroke-firm` 2.2 | 1.47 px | chips, field ends, inline |
| `--ds-icon-md` | 18 px | `--ds-stroke-medium` 2 | 1.50 px | buttons, search, banners |
| `--ds-icon` | 20 px | `--ds-icon-stroke` 1.75 | 1.46 px | the default: sidebar, a bare row lead |
| `--ds-icon-lg` | 22 px | `--ds-icon-stroke` 1.75 | 1.60 px | head and close buttons, row end icons, swipe actions, the accent tab |
| `--ds-icon-xl` | 28 px | `--ds-icon-stroke` 1.75 | 2.04 px | tile glyphs |

**Life**

| Name | Keywords |
|---|---|
| `rocket` | rocket, launch, start, release, Start, Rakete, Veröffentlichen |
| `cake` | cake, birthday, party, Geburtstag, Kuchen, Feier |
| `bike` | bike, bicycle, cycling, sport, Velo, Fahrrad, Sport |
| `plane` | plane, flight, travel, holiday, Flug, Reise, Ferien |
| `chefHat` | chef, hat, cook, kitchen, recipe, Kochen, Küche, Rezept |
| `flame` | flame, fire, hot, streak, energy, Feuer, Heizung, Serie |
| `users` | users, people, group, family, team, Personen, Gruppe, Familie |
| `sun` | sun, light, day, weather, bright, Hell, Sonne, Tag, Wetter |
| `leaf` | leaf, nature, green, plant, Natur, Pflanze, Garten |
| `soup` | soup, food, meal, bowl, Essen, Suppe, Mahlzeit |
| `cpu` | cpu, processor, chip, compute, server, Prozessor, Rechner, Server |
| `building` | building, company, office, sender, Firma, Gebäude, Absender |
| `flask` | flask, lab, experiment, test, Labor, Versuch, Test |
| `wheat` | wheat, grain, farm, bread, Getreide, Brot, Landwirtschaft |
| `house` | house, home, start, overview, Haus, Start, Übersicht, Zuhause |
| `zap` | zap, lightning, energy, ai, fast, power, Blitz, Energie, Strom, KI |
| `heart` | heart, favourite, like, health, Favorit, Gesundheit, Herz |
| `utensils` | utensils, restaurant, food, dining, Restaurant, Essen, Besteck |
| `briefcase` | briefcase, work, job, business, Arbeit, Beruf, Geschäft |
| `user` | user, person, profile, account, me, Person, Profil, Konto, Ich |
| `tv` | tv, television, watch, video, series, Fernsehen, Serie, Video |
| `gift` | gift, present, reward, bonus, Geschenk, Bonus |
| `mapPin` | map, pin, location, place, address, Ort, Adresse, Standort, Karte |

**Money**

| Name | Keywords |
|---|---|
| `scale` | scale, balance, law, compare, Waage, Recht, Vergleich |
| `basket` | basket, shopping, groceries, buy, Einkauf, Korb, Lebensmittel |
| `cart` | cart, shopping, buy, order, Warenkorb, Einkaufen, Bestellung |
| `fuel` | fuel, petrol, car, gas station, Tanken, Benzin, Auto |
| `ticket` | ticket, event, admission, coupon, Ticket, Eintritt, Gutschein |
| `wallet` | wallet, money, account, payment, Geld, Konto, Portemonnaie |
| `landmark` | landmark, bank, institution, tax, government, Bank, Amt, Steuern |
| `piggy` | piggy, savings, save money, Sparen, Sparschwein, Erspartes |
| `card` | card, credit card, payment, debit, Karte, Kreditkarte, Zahlung |
| `trending` | trending, growth, chart, up, investment, Entwicklung, Wachstum, Anlage |
| `tag` | tag, label, category, price, Kategorie, Etikett, Preis |
| `receipt` | receipt, invoice, bill, payment, Rechnung, Quittung, Beleg |
| `chart` | chart, statistics, report, bars, analysis, Diagramm, Auswertung, Statistik |
| `euro` | euro, currency, money, eur, Euro, Währung, Geld |

**Documents**

| Name | Keywords |
|---|---|
| `database` | database, data, storage, import, Daten, Speicher, Datenbank |
| `mail` | mail, email, message, letter, E-Mail, Post, Nachricht |
| `bookmark` | bookmark, save, later, mark, Merken, Lesezeichen, Später |
| `newspaper` | newspaper, news, article, read, Zeitung, Artikel, Nachrichten |
| `rss` | rss, feed, subscribe, source, Feed, Quelle, Abo |
| `listChecks` | list, checks, tasks, todo, checklist, Aufgaben, Liste, Erledigt |
| `archive` | archive, store, box, done, Archiv, Ablage, Archivieren |
| `folder` | folder, directory, files, collection, Ordner, Mappe, Ablage |
| `scan` | scan, camera, document, capture, Scannen, Erfassen, Dokument |
| `file` | file, document, page, paper, Dokument, Datei, Beleg |
| `grid` | grid, apps, overview, tiles, dashboard, Kacheln, Übersicht, Raster |
| `fileCheck` | file, check, contract, approved, document done, Vertrag, Geprüft, Erledigt |
| `inbox` | inbox, incoming, new, empty, tray, Eingang, Posteingang, Leer |
| `book` | book, read, guide, docs, library, Buch, Lesen, Anleitung |
| `textSize` | text, size, font size, typography, larger text, Schriftgrösse, Text, Grösser |
| `contrast` | contrast, theme, dark mode, appearance, Kontrast, Darstellung, Dunkel |
| `mailOpen` | mail, open, read mail, opened, letter, Gelesen, Geöffnet, Brief |
| `stamp` | stamp, approve, seal, official, Stempel, Genehmigen, Amtlich |

**Actions**

| Name | Keywords |
|---|---|
| `reply` | reply, answer, respond, back, Antworten, Zurück |
| `ellipsis` | ellipsis, more, menu, options, dots, Mehr, Menü, Optionen |
| `search` | search, find, look up, magnifier, Suche, Suchen, Finden |
| `x` | x, close, cancel, remove, clear, Schliessen, Abbrechen, Entfernen |
| `check` | check, done, ok, confirm, tick, Erledigt, Bestätigen, Haken |
| `clip` | clip, attachment, attach, paperclip, Anhang, Anhängen, Büroklammer |
| `copy` | copy, duplicate, clipboard, Kopieren, Duplizieren, Zwischenablage |
| `sliders` | sliders, settings, filter, adjust, controls, Filter, Einstellen, Regler |
| `upload` | upload, import, send, share out, Hochladen, Import |
| `settings` | settings, preferences, gear, options, configuration, Einstellungen, Zahnrad, Optionen |
| `plus` | plus, add, new, create, Neu, Hinzufügen, Erstellen |
| `minus` | minus, remove, less, subtract, Weniger, Entfernen |
| `trash` | trash, delete, remove, bin, Löschen, Papierkorb, Entfernen |
| `refresh` | refresh, reload, sync, update, retry, Aktualisieren, Neu laden, Synchronisieren |
| `repeat` | repeat, recurring, again, loop, subscription, Wiederholen, Wiederkehrend, Abo |
| `pencil` | pencil, edit, rename, write, change, Bearbeiten, Umbenennen, Ändern |
| `share` | share, export, send, share out, Teilen, Senden, Export |
| `logout` | logout, sign out, exit, leave, Abmelden, Verlassen |
| `send` | send, submit, message, paper plane, Senden, Abschicken, Nachricht |
| `undo` | undo, revert, back, restore, Rückgängig, Zurücknehmen |
| `maximize` | maximize, fullscreen, expand, enlarge, Vollbild, Vergrössern |

**Status**

| Name | Keywords |
|---|---|
| `pause` | pause, hold, stop, paused, Pause, Anhalten, Pausiert |
| `info` | info, information, about, hint, Information, Hinweis |
| `alert` | alert, warning, error, attention, Warnung, Fehler, Achtung |
| `target` | target, goal, focus, aim, Ziel, Fokus |
| `xCircle` | x, circle, clear, remove, error, Leeren, Entfernen, Fehler |
| `checkCircle` | check, circle, success, done, paid, Erfolg, Bezahlt, Erledigt |
| `help` | help, question, support, faq, Hilfe, Frage, Support |
| `shield` | shield, security, privacy, protection, insurance, Sicherheit, Schutz, Versicherung |
| `bell` | bell, notification, reminder, alert, Benachrichtigung, Erinnerung, Glocke |
| `eyeOff` | eye, off, hide, private, mask, invisible, Ausblenden, Verbergen, Privat |
| `loader` | loader, loading, spinner, busy, progress, Laden, Lädt, Beschäftigt |

**Time**

| Name | Keywords |
|---|---|
| `timer` | timer, stopwatch, countdown, time, Stoppuhr, Zeit, Dauer |
| `clock` | clock, time, later, schedule, due, Uhr, Zeit, Später, Fällig |
| `calendar` | calendar, date, event, day, month, Kalender, Datum, Termin |
| `calendarPlus` | calendar, plus, add event, schedule, new date, Termin hinzufügen, Planen |
| `sunrise` | sunrise, morning, day start, early, Morgen, Sonnenaufgang, Früh |

**Arrows**

| Name | Keywords |
|---|---|
| `arrows` | arrows, transfer, swap, exchange, Umbuchung, Tauschen, Übertrag |
| `chevR` | chev, r, next, forward, right, disclosure, Weiter, Rechts, Pfeil |
| `chevL` | chev, l, back, previous, left, Zurück, Links, Pfeil |
| `chevD` | chev, d, down, expand, open, Aufklappen, Unten |
| `arrowUpRight` | arrow, up, right, external, open, outgoing, Extern, Öffnen, Ausgang |
| `arrowDownLeft` | arrow, down, left, incoming, received, Eingang, Erhalten |
| `arrowRight` | arrow, right, next, continue, forward, Weiter, Nächster |

*Takeaway:* small slots take a firmer stroke, so the line on screen stays near 1.5 px from 16 to 22 px.

There are five slots, 16, 18, 20, 22 and 28 px (`--ds-icon-sm` … `-xl`). They are sizes on the
length scale, not spaces, so they need not sit on the 4 px grid: each is a little larger than the
text it stands beside. The tab bar (24 capsule, 26 docked), Back (26) and the empty state (40)
have their own tokens.

## The grid and its keylines

Every glyph is drawn on a 24 × 24 grid with 2 px of padding. Shapes do not fill the same box:
a circle looks smaller than a square of the same width, so each shape has its own keyline.

| Icon | Keyline |
|---|---|
| `clock` | circle Ø 20 |
| `calendar` | square 18 |
| `file` | upright 16 × 20 |
| `card` | wide 20 × 16 |

Each drawn on the 24 grid with 2 px padding.

*Takeaway:* every glyph takes the keyline of its shape, so round, square, upright and wide icons look the same size side by side.

## Beside words

The slot picks the size from the text it sits beside: a little larger than the words, because a
line drawing carries less ink than a letter of the same height.

A button ("Rechnung erfassen" with plus) and two rows (a bell lead, a receipt tile with an amount), measured:

| Measure | Token | px |
|---|---|---|
| button icon | `--ds-icon-md` | 18 |
| icon to the words | `--ds-space-8` | 8 |
| row lead icon | `--ds-icon` | 20 |
| icon tile | `--ds-ichip-size` | 28 |

*Takeaway:* the icon grows with the words beside it, about 1.1 to 1.3 times the text size; icon and words share one centre line.

## Icon tiles

An `IconChip` puts a glyph on a coloured tile to name a category in a list: groceries, rent,
insurance. One colour per meaning, the same across the app.

| Tile | Size |
|---|---|
| `IconChip size="sm"` | 22 px |
| `IconChip` (default) | 28 px |
| `IconChip size="md"` | 40 px |
| `IconChip size="lg"` | 56 px |

Eight data colours, round with initials for people, outline for planned, neutral for settings.

*Takeaway:* a tile carries a category: one data colour per meaning, a white glyph at 56 % of the tile.

## App icons

The lab brands each have one app icon: a flat field in the brand's core colour, a glyph from
this set, a corner of 22.5 % like the phone's own icons. The same tile works from a 16 px
favicon to a 120 px home-screen icon; as a maskable icon the glyph stays in the safe circle.

| App | Field | Glyph colour | Contrast | Nearest app (ΔE) |
|---|---|---|---|---|
| finance | #1f6feb | #ffffff | 4.6:1 | acme (21) |
| paper | #d9381e | #ffffff | 4.6:1 | omni (22) |
| omni | #e9a114 | #1e1915 | 7.9:1 | paper (22) |
| acme | #0f7b6c | #ffffff | 5.2:1 | finance (21) |

Shown as tiles, on a phone home screen, at 16, 32, 64 and 120 px, and maskable with the safe circle. Glyph at 61 % of the tile, corner radius 22.5 %.

*Takeaway:* one flat field per app in its brand core, a glyph from the same icon set; the fields stay far apart so the apps are told apart on a home screen.

## Choosing an icon

- Search by meaning in the browser above, or with `find_icon` on the MCP server.
- One meaning, one glyph across the app: `receipt` for bills everywhere, not `file` in one place.
- An icon next to words repeats their meaning; an icon alone needs a `label` (`IconButton`).
- State actions are words ("Starten", "Stoppen"), not a play or pause glyph alone.

**Do:** Every bill has the receipt: the eye finds the bills by the glyph without reading.

```tsx
import { Group, IconChip, Row, Amount } from './foundation/Design.js';

export default function Example() {
  return (
    <Group label="Rechnungen">
      <Row lead={<IconChip icon="receipt" color={3} />} title="Stromrechnung" subtitle="31. Dez." value={<Amount value={-142.3} />} />
      <Row lead={<IconChip icon="receipt" color={3} />} title="Zahnarzt" subtitle="8. Jan." value={<Amount value={-86} />} />
      <Row lead={<IconChip icon="receipt" color={3} />} title="Versicherung" subtitle="15. Jan." value={<Amount value={-312.4} />} />
    </Group>
  );
}
```

**Don't:** Three glyphs and three colours for the same kind of thing: the list looks like three kinds.

```tsx
import { Group, IconChip, Row, Amount } from './foundation/Design.js';

export default function Example() {
  return (
    <Group label="Rechnungen">
      <Row lead={<IconChip icon="receipt" color={3} />} title="Stromrechnung" subtitle="31. Dez." value={<Amount value={-142.3} />} />
      <Row lead={<IconChip icon="file" color={1} />} title="Zahnarzt" subtitle="8. Jan." value={<Amount value={-86} />} />
      <Row lead={<IconChip icon="fileCheck" color={6} />} title="Versicherung" subtitle="15. Jan." value={<Amount value={-312.4} />} />
    </Group>
  );
}
```

**Do:** What happens when the button is pressed, in words.

```tsx
import { Button } from './foundation/Design.js';

export default function Example() {
  return (
    <div className="ds-actions--row">
      <Button variant="primary">Aufzeichnung stoppen</Button>
    </div>
  );
}
```

**Don't:** A pause glyph alone: does it pause, stop or show that it is paused?

```tsx
import { IconButton } from './foundation/Design.js';

export default function Example() {
  return (
    <div className="ds-actions--row">
      <IconButton icon="pause" label="Aufzeichnung stoppen" />
    </div>
  );
}
```

## Own glyphs

An app adds glyphs once, at start, with `registerIcons`; the value is the SVG's inner markup on a
24 × 24 grid with strokes, written in the app's code and never taken from data:

```ts
import { registerIcons } from './foundation/Design.js';

registerIcons({
  heatPump: '<path d="M4 6h16v12H4z"/><circle cx="12" cy="12" r="3"/>',
});
```

Then `icon="heatPump"` works in every slot. Tell ESLint about the name:
`'design/icon-name': ['error', { extra: ['heatPump'] }]`.

A React component works as well: every `icon` prop also takes an element (`IconLike` is a name
or a `ReactElement`). Give an own stroke icon the class `ds-i` and every slot sizes and strokes it
like the module's glyphs:

```tsx
<Button icon={<MyIcon className="ds-i" />}>Ablesen</Button>
```

A logo keeps its fills: `.ds-logo--fill` or an `<svg>` without `ds-i`. A "look here" mark on a
sidebar entry is its `dot`, not a dot drawn into the icon.

## Rules

- MUST `icons.names` Use names from `design-icons.ts` or glyphs added with `registerIcons`; an unknown name warns in development and fails ESLint.
- MUST `icons.label` Give every icon without visible words an accessible `label`.
- SHOULD `icons.one-meaning` Use one glyph per meaning across the app.
- SHOULD `icons.ds-i` Give an own stroke icon the class `ds-i` instead of sizing it with CSS.
- NEVER `icons.no-inline-svg` No inline SVG copies of the module's glyphs or own icon CSS for sizes and strokes.

## Related

- [Icon](https://platform-upstream.github.io/app-foundation/components/icon.md)
- [Icon chip and leads](https://platform-upstream.github.io/app-foundation/components/icon-chip.md)
- [Icon button](https://platform-upstream.github.io/app-foundation/components/icon-button.md)
- [Agents](https://platform-upstream.github.io/app-foundation/getting-started/agents.md)
