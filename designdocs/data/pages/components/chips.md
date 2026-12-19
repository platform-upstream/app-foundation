# Chips

> A row of pill buttons for filters that combine, a single choice among short values, a filter that opens a list sheet, or removable search words.

Source: https://platform-upstream.github.io/app-foundation/components/chips/

Status: Stable · since v1.23.0 · last changed v1.23.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { ChipRow, Chip } from './foundation/Design.js';
```

A `ChipRow` holds `Chip`s. By default it is one line that scrolls sideways and bleeds to the page
edge, with a fade where more chips wait; `wrap` breaks into lines inside a box (a sheet, a group).
A `Chip` is a toggle (`selected`), a choice in a `single` row, a filter that opens a list
(`menu`), or a removable word (`onRemove`).

**Example: Filters, a menu chip and a removable word.** Toggle chips combine; a menu chip opens a list sheet; a removable chip drops a recognised search word.

```tsx
import { useState } from 'react';
import { Chip, ChipRow, ListSheet } from './foundation/Design.js';

const KINDS = [
  { value: 'alle', label: 'Alle Arten' },
  { value: 'rechnung', label: 'Rechnung' },
  { value: 'vertrag', label: 'Vertrag' },
  { value: 'police', label: 'Police' },
];

export default function Example() {
  const [chips, setChips] = useState<string[]>(['offen']);
  const [kind, setKind] = useState('alle');
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState<string | null>('2024');
  const toggle = (c: string) => setChips((xs) => (xs.includes(c) ? xs.filter((x) => x !== c) : [...xs, c]));
  return (
    <>
      <ChipRow label="Filter">
        <Chip selected={chips.includes('offen')} count={4} onClick={() => toggle('offen')}>offen</Chip>
        <Chip selected={chips.includes('bezahlt')} onClick={() => toggle('bezahlt')}>bezahlt</Chip>
        <Chip menu selected={kind !== 'alle'} onClick={() => setOpen(true)}>{kind === 'alle' ? 'Art' : KINDS.find((k) => k.value === kind)?.label}</Chip>
        {word != null && <Chip onRemove={() => setWord(null)} removeLabel={`Suchwort ${word} entfernen`}>{word}</Chip>}
      </ChipRow>
      <ListSheet open={open} onClose={() => setOpen(false)} title="Art" closeLabel="Schliessen" options={KINDS} value={kind} onChange={(v) => setKind(String(v))} />
    </>
  );
}
```

## When to use

- Filters over a list that can combine: offen, bezahlt, Steuer (under a `Search`).
- One filter with many values: `Chip menu` opens a `ListSheet`; the chip shows the chosen value.
- Words the search recognised, which the person can remove: `Chip onRemove` with `removeLabel`.
- A single choice among short values in a form or sheet (klein, mittel, gross): `ChipRow single wrap`.
- A count per filter: `count` after the word.

## When not to use

- Switching the view of a page (one at a time, always one chosen): `Segment` or `Tabs`.
- A choice with pictures: `ChoiceCards`.
- Tags that only show a state: `Status` or `Stamp`.
- Actions: `Button` or `TextAction`; a chip never runs an action.

**Example: A single choice that wraps.** single makes the row a radiogroup; wrap breaks it into lines inside a box.

```tsx
import { useState } from 'react';
import { Chip, ChipRow } from './foundation/Design.js';

export default function Example() {
  const [size, setSize] = useState('mittel');
  return (
    <div className="ds-pane">
      <ChipRow label="Grösse" wrap single>
        {['klein', 'mittel', 'gross', 'sehr gross'].map((v) => <Chip key={v} selected={size === v} onClick={() => setSize(v)}>{v}</Chip>)}
      </ChipRow>
    </div>
  );
}
```

## Rules

- MUST `chips.label` Every `ChipRow` has a `label` ("Filter", "Grösse"); it names the group or radiogroup.
- MUST `chips.single` A one-of choice is a `ChipRow single` (a radiogroup), not toggle chips where the app unselects the others.
- MUST `chips.remove-label` A removable chip has a `removeLabel` that names what goes ("Suchwort 2024 entfernen"); it is the chip's spoken name.
- SHOULD `chips.wrap` Inside a box (sheet, group, pane) use `wrap`; on the page leave it out, so the row scrolls and bleeds to the edge.
- SHOULD `chips.instant` A chip filters at once; no Apply button for a chip row on the page.
- SHOULD `chips.count` A number goes in `count`, not in the word.
- NEVER `chips.own` No own pill buttons for filters: `ChipRow` and `Chip` (they keep the text edge and the 44 target).

## Do and don't

**Do:** In a box the row wraps: every chip shows, none hides behind the fade.

```tsx
import { useState } from 'react';
import { Chip, ChipRow } from './foundation/Design.js';

const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

export default function Example() {
  const [days, setDays] = useState<string[]>(['Mo', 'Mi']);
  const toggle = (d: string) => setDays((xs) => (xs.includes(d) ? xs.filter((x) => x !== d) : [...xs, d]));
  return (
    <div className="ds-pane">
      <ChipRow label="Arbeitstage" wrap>
        {DAYS.map((d) => <Chip key={d} selected={days.includes(d)} onClick={() => toggle(d)}>{d}</Chip>)}
      </ChipRow>
    </div>
  );
}
```

**Don't:** A scrolling row inside a box: the last chips hide behind the fade on a phone, and the row does not bleed to the page edge there.

```tsx
import { useState } from 'react';
import { Chip, ChipRow } from './foundation/Design.js';

const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

export default function Example() {
  const [days, setDays] = useState<string[]>(['Mo', 'Mi']);
  const toggle = (d: string) => setDays((xs) => (xs.includes(d) ? xs.filter((x) => x !== d) : [...xs, d]));
  return (
    <div className="ds-pane">
      <ChipRow label="Arbeitstage">
        {DAYS.map((d) => <Chip key={d} selected={days.includes(d)} onClick={() => toggle(d)}>{d}</Chip>)}
      </ChipRow>
    </div>
  );
}
```

## Accessibility

- A `ChipRow` is a `role="group"` named by `label`; with `single` a `role="radiogroup"` whose chips are `role="radio"` with `aria-checked`.
- A toggle chip is a `<button aria-pressed>`; a `menu` chip has `aria-haspopup="dialog"` and a chevron; a removable chip is named by `removeLabel` and shows an ×.
- Chips keep the 44 target on touch; the row starts on the content's text edge.
- A filtered list says its new count (a section head's `count`), so filtering is not silent.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves from chip to chip |
| Enter, Space | Toggles, chooses, opens the list or removes the chip |

## Content

- One or two words per chip, lower case for plain values ("offen", "bezahlt"), as written in the data for names ("Steuer", "Versicherung").
- A `menu` chip shows the property while nothing is chosen ("Art"), then the value.
- `removeLabel`: "<Wort> entfernen".

## Anatomy and tokens

Marked on the example Filters, a menu chip and a removable word. Values light / dark.

| # | Part | Element | Tokens it reads |
|---|---|---|---|
| 1 | Chip row: Scrolls sideways on a phone, wraps where it is asked to | `.ds-chips` | `gap`: `--ds-space-8`, `padding-inline`: `--ds-space-0` |
| 2 | Chip: A filter: selected fills it in the app colour | `.ds-chip` | `min-height`: `--ds-target` |
| 3 | Count: Optional: how many entries the filter leaves | `.ds-chip__count` | `opacity`: `--ds-ratio-count`, `font-family`: `--ds-font-numeric` |

Component tokens:

- `--ds-chip-height` = `36px`
- `--ds-chip-bg` = `#ffffff` / `#1c1d22`
- `--ds-chip-ring` = `#e3e5e9` / `#31333a`
- `--ds-chip-radius` = `8px`
- `--ds-chip-bg-selected` = `#1f4fc1`
- `--ds-chip-text-selected` = `#ffffff`

## Props

### ChipRow

German search terms: Filter, filtern, Auswahl, Kategorien, Tags, Schlagworte.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` (required) | `string` |  |  |
| `children` (required) | `ReactNode` |  | The content. |
| `wrap` | `boolean` |  |  |
| `single` | `boolean` |  |  |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### Chip

German search terms: Filter, Tag, Schlagwort, Etikett, Auswahl, Kategorie, wählen.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` (required) | `ReactNode` |  | The content. |
| `selected` | `boolean` |  |  |
| `count` | `ReactNode` |  |  |
| `icon` | `IconLike` |  |  |
| `menu` | `boolean` |  | Opens a choice (a list sheet): a chevron after the text. |
| `onRemove` | `() => void` |  | A removable chip (a recognised search word); the label names the action. |
| `removeLabel` | `string` |  |  |
| `onClick` | `() => void` |  |  |

## Changes

- v1.23.0: New building blocks (each replaces an app's own; delete the app's version when it moves): - `Select` (native `<select>` in the field frame, same height as `Field`, the module's chevron, the system picker; `hideLabel`, `bare` for a filter row or table head) and the class `.ds-input` for a free `<input>`/`<select>` outside `.ds-field` (same frame, focus, error and iOS date rules). Replaces own `Select`/`NativeSelect` wrappers and field classes. `SelectField` + `ListSheet` stays for many or rich options. - `ChoiceCards` (a choice with pictures: radio group of tiles in 2 to 4 `columns`, arrow keys, chosen tile tinted with a check; `art` is an image, an emoji, an `IconChip` or a swatch; `ratio` for the picture). Replaces own choice tiles (symbols, colours, formats). - `ChipRow wrap` (breaks into lines in its box, no fade, no bleed) and `ChipRow single` (radio group; `Chip selected` becomes `aria-checked`). Chip and tab rows bleed to the window edge only inside `.ds-content`; on a stage, in a sheet or a box they stay in their parent (an app's negative-margin fix goes). - `Banner` (`tone` neutral, accent, warning, negative, positive; `icon`, `action`): a standing notice in the page; `negative` is an alert. Footer content on the column's edges: wrap it in `<div className="ds-footcol">` (the width and centring of `.ds-content`). - `IconButton` (44 target, 36 visible, `size="sm"` 32, `tone`, `pressed`, `filled`, `label` required) and `CloseButton` (filled ×); `Sheet` uses `CloseButton`. Replaces `HeadButton` at row ends and raw `ds-sheet__close` buttons outside a sheet.
- v1.23.0: Last step of the series (for apps on a v1.23.0 pre-release; registry files in `design`, `profile`, `phone-audit`, `motion`, `scroll-edges` and `pwa-shell`, `sync` after the bump): - Settings person row: the lead column grows with its lead (`minmax(--ds-row-lead, max-content)`), a group with a large `Avatar` sets `--ds-row-lead` to its size: the name no longer starts under the photo. - `LargeTitle` fits a long word beside the head buttons: it measures the room and the widest word, shrinks the title down to `--ds-largetitle-shrink-min` (0.8) and below that gives the title its own line under logo and buttons (`data-shrunk`, `data-stacked`). The title never runs under a button. An app's shorter button words and hidden head buttons can come back. - Profile: `ProfileProvider language="de"` pins the language and hides the language choice; without `themes` the appearance choice is gone and a stale stored theme is dropped. Both stay on by default. The direct-link card (`a.pf-card`, no `quick`/`account`) carries `aria-current="page"` on the settings page and has no underline; every card has a press state; initials read `--ds-color-text-on-accent` (a light accent keeps its contrast). `?theme=dark` (`data-query-key`) wins over the stored choice for the whole page (`data-theme-forced`). `ProfileMenu sections` is a type error and logs an error at run time: the sections belong on `/settings` (`ProfileSettings`). - Profile menu everywhere (owner): `ProfileMenu logoutHref` (default `/cdn-cgi/access/logout`, the access proxy's sign-out) adds "Abmelden" after the account entries, so the card always opens the menu with Settings and Sign out. It is left out when `account` already links there or has an entry of that name; `logoutHref={false}` (and no other entries) keeps the old direct link to the settings page. - Settings person row (owner, urgent): the photo is a fixed 64 lead on the settings page (`--ds-avatar-size-lg` there), the name and the "role · e-mail" line start after it and end with an ellipsis. New audit rule `ds-text-on-image`: a row's, link's or button's text over its own picture (photo, avatar, icon chip, logo); badges placed absolutely are left out. - Logo tile flat (owner): `.ds-logo` is one colour, brand keys `--brand-logo-field` (default `--brand-core`) and `--brand-logo-ink` (default `--brand-on-core`); `--ds-logo-fill` is `none` (a brand may still set a gradient there). A line glyph of the app icon system (`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">`) keeps its strokes in `.ds-logo` without the `ds-i` class. - `Trend` (new): a change as a pill, "↑ 5.95 %" with a circled arrow, green up, red down, muted at zero, de-CH numbers, read out "plus …"/"minus …" (`label` before it, `words` for another language). Colours: `--brand-positive` (the fresh mark green, default #43a047) and `--brand-positive-text` (text, AA on the box and the pill); tokens `--ds-color-positive-mark`, `--ds-color-positive-soft`, `--ds-color-negative-mark`, `--ds-color-negative-soft` beside the existing `--ds-color-positive`/`-negative`. The box surface is a brand key already: `--brand-surface` (boxes) over `--brand-page` (the page). - `LogoLead` (new): a logo of any shape (a bank, a shop) as row lead in a fixed 40 frame (`--ds-logolead-size`); wide, tall and square logos fill the same optical area (`--ds-logolead-area`, 0.62), `object-fit: contain`. - Presets from the brand file (`--brand-list`, `--brand-elevation`, …) apply once from the first shell part that mounts (sidebar, tab bar, top bar or `PageProvider`); before, only the sidebar applied them, so a phone never did. The `data-ds-*` attributes in index.html stay the way to have them before the first paint. - `ListSheet` names its list box by the sheet title (axe `aria-input-field-name`); `Sheet titleId` takes an own id for the title. - `Row leadAlign="start"` and rows with an `Avatar` lead also set the air above the lead (`--ds-lead-block`): own leads sit like the module's. - `Row external` with `endAction` stays inside its row. - A chip with a short word (a weekday "Mo") is at least `--ds-target` (44) wide. - `Select` (also `bare`) keeps its text clear of the chevron; `textarea.ds-input` is a text area (minimum height `--ds-field-area`, padding 12, resize) like `.ds-field textarea`. - `Segment`: the first placement of the thumb has no transition, the track clips (`overflow-x: clip`): a segment shown late no longer slides in or scrolls. - `Segment` reads as one control (as iOS draws it): a hairline between two options that are not chosen (`--ds-segment-divider`, it fades beside the chosen one), a fine ring on the track (`--ds-segment-track-ring`), and `options[].count` for a muted number after the label ("Alle 2"; `--ds-segment-count`). A plain segment fills its parent on a phone; an app wrapper that sizes it to its content (a flex row, an `overflow-x` box) makes it end mid-row. New audit rule `ds-segment-parts`: from three options on, two neighbours that are not chosen need a visible line between them. - `ChoiceCards`: hints and labels break long words (hyphens where the page has a `lang`, else anywhere), so a tile never grows past its column; the check sits on a surface circle (seen on a colour); tiles stop at `--ds-choice-max` (200) per column, so two columns are not 540 wide on a desktop; `dense` is a grid of small tiles (48, label read out only) for many emojis or colours. - Dense grids: `data-ds-grid` on a grid of small cells (a month's days, a palette) lowers the tap floor to 32 and lets the cells sit closer than the action gap. - Audit false alarms gone: `ds-glued-text` skips `.ds-sr`, text clipped to nothing (KaTeX MathML) and the hidden end of an ellipsis; `ds-text-inset` skips text at the edge of a sideways-scrolling box that has more content beyond, also inside a child that does not scroll itself (a `pre` in a scroller); `ds-page-margin` skips wrapping chip rows in a box or row; `ds-overlay-scroll` takes a `Sheet tall`'s own height; `autofocus` is not checked on desktop sizes (no on-screen keyboard). `PlatformRule.run(page, context)` gets the route's `ignore`, so the shared `designRules()` honour an `ignore` a route adds. - New findings: `ds-page-margin` reports settings groups and boxes outside `.ds-content` that touch the window side on a phone; `ds-desktop-block` reports `.ds-settings` outside `.ds-content` and a footer-slot child (composer, banner) off the centred block. - Fewer forced layouts on a page change (`motion`, `scroll-edges`, `pwa-shell`, `design`): `useSlidingIndicator`, `useScrollEdges` and the shell's slot heights read from a `ResizeObserver` (after the browser's layout, before the paint) instead of in the commit; `useScrollEdges` binds once per element instead of after every render; `fonts.ready` is read only while fonts load; `useBreakpoint` does not read the width again on mount; `Stacks` measures nothing with one column; the slot heights on `<html>` are written only when they change. Nothing to change in the apps. - `pwa-shell` `lazyPage(load, name)` (new file `src/foundation/lazyPage.ts`): a page from its own chunk that renders at once when the chunk is already here (preloaded or opened before), instead of `lazy()`'s tick of suspense that React holds back up to 300 ms; one shared request for `lazy()` and `.preload()`, a failed load is tried again; a loader with `loaded()` lets a page preloaded elsewhere count too. Inside a `Suspense` as before. - Phone-audit helpers: `openProfileMenu` follows a direct-link card and waits for the settings page; `perfAudit` takes the start time of the input when it comes (a click that waited for an animation no longer counts the wait as first paint). - Docs only: `perf.spec.ts` is not a gate in the image build (shared builders make times noise); run it with `PERF=1` on a quiet machine. `[data-ds-scroll-x]` marks content that scrolls sideways on purpose (code, tables, formulas). An image as row lead is `IconChip logo={<img …/>} logoFill`. Opening a sheet over a long list: keep the page's element stable (`useMemo`, or the sheet's state in a component of its own), or every open re-renders the list; `showModal()` itself costs about 40 ms over 17 000 elements at 4x CPU. - Delete in the apps after the bump: - chat: `skip: ['ds-text-inset']` and the ignore `.katex-mathml` in `e2e/phone.spec.ts`. - console: `axe.disableRules: ['aria-input-field-name']` of the route `start page sheet`; the direct-link card becomes the menu (drop `quick`/`account` emptiness tricks, the default "Abmelden" comes from the module); the route `profile card` becomes `openProfileMenu`. - directory: the same `axe.disableRules`; the direct-link card becomes the menu (as console), the route `profile card` becomes `openProfileMenu`; `tall` back on `LiveSheet`; the `.ds-row--lead-start { --ds-lead-block }` rule in `dir.css`; `skip: ['ds-text-inset']` of the route `matrix`; the second run with `skip: ['autofocus']` for desktop sizes. - ferien: `ignore: '.fer-day'` (mark the day grid `data-ds-grid`); `skip: ['ds-overlay-scroll']` of the route `reise-paper`; the raw `target="_blank"` link in `trip/Connect.tsx` (`Row external`); `.fer-chipwrap`, `.fer-variants` (`ChipRow wrap`); `.fer-emojis`, `.fer-colors` (`ChoiceCards dense`). - fit: `--ds-lead-block` in `app.css` (`leadAlign="start"` does it). - haus: the per-route `designRules()` (back to the shared ones with the route's `ignore`); the `.pf-card` exception of the press test. - omni: `.pf-initials` in the audit ignore; `PersonMark` may put its `.ds-sr` after the mark again; the own `.field` class on text areas (`.ds-input`). - paper: `skipOn('/settings')` for `a.pf-card` in `e2e/clicks.spec.ts`; the ignore `.dk-path .crumbs`; `skip: ['autofocus']` of the route `ask`. - sticker: `skip: ['ds-segment-cut']` of the route `editor`; the short head button "+ Album" and the short hint may take their long words again. - finance: check whether the settings head may show all its buttons and "Demo" again; Hints filter (`features/insights/Hints.tsx`): drop the `overflow-x-auto` wrapper and the flex row around `Segmented` so the segment fills the row, pass the counts as `count` instead of in the label string (`Segmented` forwards it). - finance: `page()` in `web/src/routes.tsx` (`lazyPage` from `foundation/lazyPage.js`; the `LOAD` loaders with `loaded()` keep working). - paper: `web/src/lib/lazyPage.ts` (import `lazyPage` and `LazyPage` from the foundation). - finance: `data-ds-list`/`data-ds-elevation` in `web/index.html` may stay (first paint) but are no longer needed for the phone. - every app: `sections` on `ProfileMenu`, if still passed; an own "Abmelden" entry in `ProfileMenu account` (the module adds it); an own logo gradient or field colour in the brand file (set `--brand-logo-field`/`--brand-logo-ink` if the tile is not the core).

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Search](https://platform-upstream.github.io/app-foundation/components/search.md)
- [Segment](https://platform-upstream.github.io/app-foundation/components/segment.md)
- [Tabs](https://platform-upstream.github.io/app-foundation/components/tabs.md)
- [Select](https://platform-upstream.github.io/app-foundation/components/select.md)
- [Sheet](https://platform-upstream.github.io/app-foundation/components/sheet.md)
- [Lists](https://platform-upstream.github.io/app-foundation/patterns/lists.md)
