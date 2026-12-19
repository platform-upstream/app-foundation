# ContextMenu

> A menu of actions for one entry at a ⋯ button, optionally also on long press and right click of the entry.

Source: https://platform-upstream.github.io/app-foundation/components/context-menu/

Status: Stable · since v1.23.0 · last changed v1.24.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { ContextMenu } from './foundation/Design.js';
```

A `ContextMenu` is a round ⋯ button with a popover menu: entries 44 high, groups parted by a line,
a destructive entry in red. It places itself at the button, keeps inside the window and closes on
a pick, Escape, a tap outside or a second tap on the button.

**Example: Menu at a ⋯ button.** Groups are parted by a line; the destructive entry stands last, in red. A pick closes the menu and runs onSelect.

```tsx
import { useState } from 'react';
import { ContextMenu, SectionHead } from './foundation/Design.js';

export default function Example() {
  const [last, setLast] = useState('–');
  return (
    <div className="ds-stack">
      <SectionHead title="Projekt Nord" count={14} action={
        <ContextMenu label="Aktionen für Projekt Nord" groups={[
          [
            { label: 'Teilen', icon: 'share', onSelect: () => setLast('Teilen') },
            { label: 'Umbenennen', icon: 'pencil', onSelect: () => setLast('Umbenennen') },
            { label: 'Archivieren', icon: 'archive', onSelect: () => setLast('Archivieren') },
          ],
          [{ label: 'Löschen', icon: 'trash', tone: 'negative', onSelect: () => setLast('Löschen') }],
        ]} />
      } />
      <p>Zuletzt gewählt: {last}</p>
    </div>
  );
}
```

## When to use

- Further actions for one entry, a section or a page that do not deserve a button of their own: share, rename, archive, delete.
- A small choice that changes the view (sort order, show as): `sections` with `checked` entries.
- The same actions on long press or right click of a card or row: `target`.

## When not to use

- One or two actions that are always needed: `Button` or `IconButton` in the head, or `Row endAction`.
- A choice that is a value of a form (a category): `ListSheet` from a `SelectField`.
- Actions with a form or an explanation: a `Sheet`.
- Swipe actions in a list: `Row swipe`; the menu is the visible fallback for the same actions.

**Example: Sections with titles and a checked choice.** sections replaces groups; an entry with checked becomes a menuitemradio with a check before the chosen one.

```tsx
import { useState } from 'react';
import { ContextMenu } from './foundation/Design.js';

const ORDERS = [
  { id: 'neu', label: 'Neueste zuerst' },
  { id: 'alt', label: 'Älteste zuerst' },
  { id: 'betrag', label: 'Betrag' },
];

export default function Example() {
  const [order, setOrder] = useState('neu');
  return (
    <div className="ds-actions--row">
      <ContextMenu label="Sortieren und Ansicht" sections={[
        { title: 'Sortieren nach', items: ORDERS.map((o) => ({ label: o.label, checked: order === o.id, onSelect: () => setOrder(o.id) })) },
        { items: [{ label: 'Als Tabelle zeigen', icon: 'grid', onSelect: () => undefined }] },
      ]} />
    </div>
  );
}
```

**Example: Also on long press and right click.** target wires the same menu to an element: long press on touch, right click, Shift+F10 and the menu key. The ⋯ button stays as the visible way in.

```tsx
import { useRef, useState } from 'react';
import { ContextMenu } from './foundation/Design.js';

export default function Example() {
  const card = useRef<HTMLDivElement>(null);
  const [state, setState] = useState('Offen');
  return (
    <div ref={card} className="ds-pane" tabIndex={0} aria-label="Stromrechnung März">
      <div className="ds-actions--row">
        <span>Stromrechnung März · CHF 1’240.50 · {state}</span>
        <ContextMenu label="Aktionen für Stromrechnung März" target={card} groups={[
          [
            { label: 'Als bezahlt markieren', icon: 'check', onSelect: () => setState('Bezahlt') },
            { label: 'Erinnern', icon: 'bell', onSelect: () => setState('Erinnerung gesetzt') },
          ],
          [{ label: 'Löschen', icon: 'trash', tone: 'negative', onSelect: () => setState('Gelöscht') }],
        ]} />
      </div>
    </div>
  );
}
```

## Rules

- MUST `context-menu.label` `label` names the menu and its object ("Aktionen für Projekt Nord"); it is the button's and the menu's accessible name.
- MUST `context-menu.delete-last` A destructive entry carries `tone: 'negative'` and stands last, in a group of its own.
- MUST `context-menu.visible-way` Long press and right click (`target`) only add to the ⋯ button; the button stays visible.
- SHOULD `context-menu.short` At most about seven entries in two or three groups; more goes on a page or into a `Sheet`.
- SHOULD `context-menu.checked` A choice in the menu uses `checked` on every entry of its section (true for the chosen one, false for the others), not a check icon.
- NEVER `context-menu.confirm-in-menu` No question inside the menu; a pick runs at once, and a destructive one is taken back with an undo `toast()` or confirmed in a `Sheet`.
- NEVER `context-menu.nested` No submenus; a second level is a `Sheet` or a page.

## Do and don't

**Do:** Ordinary actions first; "Löschen" last, red, in its own group.

```tsx
import { ContextMenu } from './foundation/Design.js';

export default function Example() {
  return (
    <div className="ds-actions--row">
      <ContextMenu label="Aktionen für Vertrag Acme" groups={[
        [
          { label: 'Teilen', icon: 'share', onSelect: () => undefined },
          { label: 'Umbenennen', icon: 'pencil', onSelect: () => undefined },
        ],
        [{ label: 'Löschen', icon: 'trash', tone: 'negative', onSelect: () => undefined }],
      ]} />
    </div>
  );
}
```

**Don't:** "Löschen" first and plain, where a quick tap on the first entry hits it.

```tsx
import { ContextMenu } from './foundation/Design.js';

export default function Example() {
  return (
    <div className="ds-actions--row">
      <ContextMenu label="Aktionen für Vertrag Acme" groups={[
        [
          { label: 'Löschen', icon: 'trash', onSelect: () => undefined },
          { label: 'Teilen', icon: 'share', onSelect: () => undefined },
          { label: 'Umbenennen', icon: 'pencil', onSelect: () => undefined },
        ],
      ]} />
    </div>
  );
}
```

## Accessibility

- The button has `aria-haspopup="menu"`, `aria-expanded` and `aria-controls`; its name is `label`.
- The menu is a `menu` popover named by `label`; groups are `group` (named by their title), entries `menuitem`, choices `menuitemradio` with `aria-checked`.
- On open the first enabled entry takes the focus; on close the focus returns to the button.
- `disabled` entries are `aria-disabled` and skipped by the arrow keys.
- The app gives: `label`, words for every entry (an icon alone is decoration), and `tone: 'negative'` for destructive entries.

## Keyboard

| Key | Action |
|---|---|
| Enter, Space | On the button: opens or closes the menu; on an entry: runs it |
| Arrow down, Arrow up | Next or previous entry (wraps around) |
| Home, End | First or last entry |
| Escape | Closes the menu, the focus returns to the button |
| Tab | Closes the menu |
| Shift+F10, menu key | On a `target` element: opens the menu |

## Content

- Entries are verbs or short verb phrases in sentence case: "Teilen", "Als bezahlt markieren".
- Section titles say what the choice is about: "Sortieren nach".
- `label` starts with the kind of menu and names the object: "Aktionen für Stromrechnung März".

## Props

### ContextMenu

A menu at a ⋯ button (and optionally on long press of a row): entries 44 high, groups with a line, a destructive entry in red; arrows, Home, End, Escape; focus returns to the button.

German search terms: Menü, Kontextmenü, Optionen, mehr, Punkte, langes Drücken.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` (required) | `string` |  | The menu button's accessible name ("More actions for …"). |
| `groups` | `MenuItem[][]` | `[]` | Groups of entries, separated by a line (or `sections` with titles). |
| `sections` | `MenuSection[]` |  | Groups with a title each; replaces `groups`. |
| `target` | `RefObject<HTMLElement \| null>` |  | Also open on long press, right click and Shift+F10 / the menu key on this element. |
| `trigger` | `ReactNode` |  | The button's content (default: the ellipsis icon). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

## Changes

- v1.24.0: `ContextMenu groups` is optional (`sections` with titles replaces it).
- v1.24.0: `ContextMenu sections` (F34, titled groups) and `MenuItem checked` (a choice inside the menu, `menuitemradio` with a check).
- v1.24.0: cook: `useAccount()` sign-out entry → `onLogout` on `ProfileMenu`/`ProfileSettings`; own portion stepper → `Stepper`; `.cook-add*` → `AddField`; list menu with titles → `ContextMenu sections`.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Sheet](https://platform-upstream.github.io/app-foundation/components/sheet.md)
- [Icon button](https://platform-upstream.github.io/app-foundation/components/icon-button.md)
- [Section head](https://platform-upstream.github.io/app-foundation/components/section-head.md)
- [List](https://platform-upstream.github.io/app-foundation/components/list.md)
