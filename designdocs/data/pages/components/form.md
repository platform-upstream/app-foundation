# Form

> A form that shows each error under its field and leads to the first error on submit.

Source: https://platform-upstream.github.io/app-foundation/components/form/

Status: Stable · since v1.37.0 · last changed v1.49.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { Form, FieldShell, FieldMessage, FormTextProvider } from './foundation/Design.js';
```

`Form` is a `<form>` that keeps the errors next to the fields. `validate` returns errors by field
`name`; with zod, `formErrors(schema.safeParse(values).error?.issues)` turns the issues into that
shape (the module itself has no zod). A field's own finding (an amount that is no number, a date
after `max`) blocks the submit too. After the first submit the check runs on every change, so an
error goes as soon as it is fixed.

**Example: Each error under its field.** The form after a Speichern with gaps: each error stands under its field, and goes as soon as the field is fixed. Here they come through errors (the answer of a check elsewhere, shown at once); validate works the same way on submit.

```tsx
import { useState } from 'react';
import { AmountField, Button, ButtonRow, Field, Form, type FormErrors } from './foundation/Design.js';

export default function Example() {
  const [amount, setAmount] = useState<number | null>(null);
  const [text, setText] = useState('');
  const [saved, setSaved] = useState('');
  const errors: FormErrors = {
    ...(amount == null ? { betrag: 'Bitte einen Betrag eingeben.' } : {}),
    ...(!text.trim() ? { text: 'Bitte sagen, wofür die Buchung ist.' } : {}),
  };
  return (
    <Form aria-label="Neue Buchung" errors={errors} onSubmit={() => setSaved(`Gespeichert: ${text}`)}>
      <AmountField label="Betrag" name="betrag" currency="CHF" value={amount} onChange={setAmount} />
      <Field label="Buchungstext" name="text" value={text} onChange={(e) => setText(e.target.value)} />
      {saved && <p>{saved}</p>}
      <ButtonRow>
        <Button variant="primary" type="submit">Speichern</Button>
      </ButtonRow>
    </Form>
  );
}
```

**Example: A form with its own check.** validate returns errors by field name (here plain code; a zod schema goes through formErrors). Speichern with gaps shows each error under its field and focuses the first; an amount that is no number blocks too.

```tsx
import { useState } from 'react';
import { AmountField, Button, ButtonRow, Form } from './foundation/Design.js';
import { CheckboxField } from './foundation/DesignForm.js';

export default function Example() {
  const [amount, setAmount] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const [saved, setSaved] = useState('');
  return (
    <Form
      aria-label="Buchung"
      validate={() => ({
        ...(amount == null ? { betrag: 'Bitte einen Betrag eingeben.' } : {}),
        ...(!done ? { vollstaendig: 'Bitte bestätigen.' } : {}),
      })}
      onSubmit={() => setSaved(`Gespeichert: ${amount}`)}>
      <AmountField label="Betrag" name="betrag" currency="CHF" value={amount} onChange={setAmount} />
      <CheckboxField label="Beleg ist vollständig" name="vollstaendig" checked={done} onChange={setDone} />
      {saved && <p>{saved}</p>}
      <ButtonRow>
        <Button variant="primary" type="submit">Speichern</Button>
      </ButtonRow>
    </Form>
  );
}
```

## When to use

- Every form with more than one field that is saved with a button.
- `FieldShell`: an own control (a computed value, a picker the module does not have) in the same frame as every field; `FieldMessage` for the help or error line of a control whose label React Aria renders.
- `FormTextProvider`: words of the controls in another language or tone (the module's defaults are German).

## When not to use

- A single field that saves on its own (a search, a quick add): `Search` or `AddField`.
- Settings that act at once: `SettingRow`.

**Example: An own control in the field frame.** FieldShell gives an app's own control the label, help and error of every field; the control takes the id and points to the help by `${id}-help`; its own layout (here an amount, centred and end-aligned) stays the app's.

```tsx
import { FieldShell } from './foundation/Design.js';
import { formatAmount } from './foundation/design-core.js';

export default function Example() {
  const total = 1240.5 + 84.6;
  return (
    <FieldShell id="ex-total" label="Total" help="Betrag und Rückerstattung zusammen">
      <output id="ex-total" className="ds-input" aria-describedby="ex-total-help" style={{ justifyContent: 'flex-end' }}>{formatAmount(total)} CHF</output>
    </FieldShell>
  );
}
```

## Rules

- MUST `form.errors-at-field` Errors stand under their field, by `name`; a toast only says how many ("2 Felder brauchen noch eine Angabe.").
- MUST `form.first-error` A submit with errors focuses the first invalid field on a desktop and scrolls it into view on a phone, without raising the keyboard.
- MUST `form.toast-clear` The error toast never covers the submit button on a phone.
- SHOULD `form.zod-optional` A schema may be zod (through `formErrors`) or plain code; the module never requires a validation library.
- SHOULD `form.enter` Enter in a field submits; the submit button is `Button type="submit"` inside the form.

## Accessibility

- `noValidate`: the browser's bubbles are off, the module's errors are tied to the fields (`aria-invalid`, `aria-describedby`).
- `FieldShell` sets the ids `${id}-label`, `${id}-help` and `${id}-error`; the own control takes `id` and points to them.

## Keyboard

| Key | Action |
|---|---|
| Enter | Submits the form (an amount takes its typed text first) |
| Tab | Moves through the fields; after a failed submit the focus is on the first error |

## Content

- Errors say what to do: "Bitte eine Kategorie wählen.", not "Ungültig".
- The toast counts: "Ein Feld braucht noch eine Angabe." / "3 Felder brauchen noch eine Angabe."

## Props

### Form

A form whose fields show their errors under them: by `name` from `validate` or `errors`, and a field's own check (an amount that is no number, a date after `max`) blocks the submit too. Enter in a field submits (a `Button type="submit"` in the form). Native browser bubbles are off (`noValidate`).

German search terms: Formular, speichern, prüfen, Validierung, Fehler, Pflichtfeld, absenden.

| Prop | Type | Default | Description |
|---|---|---|---|
| `onSubmit` (required) | `(event: FormEvent<HTMLFormElement>) => void` |  | Called only when nothing is invalid: no error from `validate`, none in a field. |
| `validate` | `() => FormErrors \| null \| undefined` |  | The form's check (a zod schema through `formErrors`, or plain code): errors by field name. It runs on submit and, after a submit with errors, on every render: an error goes as soon as it is fixed. |
| `errors` | `FormErrors` |  | Errors from elsewhere (the server), shown at once. They inform, they never block: one goes when its field is changed (native inputs by `name`) and all go on the next submit, until the app passes a new `errors` object (keep it in state, not as a literal in the render). |
| `onInvalid` | `(count: number) => void` |  | A submit found `count` invalid fields (the app reports it: a toast says how many). The first one has the focus on a desktop; on a touch screen it is scrolled into view without the keyboard coming up. |

Also takes the native Form attributes.

### FieldShell

The field frame of every input: the label on top (`<label for={id}>`, id `${id}-label`), the control, then the help (`${id}-help`) or the error (`${id}-error`, with an icon). For an app's own control in the module's look: give the control `id`, `aria-describedby` and `aria-invalid` by those ids. data-keyboard-reveal: with the soft keyboard up, the label, the field and its help or error are scrolled above it together (keyboard module).

German search terms: Feldrahmen, eigenes Feld, Beschriftung, Hilfe, Fehlertext.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` (required) | `ReactNode` |  | The visible label above the field (also its accessible name); never only a placeholder. |
| `id` (required) | `string` |  | The element's id (a label elsewhere, aria-controls, tests). |
| `children` (required) | `ReactNode` |  | The content. |
| `help` | `ReactNode` |  | A sentence under the field that helps to fill it ("Komma oder Punkt, beides geht."). |
| `error` | `ReactNode` |  | The error under the field, a sentence with the way out ("Bitte einen Betrag eingeben."); it replaces the help, marks the field invalid and is linked to it (aria-describedby). |
| `className` | `string` |  | Classes on the field's frame (its width in a layout); never a look of its own. |

### FieldMessage

The help or error line under a control (ids `${id}-help`, `${id}-error`), as FieldShell draws it: for a control whose label the behaviour library renders.

German search terms: Hilfetext, Fehlermeldung, Hinweis unter dem Feld.

| Prop | Type | Default | Description |
|---|---|---|---|
| `id` (required) | `string` |  | The control's id; the line gets `${id}-help` or `${id}-error` for aria-describedby. |
| `help` | `ReactNode` |  | A sentence that helps to fill the control; hidden while there is an error. |
| `error` | `ReactNode` |  | The error with its icon; null, false or '' shows none. |

### FormTextProvider

Words for every control inside (merged over the German default).

German search terms: Texte, Sprache, Übersetzung, Wörter, Beschriftungen.

| Prop | Type | Default | Description |
|---|---|---|---|
| `text` (required) | `Partial<FormText>` |  | The words to replace, merged over the outer provider's (or the German default). |
| `children` (required) | `ReactNode` |  | The part of the app whose controls use these words. |

## Changes

- v1.49.0: `Form`: errors in `errors` (from the server) no longer block the next submit; they show until the field changes, and again when the server answers with a new object.
- v1.37.0: Controls review (2026-12-19): form controls on React Aria Components (behaviour, parsing and accessibility from the library, the look only from the module's tokens), a `Form` helper, and npm packages pinned by the registry.
- v1.37.0: `Form`: `validate()` returns errors by field `name` (`formErrors(issues)` turns zod issues into that; zod is not a module dependency), `errors` from a server, `onInvalid(count)` for the toast.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Field](https://platform-upstream.github.io/app-foundation/components/field.md)
- [Amount field](https://platform-upstream.github.io/app-foundation/components/amount-field.md)
- [Date picker](https://platform-upstream.github.io/app-foundation/components/date-picker.md)
- [Combo field](https://platform-upstream.github.io/app-foundation/components/combo-field.md)
- [Checkbox and radio](https://platform-upstream.github.io/app-foundation/components/checkbox.md)
- [Toast](https://platform-upstream.github.io/app-foundation/components/toast.md)
- [Forms](https://platform-upstream.github.io/app-foundation/patterns/forms.md)
