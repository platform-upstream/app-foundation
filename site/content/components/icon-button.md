---
title: Icon button
group: Actions
summary: A round button with one icon and a spoken label, for row ends, tool rows and floating controls.
blurb: A round button with one icon.
components: [IconButton, CloseButton]
classes: [.ds-iconbtn, .ds-closebtn]
related: [components/button, components/switch-button, components/icon, components/sheet, foundations/icons, accessibility]
---

An `IconButton` is a round button that shows only an icon: 36 visible, 44 to touch (`size="sm"`:
32 visible, the target stays 44). Its `label` is the accessible name and the tooltip.
`CloseButton` is the filled × of sheets and panels.

<!-- example: icon-button/tones -->

## When to use

- A well-known action where the icon says it all: close, more, edit, delete, share.
- A row end, a tool row over a picture, or a section head's action that needs no words (`SectionHead action`).
- A tool that stays on in a tool row: `pressed` shows and announces the state.
- The close of an own panel: `CloseButton` with a `label` such as "Schliessen".

## When not to use

- An action whose icon is not obvious (export, archive, a domain word): `Button` with words, with or without an `icon`.
- A round button in the page head or top bar: `HeadButton` (shell).
- An on/off setting with a name: `SwitchButton` or `Row toggle`.
- The close of a `Sheet`, `ListSheet` or `Lightbox`: they draw their own; pass `closeLabel`.

<!-- example: icon-button/pressed -->

## Rules

- MUST `icon-button.label` Every `IconButton` has a `label` that names the action in the app's language ("Bearbeiten", "Antwort leeren"), never the icon's name ("Stift").
- MUST `icon-button.known-icon` Use an icon whose meaning is common (`x`, `ellipsis`, `pencil`, `trash`, `share`); an action without such an icon gets words.
- MUST `icon-button.pressed` A tool that stays on uses `pressed` (it sets `aria-pressed`); never show the state with `tone` or `filled` alone.
- SHOULD `icon-button.tone` `tone="negative"` only for a destructive action, `tone="accent"` only to set one action apart from neutral ones in the same row.
- SHOULD `icon-button.close` Close an own panel with `CloseButton`; never a second × or a "Schliessen" button beside it.
- NEVER `icon-button.no-words` No `Button` with an icon and no words: an icon-only control is always an `IconButton`.
- NEVER `icon-button.one-size` Do not mix `size="sm"` and the default size in one row or tool group.

## Do and don't

::: do icon-button/do-label
A common icon; the label says what happens ("Rechnung bearbeiten").
:::

::: dont icon-button/dont-unclear
An icon without a common meaning: nobody guesses what the target does. Use a button with words.
:::

## Accessibility

- Renders a native `<button>` with `aria-label` and `title` from `label`: the name is spoken, the tooltip shows with a mouse.
- `pressed` sets `aria-pressed`, so the state is announced; leave it out for a plain action.
- The target is 44 on touch at every size (the hit area grows with `::before`); several icon buttons stand in `.ds-actions--row` (gap 8).
- The focus ring shows on keyboard focus only (`:focus-visible`).
- `CloseButton` is an `IconButton` with `icon="x"` and `filled`; its `label` is required.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves the focus to the button |
| Enter, Space | Presses the button |

## Content

- The label is a verb in sentence case: "Bearbeiten", "Löschen", "Mehr Aktionen".
- Name the object when the screen has several of the same icon: "Rechnung löschen".
- The close label is the same word everywhere in an app ("Schliessen").
