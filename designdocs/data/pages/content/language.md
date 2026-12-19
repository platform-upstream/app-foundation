# Language

> German UI text that is concrete and short, neutral noun titles with their total, verbs on buttons, explanations behind a tap and errors with the way out.

Source: https://platform-upstream.github.io/app-foundation/content/language/

The apps speak German in Swiss spelling (ss, never ß). Text says what is there and what happens,
in the fewest words that are still clear. The interface explains itself through its structure;
prose is the exception.

## Voice

- Concrete instead of slogans: name the thing, the number, the date. "3 Belege ohne Konto", not
  "Behalte deine Finanzen mühelos im Griff".
- Calm: no exclamation marks, no dash effects ("Einfach – schnell – erledigt"), no "nicht nur …
  sondern auch", no rhythmic triads of adjectives.
- Plain words a person would say aloud. Address the person only where it helps; most labels
  need no pronoun.
- One term per thing across the app ("Beleg" stays "Beleg", not "Dokument" on the next page).

| Don't | Do |
|---|---|
| nahtlos, mühelos, smart, intuitiv | say what it does: "Importiert Buchungen jede Nacht" |
| auf einen Blick | the figure itself: "Ausgaben 55’612" |
| Jetzt loslegen! | Beleg hochladen |
| Hoppla! Da ist etwas schiefgelaufen. | Belege konnten nicht geladen werden. Erneut versuchen. |
| Deine Ausgaben im Überblick | Ausgaben |
| OK, Ja | Speichern, Löschen |
| Weiter zur Übersicht deiner Projekte | Projekte |
| Strasse (with ß) | Strasse |

## Titles and labels

Titles are neutral nouns, with the total or count beside them, not sentences: "Ausgaben
55’612", "Offene Rechnungen 3". Section heads, page titles and tabs follow the same rule.

**Do:** A noun names the box; the total stands on the amount edge.

```tsx
import { Amount, Group, Row, SectionHead } from './foundation/Design.js';

export default function Example() {
  return (
    <div>
      <SectionHead title="Ausgaben" total={<Amount value={55612} decimals={0} unit="CHF" />} />
      <Group>
        <Row title="Wohnen" value={<Amount value={28400} decimals={0} unit="CHF" />} />
        <Row title="Energie" value={<Amount value={4210} decimals={0} unit="CHF" />} />
      </Group>
    </div>
  );
}
```

**Don't:** A sentence with a slogan and an exclamation mark takes the place of the figure.

```tsx
import { Amount, Group, Row, SectionHead } from './foundation/Design.js';

export default function Example() {
  return (
    <div>
      <SectionHead title="Deine Ausgaben auf einen Blick!" />
      <Group>
        <Row title="Wohnen" value={<Amount value={28400} decimals={0} unit="CHF" />} />
        <Row title="Energie" value={<Amount value={4210} decimals={0} unit="CHF" />} />
      </Group>
    </div>
  );
}
```

## Buttons and actions

- Buttons are verbs in the infinitive: "Speichern", "Rechnung senden", "Als erledigt markieren".
- State actions are words: "Starten", "Stoppen", "Pausieren", not a play or pause glyph alone.
- Name the object where a region has several actions: "Beleg löschen".

## Little prose

- Summary first, details one step in: the overview shows the figures, a tap opens the
  breakdown.
- An explanation goes behind a tap (`InfoTip` beside the term), not as a paragraph on the page.
- No notes about settings in page content ("Du kannst das in den Einstellungen ändern"); the
  setting lives on the settings page.
- A `LargeTitle lead` explains a page in one sentence only where the page is not obvious.

## Errors and messages

- An error is a sentence in the app's language that says what failed and the way out: "Der Beleg
  konnte nicht gespeichert werden. Erneut versuchen." Never raw server, browser or schema text,
  never a status code alone.
- A confirmation is short and in the past: "Gespeichert", "Rechnung gesendet", with "Rückgängig"
  where it works.
- A field error says what to enter: "Bitte einen Betrag eingeben."

## Rules

- MUST `language.concrete` Write concrete text: the thing, the number, the date; no marketing words ("nahtlos", "mühelos", "smart", "intuitiv", "auf einen Blick").
- MUST `language.noun-titles` Make titles neutral nouns with the total or count beside them, not sentences.
- MUST `language.verb-buttons` Label buttons with verbs; never "OK" or "Ja".
- MUST `language.errors` Show errors as a sentence in the app's language with the way out, never raw server text.
- MUST `language.swiss` Use Swiss spelling: ss, never ß.
- SHOULD `language.behind-tap` Put explanations behind a tap (`InfoTip`) instead of prose on the page.
- SHOULD `language.words-for-state` Use words for state actions (Starten, Stoppen) instead of ambiguous icons.
- NEVER `language.no-exclamation` No exclamation marks, dash effects, "nicht nur … sondern" or rhythmic triads.
- NEVER `language.no-settings-notes` No notes about settings in page content.

## Related

- [Numbers](https://platform-upstream.github.io/app-foundation/content/numbers.md)
- [Button](https://platform-upstream.github.io/app-foundation/components/button.md)
- [Info tip](https://platform-upstream.github.io/app-foundation/components/info-tip.md)
- [Toast](https://platform-upstream.github.io/app-foundation/components/toast.md)
- [Empty states](https://platform-upstream.github.io/app-foundation/patterns/empty-states.md)
