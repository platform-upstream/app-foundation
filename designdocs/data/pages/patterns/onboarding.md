# First start

> A new person sees the real page, empty, with one sentence and the one action that fills it; no tours, no welcome slides; permissions are asked when a feature needs them.

Source: https://platform-upstream.github.io/app-foundation/patterns/onboarding/

The first start is an empty page, not a separate flow. The person sees where things will go and
starts with the one action that brings the first entry. What the app can do, it shows when the
person gets there.

**Example: The first start.** The page stands as it will later: the head and the section, and in its box what will appear and the one action that starts.

```tsx
import { Button, EmptyState, SectionHead } from './foundation/Design.js';

export default function Example() {
  return (
    <div>
      <SectionHead title="Konten" />
      <EmptyState icon="landmark" title="Noch kein Konto" text="Verbundene Konten zeigen hier ihren Stand; die Buchungen kommen jeden Morgen dazu."
        action={<Button variant="primary" icon="plus">Konto verbinden</Button>} />
    </div>
  );
}
```

## The empty start

- The page stands as it will later: the shell, the head, the section heads. In the box of the
  main section an `EmptyState` says what will appear and offers one filled action.
- Other sections of the page stay away while they have nothing; they come when they have content.
- Demo data, sample entries or a filled screenshot are never shown as if they were the person's.
- Once the first entry exists, the empty state is gone for good; there is nothing to dismiss.

**Do:** What will appear and the action that starts it.

```tsx
import { Button, EmptyState } from './foundation/Design.js';

export default function Example() {
  return (
    <EmptyState icon="receipt" title="Noch keine Belege" text="Fotografierte oder hochgeladene Belege erscheinen hier."
      action={<Button variant="primary" icon="scan">Beleg scannen</Button>} />
  );
}
```

**Don't:** A welcome and a tour: the person reads about the app instead of using it.

```tsx
import { Button, ButtonRow, EmptyState } from './foundation/Design.js';

export default function Example() {
  return (
    <EmptyState icon="rocket" title="Willkommen!" text="Entdecke alle Funktionen in einer kurzen Tour in 5 Schritten."
      action={<ButtonRow><Button>Später</Button><Button variant="primary">Tour starten</Button></ButtonRow>} />
  );
}
```

## No tours

No welcome slides, coach marks, tooltips that point at buttons or "Neu"-dots on every entry. A
term that needs a word gets an `InfoTip`; a feature that needs a sentence says it in its own
empty state.

## Permissions in context

**Example: A permission in context.** The system asks for notifications when the person turns reminders on, not at the first start. Refused, the switch goes back and a Banner says where to allow it.

```tsx
import { useState } from 'react';
import { Banner, Group, Row } from './foundation/Design.js';

export default function Example() {
  const [remind, setRemind] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const turn = (on: boolean) => {
    if (!on) { setRemind(false); return; }
    // In the app: const answer = await Notification.requestPermission(); here it is refused
    setRemind(false);
    setBlocked(true);
  };
  return (
    <div className="ds-stack">
      <Group label="Erinnerungen">
        <Row title="Erinnern vor Fälligkeit" subtitle="Eine Mitteilung 3 Tage vorher" toggle={{ checked: remind, onChange: turn }} />
      </Group>
      {blocked && <Banner icon="bell">Mitteilungen sind für diese App blockiert. Erlauben in den Einstellungen des Browsers, dann den Schalter wieder einschalten.</Banner>}
    </div>
  );
}
```

- Ask for notifications, the camera, the location or a connection when the person turns on the
  feature that needs it: the switch for reminders, the scan button, "Konto verbinden".
- Nothing at the first start, and no screen of permissions before the app opens.
- Refused: the feature stays off, and a neutral `Banner` at the feature says where to allow it.
  Never ask again on its own.

## Rules

- MUST `onboarding.real-page` Start new people on the real, empty page with an `EmptyState` and one action; no separate welcome flow.
- MUST `onboarding.ask-in-context` Ask for a permission when the person turns on the feature that needs it, never at the first start.
- SHOULD `onboarding.refused` After a refused permission, keep the feature off and say in a `Banner` at the feature where to allow it.
- NEVER `onboarding.no-tour` No tours, welcome slides or coach marks.
- NEVER `onboarding.no-fake-data` No sample entries that look like the person's own data.

## Related

- [Empty states](https://platform-upstream.github.io/app-foundation/patterns/empty-states.md)
- [Empty state](https://platform-upstream.github.io/app-foundation/components/empty-state.md)
- [Settings page](https://platform-upstream.github.io/app-foundation/patterns/settings.md)
- [Banner](https://platform-upstream.github.io/app-foundation/components/banner.md)
