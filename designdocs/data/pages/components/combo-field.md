# Combo field

> A searchable choice from many options, with icons, hints and groups.

Source: https://platform-upstream.github.io/app-foundation/components/combo-field/

Status: Stable · since v1.37.0 · last changed v1.37.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { ComboField } from './foundation/DesignForm.js';
```

`ComboField` picks one value from a long list: a category, an account, a merchant. On a phone it
is a field-like button that opens the module's [`Sheet`](https://platform-upstream.github.io/app-foundation/components/sheet.md) with a search on top and the
grouped list; a tap picks and closes, every time. From 744 it is a combo box: typing filters the
list, ↓ or the chevron opens it, Tab never does.

**Example: A category from many.** On a phone the field opens a sheet with a search and the grouped list; from 744 it is a combo box that filters as you type.

```tsx
import { useState } from 'react';
import { ComboField, type ComboOption } from './foundation/DesignForm.js';

const CATEGORIES: ComboOption[] = [
  { value: 'lebensmittel', label: 'Lebensmittel', icon: 'basket', color: 4, hint: 'Migros, Coop, Markt', group: 'Haushalt' },
  { value: 'drogerie', label: 'Drogerie', icon: 'heart', color: 6, group: 'Haushalt' },
  { value: 'miete', label: 'Miete', icon: 'building', color: 1, group: 'Wohnen' },
  { value: 'strom', label: 'Strom', icon: 'zap', color: 3, group: 'Wohnen' },
  { value: 'oev', label: 'ÖV-Abo', icon: 'ticket', color: 2, hint: 'GA, Halbtax, Verbund', group: 'Mobilität' },
  { value: 'velo', label: 'Velo', icon: 'bike', color: 4, group: 'Mobilität' },
];

export default function Example() {
  const [category, setCategory] = useState<string | null>('miete');
  return <ComboField label="Kategorie" options={CATEGORIES} value={category} onChange={setCategory} placeholder="Kategorie wählen" />;
}
```

## When to use

- More than about a dozen options, or options people find faster by typing a few letters.
- Options with an icon, a hint line or groups (`group` on each option, in the order given).

## When not to use

- A short list of plain words: `Select`.
- Two to five options that should all be visible: `Segment` or `RadioGroupField`.
- Several values at once: `SelectField` with `ListSheet multiple`, or `CheckboxGroupField`.
- Free text with suggestions only: `Field` or `Search`.

## Rules

- MUST `combo.value-shown` The field always shows the chosen value (with its icon); before a choice the `placeholder` says what to do ("Kategorie wählen").
- MUST `combo.pick-closes` A tap on an option picks it and closes the sheet, also when another value was chosen before.
- SHOULD `combo.many` Use `ComboField` instead of `Select` when the list is long or has icons and hints; keep `Select` for short lists of words.
- SHOULD `combo.groups` Group options under short headings when there are more than about 15.

## Accessibility

- Phone: a `<button aria-haspopup="dialog">` named by the label and the value; the sheet holds a search field and a `listbox` with `option`s; the focus returns to the field on close.
- Desktop: a `combobox` with a `listbox` popup (React Aria), the label tied, errors with `aria-invalid`.

## Keyboard

| Key | Action |
|---|---|
| Letters | Filter the list |
| ↓ ↑ | Open the list, move in it |
| Enter | Pick the option |
| Escape | Clear the search; on an empty search close the sheet or the list |

## Content

- The label is a noun ("Kategorie", "Konto"); options are short nouns in sentence case.
- A hint says what belongs there ("Migros, Coop, Markt"), not what the option is called again.

## Props

### ComboField

A searchable choice from many options (a category, an account, a merchant). Phone: a field that opens the module's Sheet with a search on top and the list (tap picks and closes, every time; Escape on an empty search closes). From 744: a combo box (type to filter, ↓ or the chevron opens the list; Tab never opens it).

German search terms: Auswahl, suchen, Kategorie, Konto, Händler, Liste, Combobox, Dropdown, Vorschläge.

| Prop | Type | Default | Description |
|---|---|---|---|
| `options` (required) | `readonly ComboOption[]` |  | The choices, in this order; options with the same `group` stand under one heading. |
| `value` (required) | `string \| null` |  | The chosen option's value, null while none is chosen (controlled). |
| `onChange` (required) | `(value: string \| null) => void` |  | Called with the picked option's value, null when the choice is cleared. |
| `label` (required) | `ReactNode` |  | The visible label above the field (also its accessible name); never only a placeholder. |
| `placeholder` | `string` |  | The muted text in the field while nothing is chosen. |
| `name` | `string` |  | The form field's name: a hidden input with the value; a Form's errors for this name show as the error. |
| `id` | `string` |  | The element's id (a label elsewhere, aria-controls, tests). |
| `disabled` | `boolean` |  | Greys the field out; the list does not open. |
| `locale` | `string` | `'de-CH'` | Locale of React Aria's own words (default de-CH). |
| `text` | `Partial<FormText>` |  | Overrides of the module's words for this field (search, no match, close); the rest from FormTextProvider. |
| `help` | `ReactNode` |  | A sentence under the field that helps to fill it ("Komma oder Punkt, beides geht."). |
| `error` | `ReactNode` |  | The error under the field, a sentence with the way out ("Bitte einen Betrag eingeben."); it replaces the help, marks the field invalid and is linked to it (aria-describedby). |
| `className` | `string` |  | Classes on the field's frame (its width in a layout); never a look of its own. |

## Changes

- v1.37.0: `ComboField`: phone: a field that opens a `Sheet` with search and a grouped list (a tap picks every time; Escape on an empty search closes); from 744 a combo box.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Select](https://platform-upstream.github.io/app-foundation/components/select.md)
- [Sheet](https://platform-upstream.github.io/app-foundation/components/sheet.md)
- [Search](https://platform-upstream.github.io/app-foundation/components/search.md)
- [Form](https://platform-upstream.github.io/app-foundation/components/form.md)
- [Forms](https://platform-upstream.github.io/app-foundation/patterns/forms.md)
