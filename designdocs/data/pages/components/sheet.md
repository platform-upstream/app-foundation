# Sheet

> A modal layer for a short task, choice or explanation, docked at the bottom on a phone.

Source: https://platform-upstream.github.io/app-foundation/components/sheet/

Status: Stable · since v1.23.0 · last changed v1.48.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { Sheet, ListSheet } from './foundation/Design.js';
```

A `Sheet` lies over the page for one short task: a form, a confirmation, an explanation. It sits on
the `sheet` module's `<dialog>` (top layer, focus, scroll lock, Escape, drag to close). `ListSheet`
is a `Sheet` with a list of options to pick one or several from.

**Example: Form sheet with one main action.** The head holds the mark, the title, one line under it and the ×; the foot one filled, full-width action. Shown open in place here; the button opens it over the page: docked at the bottom on a phone, a centred dialog from 744.

```tsx
import { useState } from 'react';
import { Button, Field, IconChip, Sheet } from './foundation/Design.js';

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <div className="ds-actions--row">
      <Button variant="primary" icon="plus" onClick={() => setOpen(true)}>Neue Mappe</Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Neue Mappe" subtitle="Für Projekt Nord" lead={<IconChip icon="folder" color={3} />} closeLabel="Schliessen" keepMounted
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
      <Sheet open={open} onClose={() => setOpen(false)} title="Dokument ablegen?" closeLabel="Schliessen" keepMounted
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
      <Sheet open={open} onClose={() => setOpen(false)} title="Dokument ablegen?" closeLabel="Schliessen" keepMounted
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
| `returnFocus` | `RefObject<HTMLElement \| null>` |  | Where the focus goes on close (default: what had it when the sheet opened). A field whose button opens the sheet passes the button: pressed by a finger it never took the focus. |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### ListSheet

A choice as a sheet: one (closes on pick) or many (a done button in the foot).

German search terms: Blatt, Auswahl, Liste, wählen, auswählen, mehrere.

| Prop | Type | Default | Description |
|---|---|---|---|
| `open` (required) | `boolean` |  | Shown or not; the app owns the state. |
| `onClose` (required) | `() => void` |  | Called on ×, Escape, the scrim, a pick (single) or the done button; set `open` to false there. |
| `title` (required) | `ReactNode` |  | The sheet's title (also the list's name). |
| `closeLabel` (required) | `string` |  | The close button's name ("Schliessen"). |
| `options` (required) | `ListOption<T>[]` |  | The choices: value, label, and an optional muted count and hint line. |
| `value` (required) | `T \| T[]` |  | The chosen value; with `multiple` the chosen values. |
| `onChange` (required) | `(value: T \| T[]) => void` |  | Called with the picked value, or with `multiple` the new list of values. |
| `multiple` | `boolean` |  | Several values can be chosen; a pick toggles and the sheet stays open. |
| `doneLabel` | `string` |  | With `multiple`: the word of the done button in the foot ("Fertig"); without it no foot. |

## Changes

- v1.48.0: `Sheet` from 744 px on is as high as its content (it always took 80 % of the window).
- v1.37.0: `sheet`: `showSheet(…, { returnFocus })` and `useSheet`/`Sheet` `returnFocus` (an element or a ref): where the focus goes on close.
- v1.23.0: `Sheet` renders its body only while open; a sheet that keeps its input takes `keepMounted`.
- v1.23.0: Sheets: `Sheet` takes `lead` and `subtitle`; the foot has no band, no line until the body scrolls, one bottom space.
- v1.23.0: `Sheet` renders its body and foot only while open (and until the `<dialog>` has closed): a form in a sheet starts fresh on each opening, a page no longer builds all its sheets up front.
- v1.23.0: `ListSheet` names its list box by the sheet title (axe `aria-input-field-name`); `Sheet titleId` takes an own id for the title.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Sheets](https://platform-upstream.github.io/app-foundation/patterns/sheets.md)
- [Select](https://platform-upstream.github.io/app-foundation/components/select.md)
- [Context menu](https://platform-upstream.github.io/app-foundation/components/context-menu.md)
- [Lightbox](https://platform-upstream.github.io/app-foundation/components/lightbox.md)
- [Button](https://platform-upstream.github.io/app-foundation/components/button.md)
