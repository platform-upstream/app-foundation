# What's new

> After an update a walk-through opens once, a slide per real new function with a small animated copy of the app and a few sentences; a dot, a row and a history page lead back to it.

Source: https://platform-upstream.github.io/app-foundation/patterns/whats-new/

What changed in an app shows once and stays within reach. After an update with a real new function
the registry module `whats-new` opens a walk-through: an overview with a tile per topic, then a slide per
function with a small animated copy of the app's screen on a light wash of the app's colour, a title and
two or three sentences. A phone gives it the whole screen, a tablet or desktop a dialog. It also puts an accent dot on the More tab (or a More tile, the sidebar entry) while an update with new features is
unseen on this device, a row "Neu in <App>" at the top of the More sheet, and the page
"Neuigkeiten" with the history. The text comes from the platform's CI (the app's commits,
filtered, summarised, checked) as `/whats-new.json`; the module reads it, the app writes nothing.

**Example: A slide after an update.** One new function: a title, what it is and where, then what one has from it.

```tsx
import { Button } from './foundation/Design.js';

export default function Example() {
  return (
    <section style={{ display: 'grid', gap: 'var(--ds-space-16)' }} aria-label="Neu in Touren">
      <h2 style={{ margin: 0 }}>Schritte beim Planen</h2>
      <p style={{ margin: 0, color: 'var(--ds-color-text-muted)' }}>Der Plan einer Tour zeigt jeden Schritt mit seinem Stand. Klappt einer nicht, steht der Grund gleich darunter.</p>
      <Button variant="ink" block>Weiter</Button>
    </section>
  );
}
```

The picture pops in on the resting wash and plays through in under two seconds: what one does, what happens,
what one has from it. It then rests, runs three times in all, a round every six seconds, and stays finished. The
words are all there from the start and never wait for it. The app
draws its own pictures from the parts of `WhatsNewKit` (cards, words, bars, tags, marks, a finger, strokes that
draw themselves), three to five per update, a simplified copy of the real place with its real labels and made-up
names and numbers. For a feature without a picture of its own the module brings general ones (a course over time, a
plan with steps, a folder, a search …) that carry words of the app.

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
title of a few words, the features that had a card as previews to watch again, the others as rows with an accent icon chip, a noun-phrase title and one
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

- MUST `whats-new.cards-earned` A card is for a new function or a new view the person did not have; moved, renamed or corrected things stand in the history only.
- MUST `whats-new.cards-once` Cards open at most once a day, at most five, each once per device, and never over an open sheet, a field in use or a person who has begun.
- MUST `whats-new.cards-calm` A picture lies straight, shows its finished state within about two seconds, comes to rest and is complete without motion; no moment of it looks empty.
- MUST `whats-new.card-words` The words of a slide are two or three plain sentences, whole from the start: what it is and where, then what one has from it. Nobody has to follow words and picture at the same time.
- MUST `whats-new.picture-made-up` A picture copies the app's real place and labels; names and numbers in it are made up.
- MUST `whats-new.dot-accent` The dot is accent (new, nothing wrong), never the red count; fix-only updates light no dot.
- MUST `whats-new.true` Every line says what the person sees or can do now, in the app's own words; no invented numbers, no filler, no exclamation marks.
- SHOULD `whats-new.four` At most four features per update, the most noticeable first; small things go to the fixes or nowhere.
- SHOULD `whats-new.first-visit` A device's first visit marks updates older than 14 days as seen: no dot for the whole history. The cards alone introduce the newest features of any age the first time, at most five.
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

- The walk-through is a modal dialog named "Neu in <App>"; arrow keys turn the slides, Escape closes, the position is announced, slides out of view are inert. The pictures are decoration: title and text say everything.
- The dot's spoken text is part of the tab's name ("1 Update mit Neuerungen").
- Each update is a region named by its title; the features are a list named "Neuerungen".
- The app gives: the app's name, the page title (`state.text.title`) and the route.

## Related

- [First start](https://platform-upstream.github.io/app-foundation/patterns/onboarding.md)
- [App shell](https://platform-upstream.github.io/app-foundation/components/shell.md)
- [List](https://platform-upstream.github.io/app-foundation/components/list.md)
- [Disclosure](https://platform-upstream.github.io/app-foundation/components/disclosure.md)
- [Status, stamp and badge](https://platform-upstream.github.io/app-foundation/components/status.md)
