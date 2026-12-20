# What's new

> After an update nothing pops up; an accent dot on More and a row at the top of the More sheet lead to a history of updates, each with up to four features and the fixes folded.

Source: https://platform-upstream.github.io/app-foundation/patterns/whats-new/

What changed in an app shows without interrupting: the registry module `whats-new` puts an accent
dot on the More tab (or a More tile, the sidebar entry) while an update with new features is
unseen on this device, a row "Neu in <App>" at the top of the More sheet, and the page
"Neuigkeiten" with the history. The text comes from the platform's CI (the app's commits,
filtered, summarised, checked) as `/whats-new.json`; the module reads it, the app writes nothing.

**Example: The row at the top of the More sheet.** Bold with a dot while an update with features is unseen; the newest title under it.

```tsx
import { Group, IconChip, Row } from './foundation/Design.js';

export default function Example() {
  return (
    <Group label="Neuigkeiten">
      <Row title="Neu in Touren" subtitle="Höhenprofil und Karten fürs Funkloch" lead={<IconChip icon="gift" color="accent" />} unread chevron onClick={() => {}} />
    </Group>
  );
}
```

## The history page

One section per update, newest first: a muted line with the week or version and the date, a
title of a few words, the features as rows with an accent icon chip, a noun-phrase title and one
sentence, and the fixes in a closed disclosure. An update new to this device carries "Neu" while
the page is open; opening the page counts everything as seen. From 744 px a timeline rail with a
dot per update stands beside the sections.

**Example: One update in the history.** Week or version and date, a title, up to four features, the fixes folded.

```tsx
import { Disclosure, Group, Icon, IconChip, Row, Status } from './foundation/Design.js';

export default function Example() {
  return (
    <section style={{ display: 'grid', gap: 'var(--ds-space-12)' }} aria-label="Höhenprofil und Karten fürs Funkloch">
      <p style={{ margin: 0, display: 'flex', gap: 'var(--ds-space-8)', alignItems: 'center', color: 'var(--ds-color-text-muted)' }}>
        <span>Version 2.14 · 18. Dezember</span><Status tone="accent" pill>Neu</Status>
      </p>
      <h3 style={{ margin: 0 }}>Höhenprofil und Karten fürs Funkloch</h3>
      <Group label="Neuerungen">
        <Row title="Höhenprofil beim Planen" subtitle="Beim Zeichnen einer Tour siehst du Aufstieg, Abstieg und das Profil der Strecke." subtitleWrap wrap leadAlign="start" lead={<IconChip icon="trending" color="accent" />} />
        <Row title="Karten fürs Funkloch" subtitle="Lade die Karte einer Tour vorab aufs Handy und sieh vorher, wie viel Platz sie braucht." subtitleWrap wrap leadAlign="start" lead={<IconChip icon="upload" color="accent" />} />
      </Group>
      <Disclosure title="Korrekturen" summary="2 kleine Korrekturen" icon="check">
        <p style={{ margin: 0 }}><Icon name="check" /> Hochkant-Fotos stehen wieder aufrecht</p>
      </Disclosure>
    </section>
  );
}
```

## Rules

- MUST `whats-new.no-popup` Nothing opens by itself after an update: the dot and the row are the only signs.
- MUST `whats-new.dot-accent` The dot is accent (new, nothing wrong), never the red count; fix-only updates light no dot.
- MUST `whats-new.true` Every line says what the person sees or can do now, in the app's own words; no invented numbers, no filler, no exclamation marks.
- SHOULD `whats-new.four` At most four features per update, the most noticeable first; small things go to the fixes or nowhere.
- SHOULD `whats-new.first-visit` A device's first visit marks updates older than 14 days as seen: a new person is not greeted by the whole history.
- NEVER `whats-new.internal` No tests, refactors, dependency updates or agent notes in the text.

## Do and don't

**Do:** A noun phrase that names the thing and one sentence with the place in the app.

```tsx
import { Group, IconChip, Row } from './foundation/Design.js';

export default function Example() {
  return (
    <Group label="Neuerungen">
      <Row title="Karten fürs Funkloch" subtitle="Lade die Karte einer Tour vorab aufs Handy und sieh vorher, wie viel Platz sie braucht." subtitleWrap wrap leadAlign="start" lead={<IconChip icon="upload" color="accent" />} />
    </Group>
  );
}
```

**Don't:** "Verbesserungen und Fehlerbehebungen" says nothing; a promise without the thing is filler.

```tsx
import { Group, IconChip, Row } from './foundation/Design.js';

export default function Example() {
  return (
    <Group label="Neuerungen">
      <Row title="Verbesserungen" subtitle="Diverse Verbesserungen und Fehlerbehebungen für ein noch besseres Erlebnis!" subtitleWrap wrap leadAlign="start" lead={<IconChip icon="zap" color="accent" />} />
    </Group>
  );
}
```

## Accessibility

- The dot's spoken text is part of the tab's name ("1 Update mit Neuerungen").
- Each update is a region named by its title; the features are a list named "Neuerungen".
- The app gives: the app's name, the page title (`state.text.title`) and the route.

## Related

- [First start](https://platform-upstream.github.io/app-foundation/patterns/onboarding.md)
- [App shell](https://platform-upstream.github.io/app-foundation/components/shell.md)
- [List](https://platform-upstream.github.io/app-foundation/components/list.md)
- [Disclosure](https://platform-upstream.github.io/app-foundation/components/disclosure.md)
- [Status, stamp and badge](https://platform-upstream.github.io/app-foundation/components/status.md)
