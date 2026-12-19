---
title: Switch button
group: Actions
summary: A button that turns one thing on or off, with a small switch at its end and role="switch", for layers and modes on a stage or in a tool row.
components: [SwitchButton]
classes: [.ds-btn--switch, .ds-switch]
related: [components/button, components/icon-button, components/list, components/stage, components/settings]
---

A `SwitchButton` switches something on or off: a layer, a mode ("Möbliert", "Leitungen", "Licht").
The whole button is the target, it reads as a switch (`role="switch"`, `aria-checked`) and shows a
small switch at its end. The state reads from the switch, never from the button's look alone.

<!-- example: switch-button/basic -->

## When to use

- A layer or mode on a stage, a map or a picture: `floating` gives it an opaque raised surface that reads on any background.
- An on/off tool in a tool row or a row's end, where a full settings row does not fit (`size="compact"` or `"small"`).

## When not to use

- A setting in a list: `Row toggle`, or `SettingRow kind="switch"` on the settings page.
- One of two or three values (Hell, Dunkel, System): `Segment`.
- An action that runs once (Senden, Löschen): `Button`.
- A tool icon that stays pressed in a dense tool row: `IconButton pressed`.

<!-- example: switch-button/floating -->

## Rules

- MUST `switch-button.state` The on/off state is `checked`; never show it by swapping the variant, the icon or the words.
- MUST `switch-button.name` The words name the thing that is switched ("Licht", "Leitungen"), not the action ("Einschalten") and not the state ("An").
- MUST `switch-button.floating` On a picture, a map or a canvas use `floating`; never a see-through surface of your own.
- SHOULD `switch-button.instant` A switch takes effect at once; no Save button after it.
- SHOULD `switch-button.size` In a row end or tool row use `size="compact"` or `"small"`, one size per row.
- NEVER `switch-button.settings` No `SwitchButton` in a settings list: that is `Row toggle`.

## Do and don't

::: do switch-button/do-switch
A switch button: the switch at its end says on or off, and screen readers hear "Schalter, an".
:::

::: dont switch-button/dont-variant
A button whose variant changes with the state: nobody can tell whether filled means on.
:::

## Accessibility

- Renders `<button type="button" role="switch" aria-checked>`; the accessible name is its words, the drawn switch is hidden from screen readers.
- A tap or Enter/Space calls `onChange(!checked)`; the app sets `checked` from it.
- `disabled` is passed to the button; say nearby why the switch cannot change.
- `floating` keeps the words at 4.5:1 on light, dark and colourful pictures.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves the focus to the switch button |
| Enter, Space | Turns it on or off |

## Content

- One or two words, a noun for the thing that is switched: "Licht", "Möbliert", "Leitungen".
- No "an"/"aus" in the words; the switch shows it.
