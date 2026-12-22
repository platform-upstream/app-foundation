# AI work

> Follows a plan of the AI step by step, asks before something goes out, and checks many changes at once.

Source: https://platform-upstream.github.io/app-foundation/components/ai-work/

Status: Stable · since v1.50.0 · last changed v1.50.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { WorkPlan, ApprovalCard, ChangeList } from './foundation/DesignAi.js';
```

Three blocks for work the AI proposes and the person decides (`./foundation/DesignAi.js`).
`WorkPlan` shows all steps before the start and, in the same card, how far they are. `ApprovalCard`
asks for a yes to one step and says exactly what it does. `ChangeList` puts many proposed values
together by their new value. They show what the app hands them: the run, its clock and what a button
does stay in the app.

**Example: A plan from proposal to result.** The same card before, during and after the run. In an app the state comes from the run; here the buttons move it on.

```tsx
import { useState } from 'react';
import { Button } from './foundation/Design.js';
import { WorkPlan, type PlanStep } from './foundation/DesignAi.js';

const STEPS = [['Unterkünfte vergleichen', '3 Angebote'], ['Packliste anpassen', '24 Dinge'], ['Aufgaben anlegen', '4 Aufgaben']] as const;

export default function Example() {
  const [at, setAt] = useState(-1);
  const state = at < 0 ? 'proposed' : at >= STEPS.length ? 'done' : 'running';
  const steps: PlanStep[] = STEPS.map(([title, result], i) => ({
    id: title, title, state: i < at ? 'done' : i === at ? 'running' : 'open', result: i < at ? result : undefined,
  }));
  return (
    <WorkPlan title="Ferienwoche vorbereiten" note="3 Schritte. Gebucht wird nichts." steps={steps} state={state}
      foot={state === 'proposed' ? 'Es passiert nichts, bis du startest' : state === 'done' ? 'Alles erledigt' : `Schritt ${at + 1} von ${STEPS.length}`}
      actions={state === 'proposed' ? <Button variant="primary" onClick={() => setAt(0)}>Starten</Button>
        : state === 'done' ? <Button onClick={() => setAt(-1)}>Von vorn</Button>
          : <Button onClick={() => setAt((n) => n + 1)}>Nächster Schritt</Button>} />
  );
}
```

## When to use

- Work in several steps the person starts, follows or stops: `WorkPlan`.
- One step that reaches others, costs money or cannot be undone: `ApprovalCard`.
- Ten or more proposed values of one kind (categories, folders): `ChangeList` on a page of its own.

## When not to use

- One suggestion for one entry: `SuggestCard`.
- Work in the background with one result: `KiPlace`.
- A question before the person's own action: `confirmSheet`.

**Example: An approval that can run out.** Why, what exactly, until when. Once it has run out it is checked again before it can be given.

```tsx
import { useState } from 'react';
import { Button } from './foundation/Design.js';
import { ApprovalCard, type ApprovalState } from './foundation/DesignAi.js';

const OUTCOME: Partial<Record<ApprovalState, string>> = {
  waiting: 'Gilt bis heute, 18:00. Danach wird nichts gesendet.',
  expired: 'Um 18:00 abgelaufen. Es wurde nichts gesendet.',
  done: 'Gesendet um 14:32.',
};

export default function Example() {
  const [state, setState] = useState<ApprovalState>('waiting');
  return (
    <ApprovalCard why="Die letzte Wartung ist 13 Monate her." title="Wartungstermin bestätigen?" state={state} outcome={{ text: OUTCOME[state] }}
      facts={[{ label: 'Termin', value: 'Di, 12. Januar, 08:30' }, { label: 'Kosten', value: 'CHF 240.00' }, { label: 'Geht an', value: 'service@example.org' }]}
      effect="Es geht eine E-Mail hinaus. Das lässt sich nicht zurückholen."
      actions={state === 'waiting' ? <><Button onClick={() => setState('expired')}>Ablaufen lassen</Button><Button variant="primary" onClick={() => setState('done')}>E-Mail senden</Button></>
        : state === 'expired' ? <Button variant="primary" onClick={() => setState('waiting')}>Neu prüfen</Button> : undefined} />
  );
}
```

**Example: Many changes at once.** Grouped by the new category; the unsure one stands apart and is not chosen.

```tsx
import { useState } from 'react';
import { Button } from './foundation/Design.js';
import { ChangeList, sureChanges, type Change } from './foundation/DesignAi.js';

const CHANGES: Change[] = [
  { id: 'a', title: 'Acme Markt', value: '−84.60', from: 'Sonstiges', to: 'Lebensmittel', reason: '14 frühere Buchungen gleich' },
  { id: 'b', title: 'Hofladen Beispiel', value: '−31.20', from: 'Sonstiges', to: 'Lebensmittel', reason: '3 frühere Buchungen gleich' },
  { id: 'c', title: 'Kartenzahlung 4711', value: '−49.00', from: 'Sonstiges', to: 'Freizeit', reason: 'Nur der Betrag passt', unsure: true },
];

export default function Example() {
  const [selected, setSelected] = useState(() => sureChanges(CHANGES));
  return (
    <div className="ds-stack">
      <ChangeList changes={CHANGES} selected={selected} onChange={setSelected} />
      <Button variant="primary" disabled={selected.size === 0}>{selected.size === 1 ? '1 Änderung übernehmen' : `${selected.size} Änderungen übernehmen`}</Button>
    </div>
  );
}
```

## Rules

- MUST `ai-work.real-state` Every state follows the app's real run; a step is `done` only when its result is stored.
- MUST `ai-work.nothing-before-start` A `proposed` plan has done nothing yet; `foot` says so.
- MUST `ai-work.exact-facts` `facts` name what will really be done (when, how much, to whom), not a summary; a yes covers exactly these.
- MUST `ai-work.expired-checks` An `expired` approval is checked again before it can be given; the old yes is never reused.
- MUST `ai-work.unsure-open` Changes with `unsure` are not chosen beforehand: start with `sureChanges(changes)`.
- SHOULD `ai-work.problem-way-on` A failed step has a `problem` in one sentence and a way on: again, or leave it out.
- SHOULD `ai-work.undo` After taking changes a `toast()` names their number and has undo.

## Accessibility

- `WorkPlan` is a section named by its title; the running step carries `aria-current="step"`, every step's state is read after its title.
- `foot` and `outcome` are `aria-live="polite"`: a new state is announced once.
- A folded plan's steps are `inert`; the button says how many there are and carries `aria-expanded`.
- Each line of `ChangeList` is a checkbox with its values and reason in its name; "Alle" and "Keine" name their group.
- `level` puts the card's heading at its place in the page's outline.
- Movement runs only with `prefers-reduced-motion: no-preference`; the fold can be turned round on its way.

## Keyboard

| Key | Action |
|---|---|
| Enter, Space | Choose or leave out the change; open the finished steps |
| Tab | To the next change or button |

## Content

- A step is an action with its thing: "Unterkünfte vergleichen"; its `result` a count: "3 Angebote".
- The main button of an approval says what happens: "E-Mail senden", not "OK".
- `effect` says whether it can be undone: "Das lässt sich nicht zurückholen."
- Another language: `text` with the words of `WORK_PLAN_TEXT_DE` or `CHANGE_LIST_TEXT_DE`.

## Props

### WorkPlan

A plan of the AI: proposed with all its steps, then the same card shows how far it is.

German search terms: Plan, Schritte, Arbeitsschritte, Ablauf, Fortschritt, Agent, KI, Aufgabe, läuft.

| Prop | Type | Default | Description |
|---|---|---|---|
| `title` (required) | `ReactNode` |  | What the plan achieves. |
| `steps` (required) | `readonly PlanStep[]` |  | All steps in their order, from the proposal on. |
| `state` (required) | `PlanState` |  | Where the plan stands; the app takes it from its run. |
| `note` | `ReactNode` |  | One muted line under the title: the reach of the plan and what it leaves alone. |
| `status` | `{ text: ReactNode; tone?: 'accent' \| Tone }` |  | The state in the app's own words and tone instead of the one from `state`. |
| `foot` | `ReactNode` |  | The line beside the buttons: "Schritt 3 von 5", the reason, the outcome. Read out when it changes. |
| `actions` | `ReactNode` |  | The buttons of this state (start, stop, go on); one of them filled. |
| `children` | `ReactNode` |  | Between the head and the steps: what was found, a notice. |
| `foldDone` | `boolean` | `true` | A finished plan folds its steps away behind one line (default true). |
| `level` | `2 \| 3 \| 4` | `2` | The heading's level on the page (default 2). |
| `text` | `WorkPlanText` | `WORK_PLAN_TEXT_DE` | The words in another language (default `WORK_PLAN_TEXT_DE`). |
| `id` | `string` |  | The element's id (a label elsewhere, aria-controls, tests). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### ApprovalCard

One step that needs a yes: why it is asked, exactly what happens, and until when the yes holds.

German search terms: Freigabe, freigeben, bestätigen, genehmigen, ablehnen, abgelaufen, Zustimmung, KI.

| Prop | Type | Default | Description |
|---|---|---|---|
| `title` (required) | `ReactNode` |  | The question ("Wartungstermin bestätigen?"). |
| `facts` (required) | `KeyValueItem[]` |  | Exactly what will be done: when, how much, to whom. |
| `state` (required) | `ApprovalState` |  | Where the approval stands; the app takes it from its server, the end of its time too. |
| `outcome` (required) | `{ text: ReactNode; icon?: IconLike; tone?: 'positive' \| 'negative' \| 'warning' }` |  | The state in a sentence: until when it holds, what was done, what was not. Read out when it changes. |
| `why` | `ReactNode` |  | Why the person is asked now, the first line of the card. |
| `effect` | `ReactNode` |  | What happens on yes, and whether it can be undone. Gone once it is decided. |
| `actions` | `ReactNode` |  | The buttons of this state; none once it is done. |
| `level` | `2 \| 3 \| 4` | `2` | The heading's level on the page (default 2). |
| `id` | `string` |  | The element's id (a label elsewhere, aria-controls, tests). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### ChangeList

Many changes of the AI to check at once, grouped by their new value; the unsure ones apart at the end. The button that takes them is the page's own (an `ActionBar`), with their number.

German search terms: Änderungen, Sammeländerung, mehrere, übernehmen, auswählen, vorher, nachher, Vorschläge, KI.

| Prop | Type | Default | Description |
|---|---|---|---|
| `changes` (required) | `readonly Change[]` |  | The proposed changes, in the order they stand inside their group. |
| `selected` (required) | `ReadonlySet<string>` |  | The ids that are chosen; start with `sureChanges(changes)`. |
| `onChange` (required) | `(selected: ReadonlySet<string>) => void` |  | Gets the new set after a tap on a line, or on all or none of a group. |
| `text` | `ChangeListText` | `CHANGE_LIST_TEXT_DE` | The words in another language (default `CHANGE_LIST_TEXT_DE`). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

## Changes

- v1.50.0: `WorkPlan`: a plan with all its steps before the start; the same card then shows how far it is, what failed and the outcome, and folds away once it is done.
- v1.50.0: `ApprovalCard`: why, exactly what, until when.
- v1.50.0: `ChangeList` with `sureChanges(changes)`: many proposed values grouped by the new value; the unsure ones stand apart at the end and are not chosen.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [AI places](https://platform-upstream.github.io/app-foundation/components/ai.md)
- [Toast](https://platform-upstream.github.io/app-foundation/components/toast.md)
- [Loading](https://platform-upstream.github.io/app-foundation/patterns/loading.md)
