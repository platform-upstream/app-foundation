# Sheet

> A modal layer for a short task, a choice or an explanation; docked at the bottom on a phone, a centred dialog from 744.

Source: https://platform-upstream.github.io/app-foundation/components/sheet/

Status: Stable · since v1.23.0 · last changed v1.24.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { Sheet, ListSheet } from './foundation/Design.js';
```

A `Sheet` lies over the page for one short task: a form, a confirmation, an explanation. It sits on
the `sheet` module's `<dialog>` (top layer, focus, scroll lock, Escape, drag to close). `ListSheet`
is a `Sheet` with a list of options to pick one or several from.

**Example: Form sheet with one main action.** The head holds the mark, the title, one line under it and the ×; the foot one filled, full-width action. On a phone the sheet is docked at the bottom, from 744 a centred dialog.

```tsx
import { useState } from 'react';
import { Button, Field, IconChip, Sheet } from './foundation/Design.js';

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <div className="ds-actions--row">
      <Button variant="primary" icon="plus" onClick={() => setOpen(true)}>Neue Mappe</Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Neue Mappe" subtitle="Für Projekt Nord" lead={<IconChip icon="folder" color={3} />} closeLabel="Schliessen"
        foot={<Button variant="primary" block onClick={() => setOpen(false)}>Mappe anlegen</Button>}>
        <div className="ds-stack">
          <Field label="Name" defaultValue="Verträge 2026" />
          <Field label="Notiz" help="Erscheint unter dem Namen in der Liste." />
        </div>
      </Sheet>
    </div>
  );
}
```

## When to use

- A short form that belongs to the page (new folder, edit an entry): `Sheet` with the main action in `foot`.
- A confirmation before something that cannot be undone: `Sheet` with one `danger` or `primary` action in `foot`.
- An explanation longer than two sentences: `Sheet` without a foot.
- A choice from a list (category, account, sort order): `ListSheet`, opened from a `SelectField` or a `SettingRow kind="choice"`.

## When not to use

- A short explanation beside a label: `InfoTip`.
- A few actions for one entry: `ContextMenu`.
- A report after an action ("Gelöscht"): `toast()`.
- A long task with several steps or its own URL: a page (a pushed route), not a sheet.
- A choice from two or three short values that fit in the row: `Segment` or `Select`.

**Example: Info sheet without a foot.** An explanation that needs more room than an InfoTip. The × is the way out; no foot, no "OK" button.

```tsx
import { useState } from 'react';
import { Button, Prose, Sheet } from './foundation/Design.js';

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <div className="ds-actions--row">
      <Button icon="info" onClick={() => setOpen(true)}>So wird zugeordnet</Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="So wird zugeordnet" closeLabel="Schliessen">
        <Prose>
          <p>Paper liest Absender, Betrag und Datum jedes Dokuments und schlägt eine Mappe vor.</p>
          <p>Abgelegt wird erst, wenn du den Vorschlag bestätigst. Bis dahin bleibt das Dokument im Eingang.</p>
        </Prose>
      </Sheet>
    </div>
  );
}
```

**Example: ListSheet, one choice.** A tap on an option picks it and closes the sheet. A SelectField opens it and shows the current value.

```tsx
import { useState } from 'react';
import { ListSheet, SelectField } from './foundation/Design.js';

const OPTIONS = [
  { value: 'wohnen', label: 'Wohnen', count: 12 },
  { value: 'mobil', label: 'Mobilität', count: 8 },
  { value: 'energie', label: 'Energie', count: 4, hint: 'Strom, Gas, Fernwärme' },
  { value: 'freizeit', label: 'Freizeit', count: 15 },
];

export default function Example() {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('energie');
  const shown = OPTIONS.find((o) => o.value === value)?.label;
  return (
    <>
      <SelectField label="Kategorie" value={shown} onOpen={() => setOpen(true)} />
      <ListSheet open={open} onClose={() => setOpen(false)} title="Kategorie" closeLabel="Schliessen"
        options={OPTIONS} value={value} onChange={(v) => setValue(String(v))} />
    </>
  );
}
```

**Example: ListSheet, several choices.** multiple keeps the sheet open on each tap; doneLabel puts the one action in the foot.

```tsx
import { useState } from 'react';
import { Button, ListSheet } from './foundation/Design.js';

const OPTIONS = [
  { value: 'offen', label: 'Offen' },
  { value: 'bezahlt', label: 'Bezahlt' },
  { value: 'gemahnt', label: 'Gemahnt', hint: 'Mindestens eine Mahnung erhalten' },
  { value: 'archiv', label: 'Archiviert' },
];

export default function Example() {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState<string[]>(['offen', 'gemahnt']);
  return (
    <div className="ds-actions--row">
      <Button icon="sliders" onClick={() => setOpen(true)}>Status ({value.length})</Button>
      <ListSheet open={open} onClose={() => setOpen(false)} title="Status" closeLabel="Schliessen" multiple doneLabel="Fertig"
        options={OPTIONS} value={value} onChange={(v) => setValue(Array.isArray(v) ? v : [v])} />
    </div>
  );
}
```

The head takes a `lead` (an `IconChip` or a logo) and a `subtitle` (one line). `tall` opens the
sheet at the large stop (92 % of the screen). The body renders only while the sheet is open; a form
that keeps its input between openings sets `keepMounted`. A line under the head and over the foot
shows only while the body scrolls under them.

## Rules

- MUST `sheet.module-only` Every modal layer is `Sheet`, `ListSheet`, `MoreSheet` or `Lightbox`; never an own `<dialog>`, a `position: fixed` layer or a modal library (lint `design/no-raw-dialog`).
- MUST `sheet.one-action` On a phone the foot holds one main action, `<Button variant="primary" block>`; the × in the head cancels, so the foot has no "Abbrechen".
- MUST `sheet.close-label` `closeLabel` names the × in the app's language ("Schliessen"); it is the button's accessible name.
- SHOULD `sheet.row-foot` Several actions in the foot stand in a `ButtonRow` (right-aligned by their words from 744), never stacked by hand.
- SHOULD `sheet.choice` A pick from a list is a `ListSheet`, not a `Sheet` with own buttons or rows.
- SHOULD `sheet.stable-page` A sheet over a long list keeps the page's element stable (`useMemo` for the list, or the open state in a component of its own), so opening it does not re-render every row.
- NEVER `sheet.sideways` Nothing in a sheet scrolls sideways (audit `ds-sheet-overflow`); wide content wraps or goes on a page.
- NEVER `sheet.glass` No translucent or blurred sheet in app code; glass is a brand choice (`--brand-sheet: glass`), off by default.

## Do and don't

**Do:** One full-width action in the foot; the × cancels.

```tsx
import { useState } from 'react';
import { Button, Sheet } from './foundation/Design.js';

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <div className="ds-actions--row">
      <Button onClick={() => setOpen(true)}>Dokument ablegen</Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Dokument ablegen?" closeLabel="Schliessen"
        foot={<Button variant="primary" block onClick={() => setOpen(false)}>In Projekt Nord ablegen</Button>}>
        <p>Die Stromrechnung kommt in die Mappe Projekt Nord.</p>
      </Sheet>
    </div>
  );
}
```

**Don't:** "Abbrechen" repeats the ×, and "OK" does not say what happens.

```tsx
import { useState } from 'react';
import { Button, ButtonRow, Sheet } from './foundation/Design.js';

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <div className="ds-actions--row">
      <Button onClick={() => setOpen(true)}>Dokument ablegen</Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Dokument ablegen?" closeLabel="Schliessen"
        foot={<ButtonRow><Button onClick={() => setOpen(false)}>Abbrechen</Button><Button variant="primary" onClick={() => setOpen(false)}>OK</Button></ButtonRow>}>
        <p>Die Stromrechnung kommt in die Mappe Projekt Nord.</p>
      </Sheet>
    </div>
  );
}
```

## Accessibility

- The sheet is a modal `<dialog>` in the top layer, named by its title (`aria-labelledby`); everything behind it is inert.
- On open, a touch screen focuses the dialog itself (no keyboard pops up); with a mouse the element marked `data-autofocus` takes the focus. On close the focus goes back to the opener.
- The × is a `CloseButton` with `closeLabel` as its name. The sheet shows no focus ring round itself; its controls show theirs on keyboard focus.
- `ListSheet` renders a `listbox` named by the title, options as `option` with `aria-selected`; `multiple` sets `aria-multiselectable`.
- The app gives: `title`, `closeLabel`, a visible label for every field inside, and `doneLabel` with `multiple`.

## Keyboard

| Key | Action |
|---|---|
| Tab, Shift+Tab | Moves between the controls inside the sheet |
| Escape | Closes the topmost sheet (`onClose`) |
| Enter, Space | Presses the focused button or picks the focused option |

## Content

- The title names the task or the object: "Neue Mappe", "Dokument ablegen?"; a question only for a confirmation.
- The foot's button says what happens: "Mappe anlegen", "In Projekt Nord ablegen", never "OK" or "Ja".
- `subtitle` is one line of context ("Für Projekt Nord"), not a second title.
- `ListSheet` options are nouns in sentence case; a `hint` says what the option holds, in a few words.

## Props

### Sheet

The sheet on the sheet module's <dialog> (focus, scroll lock, Escape, drag to close); opaque, glass with data-ds-sheet="glass".

German search terms: Blatt, Dialog, Fenster, Formular, bearbeiten, bestätigen, Overlay, Popup.

| Prop | Type | Default | Description |
|---|---|---|---|
| `open` (required) | `boolean` |  | Shown or not; the app owns the state. |
| `onClose` (required) | `() => void` |  | Called on ×, Escape, a tap on the scrim or a drag down; set `open` to false there. |
| `title` (required) | `ReactNode` |  | The sheet's title in its head (its accessible name). |
| `closeLabel` (required) | `string` |  | The word of the × in the head ("Schliessen"). |
| `children` (required) | `ReactNode` |  | The body; it scrolls inside the sheet. |
| `tall` | `boolean` |  | Opens in the large stop (92 % of the screen). |
| `foot` | `ReactNode` |  | Fixed buttons under the scrolling body, on the sheet's own surface. On a phone one main action, full width (`<Button variant="primary" block>`); the × in the head is the way out, so no second "Cancel" button. Several buttons: a `ButtonRow` (right-aligned by content from 744). |
| `lead` | `ReactNode` |  | A mark before the title (an IconChip, a logo). |
| `subtitle` | `ReactNode` |  | One line under the title. |
| `keepMounted` | `boolean` |  | Keep the body and foot rendered while closed (a form that keeps its input between openings). By default they render only while the sheet is open (and until its <dialog> has closed). |
| `id` | `string` |  | The <dialog>'s id (tests, aria-controls). |
| `titleId` | `string` |  | The title's id (the sheet's content may name itself by it: a list box, a form). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### ListSheet

A choice as a sheet: one (closes on pick) or many (a done button in the foot).

German search terms: Blatt, Auswahl, Liste, wählen, auswählen, mehrere.

| Prop | Type | Default | Description |
|---|---|---|---|
| `open` (required) | `boolean` |  |  |
| `onClose` (required) | `() => void` |  |  |
| `title` (required) | `ReactNode` |  |  |
| `closeLabel` (required) | `string` |  |  |
| `options` (required) | `ListOption[]` |  |  |
| `value` (required) | `string \| string[]` |  |  |
| `onChange` (required) | `(value: string \| string[]) => void` |  |  |
| `multiple` | `boolean` |  |  |
| `doneLabel` | `string` |  |  |

## Changes

- v1.24.0: chat: `ListSheet` options that put a sentence into `count` → `hint`.
- v1.23.0: `profile` now requires `design` (tokens, `Sheet`, `SettingsPage`): sync with `design` in the module list, or the module does not compile. The menu is slim; language, appearance and the app's settings live on `/settings` (`ProfileSettings`). `ProfileMenu sections` is a type error (and logs one at run time); `apps` (the other-apps launcher) is ignored.
- v1.23.0: `Sheet` renders its body only while open; a sheet that keeps its input takes `keepMounted`.
- v1.23.0: Sheets and toasts: `design` requires `sheet`, `toast` and `scroll-edges`. An app with its own sheets, dialogs or toasts (Omni) moves them onto `useSheet` and the toast store; two mechanisms side by side fight over focus, scroll lock and the toast region. Error toasts are `role="alert"`, the others `role="status"`: tests that look for `status` on an error change. A toast holds one action; a choice of two (update now / later) is a sheet or a row, not a toast. A `Sheet` `foot` stacks its buttons; a row of buttons is a `ButtonRow` in the foot. `--ds-sheet-inset` (16) is a component token the brand file may lower.
- v1.23.0: Sheets: `Sheet` takes `lead` and `subtitle`; the foot has no band, no line until the body scrolls, one bottom space. An app's own sheet with a grey foot, a "Cancel" button beside the ×, or an extra safe-area pad moves onto `Sheet`. Audit `ds-sheet-foot`.
- v1.23.0: `Sheet` renders its body and foot only while open (and until the `<dialog>` has closed): a form in a sheet starts fresh on each opening, a page no longer builds all its sheets up front. A sheet that must keep its input between openings takes `keepMounted`; an app's wrapper that passed children only while open can go.
- v1.23.0: New building blocks (each replaces an app's own; delete the app's version when it moves): - `Select` (native `<select>` in the field frame, same height as `Field`, the module's chevron, the system picker; `hideLabel`, `bare` for a filter row or table head) and the class `.ds-input` for a free `<input>`/`<select>` outside `.ds-field` (same frame, focus, error and iOS date rules). Replaces own `Select`/`NativeSelect` wrappers and field classes. `SelectField` + `ListSheet` stays for many or rich options. - `ChoiceCards` (a choice with pictures: radio group of tiles in 2 to 4 `columns`, arrow keys, chosen tile tinted with a check; `art` is an image, an emoji, an `IconChip` or a swatch; `ratio` for the picture). Replaces own choice tiles (symbols, colours, formats). - `ChipRow wrap` (breaks into lines in its box, no fade, no bleed) and `ChipRow single` (radio group; `Chip selected` becomes `aria-checked`). Chip and tab rows bleed to the window edge only inside `.ds-content`; on a stage, in a sheet or a box they stay in their parent (an app's negative-margin fix goes). - `Banner` (`tone` neutral, accent, warning, negative, positive; `icon`, `action`): a standing notice in the page; `negative` is an alert. Footer content on the column's edges: wrap it in `<div className="ds-footcol">` (the width and centring of `.ds-content`). - `IconButton` (44 target, 36 visible, `size="sm"` 32, `tone`, `pressed`, `filled`, `label` required) and `CloseButton` (filled ×); `Sheet` uses `CloseButton`. Replaces `HeadButton` at row ends and raw `ds-sheet__close` buttons outside a sheet.
- v1.23.0: Changes in existing blocks: - `PageTopBar` with `back` (from the page or its prop) is `mode="bar"` unless the app sets a mode: Back shows on a sub-page from the start. An app's `mode={back ? 'bar' : 'large'}` goes. - `Row leadAlign="start"`: an app's own large lead (a medal, a thumbnail) stands at the top of a tall row like the module's leads; `.ds-avatar` leads do it by themselves. An app's `:has()` rule for its leads goes. - `Logo`: a module icon (`svg.ds-i`) keeps its strokes (a line glyph); `.ds-logo--fill` on the logo, or an `<svg>` without `ds-i`, fills as before. - `Segment value={null}`: nothing chosen yet (no thumb, nothing pressed). Every option carries `data-value`; `Sheet id`. Segments place their thumbs together in one frame (all reads, then all writes): a page with several segments lays out once. - Press state: segment options and text tabs show `--ds-color-bg-pressed` in the frame of the touch (an app's own `:active` rules go). - `.app-shell-main` has `scroll-padding-top: var(--ds-sticky-top)`: a focused field or an anchor is not hidden under the top bar (an app's own rule goes). - Page head: a text main action keeps the full page margin; the lead under a short title always takes its own line (it never moves beside the title from 744); `.ds-prose code` is exempt from `ds-text-inset`.
- v1.23.0: Last step of the series (for apps on a v1.23.0 pre-release; registry files in `design`, `profile`, `phone-audit`, `motion`, `scroll-edges` and `pwa-shell`, `sync` after the bump): - Settings person row: the lead column grows with its lead (`minmax(--ds-row-lead, max-content)`), a group with a large `Avatar` sets `--ds-row-lead` to its size: the name no longer starts under the photo. - `LargeTitle` fits a long word beside the head buttons: it measures the room and the widest word, shrinks the title down to `--ds-largetitle-shrink-min` (0.8) and below that gives the title its own line under logo and buttons (`data-shrunk`, `data-stacked`). The title never runs under a button. An app's shorter button words and hidden head buttons can come back. - Profile: `ProfileProvider language="de"` pins the language and hides the language choice; without `themes` the appearance choice is gone and a stale stored theme is dropped. Both stay on by default. The direct-link card (`a.pf-card`, no `quick`/`account`) carries `aria-current="page"` on the settings page and has no underline; every card has a press state; initials read `--ds-color-text-on-accent` (a light accent keeps its contrast). `?theme=dark` (`data-query-key`) wins over the stored choice for the whole page (`data-theme-forced`). `ProfileMenu sections` is a type error and logs an error at run time: the sections belong on `/settings` (`ProfileSettings`). - Profile menu everywhere (owner): `ProfileMenu logoutHref` (default `/cdn-cgi/access/logout`, the access proxy's sign-out) adds "Abmelden" after the account entries, so the card always opens the menu with Settings and Sign out. It is left out when `account` already links there or has an entry of that name; `logoutHref={false}` (and no other entries) keeps the old direct link to the settings page. - Settings person row (owner, urgent): the photo is a fixed 64 lead on the settings page (`--ds-avatar-size-lg` there), the name and the "role · e-mail" line start after it and end with an ellipsis. New audit rule `ds-text-on-image`: a row's, link's or button's text over its own picture (photo, avatar, icon chip, logo); badges placed absolutely are left out. - Logo tile flat (owner): `.ds-logo` is one colour, brand keys `--brand-logo-field` (default `--brand-core`) and `--brand-logo-ink` (default `--brand-on-core`); `--ds-logo-fill` is `none` (a brand may still set a gradient there). A line glyph of the app icon system (`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">`) keeps its strokes in `.ds-logo` without the `ds-i` class. - `Trend` (new): a change as a pill, "↑ 5.95 %" with a circled arrow, green up, red down, muted at zero, de-CH numbers, read out "plus …"/"minus …" (`label` before it, `words` for another language). Colours: `--brand-positive` (the fresh mark green, default #43a047) and `--brand-positive-text` (text, AA on the box and the pill); tokens `--ds-color-positive-mark`, `--ds-color-positive-soft`, `--ds-color-negative-mark`, `--ds-color-negative-soft` beside the existing `--ds-color-positive`/`-negative`. The box surface is a brand key already: `--brand-surface` (boxes) over `--brand-page` (the page). - `LogoLead` (new): a logo of any shape (a bank, a shop) as row lead in a fixed 40 frame (`--ds-logolead-size`); wide, tall and square logos fill the same optical area (`--ds-logolead-area`, 0.62), `object-fit: contain`. - Presets from the brand file (`--brand-list`, `--brand-elevation`, …) apply once from the first shell part that mounts (sidebar, tab bar, top bar or `PageProvider`); before, only the sidebar applied them, so a phone never did. The `data-ds-*` attributes in index.html stay the way to have them before the first paint. - `ListSheet` names its list box by the sheet title (axe `aria-input-field-name`); `Sheet titleId` takes an own id for the title. - `Row leadAlign="start"` and rows with an `Avatar` lead also set the air above the lead (`--ds-lead-block`): own leads sit like the module's. - `Row external` with `endAction` stays inside its row. - A chip with a short word (a weekday "Mo") is at least `--ds-target` (44) wide. - `Select` (also `bare`) keeps its text clear of the chevron; `textarea.ds-input` is a text area (minimum height `--ds-field-area`, padding 12, resize) like `.ds-field textarea`. - `Segment`: the first placement of the thumb has no transition, the track clips (`overflow-x: clip`): a segment shown late no longer slides in or scrolls. - `Segment` reads as one control (as iOS draws it): a hairline between two options that are not chosen (`--ds-segment-divider`, it fades beside the chosen one), a fine ring on the track (`--ds-segment-track-ring`), and `options[].count` for a muted number after the label ("Alle 2"; `--ds-segment-count`). A plain segment fills its parent on a phone; an app wrapper that sizes it to its content (a flex row, an `overflow-x` box) makes it end mid-row. New audit rule `ds-segment-parts`: from three options on, two neighbours that are not chosen need a visible line between them. - `ChoiceCards`: hints and labels break long words (hyphens where the page has a `lang`, else anywhere), so a tile never grows past its column; the check sits on a surface circle (seen on a colour); tiles stop at `--ds-choice-max` (200) per column, so two columns are not 540 wide on a desktop; `dense` is a grid of small tiles (48, label read out only) for many emojis or colours. - Dense grids: `data-ds-grid` on a grid of small cells (a month's days, a palette) lowers the tap floor to 32 and lets the cells sit closer than the action gap. - Audit false alarms gone: `ds-glued-text` skips `.ds-sr`, text clipped to nothing (KaTeX MathML) and the hidden end of an ellipsis; `ds-text-inset` skips text at the edge of a sideways-scrolling box that has more content beyond, also inside a child that does not scroll itself (a `pre` in a scroller); `ds-page-margin` skips wrapping chip rows in a box or row; `ds-overlay-scroll` takes a `Sheet tall`'s own height; `autofocus` is not checked on desktop sizes (no on-screen keyboard). `PlatformRule.run(page, context)` gets the route's `ignore`, so the shared `designRules()` honour an `ignore` a route adds. - New findings: `ds-page-margin` reports settings groups and boxes outside `.ds-content` that touch the window side on a phone; `ds-desktop-block` reports `.ds-settings` outside `.ds-content` and a footer-slot child (composer, banner) off the centred block. - Fewer forced layouts on a page change (`motion`, `scroll-edges`, `pwa-shell`, `design`): `useSlidingIndicator`, `useScrollEdges` and the shell's slot heights read from a `ResizeObserver` (after the browser's layout, before the paint) instead of in the commit; `useScrollEdges` binds once per element instead of after every render; `fonts.ready` is read only while fonts load; `useBreakpoint` does not read the width again on mount; `Stacks` measures nothing with one column; the slot heights on `<html>` are written only when they change. Nothing to change in the apps. - `pwa-shell` `lazyPage(load, name)` (new file `src/foundation/lazyPage.ts`): a page from its own chunk that renders at once when the chunk is already here (preloaded or opened before), instead of `lazy()`'s tick of suspense that React holds back up to 300 ms; one shared request for `lazy()` and `.preload()`, a failed load is tried again; a loader with `loaded()` lets a page preloaded elsewhere count too. Inside a `Suspense` as before. - Phone-audit helpers: `openProfileMenu` follows a direct-link card and waits for the settings page; `perfAudit` takes the start time of the input when it comes (a click that waited for an animation no longer counts the wait as first paint). - Docs only: `perf.spec.ts` is not a gate in the image build (shared builders make times noise); run it with `PERF=1` on a quiet machine. `[data-ds-scroll-x]` marks content that scrolls sideways on purpose (code, tables, formulas). An image as row lead is `IconChip logo={<img …/>} logoFill`. Opening a sheet over a long list: keep the page's element stable (`useMemo`, or the sheet's state in a component of its own), or every open re-renders the list; `showModal()` itself costs about 40 ms over 17 000 elements at 4x CPU. - Delete in the apps after the bump: - chat: `skip: ['ds-text-inset']` and the ignore `.katex-mathml` in `e2e/phone.spec.ts`. - console: `axe.disableRules: ['aria-input-field-name']` of the route `start page sheet`; the direct-link card becomes the menu (drop `quick`/`account` emptiness tricks, the default "Abmelden" comes from the module); the route `profile card` becomes `openProfileMenu`. - directory: the same `axe.disableRules`; the direct-link card becomes the menu (as console), the route `profile card` becomes `openProfileMenu`; `tall` back on `LiveSheet`; the `.ds-row--lead-start { --ds-lead-block }` rule in `dir.css`; `skip: ['ds-text-inset']` of the route `matrix`; the second run with `skip: ['autofocus']` for desktop sizes. - ferien: `ignore: '.fer-day'` (mark the day grid `data-ds-grid`); `skip: ['ds-overlay-scroll']` of the route `reise-paper`; the raw `target="_blank"` link in `trip/Connect.tsx` (`Row external`); `.fer-chipwrap`, `.fer-variants` (`ChipRow wrap`); `.fer-emojis`, `.fer-colors` (`ChoiceCards dense`). - fit: `--ds-lead-block` in `app.css` (`leadAlign="start"` does it). - haus: the per-route `designRules()` (back to the shared ones with the route's `ignore`); the `.pf-card` exception of the press test. - omni: `.pf-initials` in the audit ignore; `PersonMark` may put its `.ds-sr` after the mark again; the own `.field` class on text areas (`.ds-input`). - paper: `skipOn('/settings')` for `a.pf-card` in `e2e/clicks.spec.ts`; the ignore `.dk-path .crumbs`; `skip: ['autofocus']` of the route `ask`. - sticker: `skip: ['ds-segment-cut']` of the route `editor`; the short head button "+ Album" and the short hint may take their long words again. - finance: check whether the settings head may show all its buttons and "Demo" again; Hints filter (`features/insights/Hints.tsx`): drop the `overflow-x-auto` wrapper and the flex row around `Segmented` so the segment fills the row, pass the counts as `count` instead of in the label string (`Segmented` forwards it). - finance: `page()` in `web/src/routes.tsx` (`lazyPage` from `foundation/lazyPage.js`; the `LOAD` loaders with `loaded()` keep working). - paper: `web/src/lib/lazyPage.ts` (import `lazyPage` and `LazyPage` from the foundation). - finance: `data-ds-list`/`data-ds-elevation` in `web/index.html` may stay (first paint) but are no longer needed for the phone. - every app: `sections` on `ProfileMenu`, if still passed; an own "Abmelden" entry in `ProfileMenu account` (the module adds it); an own logo gradient or field colour in the brand file (set `--brand-logo-field`/`--brand-logo-ink` if the tile is not the core).

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Sheets](https://platform-upstream.github.io/app-foundation/patterns/sheets.md)
- [Select](https://platform-upstream.github.io/app-foundation/components/select.md)
- [ContextMenu](https://platform-upstream.github.io/app-foundation/components/context-menu.md)
- [Lightbox](https://platform-upstream.github.io/app-foundation/components/lightbox.md)
- [Button](https://platform-upstream.github.io/app-foundation/components/button.md)
