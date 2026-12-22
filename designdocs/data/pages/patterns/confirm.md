# Confirming

> Act at once and offer undo in the toast where a step can be undone; ask once in a sheet only for what cannot, naming what goes, with a danger button that repeats the verb and the object.

Source: https://platform-upstream.github.io/app-foundation/patterns/confirm/

Most questions before an action are noise: the person learns to confirm without reading. So the
app acts at once and offers the way back; it asks only when there is none.

## Undo first

**Example: Act at once, undo in the toast.** Archiving is reversible: the row goes at once and the toast names it and offers Rückgängig for 7 s. No question first.

```tsx
import { useState } from 'react';
import { toast } from './foundation/toast.js';
import { Group, IconButton, Row, SectionHead } from './foundation/Design.js';

const START = ['Offerte Acme', 'Stromrechnung November', 'Mietvertrag Projekt Nord'];

export default function Example() {
  const [items, setItems] = useState(START);
  const archive = (title: string) => {
    const before = items;
    setItems(items.filter((t) => t !== title));
    toast(`«${title}» archiviert`, { action: { label: 'Rückgängig', run: () => setItems(before) } });
  };
  return (
    <div>
      <SectionHead title="Eingang" count={items.length} />
      <Group>
        {items.map((t) => (
          <Row key={t} title={t} endAction={<IconButton icon="archive" label={`${t} archivieren`} onClick={() => archive(t)} />} />
        ))}
        {items.length === 0 && <Row title="Alles archiviert" subtitle="Rückgängig im Toast" />}
      </Group>
    </div>
  );
}
```

Delete, archive, move, mark as paid: the change happens at once, the toast names the object and
offers "Rückgängig" (7 s). The app keeps the entry until the toast has gone (or deletes it on the
server and can restore it). Several actions in a row get several toasts; each undoes its own.

## Ask only for what cannot be undone

**Example: Ask once for what cannot be undone.** The sheet names what goes and what follows; the danger button repeats the verb and the object. The × is the way out. Shown open in place here; the button opens it over the page.

```tsx
import { useState } from 'react';
import { toast } from './foundation/toast.js';
import { Button, ButtonRow, Sheet } from './foundation/Design.js';

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ButtonRow align="start">
        <Button variant="danger-quiet" icon="trash" onClick={() => setOpen(true)}>Projekt löschen</Button>
      </ButtonRow>
      <Sheet open={open} onClose={() => setOpen(false)} title="Projekt Nord löschen?" closeLabel="Schliessen" keepMounted
        foot={<Button variant="danger" block onClick={() => { setOpen(false); toast('Projekt Nord gelöscht'); }}>Projekt löschen</Button>}>
        <p>Die 38 Belege und 12 Aufgaben des Projekts werden endgültig gelöscht. Das lässt sich nicht rückgängig machen.</p>
      </Sheet>
    </>
  );
}
```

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

**Do:** The button says what happens to what.

```tsx
import { Button, ButtonRow } from './foundation/Design.js';

export default function Example() {
  return (
    <ButtonRow>
      <Button variant="danger">3 Belege löschen</Button>
    </ButtonRow>
  );
}
```

**Don't:** OK and Abbrechen: the person must read the question again to know what OK does.

```tsx
import { Button, ButtonRow } from './foundation/Design.js';

export default function Example() {
  return (
    <ButtonRow>
      <Button>Abbrechen</Button>
      <Button variant="primary">OK</Button>
    </ButtonRow>
  );
}
```

## Rules

- MUST `confirm.undo-first` Run a reversible action at once and offer undo in its toast, naming the object; no question before it.
- MUST `confirm.irreversible-sheet` Ask once with `confirmSheet()` (or a `Sheet`) before an irreversible action: the title names the object, one sentence says what goes with it.
- MUST `confirm.danger-words` Label the confirming button `danger` with the verb and the object ("Projekt löschen"), never "OK" or "Ja".
- SHOULD `confirm.quiet-trigger` Open a destructive action from a `danger-quiet` button, never from the region's primary.
- NEVER `confirm.no-double` No second confirmation, typed name or "I understand" checkbox.

## Related

- [Toast](https://platform-upstream.github.io/app-foundation/components/toast.md)
- [Sheet](https://platform-upstream.github.io/app-foundation/components/sheet.md)
- [Button](https://platform-upstream.github.io/app-foundation/components/button.md)
- [Sheets](https://platform-upstream.github.io/app-foundation/patterns/sheets.md)
- [Settings page](https://platform-upstream.github.io/app-foundation/patterns/settings.md)
