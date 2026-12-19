# Sheets

> Short tasks and choices open in a sheet over the page; on a phone it docks at the bottom with one main action, from the tablet on it is a centred dialog.

Source: https://platform-upstream.github.io/app-foundation/patterns/sheets/

A sheet holds a short task that belongs to the page under it: a new entry, a choice, a confirm,
details that need no page of their own. It is the `sheet` module's `<dialog>`: focus moves in,
the page behind is inert, Escape and a tap outside close it, and on touch it can be dragged down.

**Example: A sheet with one main action.** The × in the head cancels; the foot holds one full-width main action on a phone. Shown open in place here; the button opens it over the page.

```tsx
import { useState } from 'react';
import { Button, Field, Sheet } from './foundation/Design.js';
import { toast } from './foundation/toast.js';

export default function Example() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const save = () => {
    setOpen(false);
    toast('Projekt angelegt', { tone: 'success' });
  };
  return (
    <>
      <Button icon="plus" onClick={() => setOpen(true)}>Neues Projekt</Button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Neues Projekt"
        closeLabel="Schliessen"
        keepMounted
        foot={<Button variant="primary" block disabled={!name.trim()} onClick={save}>Anlegen</Button>}
      >
        <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Projekt Nord" />
      </Sheet>
    </>
  );
}
```

## Which overlay

| Need | Use |
|---|---|
| a short form, a confirm, details | `Sheet` |
| one or several of a list of options | `ListSheet` (opened from a `SelectField`) |
| actions on an entry | `ContextMenu` |
| an explanation of a term | `InfoTip` |
| a picture | `Lightbox` |
| a report after an action | `toast()` |
| more than a screen of work, its own address | a page |

**Example: A choice in a list sheet.** A SelectField shows the value; a tap opens a ListSheet, and a single choice closes it at once.

```tsx
import { useState } from 'react';
import { ListSheet, SelectField } from './foundation/Design.js';

const OPTIONS = [
  { value: 'wohnen', label: 'Wohnen' },
  { value: 'energie', label: 'Energie' },
  { value: 'mobilitaet', label: 'Mobilität' },
  { value: 'freizeit', label: 'Freizeit' },
];

export default function Example() {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('energie');
  return (
    <>
      <SelectField label="Kategorie" value={OPTIONS.find((o) => o.value === value)?.label} onOpen={() => setOpen(true)} />
      <ListSheet open={open} onClose={() => setOpen(false)} title="Kategorie" closeLabel="Schliessen" options={OPTIONS} value={value} onChange={(v) => setValue(v as string)} />
    </>
  );
}
```

## Shape and actions

- Phone: docked at the bottom edge and the sides, only the top corners round; the tab bar lies
  under the scrim. Its height follows the content; `tall` opens it at the large stop.
- From 744 the sheet is a centred dialog.
- Head: the title, optionally a `lead` (icon chip) and a one-line `subtitle`, and the × that
  cancels.
- Foot: the sheet's own surface. On a phone one main action, full width
  (`<Button variant="primary" block>`); no second "Abbrechen", the × is the way out. Several
  actions stand in a `ButtonRow` (by their words, at the end from 744).
- Body: sections keep the section gap; no box inside the sheet's box. Never scrolls sideways.

## Confirming

A destructive action gets at most a confirm: a sheet that names what goes ("Projekt Nord
löschen?"), a `danger` button with the verb and the ×. No typed reason, no typing the name. Where
undo is possible, skip the confirm and offer undo in the toast.

## Behaviour

- Opaque, nothing blurs behind it (glass only with `--brand-sheet: glass`).
- A second tap on the trigger, Escape and a tap outside close it, without reopening.
- Focus returns to the trigger on close.
- A sheet over a long list keeps the page stable: memoise the list or keep the sheet's open state
  in a component of its own, so opening it does not re-render every row.

## Rules

- MUST `sheets.module` Build overlays with `Sheet`, `ListSheet`, `ContextMenu`, `InfoTip` or `Lightbox`, never an own dialog.
- MUST `sheets.one-action` Give a phone sheet one full-width main action in its `foot`; the × cancels, no second Cancel button.
- MUST `sheets.close` Close on the ×, Escape, a tap outside and a second tap on the trigger.
- SHOULD `sheets.confirm-light` Confirm a destructive action with one sheet and a `danger` button, or skip the confirm and offer undo.
- NEVER `sheets.no-typed-reason` No typed reason or typed name to confirm a deletion.
- NEVER `sheets.no-nesting` No sheet opened from a sheet for a long task; move the task to a page.

## Related

- [Sheet](https://platform-upstream.github.io/app-foundation/components/sheet.md)
- [Context menu](https://platform-upstream.github.io/app-foundation/components/context-menu.md)
- [Select](https://platform-upstream.github.io/app-foundation/components/select.md)
- [Forms](https://platform-upstream.github.io/app-foundation/patterns/forms.md)
- [Layout](https://platform-upstream.github.io/app-foundation/foundations/layout.md)
