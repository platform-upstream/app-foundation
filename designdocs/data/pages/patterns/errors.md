# Errors

> When something fails outside a form, say what in a sentence and offer the way out in place; a lasting state is a Banner, a failed action a toast, a missing place an EmptyState, and what loaded stays.

Source: https://platform-upstream.github.io/app-foundation/patterns/errors/

A failure is a state of a place, not of the whole app. What loaded stays on screen; where
something is missing, one sentence says what and offers the way out.

**Example: A box that could not load.** The section head stays; in the box's place a sentence says what failed and Erneut versuchen tries again with a busy button.

```tsx
import { useState } from 'react';
import { Amount, Button, EmptyState, Group, Row, SectionHead } from './foundation/Design.js';

export default function Example() {
  const [state, setState] = useState<'failed' | 'busy' | 'ok'>('failed');
  const retry = () => {
    setState('busy');
    setTimeout(() => setState('ok'), 900);
  };
  return (
    <div>
      <SectionHead title="Offene Rechnungen" />
      {state === 'ok' ? (
        <Group>
          <Row title="Stromrechnung" subtitle="Fällig am 31. Dez." value={<Amount value={1240.5} unit="CHF" />} />
          <Row title="Nebenkosten" subtitle="Fällig am 15. Jan." value={<Amount value={480} unit="CHF" />} />
        </Group>
      ) : (
        <EmptyState icon="alert" title="Konnte nicht laden" text="Die Rechnungen sind gerade nicht erreichbar. Deine Daten sind nicht verloren."
          action={<Button icon="refresh" busy={state === 'busy'} onClick={retry}>Erneut versuchen</Button>} />
      )}
    </div>
  );
}
```

## Which kind

| Situation | Use | Action |
|---|---|---|
| a box or page could not load, nothing to show | `EmptyState` in its place, `icon="alert"` | Erneut versuchen |
| offline, stale data, a broken connection | `Banner` above what it concerns, as long as it lasts | the fix, if there is one |
| part of a load failed | what loaded, a `Banner` that counts the rest, a `Status` on the failed rows | Erneut versuchen |
| an action the person took failed | `toast()` with `tone: 'error'` | Erneut versuchen in the toast |
| no permission | `EmptyState` in the page: why, in one sentence | who can grant it, if known |
| not found (a deleted entry, an old link) | the page head and an `EmptyState` | the way to the list |
| a field's input is wrong | the field's `error` (Patterns, Validation) | – |

A toast goes after seconds: never use it for a state that lasts. A Banner stays: never use it for
the result of one action.

## Offline and stale

**Example: Offline, the old content stays.** A Banner above the list says the state and what still works; the rows from the last load stay readable.

```tsx
import { Amount, Banner, Group, Row, SectionHead } from './foundation/Design.js';

export default function Example() {
  return (
    <div className="ds-stack">
      <Banner tone="warning" icon="alert">Offline. Stand von heute, 08:12. Änderungen werden gesendet, sobald die Verbindung zurück ist.</Banner>
      <div>
        <SectionHead title="Konten" count={2} />
        <Group>
          <Row title="Privatkonto" subtitle="Beispielbank" value={<Amount value={8240.1} unit="CHF" />} />
          <Row title="Sparkonto" subtitle="Beispielbank" value={<Amount value={21500} unit="CHF" />} />
        </Group>
      </div>
    </div>
  );
}
```

Offline is a state: a `Banner` (`warning`) with the time of the data shown and what happens to
changes. The list stays readable; actions that need the server show their own error when pressed.
The banner goes when the connection is back, without a toast.

## Part of it failed

**Example: Part of it failed.** What loaded is shown; the Banner counts what failed and offers one action, the failed rows carry their own state.

```tsx
import { useState } from 'react';
import { Amount, Banner, Group, Row, SectionHead, Status, TextAction } from './foundation/Design.js';

export default function Example() {
  const [fixed, setFixed] = useState(false);
  return (
    <div className="ds-stack">
      {fixed
        ? <Banner tone="positive" icon="checkCircle">Alle 3 Konten sind aktuell.</Banner>
        : <Banner tone="warning" icon="alert" action={<TextAction onClick={() => setFixed(true)}>Erneut versuchen</TextAction>}>1 von 3 Konten konnte nicht aktualisiert werden.</Banner>}
      <div>
        <SectionHead title="Konten" count={3} />
        <Group>
          <Row title="Privatkonto" subtitle="Beispielbank" value={<Amount value={8240.1} unit="CHF" />} />
          <Row title="Sparkonto" subtitle="Beispielbank" value={<Amount value={21500} unit="CHF" />} />
          <Row title="Kreditkarte" subtitle={fixed ? 'Beispielbank' : <Status tone="warning">Stand 2. Dez.</Status>} value={<Amount value={-640.35} unit="CHF" />} />
        </Group>
      </div>
    </div>
  );
}
```

Show everything that came. The banner counts what failed ("1 von 3 Konten"), the row of each
failed entry says it in its second line; one action retries them all.

## Writing it

- First what failed, then what still holds or what to do: "Konnte nicht laden. Deine Daten sind
  nicht verloren."
- In the app's language, without codes, stack traces or English server text. Log the detail; do
  not show it.
- The action is a verb: "Erneut versuchen", "Verbinden", "Zur Liste". Retry shows `busy` and
  keeps the place.

**Do:** What failed, in the place where it is missing, and the way to try again.

```tsx
import { Button, EmptyState } from './foundation/Design.js';

export default function Example() {
  return (
    <EmptyState icon="alert" title="Konnte nicht laden" text="Die Belege sind gerade nicht erreichbar."
      action={<Button icon="refresh">Erneut versuchen</Button>} />
  );
}
```

**Don't:** The server's text in a red banner: nobody can act on it.

```tsx
import { Banner } from './foundation/Design.js';

export default function Example() {
  return <Banner tone="negative" icon="alert">Error 503: upstream connect error or disconnect/reset before headers.</Banner>;
}
```

## Rules

- MUST `errors.in-place` Show a load failure in the place of what is missing (an `EmptyState` with `icon="alert"`), with Erneut versuchen; keep what did load.
- MUST `errors.kind` Use a `Banner` for a state that lasts (offline, stale, broken connection), `toast()` with `tone: 'error'` for a failed action, an `EmptyState` for a place with nothing to show.
- MUST `errors.sentence` Say what failed as a sentence in the app's language; never a status code, stack trace or raw server text.
- SHOULD `errors.partial` Show what loaded when part of a load fails; count the rest in one Banner and mark the failed rows.
- SHOULD `errors.stale-time` Name the time of the data shown while offline or stale.
- NEVER `errors.no-blank` Never replace a whole page with an error when only one box failed.

## Related

- [Banner](https://platform-upstream.github.io/app-foundation/components/banner.md)
- [Toast](https://platform-upstream.github.io/app-foundation/components/toast.md)
- [Empty state](https://platform-upstream.github.io/app-foundation/components/empty-state.md)
- [Loading](https://platform-upstream.github.io/app-foundation/patterns/loading.md)
- [Validation](https://platform-upstream.github.io/app-foundation/patterns/validation.md)
- [Language](https://platform-upstream.github.io/app-foundation/content/language.md)
