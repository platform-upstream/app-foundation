# Pull to refresh

> The ring that closes while a person pulls the page down and turns while the data loads again.

Source: https://platform-upstream.github.io/app-foundation/components/pull-to-refresh/

Status: Stable · since v1.54.0 · last changed v1.54.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { PullIndicator } from './foundation/Design.js';
```

An app on the Home Screen has no pull to refresh of its own. The registry module `pull-refresh`
gives the gesture (`usePullToRefresh`), `PullIndicator` shows it: first thing in the shell's main,
as high as the finger has pulled, without room at rest.

**Example: The three states.** Half pulled, far enough to let go, and while the refresh runs.

```tsx
import { PullIndicator } from './foundation/Design.js';

const LABELS = { pull: 'Ziehen zum Aktualisieren', ready: 'Loslassen zum Aktualisieren', busy: 'Aktualisiere' };

export default function Example() {
  return (
    <>
      <PullIndicator pull={40} ready={false} busy={false} labels={LABELS} />
      <PullIndicator pull={72} ready busy={false} labels={LABELS} />
      <PullIndicator pull={72} ready={false} busy labels={LABELS} />
    </>
  );
}
```

## When to use

- Pages with data that others change (a shared list, an inbox) in an app people put on the Home Screen.
- With the module `busy`: `<BusyBar className="ds-busybar">` shows a thin line at the top when a refresh in the background takes long.

## When not to use

- The first load with nothing on screen: `Skeleton`.
- As the only way to new data: refresh when the app comes to the front, too.

## Rules

- MUST `pull-to-refresh.keep` While it refreshes the old data stays on screen and usable.
- MUST `pull-to-refresh.labels` `labels` names all three states in the app's language; the ring alone says nothing to a screen reader.
- SHOULD `pull-to-refresh.quiet` No toast after a refresh that worked; say something only when it failed.

## Accessibility

- The indicator is a `role="status"` with the words of its state; the ring is decoration.
- With reduced motion the ring stands still while the refresh runs.
- The gesture needs a finger: keyboard and screen reader users get fresh data by themselves (on focus, on an interval).

## Content

- "Ziehen zum Aktualisieren", "Loslassen zum Aktualisieren", "Aktualisiere".

## Props

### PullIndicator

The sign of pull to refresh, first thing in the shell's main: a ring that closes with the finger and turns while the refresh runs. Takes no room at rest.

German search terms: Aktualisieren, herunterziehen, neu laden, Ziehen.

| Prop | Type | Default | Description |
|---|---|---|---|
| `pull` (required) | `number` |  | How far it is pulled in px (from `usePullToRefresh`). |
| `ready` (required) | `boolean` |  | Letting go refreshes (from `usePullToRefresh`). |
| `busy` (required) | `boolean` |  | The refresh runs (from `usePullToRefresh`). |
| `labels` (required) | `{ pull: string; ready: string; busy: string }` |  | The app's words for the three states ("Ziehen zum Aktualisieren", "Loslassen zum Aktualisieren", "Aktualisiere"). |
| `trigger` | `number` | `72` | The pull at which `ready` comes, when the app sets its own `trigger` (default 72). |

## Changes

- v1.54.0: `PullIndicator` shows what `usePullToRefresh` returns, and the class `ds-busybar` places `BusyBar` at the top of the screen.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Skeleton](https://platform-upstream.github.io/app-foundation/components/skeleton.md)
- [Toast](https://platform-upstream.github.io/app-foundation/components/toast.md)
- [Empty state](https://platform-upstream.github.io/app-foundation/components/empty-state.md)
- [App shell](https://platform-upstream.github.io/app-foundation/components/shell.md)
