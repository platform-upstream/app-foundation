# Empty state

> Fills a list or page that has nothing to show, says why and offers the next step.

Source: https://platform-upstream.github.io/app-foundation/components/empty-state/

Status: Stable · since v1.23.0 · last changed v1.54.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { EmptyState } from './foundation/Design.js';
```

An `EmptyState` stands where a list or a page would be: an icon, an optional title, a sentence and
an optional action. It tells the person why nothing is there and how to get something there.

**Example: Nothing here yet, with the first step.** An icon, a title, a sentence and one action that fills the list.

```tsx
import { Button, EmptyState } from './foundation/Design.js';

export default function Example() {
  return (
    <EmptyState icon="inbox" title="Alles erledigt" text="Im Eingang liegt nichts mehr. Neue Dokumente erscheinen hier."
      action={<Button variant="tinted" icon="upload">Dokument hochladen</Button>} />
  );
}
```

## When to use

- A list that is empty for the first time: what will appear here, and the action that adds the first entry.
- A list that is empty because everything is done ("Alles erledigt").
- A search or a filter without results: what to change.
- A load that failed with nothing to show: what happened and "Erneut versuchen".

## When not to use

- While data loads: `Skeleton` or `SkeletonGroup` at the final size.
- A load that failed while older data is on screen: keep the data and show a `Banner`.
- One empty section on a busy page: a single muted `Row` or the `SectionHead count` 0 is enough.

**Example: No result for a search or filter.** Says what to change; no action when the search field itself is the way on.

```tsx
import { EmptyState } from './foundation/Design.js';

export default function Example() {
  return <EmptyState icon="search" title="Nichts gefunden" text="Andere Wörter oder weniger Filter versuchen." />;
}
```

**Example: Could not load.** The loaded data stays where there is any; the empty state only stands where nothing came.

```tsx
import { Button, EmptyState } from './foundation/Design.js';

export default function Example() {
  return (
    <EmptyState icon="alert" title="Konnte nicht laden" text="Der Server antwortet gerade nicht."
      action={<Button icon="refresh">Erneut versuchen</Button>} />
  );
}
```

## Rules

- MUST `empty-state.why` `text` says why the place is empty or what will appear here, in a full sentence.
- MUST `empty-state.not-loading` An empty state shows only when the data has come and is empty; while it loads the place shows a skeleton.
- SHOULD `empty-state.one-action` At most one action, a `Button` (`tinted` or `secondary`) that leads out of the empty state; no `primary` when the page head already has one.
- SHOULD `empty-state.icon` The `icon` fits the reason: `inbox` for done, `search` for no result, `alert` for an error; the default is `inbox`.
- SHOULD `empty-state.art` `art` (the app's own drawing, at most 200 wide) in place of the icon only where the empty state fills a page; not in a list among others.
- SHOULD `empty-state.title` A `title` of two or three words when the empty state fills a page; a small empty list can go without.
- NEVER `empty-state.blame` No "Keine Daten" alone, no error codes, no blame ("Du hast noch nichts …").

## Do and don't

**Do:** Why it is empty and the one step that fills it.

```tsx
import { Button, EmptyState } from './foundation/Design.js';

export default function Example() {
  return (
    <EmptyState icon="receipt" title="Noch keine Belege" text="Fotografiere einen Beleg oder lade ein PDF hoch."
      action={<Button variant="tinted" icon="scan">Beleg scannen</Button>} />
  );
}
```

**Don't:** "Keine Daten vorhanden" tells nothing and leaves the person without a way on.

```tsx
import { EmptyState } from './foundation/Design.js';

export default function Example() {
  return <EmptyState text="Keine Daten vorhanden." />;
}
```

## Accessibility

- Title and text are plain paragraphs; the icon is decoration.
- When a filter or search empties the list, the change is not announced by the component: the search field's result count or a `role="status"` line of the app says it.
- The app gives: `text`, and words on the action.

## Content

- Title: the state in two or three words: "Alles erledigt", "Nichts gefunden", "Noch keine Belege".
- Text: why, then what to do: "Fotografiere einen Beleg oder lade ein PDF hoch."
- Action: a verb with its object: "Beleg scannen", "Erneut versuchen".

## Anatomy and tokens

Marked on the example Nothing here yet, with the first step. Values light / dark.

| # | Part | Element | Tokens it reads |
|---|---|---|---|
| 1 | Container: Centred in the place of the content | `.ds-empty` | `padding`: `--ds-space-32`, `padding`: `--ds-space-24` |
| 2 | Title: What is (not) here | `.ds-empty__title` | `margin`: `--ds-space-12`, `margin`: `--ds-space-0`, `font-weight`: `--ds-weight-semibold` |
| 3 | Text: What appears here and how to get it | `.ds-empty__text` | `max-width`: `--ds-text-measure`, `margin`: `--ds-space-12`, `margin`: `--ds-space-0`, `margin`: `--ds-space-16`, `color`: `--ds-color-text-muted` |
| 4 | Action: One action that fills the page, tinted | `.ds-btn` | `gap`: `--ds-space-8`, `min-height`: `--ds-button-height`, `padding`: `--ds-space-6`, `padding`: `--ds-space-20`, `border-radius`: `--ds-button-radius`, `font-size`: `--ds-type-16`, `font-weight`: `--ds-weight-semibold`, `letter-spacing`: `--ds-text-tracking`, `transform`: `--ds-press-scale`, `transition`: `--ds-duration-button`, `transition`: `--ds-ease-press`, `transition`: `--ds-ease-standard` |

## Props

### EmptyState

Fills a list or page that has nothing to show: what is missing, how it comes and one next step.

German search terms: leer, Leerzustand, nichts, keine Einträge, keine Treffer, Platzhalter.

| Prop | Type | Default | Description |
|---|---|---|---|
| `text` (required) | `ReactNode` |  | What is missing and how it comes, a sentence. |
| `icon` | `IconLike` | `'inbox'` | The large muted icon on top (default inbox). |
| `art` | `ReactNode` |  | A picture instead of the icon (the app's own drawing, an `<svg>` or `<img>`), at most 200 wide. |
| `title` | `ReactNode` |  | A short bold line above the text ("Noch keine Belege"). |
| `action` | `ReactNode` |  | One button under the text (the way out: add, import). |

## Changes

- v1.54.0: `EmptyState art`: the app's own picture in place of the icon.
- v1.36.0: `EmptyState` and other texts on `--ds-text-measure`: the measure is 36ch (was 30ch), fewer lines with a single word.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Empty states](https://platform-upstream.github.io/app-foundation/patterns/empty-states.md)
- [Banner](https://platform-upstream.github.io/app-foundation/components/banner.md)
- [Skeleton](https://platform-upstream.github.io/app-foundation/components/skeleton.md)
- [List](https://platform-upstream.github.io/app-foundation/components/list.md)
