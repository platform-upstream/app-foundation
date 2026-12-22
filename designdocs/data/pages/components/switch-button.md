# Switch button

> A button with a small switch that turns a layer or mode on or off.

Source: https://platform-upstream.github.io/app-foundation/components/switch-button/

Status: Stable · since v1.24.0 · last changed v1.49.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { SwitchButton } from './foundation/Design.js';
```

A `SwitchButton` switches something on or off: a layer, a mode ("Möbliert", "Leitungen", "Licht").
The whole button is the target, it reads as a switch (`role="switch"`, `aria-checked`) and shows a
small switch at its end. The state reads from the switch, never from the button's look alone.

**Example: Switch buttons.** The whole button switches; the switch at its end shows the state. size="compact" for a row end or tool row.

```tsx
import { useState } from 'react';
import { SwitchButton } from './foundation/Design.js';

export default function Example() {
  const [furnished, setFurnished] = useState(true);
  const [lines, setLines] = useState(false);
  return (
    <div className="ds-actions--row">
      <SwitchButton checked={furnished} onChange={setFurnished}>Möbliert</SwitchButton>
      <SwitchButton checked={lines} onChange={setLines} size="compact">Leitungen</SwitchButton>
    </div>
  );
}
```

## When to use

- A layer or mode on a stage, a map or a picture: `floating` gives it an opaque raised surface that reads on any background.
- An on/off tool in a tool row or a row's end, where a full settings row does not fit (`size="compact"` or `"small"`).

## When not to use

- A setting in a list: `Row toggle`, or `SettingRow kind="switch"` on the settings page.
- One of two or three values (Hell, Dunkel, System): `Segment`.
- An action that runs once (Senden, Löschen): `Button`.
- A tool icon that stays pressed in a dense tool row: `IconButton pressed`.

**Example: Floating on a stage.** `floating` gives the button an opaque raised surface, so its words read on a dark, light or colourful picture.

```tsx
import { useState } from 'react';
import { Stage, StageControls, SwitchButton } from './foundation/Design.js';

export default function Example() {
  const [light, setLight] = useState(true);
  return (
    <Stage label="Grundriss Erdgeschoss" className="ds-kit-stage">
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {/* A floor plan: rooms on a warm ground, as the app would draw it */}
        <rect width="400" height="300" fill="#efe6d6" />
        <g fill="#fbf7f0" stroke="#5c4a32" strokeWidth="4">
          <rect x="30" y="40" width="200" height="130" />
          <rect x="230" y="40" width="140" height="90" />
          <rect x="230" y="130" width="140" height="130" />
          <rect x="30" y="170" width="200" height="90" />
        </g>
        <g fill="#5c4a32" fontFamily="system-ui, sans-serif" fontSize="14">
          <text x="110" y="110">Wohnen</text><text x="275" y="90">Bad</text><text x="270" y="200">Küche</text><text x="105" y="220">Flur</text>
        </g>
      </svg>
      <StageControls place="top">
        <SwitchButton floating checked={light} onChange={setLight} icon="sun">Licht</SwitchButton>
      </StageControls>
    </Stage>
  );
}
```

## Rules

- MUST `switch-button.state` The on/off state is `checked`; never show it by swapping the variant, the icon or the words.
- MUST `switch-button.name` The words name the thing that is switched ("Licht", "Leitungen"), not the action ("Einschalten") and not the state ("An").
- MUST `switch-button.floating` On a picture, a map or a canvas use `floating`; never a see-through surface of your own.
- SHOULD `switch-button.instant` A switch takes effect at once; no Save button after it.
- SHOULD `switch-button.size` In a row end or tool row use `size="compact"` or `"small"`, one size per row.
- NEVER `switch-button.settings` No `SwitchButton` in a settings list: that is `Row toggle`.

## Do and don't

**Do:** A switch button: the switch at its end says on or off, and screen readers hear "Schalter, an".

```tsx
import { useState } from 'react';
import { SwitchButton } from './foundation/Design.js';

export default function Example() {
  const [on, setOn] = useState(true);
  return <SwitchButton checked={on} onChange={setOn}>Leitungen</SwitchButton>;
}
```

**Don't:** A button whose variant changes with the state: nobody can tell whether filled means on.

```tsx
import { useState } from 'react';
import { Button } from './foundation/Design.js';

export default function Example() {
  const [on, setOn] = useState(true);
  return <Button variant={on ? 'tinted' : 'secondary'} onClick={() => setOn((v) => !v)}>Leitungen</Button>;
}
```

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

## Props

### SwitchButton

A button that switches something on or off (a layer, a mode on a stage: "Möbliert", "Leitungen"): `role="switch"` with `aria-checked`, the switch drawn at its end, the whole surface the target. The state reads from the switch, never from the button's variant alone. `floating`: on a photo, a canvas or a map (an opaque raised surface with a shadow, like Segment floating). For a setting in a list use `Row toggle` or `SettingRow kind="switch"`.

German search terms: Schalter, umschalten, an, aus, ein, Modus, Ebene, aktivieren.

| Prop | Type | Default | Description |
|---|---|---|---|
| `checked` (required) | `boolean` |  | On or off (role switch, aria-checked). |
| `onChange` (required) | `(checked: boolean) => void` |  | Called with the new state on a press; the app stores it (it takes effect at once, no Save). |
| `children` (required) | `ReactNode` |  | The words of what is switched ("Nur offene"). |
| `icon` | `IconLike` |  | An icon name or element before the words. |
| `floating` | `boolean` |  | Over a photo, canvas or map: an opaque raised button with a shadow. |
| `size` | `'compact' \| 'small' \| 'sm'` |  | `compact`: the field height; `small`: a row's end or a section head. |

Also takes the native <button> attributes.

## Changes

- v1.49.0: `SwitchButton`: a passed `onClick` runs beside `onChange`; it replaced it.
- v1.24.0: `SwitchButton`: a button that switches on and off (`role="switch"`, `aria-checked`, a small switch at its end, `floating` for a stage, `size`).

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Button](https://platform-upstream.github.io/app-foundation/components/button.md)
- [Icon button](https://platform-upstream.github.io/app-foundation/components/icon-button.md)
- [List](https://platform-upstream.github.io/app-foundation/components/list.md)
- [Stage](https://platform-upstream.github.io/app-foundation/components/stage.md)
- [Settings](https://platform-upstream.github.io/app-foundation/components/settings.md)
