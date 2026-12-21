---
title: Confirming
summary: Act at once and offer undo in the toast where a step can be undone; ask once in a sheet only for what cannot, naming what goes, with a danger button that repeats the verb and the object.
blurb: Undo where possible, ask only when not.
order: 12
thumb: patterns-confirm/sheet
related: [components/toast, components/sheet, components/button, patterns/sheets, patterns/settings]
---

Most questions before an action are noise: the person learns to confirm without reading. So the
app acts at once and offers the way back; it asks only when there is none.

## Undo first

<!-- example: patterns-confirm/undo -->

Delete, archive, move, mark as paid: the change happens at once, the toast names the object and
offers "Rückgängig" (7 s). The app keeps the entry until the toast has gone (or deletes it on the
server and can restore it). Several actions in a row get several toasts; each undoes its own.

## Ask only for what cannot be undone

<!-- example: patterns-confirm/sheet -->

| Step | How |
|---|---|
| reversible (archive, move, delete into a bin, mark) | at once, `toast()` with undo |
| reversible only with effort (send a mail, pay a bill) | the action's own sheet or page shows what will happen; no second question |
| irreversible (delete for good, disconnect and lose data, delete an account) | `confirmSheet()`: a sheet that asks once |

```tsx
import { confirmSheet } from './foundation/Design.js';

if (!(await confirmSheet({
  title: 'Projekt Nord löschen?',
  text: 'Die 38 Belege und 12 Aufgaben werden endgültig gelöscht.',
  confirm: 'Projekt löschen',
  danger: true,
}))) return;
```

`confirmSheet` takes the place of `confirm()` and needs `<Toasts>` in the page. A `Sheet` of your
own is for a question with more in it than a sentence, such as a list of what goes.

The sheet:

- Its title asks with the object: "Projekt Nord löschen?".
- One sentence says what goes with it and that it cannot be undone: "Die 38 Belege und 12
  Aufgaben werden endgültig gelöscht."
- The foot holds one `danger` button with the verb and the object ("Projekt löschen"); the × and
  Escape cancel. No typed name, no checkbox "Ich habe verstanden", no second question.
- The button that opens it is `danger-quiet`, so a destructive action never looks like the
  page's main one.

::: do patterns-confirm/do-verb
The button says what happens to what.
:::

::: dont patterns-confirm/dont-ok
OK and Abbrechen: the person must read the question again to know what OK does.
:::

## Rules

- MUST `confirm.undo-first` Run a reversible action at once and offer undo in its toast, naming the object; no question before it.
- MUST `confirm.irreversible-sheet` Ask once with `confirmSheet()` (or a `Sheet`) before an irreversible action: the title names the object, one sentence says what goes with it.
- MUST `confirm.danger-words` Label the confirming button `danger` with the verb and the object ("Projekt löschen"), never "OK" or "Ja".
- SHOULD `confirm.quiet-trigger` Open a destructive action from a `danger-quiet` button, never from the region's primary.
- NEVER `confirm.no-double` No second confirmation, typed name or "I understand" checkbox.
