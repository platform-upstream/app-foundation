# Validation

> Check a field when it is left and the form when it is saved; the error stands under its field as a sentence, a failed save reports with a toast and moves to the first error, optional fields say so.

Source: https://platform-upstream.github.io/app-foundation/patterns/validation/

A form checks what it can before it sends, and says what to change in words, at the field. The
person never searches for the problem and never loses what they typed.

**Example: Check on leave and on save.** An error appears when a required field is left empty or Save finds it; it goes as soon as the input is right. A failed save also reports with a toast and moves the focus to the first error.

```tsx
import { useState } from 'react';
import { Button, ButtonRow, Field, FieldRow, NumberField } from './foundation/Design.js';
import { toast } from './foundation/toast.js';

type Errors = { name?: string; amount?: string };

function check(name: string, amount: number | null): Errors {
  const errors: Errors = {};
  if (!name.trim()) errors.name = 'Bitte einen Namen eingeben.';
  if (amount == null) errors.amount = 'Bitte einen Betrag eingeben.';
  else if (amount <= 0) errors.amount = 'Der Betrag muss grösser als 0 sein.';
  return errors;
}

export default function Example() {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState<number | null>(null);
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const errors = check(name, amount);
  const show = (key: keyof Errors) => (shown[key] ? errors[key] : undefined);
  const save = () => {
    setShown({ name: true, amount: true });
    const count = Object.keys(errors).length;
    if (count) {
      toast(count === 1 ? 'Bitte das markierte Feld prüfen' : `Bitte ${count} markierte Felder prüfen`, { tone: 'error' });
      document.getElementById(errors.name ? 'val-name' : 'val-amount')?.focus();
      return;
    }
    toast('Rechnung erfasst', { tone: 'success' });
  };
  return (
    <div className="ds-stack">
      <FieldRow>
        <Field id="val-name" label="Name" value={name} onChange={(e) => setName(e.target.value)} onBlur={() => setShown({ ...shown, name: true })} placeholder="z. B. Stromrechnung" autoComplete="off" error={show('name')} />
        <NumberField id="val-amount" label="Betrag" value={amount} onChange={setAmount} onBlur={() => setShown({ ...shown, amount: true })} decimals={2} unit="CHF" error={show('amount')} invalidText="Bitte eine Zahl eingeben, z. B. 84.60." />
      </FieldRow>
      <Field label="Referenz (optional)" placeholder="z. B. 2026-118" autoComplete="off" />
      <ButtonRow>
        <Button variant="primary" icon="check" onClick={save}>Speichern</Button>
      </ButtonRow>
    </div>
  );
}
```

## When to check

| Moment | What happens |
|---|---|
| typing | nothing; an error already shown goes as soon as the input is right |
| leaving a field | its error appears (empty required field, a number out of range, a date before another) |
| Save | every field is checked; the errors appear, a toast counts them, the focus moves to the first |
| the server answers | its errors land at their fields, or as an error toast when no field fits |

- Never an error on a field the person has not reached yet, and never while they type the first
  characters.
- `NumberField` checks that the text is a number on its own (`invalidText`); the app checks what
  the number must be (more than 0, at most the balance).
- Save stays pressable. A disabled Save does not say what is missing; the errors after a press do.
  A short form in a sheet may disable its one action until its one field is filled
  (Patterns, Sheets).

## The message

- A sentence under the field with the way out: "Bitte einen Betrag eingeben.", "Der Betrag muss
  grösser als 0 sein.", "Das Ende liegt vor dem Anfang. Bitte ein späteres Datum wählen."
- The field's `error` prop sets `aria-invalid` and links the text, so a screen reader reads it
  with the field. A `help` text gives way to the error while it shows.
- No codes, no "ungültig" alone, no blame ("Sie haben …").

## Required and optional

Most fields of a form are needed, so the few optional ones carry "(optional)" in their label.
No star on every field, no legend for the stars. A field that is never needed does not belong in
the form.

**Do:** Only the optional field says so; everything else is needed.

```tsx
import { Field, FieldRow, NumberField } from './foundation/Design.js';

export default function Example() {
  return (
    <FieldRow>
      <NumberField label="Betrag" value={84.6} onChange={() => undefined} decimals={2} unit="CHF" />
      <Field label="Referenz (optional)" placeholder="z. B. 2026-118" />
    </FieldRow>
  );
}
```

**Don't:** A star on the needed field and a legend that explains the star.

```tsx
import { Field, FieldRow, NumberField } from './foundation/Design.js';

export default function Example() {
  return (
    <FieldRow>
      <NumberField label="Betrag *" value={84.6} onChange={() => undefined} decimals={2} unit="CHF" />
      <Field label="Referenz" placeholder="z. B. 2026-118" help="* Pflichtfeld" />
    </FieldRow>
  );
}
```

## Server errors

**Example: A server error at its field.** The server's answer becomes a sentence at the field it concerns; a failure without a field comes as an error toast with a way to try again.

```tsx
import { useState } from 'react';
import { Button, ButtonRow, Field } from './foundation/Design.js';
import { toast } from './foundation/toast.js';

export default function Example() {
  const [iban, setIban] = useState('CH00 0000 0000 0000 0000 0');
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const save = () => {
    if (busy) return;
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      // The server answered 422 {"field":"iban","code":"unknown_bank"}: the app writes the sentence
      setError('Zu dieser IBAN kennt die Beispielbank kein Konto. Bitte mit der Rechnung vergleichen.');
    }, 900);
  };
  const saveOffline = () => toast('Konnte nicht speichern', { tone: 'error', detail: 'Keine Verbindung zum Server.', action: { label: 'Erneut versuchen', run: save } });
  return (
    <div className="ds-stack">
      <Field label="IBAN" value={iban} onChange={(e) => { setIban(e.target.value); setError(undefined); }} autoComplete="off" spellCheck={false} error={error} />
      <ButtonRow>
        <Button onClick={saveOffline}>Ohne Verbindung speichern</Button>
        <Button variant="primary" icon="check" busy={busy} onClick={save}>Speichern</Button>
      </ButtonRow>
    </div>
  );
}
```

The server answers with a field and a code (`{"field":"iban","code":"unknown_bank"}`); the app
turns it into its own sentence at that field. A failure without a field (no connection, a
conflict) is an error toast with "Erneut versuchen"; the input stays in the form. Never show the
server's text or status code (Patterns, Errors).

## Rules

- MUST `validation.on-leave` Check a field when it is left and every field on Save; never on the first keystrokes.
- MUST `validation.clear-on-fix` Remove an error as soon as the input is right, without another Save.
- MUST `validation.failed-save` On a failed Save show every error at its field, report with an error toast that counts them, and move the focus to the first.
- MUST `validation.server-sentence` Turn a server error into the app's own sentence at its field, or an error toast with Erneut versuchen when no field fits; keep the input.
- SHOULD `validation.optional` Mark the few optional fields with "(optional)" in the label; no stars on required ones.
- SHOULD `validation.save-enabled` Keep Save pressable and let the errors say what is missing, instead of a disabled button.
- NEVER `validation.no-code` No error codes, raw server text or "ungültig" alone in an error message.

## Related

- [Forms](https://platform-upstream.github.io/app-foundation/patterns/forms.md)
- [Field](https://platform-upstream.github.io/app-foundation/components/field.md)
- [Toasts](https://platform-upstream.github.io/app-foundation/components/toast.md)
- [Errors](https://platform-upstream.github.io/app-foundation/patterns/errors.md)
- [Language](https://platform-upstream.github.io/app-foundation/content/language.md)
