# Toast

> A short report at the bottom of the screen after an action, with an optional undo.

Source: https://platform-upstream.github.io/app-foundation/components/toast/

Status: Stable · since v1.23.0 · last changed v1.54.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { Toasts } from './foundation/Design.js';
```

A toast reports what just happened ("Gespeichert", "Gelöscht") and goes by itself. The app calls
`toast()` from `./foundation/toast.js` wherever the action ends, also outside React; `Toasts`
renders the toast module's region in the module's look, mounted once.

**Example: Toasts on screen.** A plain report, one with a second line and an action, an error (role alert, stays longer). Drawn in place here, so the code below is only that picture; in an app they float at the bottom above the nav and come from toast() calls, as in the next example.

```tsx
// A picture of what <Toasts> renders, for this page only: an app never writes this markup, it
// calls toast('Gespeichert') and toast('Entwurf gelöscht', { undo }) and mounts <Toasts> once.
export default function Example() {
  return (
    <div className="ds-stack" inert>
      <div className="ds-toast" data-tone="info"><span>Gespeichert</span></div>
      <div className="ds-toast" data-tone="success"><span>Rechnung gesendet</span><small>An Anna Muster</small></div>
      <div className="ds-toast" data-tone="info"><span>Entwurf gelöscht</span><button type="button">Rückgängig</button></div>
      <div className="ds-toast" data-tone="error" data-role="alert"><span>Konnte nicht laden</span><small>Der Server antwortet nicht.</small></div>
    </div>
  );
}
```

**Example: toast() after an action.** One call from anywhere: a plain report, one with a second line, an error (role alert, stays longer). The app mounts <Toasts> once.

```tsx
import { toast } from './foundation/toast.js';
import { Button } from './foundation/Design.js';

export default function Example() {
  return (
    <div className="ds-actions--row">
      <Button onClick={() => toast('Gespeichert')}>Speichern</Button>
      <Button onClick={() => toast('Rechnung gesendet', { tone: 'success', detail: 'An Anna Muster' })}>Senden</Button>
      <Button onClick={() => toast('Konnte nicht laden', { tone: 'error', detail: 'Der Server antwortet nicht.' })}>Fehler zeigen</Button>
    </div>
  );
}
```

## Setup and the call

```tsx
import { configureToasts, toast } from './foundation/toast.js';
import { Toasts } from './foundation/Design.js';

configureToasts({ undoLabel: 'Rückgängig' });   // once at startup: the undo label, also max, ms, actionMs, errorMs

// once, beside the AppShell
<Toasts label="Mitteilungen" />

// anywhere an action ends
toast('Gespeichert');
toast('Rechnung gesendet', { tone: 'success', detail: 'An Anna Muster' });
const dismiss = toast('Entwurf gelöscht', { undo: () => restore(draft) });   // a button labelled undoLabel
toast('Konnte nicht laden', { tone: 'error' });
dismiss();   // takes it away early
```

- `toast(text, options)` returns the function that dismisses it. Options: `undo` (shorthand for an action labelled `undoLabel`), `action: { label, run }`, `tone` (`info`, `success`, `warning`, `error`), `detail` (a second line), `ms` (`Infinity` until dismissed).
- Timing: 4 s plain, 7 s with an action or undo and for errors. At most three at once; a fourth drops the oldest.
- An action or undo dismisses the toast before it runs. Timers pause while the mouse is over the toasts, the focus is inside or the page is hidden.
- The region sits above the tab bar and the footer (`--shell-nav-height`, `--shell-footer-height`), moves to the top while the keyboard is open, and into the topmost open sheet while one is open, so its button stays pressable.

## When to use

- The result of an action the person just took: saved, sent, moved, deleted.
- A delete or another reversible change done at once: `toast()` with `undo`.
- A failure of a background request after the person moved on: `tone: 'error'`.

## When not to use

- A state that lasts (offline, a sync error, a missing setting): `Banner` in the page.
- A question before a step that cannot be undone: `confirmSheet()`, or a `Sheet` when it needs more than a sentence.
- Errors of a form field: the field's `error` text.
- Progress: `busy` on the button, `KiPlace busy` or `Skeleton`; a toast only when it is done.

**Example: Delete at once, undo in the toast.** The row goes at once; the toast's action puts it back. An action keeps the toast 7 s and dismisses it before it runs.

```tsx
import { useState } from 'react';
import { toast } from './foundation/toast.js';
import { Group, Row, IconButton } from './foundation/Design.js';

const START = ['Stromrechnung März', 'Mietvertrag Projekt Nord', 'Offerte Acme'];

export default function Example() {
  const [items, setItems] = useState(START);
  const remove = (title: string) => {
    const before = items;
    setItems(items.filter((t) => t !== title));
    toast(`«${title}» gelöscht`, { action: { label: 'Rückgängig', run: () => setItems(before) } });
  };
  return (
    <Group>
      {items.map((t) => (
        <Row key={t} title={t} endAction={<IconButton icon="trash" label={`${t} löschen`} onClick={() => remove(t)} />} />
      ))}
      {items.length === 0 && <Row title="Alles gelöscht" subtitle="Rückgängig im Toast" />}
    </Group>
  );
}
```

## Rules

- NEVER `feedback.no-alert` No `alert()`, `confirm()` or `prompt()`: they block the page and cannot be styled. Report with `toast()`, ask back with `confirmSheet()` (lint `design/no-alert`).
- MUST `toast.module-only` Toasts come from `toast()` and render in the one `<Toasts>` region; never an own toast component or a fixed layer.
- MUST `toast.once` `<Toasts>` is mounted once per app, with `label` in the app's language ("Mitteilungen").
- SHOULD `toast.undo` A reversible delete runs at once and offers `undo` in its toast, instead of a confirmation before it.
- SHOULD `toast.undo-label` Set the undo label once with `configureToasts({ undoLabel: 'Rückgängig' })`, not per call.
- SHOULD `toast.error-tone` A failure carries `tone: 'error'` (announced at once, stays 7 s); everything else stays polite.
- NEVER `toast.essential` Nothing the person must read or do lives only in a toast: it goes after seconds. A lasting state is a `Banner`.

## Do and don't

**Do:** Delete at once and offer "Rückgängig" in the toast.

```tsx
import { toast } from './foundation/toast.js';
import { Button } from './foundation/Design.js';

export default function Example() {
  return (
    <div className="ds-stack">
      <div className="ds-actions--row">
        <Button variant="danger-quiet" icon="trash" onClick={() => toast('Entwurf gelöscht', { action: { label: 'Rückgängig', run: () => toast('Entwurf wiederhergestellt') } })}>Entwurf löschen</Button>
      </div>
      {/* What the press puts on screen (drawn here; the app only calls toast()) */}
      <div className="ds-toast" data-tone="info" inert><span>Entwurf gelöscht</span><button type="button">Rückgängig</button></div>
    </div>
  );
}
```

**Don't:** A question before every reversible delete slows each one down, and the person learns to confirm without reading.

```tsx
import { useState } from 'react';
import { Button, Sheet } from './foundation/Design.js';

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <div className="ds-actions--row">
      <Button variant="danger-quiet" icon="trash" onClick={() => setOpen(true)}>Entwurf löschen</Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Wirklich löschen?" closeLabel="Schliessen" keepMounted
        foot={<Button variant="danger" block onClick={() => setOpen(false)}>Löschen</Button>}>
        <p>Der Entwurf wird gelöscht.</p>
      </Sheet>
    </div>
  );
}
```

## Accessibility

- A new toast's words go into one of two live regions that stay mounted: `role="status"` (polite) for every tone but `error`, `role="alert"` (announced at once) for `tone: 'error'`. The visible toasts carry no live role of their own (`data-role` names which), so nothing is read twice.
- The region is a labelled landmark (`label`) in the top layer; with a sheet open it moves into the sheet, so its button is not inert.
- Pressing a toast's button while a field outside holds the focus keeps the focus in the field.
- Timers pause on hover and focus, so a keyboard or screen-reader user can reach the undo button.
- Leaving toasts fade out (`data-leaving`); with reduced motion they go at once.

## Keyboard

| Key | Action |
|---|---|
| Tab | Reaches the toast's button (the timer pauses while the focus is inside) |
| Enter, Space | Presses the button (undo or the action) |

## Content

- Past participle or a short sentence, no full stop: "Gespeichert", "Rechnung gesendet", "«Offerte Acme» gelöscht".
- Name the object when it is not obvious from the screen.
- `detail` adds one fact ("An Anna Muster"), never an instruction.
- Errors say what failed, not a code: "Konnte nicht laden".
- The action's label is a verb: "Rückgängig", "Ansehen"; one action per toast.

## Props

### Toasts

The toast module's region in this look, and the host of `confirmSheet`. Mount it once.

German search terms: Meldung, Benachrichtigung, Rückmeldung, gespeichert, rückgängig, Fehler, Toast, Mitteilung, anzeigen.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` (required) | `string` |  | The region's name for screen readers, the app's word ("Mitteilungen"). |
| `icons` | `boolean` |  | A mark before the text: a check, for an error or a warning an alert. |

## Changes

- v1.32.0: Toasts (`toast` module, `ToastRegion`, the design module's `Toasts`): a toast's element no longer carries `role="status"`/`"alert"` and `aria-atomic`; it has `data-role` instead.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Banner](https://platform-upstream.github.io/app-foundation/components/banner.md)
- [Sheet](https://platform-upstream.github.io/app-foundation/components/sheet.md)
- [Context menu](https://platform-upstream.github.io/app-foundation/components/context-menu.md)
- [Loading](https://platform-upstream.github.io/app-foundation/patterns/loading.md)
