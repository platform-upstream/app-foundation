# Command palette

> One field that finds pages, runs actions and searches the app's content.

Source: https://platform-upstream.github.io/app-foundation/components/command-sheet/

Status: Stable · since v1.48.0 · last changed v1.48.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { CommandSheet } from './foundation/DesignCommand.js';
```

`CommandSheet` (`./foundation/DesignCommand.js`) is the search behind the button at the top right and
⌘K. The app gives it `groups` (pages, actions, loaded content) and, for content on the server,
`search`. Ranking, recent picks and the shortcut guard come from the module `palette`, which `design`
installs with it. `useCommandSheet` keeps the open state and binds the keys.

**Example: Pages, actions and content.** The app's pages and actions are there at once; documents come from the server while the last result stays.

```tsx
import { Button } from './foundation/Design.js';
import { CommandSheet, useCommandSheet, type CommandGroup } from './foundation/DesignCommand.js';

const GROUPS: CommandGroup[] = [
  { title: 'Aktionen', items: [{ id: 'action:new', label: 'Beleg erfassen', icon: 'plus', color: 'accent', onSelect: () => undefined }] },
  { title: 'Seiten', items: [
    { id: 'page:documents', label: 'Dokumente', icon: 'archive', href: '#documents', aliases: ['Ablage'] },
    { id: 'page:contracts', label: 'Verträge', icon: 'fileCheck', href: '#contracts', aliases: ['Abos'], keys: 'g v' },
  ] },
];
const search = async (query: string): Promise<CommandGroup[]> => {
  await new Promise((resolve) => setTimeout(resolve, 500));
  return [{ title: 'Dokumente', items: [{ id: `doc:${query}`, label: `Rechnung ${query}`, detail: 'Example Energie AG', icon: 'receipt', onSelect: () => undefined }] }];
};

export default function Example() {
  const palette = useCommandSheet({ shortcut: false });
  return (
    <>
      <Button icon="search" onClick={() => palette.show()}>Suchen</Button>
      <CommandSheet {...palette.sheet} groups={GROUPS} search={search} />
    </>
  );
}
```

## When to use

- An app with more pages than its tab bar shows, or with content people look up by name.

## When not to use

- Filtering the list of the page itself: `Search`.
- Picking a value for a form field: `ComboField`.

## Rules

- MUST `command.button` The palette also opens from a visible search button; ⌘K alone does not exist on a phone.
- MUST `command.stable-ids` Every item has a stable `id` ("page:/train"), unique in the palette; the recent picks are kept by it.
- SHOULD `command.aliases` Give pages the other words people type for them as `aliases`.
- SHOULD `command.limit` Mark one-per-thing rows `typedOnly` and give long groups a `limit`, so the empty palette stays short.

## Accessibility

- A `combobox` with `aria-activedescendant` over a grouped `listbox`; the focus stays in the field, the number of matches is announced.
- Keys during IME input are left to the IME. ⌘K never opens the palette over another sheet.

## Keyboard

| Key | Action |
|---|---|
| ⌘K, Ctrl+K | Open and close |
| ↓ ↑ | Move, from the end back to the start |
| Home, End | First and last row while the field is empty |
| Enter | Open or run; with ⌘ or Ctrl a link opens in a new tab |
| Escape | Close |

## Content

- A label says where it leads or what happens ("Verträge", "Beleg erfassen"); the second line says where it belongs.

## Props

### CommandSheet

The command palette: one field for every page, action and content of the app. A tall sheet with the field on top on a phone, a dialog of one fixed height from 744, so nothing jumps while the matches change. The field is a combobox over a grouped list box: ↓ ↑ move (and wrap), Enter picks, Escape closes, and a screen reader hears the active row. Open it with `useCommandSheet`.

German search terms: Befehlspalette, Suche, Schnellsuche, springen, Cmd K, Strg K, Palette, Aktionen, zuletzt benutzt.

| Prop | Type | Default | Description |
|---|---|---|---|
| `open` (required) | `boolean` |  | Shown or not; the app owns the state (or `useCommandSheet`). |
| `onClose` (required) | `() => void` |  | Called on a pick, ×, Escape, a tap on the scrim or a drag down; set `open` to false there. |
| `groups` (required) | `readonly CommandGroup[]` |  | What the app knows at once: pages, actions, loaded content. Groups without a match are left out. |
| `search` | `(query: string, signal: AbortSignal) => Promise<readonly CommandGroup[]>` |  | Asks the server for the words. Called once the typing rests; the last result stays until the next is there, an answer that comes too late is dropped (and its `signal` aborted). Its groups come after `groups`, in the server's order. |
| `searchMin` | `number` |  | From how many letters `search` is asked (default 2). |
| `busy` | `boolean` |  | The app is still loading what belongs in `groups` (its own query): the field shows it, and "Nichts gefunden" waits. Not needed with `search`. |
| `onQueryChange` | `(query: string) => void` |  | Called with every change of the words, for groups the app builds from them. |
| `defaultQuery` | `string` |  | The words the palette opens with. |
| `order` | `'given' \| 'best'` |  | `best`: the group with the best match first (default: the given order). Results of `search` always come last, so they never push away the row about to be picked. |
| `recentKey` | `string` |  | Keeps the last picks in this browser under this localStorage key and lists them first while nothing is typed. Without it nothing is kept. |
| `recentMax` | `number` |  | How many picks are kept (default 5). |
| `resolveRecent` | `(id: string) => CommandItem \| undefined` |  | A kept id that is in no group (a result of `search`): its row, or undefined to leave it out. |
| `onNavigate` | `(href: string, item: CommandItem) => void` |  | The router's way to an address inside the app; without it links load like any link. |
| `text` | `Partial<CommandText>` |  | Words in another language or of the app's own; the rest stays German. |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

## Related

- [Search](https://platform-upstream.github.io/app-foundation/components/search.md)
- [Sheet](https://platform-upstream.github.io/app-foundation/components/sheet.md)
- [Combo field](https://platform-upstream.github.io/app-foundation/components/combo-field.md)
- [App shell](https://platform-upstream.github.io/app-foundation/components/shell.md)
