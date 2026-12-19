# Checkbox and radio

> Choices in form rows that are 44 px or more with a 24 px box; CheckboxField for one yes/no, CheckboxGroupField for several options, RadioGroupField for one of a few with a second line or a value.

Source: https://platform-upstream.github.io/app-foundation/components/checkbox/

Status: Stable · since v1.41.0 · last changed v1.41.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { CheckboxField, CheckboxGroupField, RadioGroupField } from './foundation/DesignForm.js';
```

The rows look like the module's list rows: the whole row is the target, the box or the check sits
at the start (checkbox) or at the end (radio, like iOS). They are form fields: label on top,
help or error under the group, `name` for the form.

**Example: A confirmation and a set of options.** The whole row is the target (44 px or more); the box is 24 px.

```tsx
import { useState } from 'react';
import { CheckboxField, CheckboxGroupField } from './foundation/DesignForm.js';

export default function Example() {
  const [done, setDone] = useState(false);
  const [options, setOptions] = useState<string[]>(['beleg']);
  return (
    <>
      <CheckboxGroupField
        label="Optionen"
        value={options}
        onChange={setOptions}
        options={[
          { value: 'beleg', label: 'Beleg aufbewahren', subtitle: '10 Jahre, für die Steuer' },
          { value: 'teilen', label: 'Mit Partner teilen' },
          { value: 'steuer', label: 'Steuerlich absetzbar' },
        ]}
      />
      <CheckboxField label="Beleg ist vollständig" subtitle="Betrag, Datum und Händler sind lesbar" checked={done} onChange={setDone} />
    </>
  );
}
```

## When to use

- `CheckboxField`: one yes/no in a form that is saved with the form ("Beleg ist vollständig", terms to accept).
- `CheckboxGroupField`: several options that can be on at once.
- `RadioGroupField`: one of two to six options that need a second line or a value at the end (accounts with their balance).

## When not to use

- A setting that takes effect at once: `Row toggle` or `SwitchButton`.
- One of a few short words: `Segment`; with pictures: `ChoiceCards`.
- One of many: `ComboField` or `Select`.

**Example: One of a few, with details.** RadioGroupField for a choice whose options need a second line or a value at the end.

```tsx
import { useState } from 'react';
import { IconChip } from './foundation/Design.js';
import { RadioGroupField } from './foundation/DesignForm.js';

export default function Example() {
  const [account, setAccount] = useState<string | null>('privat');
  return (
    <RadioGroupField
      label="Konto"
      value={account}
      onChange={setAccount}
      options={[
        { value: 'privat', label: 'Privatkonto', subtitle: 'CH93 •••• 4521', end: '4’812.30', lead: <IconChip icon="wallet" color={2} size="sm" /> },
        { value: 'karte', label: 'Kreditkarte', subtitle: 'Visa •••• 7712', end: '−384.20', lead: <IconChip icon="card" color={7} size="sm" /> },
      ]}
    />
  );
}
```

## Rules

- MUST `choice.kit-only` Checkboxes and radios are these fields or `Row check`/`Group choice`; never a raw `<input type="checkbox">` (ESLint `no-raw-input`).
- MUST `choice.row-target` The whole row toggles; rows are at least 44 px high.
- SHOULD `choice.toggle-vs-check` A switch acts at once, a checkbox is saved with the form; never mix them up.

## Accessibility

- Native checkbox and radio inputs inside labels (React Aria), grouped in a `group` or `radiogroup` named by the label; help and error are tied with `aria-describedby`.
- An error sets `aria-invalid` on the group and is counted by a `Form`.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves to the checkbox, or into the radio group |
| Space | Toggles the checkbox, picks the radio |
| ↑ ↓ | Move between radios |

## Content

- Labels are statements that can be true: "Beleg aufbewahren", not "Möchten Sie den Beleg aufbewahren?".
- The subtitle says what follows from it: "10 Jahre, für die Steuer".

## Props

### CheckboxField

One checkbox as an iOS row (a confirmation, one option): the whole row is the target, the 24 px box at the start, never struck through (that is a done task: `Row check`).

German search terms: Häkchen, Checkbox, Kontrollkästchen, bestätigen, akzeptieren, ja nein.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` (required) | `ReactNode` |  | The row's title (the checkbox's name). |
| `checked` (required) | `boolean` |  |  |
| `onChange` (required) | `(checked: boolean) => void` |  |  |
| `subtitle` | `ReactNode` |  | A muted line under the title. |
| `help` | `ReactNode` |  |  |
| `error` | `ReactNode` |  |  |
| `name` | `string` |  |  |
| `value` | `string` |  | The value sent with the form while checked (default "on"). |
| `disabled` | `boolean` |  |  |
| `id` | `string` |  | The element's id (a label elsewhere, aria-controls, tests). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### CheckboxGroupField

Several on/off options of one question as rows in one box; `value` is the checked ones in the options' order. Space toggles, Tab moves on.

German search terms: Optionen, mehrere wählen, Checkboxen, Mehrfachauswahl.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` (required) | `ReactNode` |  |  |
| `options` (required) | `readonly ChoiceOption[]` |  |  |
| `value` (required) | `readonly string[]` |  |  |
| `onChange` (required) | `(value: string[]) => void` |  |  |
| `help` | `ReactNode` |  |  |
| `error` | `ReactNode` |  |  |
| `name` | `string` |  |  |
| `hideLabel` | `boolean` |  |  |
| `id` | `string` |  | The element's id (a label elsewhere, aria-controls, tests). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### RadioGroupField

One of a few options as an iOS list: rows, the check at the end of the chosen one; arrow keys move and choose, Tab leaves the group. For two or three short words a `Segment`, for many a `ComboField`.

German search terms: Radio, eine wählen, Optionsfeld, Konto wählen, Einzelauswahl.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` (required) | `ReactNode` |  |  |
| `options` (required) | `readonly RadioOption[]` |  |  |
| `value` (required) | `string \| null` |  |  |
| `onChange` (required) | `(value: string) => void` |  |  |
| `help` | `ReactNode` |  |  |
| `error` | `ReactNode` |  |  |
| `name` | `string` |  |  |
| `hideLabel` | `boolean` |  |  |
| `id` | `string` |  | The element's id (a label elsewhere, aria-controls, tests). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

## Changes

- v1.37.0: `CheckboxField`, `CheckboxGroupField`, `RadioGroupField`: rows of 44 px or more, a 24 px box, label, help and error like a field.
- v1.37.0: ESLint: new rule `design/no-date-field` (warn: `Field type="date"` → `DatePicker`/`DateField`); `no-raw-input` names `CheckboxField`, `RadioGroupField` and `DatePicker`, `no-number-input` names `AmountField`.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [List](https://platform-upstream.github.io/app-foundation/components/list.md)
- [Switch button](https://platform-upstream.github.io/app-foundation/components/switch-button.md)
- [Segment](https://platform-upstream.github.io/app-foundation/components/segment.md)
- [Choice cards](https://platform-upstream.github.io/app-foundation/components/choice-cards.md)
- [Form](https://platform-upstream.github.io/app-foundation/components/form.md)
