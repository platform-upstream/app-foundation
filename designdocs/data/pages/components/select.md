# Select

> A choice of one value from a list, as a native select or a button that opens a list sheet.

Source: https://platform-upstream.github.io/app-foundation/components/select/

Status: Stable · since v1.23.0 · last changed v1.48.0 · accessibility: axe-core on every build, no manual screen reader review yet.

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
    <Select label="Währung" value={currency} onChange={(e) => setCurrency(e.target.value)} help="Für neue Buchungen.">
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
- A long list that people search, with icons, hints or groups (a category, a merchant): [`ComboField`](https://platform-upstream.github.io/app-foundation/components/combo-field.md).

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
| `name` | `string` |  | The field's name in a `Form`: its error by this name shows here. |
| `value` | `ReactNode` |  | The chosen value: its option's value (with `options`) or the words to show. |
| `options` | `readonly { value: string; label: ReactNode }[]` |  | The choices, when the field shows the chosen one's label by value. |
| `placeholder` | `ReactNode` |  | Shown muted while nothing is chosen ("Kategorie wählen"). |
| `id` | `string` |  | The button's id (a label elsewhere, tests). |
| `disabled` | `boolean` |  | Shows the value but cannot be opened. |

## Changes

- v1.32.0: `SelectField`: a placeholder shows in the muted text colour.
- v1.32.0: `SelectField options` (the list sheet's options): `value` is then the key and its label shows; `id`, `disabled`.
- v1.23.0: `Select` (also `bare`) keeps its text clear of the chevron; `textarea.ds-input` is a text area (minimum height `--ds-field-area`, padding 12, resize) like `.ds-field textarea`.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Field](https://platform-upstream.github.io/app-foundation/components/field.md)
- [Sheet](https://platform-upstream.github.io/app-foundation/components/sheet.md)
- [Segment](https://platform-upstream.github.io/app-foundation/components/segment.md)
- [Choice cards](https://platform-upstream.github.io/app-foundation/components/choice-cards.md)
- [Chips](https://platform-upstream.github.io/app-foundation/components/chips.md)
- [Forms](https://platform-upstream.github.io/app-foundation/patterns/forms.md)
