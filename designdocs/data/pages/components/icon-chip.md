# Icon chip and leads

> The mark in a row's lead column: icon chip, logo, initials, avatar, date leaf or page preview.

Source: https://platform-upstream.github.io/app-foundation/components/icon-chip/

Status: Stable · since v1.23.0 · last changed v1.54.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { IconChip, LogoTile, Initials, Avatar, CalendarLead, PageLead, LogoLead } from './foundation/Design.js';
```

A row's lead tells at a glance what kind of entry it is. `IconChip` is a filled tile with an icon
(or a short text) in a data colour, or with `soft` the colour thin and the icon in its dark tone; the other leads are drawn for one kind of thing: `LogoTile`
and `LogoLead` for third-party logos, `Initials` for a person, `CalendarLead` for a date,
`PageLead` for a document. `Avatar` is the signed-in person in the header and profile.

**Example: Row leads.** A calendar leaf for a date, a page preview for a document, initials for a person, a logo of any shape, and a logo tile with a fallback.

```tsx
import { CalendarLead, Group, Initials, LogoLead, LogoTile, PageLead, Row } from './foundation/Design.js';

const svg = (inner: string, w: number, h: number) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inner}</svg>`)}`;

// A wide word mark (a sign and a name) and an app icon, as a bank and an app would send them
const WIDE_LOGO = svg('<rect x="0" y="6" width="28" height="28" rx="7" fill="#0f5bd7"/><path d="M8 26V14l6-4 6 4v12M11 26v-7h6v7" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/><text x="36" y="27" font-family="system-ui, sans-serif" font-size="17" font-weight="700" fill="#0f2a55">Beispiel</text>', 120, 40);
const APP_ICON = svg('<defs><linearGradient id="a" x2="0" y2="1"><stop offset="0" stop-color="#ffb347"/><stop offset="1" stop-color="#e8590c"/></linearGradient></defs><rect width="64" height="64" fill="url(#a)"/><path d="M20 14h16l10 10v26H20z" fill="#fff"/><path d="M36 14v10h10" fill="#ffd8a8"/><path d="M25 32h14M25 38h14M25 44h9" stroke="#e8590c" stroke-width="2.5" stroke-linecap="round"/>', 64, 64);

export default function Example() {
  return (
    <Group label="Beispiele">
      <Row title="Abfallgebühren" subtitle="Gemeinde Beispiel" lead={<CalendarLead month="Nov" day="22" label="22. November" />} meta="überfällig" metaTone="negative" />
      <Row title="Stromrechnung Dezember" subtitle={['12.12.', 'Energie Nord']} lead={<PageLead />} />
      <Row title="Anna Muster" subtitle="Projekt Nord" lead={<Initials name="Anna Muster" />} />
      <Row title="Beispielbank" subtitle="Privatkonto" lead={<LogoLead src={WIDE_LOGO} />} />
      <Row title="Paper" subtitle="App-Icon" lead={<LogoTile src={APP_ICON} fill size="md" />} />
      <Row title="Finance" subtitle="Ohne Logo" lead={<LogoTile src="" fill size="md" fallback={{ icon: 'chart', color: 1 }} />} />
    </Group>
  );
}
```

## When to use

- A category or kind (Lebensmittel, Wohnen, Rechnung): `IconChip icon color`; one colour slot per category, kept across the app.
- Many tiles under each other (tasks, mails, an agenda): `IconChip soft`, so the titles lead and the colours only sort.
- A planned entry that is not there yet: `IconChip outline`.
- An app icon or a site's icon (from an icon route): `LogoTile src fill` for an app icon, without `fill` for a site's icon on white; `fallback` for a missing or failing picture.
- A bank's or shop's logo of any shape: `LogoLead src` (one optical size for wide, tall and square logos).
- A person or an organisation without a logo: `Initials name`; neutral by default, `color={nameColor(name)}` where people are told apart by it (mail, chat).
- An appointment or due date: `CalendarLead month day label`.
- A document: `PageLead` (drawn lines) or `PageLead src` with its thumbnail.
- The signed-in person: `Avatar name photo` (`large` in the profile, `color` for the person's own colour).

## When not to use

- An icon beside words in a button, a status or a head: the component's own `icon` prop.
- A small count on an icon: `Badge`.
- A picture people recognise the entry by (a cover, a poster): `MediaTile`.
- A state (paid, overdue): `Status` or `Stamp`, not a coloured chip.

**Example: Icon chips.** A filled tile in a data colour (1–8), accent or neutral; sizes sm, md (40) and lg; round, text instead of an icon, outline for something planned.

```tsx
import { IconChip } from './foundation/Design.js';

const SLOTS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

export default function Example() {
  return (
    <div className="ds-stack">
      <div className="ds-actions--row">
        {SLOTS.slice(0, 5).map((c) => <IconChip key={c} icon="tag" color={c} />)}
      </div>
      <div className="ds-actions--row">
        {SLOTS.slice(5).map((c) => <IconChip key={c} icon="tag" color={c} />)}
        <IconChip icon="zap" color="accent" />
        <IconChip icon="folder" color="neutral" />
      </div>
      <div className="ds-actions--row">
        <IconChip icon="wallet" color={5} size="sm" />
        <IconChip icon="wallet" color={5} />
        <IconChip icon="wallet" color={5} size="md" />
        <IconChip icon="wallet" color={5} size="lg" />
      </div>
      <div className="ds-actions--row">
        <IconChip icon="user" color={2} size="md" round />
        <IconChip text="12" color={4} size="md" />
        <IconChip icon="clock" color="neutral" size="md" outline label="geplant" />
      </div>
    </div>
  );
}
```

**Example: Soft chips in a long list.** The colour thin and the icon in its dark tone, so the titles lead where many tiles stand under each other.

```tsx
import { Group, IconChip, Row } from './foundation/Design.js';

export default function Example() {
  return (
    <Group label="Agenda">
      <Row title="Zahnarzt" subtitle={['Fr 09:30', 'Praxis Beispiel']} lead={<IconChip icon="heart" color={4} soft />} />
      <Row title="Paket abholen" subtitle={['Fr 16:00', 'Post Beispielstrasse']} lead={<IconChip icon="basket" color={2} soft />} />
      <Row title="Elternabend" subtitle={['Mo 19:00', 'Schule Beispiel']} lead={<IconChip icon="users" color={5} soft />} />
      <Row title="Heizung entlüften" subtitle="Haus" lead={<IconChip icon="flame" color={3} soft />} />
    </Group>
  );
}
```

**Example: Avatar and initials.** Avatar is the signed-in person (photo or initials, large in the profile); Initials is a person in a list, neutral or in the colour of the name.

```tsx
import { Avatar, Initials, nameColor } from './foundation/Design.js';

const PHOTO = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" fill-opacity="0.12"/><circle cx="36" cy="28" r="13" fill-opacity="0.35"/><path d="M10 72c3-16 13-24 26-24s23 8 26 24z" fill-opacity="0.35"/></svg>')}`;

export default function Example() {
  return (
    <div className="ds-actions--row">
      <Avatar name="Anna Muster" />
      <Avatar name="Anna Muster" photo={PHOTO} />
      <Avatar name="Anna Muster" large />
      <Avatar name="Anna Muster" photo={PHOTO} large />
      <Initials name="Ben Beispiel" />
      <Initials name="Anna Muster" color={nameColor('Anna Muster')} />
      <Initials name="Cleo Muster" color={nameColor('Cleo Muster')} />
    </div>
  );
}
```

## Rules

- MUST `icon-chip.filled` Chips are filled; `outline` only for something planned, not yet there.
- MUST `icon-chip.one-kind` One kind of lead per list: all chips, all logos or all initials; a missing logo falls back with `LogoTile fallback` in the same size.
- SHOULD `icon-chip.one-weight` Filled or soft for a whole list, never both in one.
- MUST `icon-chip.label` A lead that carries meaning not in the row's words (a date leaf, a planned outline) gets a `label`; otherwise it stays decorative.
- SHOULD `icon-chip.colour-slot` Colour by meaning: a data slot (`color={1…8}`) per category, `accent` for the app's own, `neutral` for a calm brand or unsorted entries; never a raw colour (`fill` takes a token).
- SHOULD `icon-chip.logo-tile` Third-party logos go through `LogoTile` or `LogoLead`, never as an `<img>` in an own frame: the tile judges the ring and keeps one size and corner.
- SHOULD `icon-chip.size` Leave `size` out in rows (the lead column fits it); `md` (40) where a brand sets large chips, `sm` in a hero's over-line.
- SHOULD `icon-chip.name-colour` A person's colour comes from `nameColor(name)`, so it is the same in every list and app; no app picks one by position.
- NEVER `icon-chip.text-long` No more than two characters in `text` (initials, a number).

## Do and don't

**Do:** Filled chips for what is there; one outline marks the planned entry.

```tsx
import { Amount, Group, IconChip, Row } from './foundation/Design.js';

export default function Example() {
  return (
    <Group label="Ausgaben">
      <Row title="Miete" subtitle="bezahlt" lead={<IconChip icon="house" color={6} />} value={<Amount value={-1850} />} />
      <Row title="Strom" subtitle="bezahlt" lead={<IconChip icon="zap" color={3} />} value={<Amount value={-142.3} />} />
      <Row title="Hausrat" subtitle="geplant" lead={<IconChip icon="shield" color="neutral" outline />} value={<Amount value={-412.3} />} />
    </Group>
  );
}
```

**Don't:** All chips as outlines: the planned entry no longer stands out and the list looks unfinished.

```tsx
import { Amount, Group, IconChip, Row } from './foundation/Design.js';

export default function Example() {
  return (
    <Group label="Ausgaben">
      <Row title="Miete" subtitle="bezahlt" lead={<IconChip icon="house" color={6} outline />} value={<Amount value={-1850} />} />
      <Row title="Strom" subtitle="bezahlt" lead={<IconChip icon="zap" color={3} outline />} value={<Amount value={-142.3} />} />
      <Row title="Hausrat" subtitle="geplant" lead={<IconChip icon="shield" color="neutral" outline />} value={<Amount value={-412.3} />} />
    </Group>
  );
}
```

## Accessibility

- `IconChip`, `Initials` and `Avatar` are `aria-hidden` by default; the row's title names the entry. `IconChip label` makes it `role="img"` with that name.
- `IconChip text` and `Avatar` initials are drawn as generated content, so they do not change the name of the link or button around them.
- `CalendarLead` and `PageLead` with `label` are `role="img"`; give the date leaf its date in words ("22. November").
- `LogoLead alt` is empty by default: the row's title names the bank or shop.
- `LogoTile` keeps its final size while loading (skeleton tone), so nothing shifts when the picture comes.

## Content

- `CalendarLead month`: a three-letter month ("Nov", "Dez"); `day` the number without a point.
- `Initials name`: the full name; the module takes the first letters of the first and last word ("Anna Muster" → "AM").
- `label` on a lead: the fact in words, not the picture ("geplant", not "gestrichelter Kreis").

## Anatomy and tokens

Marked on the example Row leads. Values light / dark.

| # | Part | Element | Tokens it reads |
|---|---|---|---|
| 1 | Icon chip: The tinted square with a glyph; colour from the data palette | `.ds-ichip` | `width`: `--ds-ichip-size`, `height`: `--ds-ichip-size`, `border-radius`: `--ds-ichip-radius`, `background`: `--ds-ichip-bg`, `color`: `--ds-ichip-fg`, `font-size`: `--ds-ichip-size`, `font-size`: `--ds-ratio-initials`, `font-weight`: `--ds-weight-semibold`, `line-height`: `--ds-leading-none`, `letter-spacing`: `--ds-tracking-none` |

Component tokens:

- `--ds-ichip-size` = `28px`
- `--ds-ichip-size-sm` = `22px`
- `--ds-ichip-size-md` = `40px`
- `--ds-ichip-size-lg` = `56px`
- `--ds-ichip-radius` = `min(22%, 8px)`
- `--ds-ichip-glyph` = `0.56`
- `--ds-ichip-logo` = `0.64`
- `--ds-ichip-logo-radius` = `22.5%`: a logo tile's corner: the App Store's app icon

## Props

### IconChip

The filled square in a row's lead: an icon, a letter or a logo on a colour of the kit. Decorative unless it has a `label`.

German search terms: Symbol, Kategorie, Art, Zeilensymbol, Kreis, Kachel.

| Prop | Type | Default | Description |
|---|---|---|---|
| `icon` | `IconLike` |  | The icon: a name or an element. Without icon, text and logo the chip is an empty colour tile. |
| `text` | `string` |  | Text instead of an icon (initials, a number); white on the fill. Drawn as generated content (`data-text`), like Avatar's initials: no text in the name of a link or button around it. |
| `color` | `ChipColor` |  | A data slot, accent or neutral; or `fill` (a CSS colour token, e.g. `var(--area-3)`) with `on`. |
| `fill` | `string` |  | The fill as a CSS colour (a token, e.g. `var(--area-3)`); overrides `color`. |
| `on` | `string` |  | The icon or text colour on `fill` (a CSS colour); default: the text colour on accent. |
| `size` | `'sm' \| 'md' \| 'lg'` |  | sm 22, md 40, lg 56; default 28 (40 under the "large" chip setting). |
| `round` | `boolean` |  | A circle instead of the rounded square. |
| `soft` | `boolean` |  | The colour thin, the glyph in its dark tone: for lists where many tiles stand under each other. |
| `outline` | `boolean` |  | Not yet there (planned): an outline instead of the fill. |
| `logo` | `ReactNode` |  | A third party's logo (an <img> or <svg>) as the App Store shows app icons: the corner 22.5 % of the edge, one size in every list. For a picture `LogoTile` judges the ring itself. |
| `logoFill` | `boolean` |  | The logo fills the box to the edge (an app icon) instead of sitting at 64 % on white. |
| `light` | `boolean` |  | A visible ring (1.25 px, a cool blue-grey at 20 %): a light logo (white or near white at its rim) would melt into a white page without it. Default: on for a logo on white, off for a filling one (a dark or coloured app icon stands on its own). |
| `label` | `string` |  | Makes the chip an image with this name; without it the chip is decorative. |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |
| `extraIcons` | `Record<string, string>` |  | App-owned glyphs for `icon` (Icon's `extra`). |

### LogoTile

A third party's logo picture as a tile like the App Store's: `fill` (an app icon, an apple-touch-icon) fills the tile to the edge, else it sits on white; every tile has one size and corner (22.5 %), and only a light picture gets the ring (judged from the rim once loaded). Loading, the tile stands in its final size in the skeleton tone (no shift when the picture comes); with `fallback` (an app list's own glyph, initials) a picture that fails or is missing (`src` empty, a 204 or 404 from the icon route) shows that chip in the same size instead.

German search terms: Logo, Markenzeichen, Firmenlogo, App-Symbol, Kachel.

| Prop | Type | Default | Description |
|---|---|---|---|
| `src` (required) | `string` |  | The picture's URL; empty counts as missing (shows `fallback`). |
| `fill` | `boolean` |  | The picture fills the tile to the edge (an app icon) instead of sitting at 64 % on white. |
| `size` | `IconChipProps['size']` |  | The tile size as IconChip's: sm 22, md 40, lg 56; default 28. |
| `label` | `string` |  | Makes the tile an image with this name; without it the tile is decorative. |
| `light` | `boolean` |  | Forces the ring on or off; default: always on white, judged from the picture's rim with `fill`. |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |
| `onError` | `() => void` |  | Called once when the picture fails to load. |
| `fallback` | `Pick<IconChipProps, 'icon' \| 'text' \| 'color' \| 'fill' \| 'on' \| 'extraIcons'>` |  | The chip shown instead when the picture fails or `src` is empty (an app's glyph, initials). |

### Initials

A person or an account in a list: round, 40, neutral or in a soft `color`.

German search terms: Initialen, Person, Kürzel, Kontakt, Name.

| Prop | Type | Default | Description |
|---|---|---|---|
| `name` (required) | `string` |  | The person's name; the first letters of its first and last word are shown. |
| `color` | `ChipColor` |  | A soft colour; `nameColor(name)` gives a person the same one in every list. Default neutral. |
| `fill` | `string` |  | The fill as a CSS colour token instead of `color`; drawn a shade darker so the letters keep AA. |
| `on` | `string` |  | The letter colour on `fill` (a CSS colour). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### Avatar

The signed-in person in the header: photo or initials in the container tone.

German search terms: Profilbild, Profilfoto, Person, Konto, Benutzer, Foto.

| Prop | Type | Default | Description |
|---|---|---|---|
| `name` (required) | `string` |  | The person's name: its initials stand in while there is no photo or it fails to load. |
| `photo` | `string` |  | The photo's URL. |
| `large` | `boolean` | `false` | 72 instead of 36 (a profile page's head). |
| `color` | `ChipColor` |  | The initials' soft colour, the same as `Initials color` (the person's own, or `nameColor(name)`); default the app's accent. |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### CalendarLead

A calendar sheet as a row lead (a date: appointment, due date): the month small in the app colour, the day under it; fits the 44 lead column.

German search terms: Datum, Termin, Kalender, Fälligkeit, fällig.

| Prop | Type | Default | Description |
|---|---|---|---|
| `month` (required) | `ReactNode` |  | The month, short ("Mär"), small in the app colour. |
| `day` (required) | `ReactNode` |  | The day of the month ("14"). |
| `label` | `string` |  | Makes the lead an image with this name ("14. März"); without it decorative. |

### PageLead

A page preview as a row lead (a document): a thumbnail when there is one, else drawn lines.

German search terms: Dokument, Seite, Vorschau, Datei, Beleg, PDF.

| Prop | Type | Default | Description |
|---|---|---|---|
| `src` | `string` |  | The thumbnail's URL; without it drawn lines stand for the page. |
| `label` | `string` |  | Makes the lead an image with this name; without it decorative. |

### LogoLead

A logo of any shape (a bank, a shop) as a row lead: one fixed frame (`--ds-logolead-size`, 40), and wide, tall and square logos fill the same optical area, so a list of them looks even.

German search terms: Logo, Bank, Geschäft, Firma, Händler.

| Prop | Type | Default | Description |
|---|---|---|---|
| `src` (required) | `string` |  | The logo's URL. |
| `alt` | `string` | `''` | The logo's alt text; default '' (decorative, the row names the bank or shop). |

## Changes

- v1.49.0: `IconChip soft`: the quiet tint for lists with many icons.
- v1.44.2: Filled `Initials` with dark letters (`on`) on a light tint (a directory face) are shaded towards white instead of black, so the letters keep 4.5:1 (they fell to 4.0–4.2:1 in light mode since v1.33).
- v1.33.0: `Initials` with a `fill`: the fill is drawn 16 % darker (`--ds-initials-shade`), so the 14 px letters keep 4.5:1 on every data colour (orange was 4.2:1).

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [List](https://platform-upstream.github.io/app-foundation/components/list.md)
- [Icon](https://platform-upstream.github.io/app-foundation/components/icon.md)
- [Colour](https://platform-upstream.github.io/app-foundation/foundations/colour.md)
- [Hero](https://platform-upstream.github.io/app-foundation/components/hero.md)
- [Media tiles](https://platform-upstream.github.io/app-foundation/components/media.md)
