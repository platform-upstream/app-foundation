# Skeleton

> Grey shapes at the final size while content loads, so nothing moves when the data arrives.

Source: https://platform-upstream.github.io/app-foundation/components/skeleton/

Status: Stable · since v1.23.0 · last changed v1.23.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { Skeleton, SkeletonGroup } from './foundation/Design.js';
```

A skeleton holds the place of content that has not arrived yet. `SkeletonGroup` draws rows of a
list (a lead chip and two lines) and announces the wait; `Skeleton` is one shape for other places
(a figure, a line of text, a chip, a block).

**Example: SkeletonGroup while a list loads.** Rows of a lead chip and two lines, announced by label. The real rows replace them at the same height.

```tsx
import { useState } from 'react';
import { Button, Group, IconChip, Row, SkeletonGroup } from './foundation/Design.js';

export default function Example() {
  const [loading, setLoading] = useState(true);
  return (
    <div className="ds-stack">
      <div className="ds-actions--row">
        <Button size="compact" onClick={() => setLoading((l) => !l)}>{loading ? 'Daten zeigen' : 'Laden zeigen'}</Button>
      </div>
      {loading ? <SkeletonGroup rows={3} label="Buchungen werden geladen" /> : (
        <Group>
          <Row lead={<IconChip icon="zap" color={4} />} title="Stromrechnung" subtitle="Energie" value="CHF 1’240.50" />
          <Row lead={<IconChip icon="house" color={2} />} title="Miete Projekt Nord" subtitle="Wohnen" value="CHF 2’100.00" />
          <Row lead={<IconChip icon="cart" color={6} />} title="Acme Markt" subtitle="Einkauf" value="CHF 84.60" />
        </Group>
      )}
    </div>
  );
}
```

## When to use

- The first load of a list: `SkeletonGroup` with about as many rows as fit the first screen.
- A figure, a title or a line whose value is still coming: `Skeleton` in its place, with a `width` near the real one.
- A stat band: `StatBand loading` (it keeps its height) rather than own skeletons.

## When not to use

- A reload while old content is on screen: keep the old content; show the wait on the trigger (`busy`) or a `KiPlace busy`.
- A button's own request: `Button busy`.
- An empty result: `EmptyState`.
- A wait under about 300 ms: show nothing; a flash of grey is worse than a short pause.

**Example: Skeleton variants.** text (a line, width as a share), hero (a large figure), chip (a lead), block (fills its box). They are hidden from assistive technology.

```tsx
import { Skeleton } from './foundation/Design.js';

export default function Example() {
  return (
    <div className="ds-pane" role="status" aria-label="Übersicht wird geladen">
      <div className="ds-stack">
        <Skeleton variant="hero" width="40%" />
        <Skeleton width="70%" />
        <Skeleton width="55%" />
        <Skeleton variant="chip" />
      </div>
    </div>
  );
}
```

## Rules

- MUST `skeleton.final-size` Skeletons take the size of what replaces them (row height, line width, figure height); nothing under them moves when the data comes.
- MUST `skeleton.label` `SkeletonGroup` gets a `label` that says what loads ("Buchungen werden geladen"); loose `Skeleton` shapes sit in a container with `role="status"` and a label.
- SHOULD `skeleton.keep-old` Where an old picture exists (cached data, the previous page of a list), keep it instead of a skeleton.
- SHOULD `skeleton.count` As many skeleton rows as fit the first screen, not more; the real list may be longer.
- NEVER `skeleton.spinner` No lone spinner or "Wird geladen …" text in place of a list or a page.
- NEVER `skeleton.forever` A skeleton never stays after a failure: it becomes an `EmptyState` with "Erneut versuchen", or a `Banner` over old data.

## Do and don't

**Do:** Rows at the final height; the list fills in without a jump.

```tsx
import { SkeletonGroup } from './foundation/Design.js';

export default function Example() {
  return <SkeletonGroup rows={2} label="Belege werden geladen" />;
}
```

**Don't:** A spinner with words says nothing about what comes and how large it is; the page jumps when it arrives.

```tsx
import { EmptyState } from './foundation/Design.js';

export default function Example() {
  return <EmptyState icon="loader" text="Wird geladen …" />;
}
```

## Accessibility

- `SkeletonGroup` is `role="status"` with `aria-label={label}`: a screen reader hears what loads, once.
- Each `Skeleton` is `aria-hidden`; give a group of loose shapes a container with `role="status"` and a label.
- The app gives: `label`, and swaps the skeleton for the content in one render when the data comes.

## Content

- `label`: what loads, as a short sentence in the passive: "Buchungen werden geladen", "Belege werden geladen".

## Props

### Skeleton

Grey shapes while nothing is there yet. Where an old picture exists, keep it instead.

German search terms: Laden, lädt, Platzhalter, Ladezustand, warten.

| Prop | Type | Default | Description |
|---|---|---|---|
| `variant` | `'text' \| 'hero' \| 'chip' \| 'block'` | `'text'` | The shape: text (a 14 line, default), hero (a 34 key figure), chip (an icon chip), block (a 16 line at full width). |
| `width` | `string` |  | The width as a CSS length ("62%", "8rem"); default 60 % for text, 50 % for hero. |

### SkeletonGroup

A group of skeleton rows (lead chip, two lines). `label` is announced ("Loading bookings").

German search terms: Laden, lädt, Liste, Platzhalter, warten.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` (required) | `string` |  | Announced while loading ("Buchungen werden geladen"). |
| `rows` | `number` | `3` | How many placeholder rows (default 3). |

## Related

- [Loading](https://platform-upstream.github.io/app-foundation/patterns/loading.md)
- [Empty state](https://platform-upstream.github.io/app-foundation/components/empty-state.md)
- [Stat band and figure](https://platform-upstream.github.io/app-foundation/components/stat-band.md)
- [List](https://platform-upstream.github.io/app-foundation/components/list.md)
