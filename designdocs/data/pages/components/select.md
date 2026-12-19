# Select

> A choice of one value from a list, as the native select in the field frame (Select) or as a field-like button that opens a list sheet (SelectField).

Source: https://platform-upstream.github.io/app-foundation/components/select/

Status: Stable · since v1.23.0 · last changed v1.32.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { Select, SelectField } from './foundation/Design.js';
```

`Select` is the native `<select>` in the field frame: as high as a `Field`, the module's chevron,
the system picker (the wheel on iOS). `SelectField` looks like a field but is a button: it shows
the chosen value and opens a [`ListSheet`](https://platform-upstream.github.io/app-foundation/components/sheet.md) (documented on the Sheet page) where the app keeps the options.

**Example: Native select.** The system picker in the field frame, as high as a Field; options as children.

```tsx
import { useState } from 'react';
import { Select } from './foundation/Design.js';

export default function Example() {
  const [currency, setCurrency] = useState('CHF');
  return (
    <Select label="Währung" value={currency} onChange={(e) => setCurrency(e.target.value)} help="Die Systemauswahl des Geräts.">
      <option value="CHF">Schweizer Franken</option>
      <option value="EUR">Euro</option>
      <option value="USD">US-Dollar</option>
    </Select>
  );
}
```

## When to use

- `Select`: a short list of plain words (a currency, a month, a country) where the system picker is fine.
- `Select bare`: a select without label line, help and error, in a filter row or a table head; the label becomes its `aria-label`.
- `SelectField` + `ListSheet`: many options, options with a count or a hint, a choice of several (`ListSheet multiple`), or a list the app filters.

## When not to use

- Two or three short values that should all be visible: `Segment`.
- A choice with pictures or icons: `ChoiceCards`.
- Filters over a list: `ChipRow` (a `Chip menu` opens a list sheet for one filter with many values).
- A setting on the settings page: `SettingRow kind="choice"` (it brings its own list sheet).
- Free text: `Field`.

**Example: SelectField with a list sheet.** Looks like a field, is a button; the ListSheet holds the options with counts and hints and closes on pick.

```tsx
import { useState } from 'react';
import { ListSheet, SelectField } from './foundation/Design.js';

const CATEGORIES = [
  { value: 'energie', label: 'Energie', count: 12 },
  { value: 'versicherung', label: 'Versicherung', count: 4, hint: 'Haftpflicht, Hausrat' },
  { value: 'wohnen', label: 'Wohnen', count: 9 },
  { value: 'mobilitaet', label: 'Mobilität', count: 7 },
];

export default function Example() {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState('energie');
  return (
    <>
      <SelectField label="Kategorie" value={CATEGORIES.find((c) => c.value === category)?.label} onOpen={() => setOpen(true)} />
      <ListSheet open={open} onClose={() => setOpen(false)} title="Kategorie" closeLabel="Schliessen" options={CATEGORIES} value={category} onChange={(v) => setCategory(String(v))} />
    </>
  );
}
```

## Rules

- MUST `select.kit-only` Choices are `Select` or `SelectField` with a `ListSheet`; never a raw `<select>` or an own dropdown (ESLint `no-raw-select`).
- MUST `select.label` Every select has a `label`; with `bare` or `hideLabel` it is spoken only, so the row around it must make the choice clear.
- MUST `select.value-shown` A `SelectField` always shows the chosen value; before a choice it shows a `placeholder` ("Bitte wählen"), never an empty field.
- SHOULD `select.native-short` Use `Select` for up to about a dozen plain words; with more, or with counts and hints, use `SelectField` and a `ListSheet`.
- SHOULD `select.sheet-title` The `ListSheet` title repeats the field's label, so the person knows what they choose.
- NEVER `select.navigate` A select never navigates or runs an action on change; it only sets a value. For views use `Tabs`, `Segment` or `ViewSwitch`.

## Do and don't

**Do:** Before a choice the field says what to do; after it, the value.

```tsx
import { useState } from 'react';
import { ListSheet, SelectField } from './foundation/Design.js';

const ACCOUNTS = [
  { value: 'privat', label: 'Privatkonto' },
  { value: 'spar', label: 'Sparkonto' },
];

export default function Example() {
  const [open, setOpen] = useState(false);
  const [account, setAccount] = useState<string | null>(null);
  return (
    <>
      <SelectField label="Konto" value={ACCOUNTS.find((a) => a.value === account)?.label} placeholder="Konto wählen" onOpen={() => setOpen(true)} />
      <ListSheet open={open} onClose={() => setOpen(false)} title="Konto" closeLabel="Schliessen" options={ACCOUNTS} value={account ?? ''} onChange={(v) => setAccount(String(v))} />
    </>
  );
}
```

**Don't:** An empty select field: it looks broken, and nobody can tell it opens a list.

```tsx
import { useState } from 'react';
import { ListSheet, SelectField } from './foundation/Design.js';

const ACCOUNTS = [
  { value: 'privat', label: 'Privatkonto' },
  { value: 'spar', label: 'Sparkonto' },
];

export default function Example() {
  const [open, setOpen] = useState(false);
  const [account, setAccount] = useState<string | null>(null);
  return (
    <>
      <SelectField label="Konto" value={ACCOUNTS.find((a) => a.value === account)?.label} onOpen={() => setOpen(true)} />
      <ListSheet open={open} onClose={() => setOpen(false)} title="Konto" closeLabel="Schliessen" options={ACCOUNTS} value={account ?? ''} onChange={(v) => setAccount(String(v))} />
    </>
  );
}
```

**Example: Bare selects in a filter row.** No label line, help or error; the label is spoken. Same height, border and chevron.

```tsx
import { useState } from 'react';
import { Select } from './foundation/Design.js';

export default function Example() {
  const [room, setRoom] = useState('alle');
  const [kind, setKind] = useState('alle');
  return (
    <div className="ds-actions--row">
      <Select bare label="Raum" value={room} onChange={(e) => setRoom(e.target.value)}>
        <option value="alle">Alle Räume</option>
        <option value="kueche">Küche</option>
        <option value="bad">Bad</option>
      </Select>
      <Select bare label="Art" value={kind} onChange={(e) => setKind(e.target.value)}>
        <option value="alle">Alle Arten</option>
        <option value="foto">Fotos</option>
        <option value="plan">Pläne</option>
      </Select>
    </div>
  );
}
```

## Accessibility

- `Select` is a native `<select>`: the label is tied with `for`, help and error with `aria-describedby`, `error` sets `aria-invalid`. The system picker brings its own keyboard and screen reader support.
- `SelectField` is a `<button aria-haspopup="dialog">` named by its label; its text is the value. The `ListSheet` is a modal dialog with a `listbox` of `option`s (`aria-selected`), focus moves into it and back on close.
- A single `ListSheet` closes on pick; with `multiple` it keeps open and its foot holds a done button (`doneLabel`).
- `bare` uses a string `label` as `aria-label`; give a string there.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves the focus to the select or the select field |
| Space, Enter | Opens the system picker or the list sheet |
| Arrow keys | Change the value in a native select (system behaviour) |
| Escape | Closes the list sheet without a change |

## Content

- The label is a noun: "Kategorie", "Konto", "Währung".
- Options are short nouns in sentence case, in a meaningful order (by use or by sequence), not by chance.
- A placeholder asks for the choice: "Bitte wählen", "Kategorie wählen".
- In a bare filter select, the first option names the whole: "Alle Räume", "Alle Arten".

## Props

### Select

The native select in the field frame: as high as a `Field`, the module's chevron, the system picker (the wheel on iOS). Options as children (`<option>`, `<optgroup>`). For many or rich options use `SelectField` with a `ListSheet`.

German search terms: Auswahl, Dropdown, Auswahlliste, Kategorie, Konto, wählen, auswählen.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` (required) | `ReactNode` |  | The visible label above the field (also its accessible name); never only a placeholder. |
| `help` | `ReactNode` |  | A sentence under the field that helps to fill it ("Komma oder Punkt, beides geht."). |
| `error` | `ReactNode` |  | The error under the field, a sentence with the way out ("Bitte einen Betrag eingeben."); it replaces the help, marks the field invalid and is linked to it (aria-describedby). |
| `className` | `string` |  | Classes on the field's frame (its width in a layout); never a look of its own. |
| `hideLabel` | `boolean` |  | The label only for screen readers (a filter row with its own heading). |
| `bare` | `boolean` |  | Without the field frame's label line, help and error: a select in a filter row or a table head; the label becomes its aria-label. Same height, border and chevron. |

Also takes the native <select> attributes.

### SelectField

A choice that opens a list sheet: looks like a field, is a button. Give `options` (the list sheet's) and `value` is the chosen key whose label shows ("Rechnung", never "rechnung"); without them `value` is what shows. The button's name is the label and the shown value ("Art, Rechnung"); help and error are linked to it.

German search terms: Auswahl, Kategorie, Konto, Liste, wählen, auswählen, Auswahlfeld.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` (required) | `ReactNode` |  | The visible label above the field (also its accessible name); never only a placeholder. |
| `onOpen` (required) | `() => void` |  | Opens the app's choice: a ListSheet on a phone, a menu or sheet on a desktop. |
| `help` | `ReactNode` |  | A sentence under the field that helps to fill it ("Komma oder Punkt, beides geht."). |
| `error` | `ReactNode` |  | The error under the field, a sentence with the way out ("Bitte einen Betrag eingeben."); it replaces the help, marks the field invalid and is linked to it (aria-describedby). |
| `className` | `string` |  | Classes on the field's frame (its width in a layout); never a look of its own. |
| `value` | `ReactNode` |  | The chosen value: its option's value (with `options`) or the words to show. |
| `options` | `readonly { value: string; label: ReactNode }[]` |  | The choices, when the field shows the chosen one's label by value. |
| `placeholder` | `ReactNode` |  | Shown muted while nothing is chosen ("Kategorie wählen"). |
| `id` | `string` |  | The button's id (a label elsewhere, tests). |
| `disabled` | `boolean` |  | Shows the value but cannot be opened. |

## Changes

- v1.32.0: `SelectField`: a placeholder shows in the muted text colour. The button is named by `aria-labelledby` (label and shown value).
- v1.32.0: `SelectField options` (the list sheet's options): `value` is then the key and its label shows; `id`, `disabled`.
- v1.23.0: New building blocks (each replaces an app's own; delete the app's version when it moves): - `Select` (native `<select>` in the field frame, same height as `Field`, the module's chevron, the system picker; `hideLabel`, `bare` for a filter row or table head) and the class `.ds-input` for a free `<input>`/`<select>` outside `.ds-field` (same frame, focus, error and iOS date rules). Replaces own `Select`/`NativeSelect` wrappers and field classes. `SelectField` + `ListSheet` stays for many or rich options. - `ChoiceCards` (a choice with pictures: radio group of tiles in 2 to 4 `columns`, arrow keys, chosen tile tinted with a check; `art` is an image, an emoji, an `IconChip` or a swatch; `ratio` for the picture). Replaces own choice tiles (symbols, colours, formats). - `ChipRow wrap` (breaks into lines in its box, no fade, no bleed) and `ChipRow single` (radio group; `Chip selected` becomes `aria-checked`). Chip and tab rows bleed to the window edge only inside `.ds-content`; on a stage, in a sheet or a box they stay in their parent (an app's negative-margin fix goes). - `Banner` (`tone` neutral, accent, warning, negative, positive; `icon`, `action`): a standing notice in the page; `negative` is an alert. Footer content on the column's edges: wrap it in `<div className="ds-footcol">` (the width and centring of `.ds-content`). - `IconButton` (44 target, 36 visible, `size="sm"` 32, `tone`, `pressed`, `filled`, `label` required) and `CloseButton` (filled ×); `Sheet` uses `CloseButton`. Replaces `HeadButton` at row ends and raw `ds-sheet__close` buttons outside a sheet.
- v1.23.0: Last step of the series (for apps on a v1.23.0 pre-release; registry files in `design`, `profile`, `phone-audit`, `motion`, `scroll-edges` and `pwa-shell`, `sync` after the bump): - Settings person row: the lead column grows with its lead (`minmax(--ds-row-lead, max-content)`), a group with a large `Avatar` sets `--ds-row-lead` to its size: the name no longer starts under the photo. - `LargeTitle` fits a long word beside the head buttons: it measures the room and the widest word, shrinks the title down to `--ds-largetitle-shrink-min` (0.8) and below that gives the title its own line under logo and buttons (`data-shrunk`, `data-stacked`). The title never runs under a button. An app's shorter button words and hidden head buttons can come back. - Profile: `ProfileProvider language="de"` pins the language and hides the language choice; without `themes` the appearance choice is gone and a stale stored theme is dropped. Both stay on by default. The direct-link card (`a.pf-card`, no `quick`/`account`) carries `aria-current="page"` on the settings page and has no underline; every card has a press state; initials read `--ds-color-text-on-accent` (a light accent keeps its contrast). `?theme=dark` (`data-query-key`) wins over the stored choice for the whole page (`data-theme-forced`). `ProfileMenu sections` is a type error and logs an error at run time: the sections belong on `/settings` (`ProfileSettings`). - Profile menu everywhere (owner): `ProfileMenu logoutHref` (default `/cdn-cgi/access/logout`, the access proxy's sign-out) adds "Abmelden" after the account entries, so the card always opens the menu with Settings and Sign out. It is left out when `account` already links there or has an entry of that name; `logoutHref={false}` (and no other entries) keeps the old direct link to the settings page. - Settings person row (owner, urgent): the photo is a fixed 64 lead on the settings page (`--ds-avatar-size-lg` there), the name and the "role · e-mail" line start after it and end with an ellipsis. New audit rule `ds-text-on-image`: a row's, link's or button's text over its own picture (photo, avatar, icon chip, logo); badges placed absolutely are left out. - Logo tile flat (owner): `.ds-logo` is one colour, brand keys `--brand-logo-field` (default `--brand-core`) and `--brand-logo-ink` (default `--brand-on-core`); `--ds-logo-fill` is `none` (a brand may still set a gradient there). A line glyph of the app icon system (`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">`) keeps its strokes in `.ds-logo` without the `ds-i` class. - `Trend` (new): a change as a pill, "↑ 5.95 %" with a circled arrow, green up, red down, muted at zero, de-CH numbers, read out "plus …"/"minus …" (`label` before it, `words` for another language). Colours: `--brand-positive` (the fresh mark green, default #43a047) and `--brand-positive-text` (text, AA on the box and the pill); tokens `--ds-color-positive-mark`, `--ds-color-positive-soft`, `--ds-color-negative-mark`, `--ds-color-negative-soft` beside the existing `--ds-color-positive`/`-negative`. The box surface is a brand key already: `--brand-surface` (boxes) over `--brand-page` (the page). - `LogoLead` (new): a logo of any shape (a bank, a shop) as row lead in a fixed 40 frame (`--ds-logolead-size`); wide, tall and square logos fill the same optical area (`--ds-logolead-area`, 0.62), `object-fit: contain`. - Presets from the brand file (`--brand-list`, `--brand-elevation`, …) apply once from the first shell part that mounts (sidebar, tab bar, top bar or `PageProvider`); before, only the sidebar applied them, so a phone never did. The `data-ds-*` attributes in index.html stay the way to have them before the first paint. - `ListSheet` names its list box by the sheet title (axe `aria-input-field-name`); `Sheet titleId` takes an own id for the title. - `Row leadAlign="start"` and rows with an `Avatar` lead also set the air above the lead (`--ds-lead-block`): own leads sit like the module's. - `Row external` with `endAction` stays inside its row. - A chip with a short word (a weekday "Mo") is at least `--ds-target` (44) wide. - `Select` (also `bare`) keeps its text clear of the chevron; `textarea.ds-input` is a text area (minimum height `--ds-field-area`, padding 12, resize) like `.ds-field textarea`. - `Segment`: the first placement of the thumb has no transition, the track clips (`overflow-x: clip`): a segment shown late no longer slides in or scrolls. - `Segment` reads as one control (as iOS draws it): a hairline between two options that are not chosen (`--ds-segment-divider`, it fades beside the chosen one), a fine ring on the track (`--ds-segment-track-ring`), and `options[].count` for a muted number after the label ("Alle 2"; `--ds-segment-count`). A plain segment fills its parent on a phone; an app wrapper that sizes it to its content (a flex row, an `overflow-x` box) makes it end mid-row. New audit rule `ds-segment-parts`: from three options on, two neighbours that are not chosen need a visible line between them. - `ChoiceCards`: hints and labels break long words (hyphens where the page has a `lang`, else anywhere), so a tile never grows past its column; the check sits on a surface circle (seen on a colour); tiles stop at `--ds-choice-max` (200) per column, so two columns are not 540 wide on a desktop; `dense` is a grid of small tiles (48, label read out only) for many emojis or colours. - Dense grids: `data-ds-grid` on a grid of small cells (a month's days, a palette) lowers the tap floor to 32 and lets the cells sit closer than the action gap. - Audit false alarms gone: `ds-glued-text` skips `.ds-sr`, text clipped to nothing (KaTeX MathML) and the hidden end of an ellipsis; `ds-text-inset` skips text at the edge of a sideways-scrolling box that has more content beyond, also inside a child that does not scroll itself (a `pre` in a scroller); `ds-page-margin` skips wrapping chip rows in a box or row; `ds-overlay-scroll` takes a `Sheet tall`'s own height; `autofocus` is not checked on desktop sizes (no on-screen keyboard). `PlatformRule.run(page, context)` gets the route's `ignore`, so the shared `designRules()` honour an `ignore` a route adds. - New findings: `ds-page-margin` reports settings groups and boxes outside `.ds-content` that touch the window side on a phone; `ds-desktop-block` reports `.ds-settings` outside `.ds-content` and a footer-slot child (composer, banner) off the centred block. - Fewer forced layouts on a page change (`motion`, `scroll-edges`, `pwa-shell`, `design`): `useSlidingIndicator`, `useScrollEdges` and the shell's slot heights read from a `ResizeObserver` (after the browser's layout, before the paint) instead of in the commit; `useScrollEdges` binds once per element instead of after every render; `fonts.ready` is read only while fonts load; `useBreakpoint` does not read the width again on mount; `Stacks` measures nothing with one column; the slot heights on `<html>` are written only when they change. Nothing to change in the apps. - `pwa-shell` `lazyPage(load, name)` (new file `src/foundation/lazyPage.ts`): a page from its own chunk that renders at once when the chunk is already here (preloaded or opened before), instead of `lazy()`'s tick of suspense that React holds back up to 300 ms; one shared request for `lazy()` and `.preload()`, a failed load is tried again; a loader with `loaded()` lets a page preloaded elsewhere count too. Inside a `Suspense` as before. - Phone-audit helpers: `openProfileMenu` follows a direct-link card and waits for the settings page; `perfAudit` takes the start time of the input when it comes (a click that waited for an animation no longer counts the wait as first paint). - Docs only: `perf.spec.ts` is not a gate in the image build (shared builders make times noise); run it with `PERF=1` on a quiet machine. `[data-ds-scroll-x]` marks content that scrolls sideways on purpose (code, tables, formulas). An image as row lead is `IconChip logo={<img …/>} logoFill`. Opening a sheet over a long list: keep the page's element stable (`useMemo`, or the sheet's state in a component of its own), or every open re-renders the list; `showModal()` itself costs about 40 ms over 17 000 elements at 4x CPU. - Delete in the apps after the bump: - chat: `skip: ['ds-text-inset']` and the ignore `.katex-mathml` in `e2e/phone.spec.ts`. - console: `axe.disableRules: ['aria-input-field-name']` of the route `start page sheet`; the direct-link card becomes the menu (drop `quick`/`account` emptiness tricks, the default "Abmelden" comes from the module); the route `profile card` becomes `openProfileMenu`. - directory: the same `axe.disableRules`; the direct-link card becomes the menu (as console), the route `profile card` becomes `openProfileMenu`; `tall` back on `LiveSheet`; the `.ds-row--lead-start { --ds-lead-block }` rule in `dir.css`; `skip: ['ds-text-inset']` of the route `matrix`; the second run with `skip: ['autofocus']` for desktop sizes. - ferien: `ignore: '.fer-day'` (mark the day grid `data-ds-grid`); `skip: ['ds-overlay-scroll']` of the route `reise-paper`; the raw `target="_blank"` link in `trip/Connect.tsx` (`Row external`); `.fer-chipwrap`, `.fer-variants` (`ChipRow wrap`); `.fer-emojis`, `.fer-colors` (`ChoiceCards dense`). - fit: `--ds-lead-block` in `app.css` (`leadAlign="start"` does it). - haus: the per-route `designRules()` (back to the shared ones with the route's `ignore`); the `.pf-card` exception of the press test. - omni: `.pf-initials` in the audit ignore; `PersonMark` may put its `.ds-sr` after the mark again; the own `.field` class on text areas (`.ds-input`). - paper: `skipOn('/settings')` for `a.pf-card` in `e2e/clicks.spec.ts`; the ignore `.dk-path .crumbs`; `skip: ['autofocus']` of the route `ask`. - sticker: `skip: ['ds-segment-cut']` of the route `editor`; the short head button "+ Album" and the short hint may take their long words again. - finance: check whether the settings head may show all its buttons and "Demo" again; Hints filter (`features/insights/Hints.tsx`): drop the `overflow-x-auto` wrapper and the flex row around `Segmented` so the segment fills the row, pass the counts as `count` instead of in the label string (`Segmented` forwards it). - finance: `page()` in `web/src/routes.tsx` (`lazyPage` from `foundation/lazyPage.js`; the `LOAD` loaders with `loaded()` keep working). - paper: `web/src/lib/lazyPage.ts` (import `lazyPage` and `LazyPage` from the foundation). - finance: `data-ds-list`/`data-ds-elevation` in `web/index.html` may stay (first paint) but are no longer needed for the phone. - every app: `sections` on `ProfileMenu`, if still passed; an own "Abmelden" entry in `ProfileMenu account` (the module adds it); an own logo gradient or field colour in the brand file (set `--brand-logo-field`/`--brand-logo-ink` if the tile is not the core).

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Field](https://platform-upstream.github.io/app-foundation/components/field.md)
- [Sheet](https://platform-upstream.github.io/app-foundation/components/sheet.md)
- [Segment](https://platform-upstream.github.io/app-foundation/components/segment.md)
- [Choice cards](https://platform-upstream.github.io/app-foundation/components/choice-cards.md)
- [Chips](https://platform-upstream.github.io/app-foundation/components/chips.md)
- [Forms](https://platform-upstream.github.io/app-foundation/patterns/forms.md)
