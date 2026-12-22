---
title: AI work
group: Feedback
summary: Follows a plan of the AI step by step, asks before something goes out, and checks many changes at once.
blurb: Plans, approvals and many changes to check.
components: [WorkPlan, ApprovalCard, ChangeList]
classes: [.ds-aicard, .ds-plan, .ds-approval, .ds-changes, .ds-change]
related: [components/ai, components/toast, patterns/loading]
---

Three blocks for work the AI proposes and the person decides (`./foundation/DesignAi.js`).
`WorkPlan` shows all steps before the start and, in the same card, how far they are. `ApprovalCard`
asks for a yes to one step and says exactly what it does. `ChangeList` puts many proposed values
together by their new value. They show what the app hands them: the run, its clock and what a button
does stay in the app.

<!-- example: ai-work/plan -->

## When to use

- Work in several steps the person starts, follows or stops: `WorkPlan`.
- One step that reaches others, costs money or cannot be undone: `ApprovalCard`.
- Ten or more proposed values of one kind (categories, folders): `ChangeList` on a page of its own.

## When not to use

- One suggestion for one entry: `SuggestCard`.
- Work in the background with one result: `KiPlace`.
- A question before the person's own action: `confirmSheet`.

<!-- example: ai-work/approval -->

<!-- example: ai-work/changes -->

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
