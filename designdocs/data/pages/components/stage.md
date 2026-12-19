# Stage

> A picture, map, plan or canvas that fills its box, with controls floating on it and a non-modal Inspector for what is chosen.

Source: https://platform-upstream.github.io/app-foundation/components/stage/

Status: Stable · since v1.24.0 · last changed v1.32.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { Stage, StageControls, Inspector } from './foundation/Design.js';
```

A `Stage` holds a visual that is the page's subject: a floor plan, a map, a photo, a 3D view. Its
first child (an `img`, `canvas`, `video` or `svg`) fills the box. `StageControls` float on it at a
corner or an edge; `Inspector` shows the details of what is chosen beside it, without a scrim and
without taking the focus away from the stage.

**Example: Stage with floating controls and an Inspector.** The picture fills the stage; controls float at the top and the bottom on their own opaque surface. Details opens the Inspector: at the bottom on a phone, a card at the right from 900.

```tsx
import { useState } from 'react';
import { Inspector, KeyValue, Segment, Stage, StageControls, SwitchButton, Button } from './foundation/Design.js';

export default function Example() {
  const [floor, setFloor] = useState('eg');
  const [light, setLight] = useState(true);
  const [open, setOpen] = useState(false);
  return (
    <Stage label="Grundriss Projekt Nord">
      <svg viewBox="0 0 400 260" aria-hidden="true">
        <rect width="400" height="260" fillOpacity=".05" />
        <rect x="40" y="40" width="200" height="180" fillOpacity=".08" />
        <rect x="240" y="40" width="120" height="100" fillOpacity=".12" />
        <rect x="240" y="140" width="120" height="80" fillOpacity=".06" />
      </svg>
      <StageControls place="top">
        <Segment floating label="Geschoss" value={floor} onChange={setFloor} options={[{ value: 'eg', label: 'EG' }, { value: 'og', label: 'OG' }, { value: 'ug', label: 'UG' }]} />
      </StageControls>
      <StageControls place="bottom">
        <SwitchButton floating checked={light} onChange={setLight} icon="sun">Licht</SwitchButton>
        <Button size="compact" className="ds-float" onClick={() => setOpen(true)}>Details</Button>
      </StageControls>
      <Inspector open={open} onClose={() => setOpen(false)} title="Küche" subtitle={`Geschoss ${floor.toUpperCase()}`} closeLabel="Schliessen">
        <KeyValue dense items={[{ label: 'Fläche', value: '14 m²' }, { label: 'Stromkreis', value: 'F12' }]} />
      </Inspector>
    </Stage>
  );
}
```

## When to use

- A plan, map or canvas the person works on, with a few controls (view, layer, light) on it.
- Details of a chosen spot that should stay open while the person keeps looking at the picture: `Inspector`.
- Several stages on one page sharing one detail panel: `Inspector window` (fixed at the window's edge; the page's scroller ends above it on a phone).
- A panel that shows figures while nothing is chosen: `Inspector rest`; two heights on a phone: `stops`.

## When not to use

- A picture to look at large: `Lightbox`.
- Details that need the person's whole attention or a form: `Sheet`.
- A list beside a detail: `SplitView`.
- A chart: the chart components; a stage is for a picture the person acts on.

**Example: Inspector with a resting state and two stops.** rest shows figures while nothing is chosen; a tap on a room swaps in its details. stops (below 900) makes the grab line a button between the medium and the large height.

```tsx
import { useState } from 'react';
import { IconChip, Inspector, KeyValue, Stage, StageControls, StatBand, Button } from './foundation/Design.js';

const ROOMS = [
  { id: 'kueche', label: 'Küche', area: '14 m²' },
  { id: 'bad', label: 'Bad', area: '7 m²' },
];

export default function Example() {
  const [room, setRoom] = useState<string | null>(null);
  const picked = ROOMS.find((r) => r.id === room);
  return (
    <Stage label="Räume Projekt Nord">
      <svg viewBox="0 0 400 260" aria-hidden="true">
        <rect width="400" height="260" fillOpacity=".05" />
        <rect x="60" y="50" width="160" height="160" fillOpacity=".1" />
        <rect x="220" y="50" width="120" height="160" fillOpacity=".06" />
      </svg>
      <StageControls place="top">
        {ROOMS.map((r) => <Button key={r.id} size="compact" className="ds-float" onClick={() => setRoom(r.id)}>{r.label}</Button>)}
      </StageControls>
      <Inspector open={picked != null} onClose={() => setRoom(null)} lead={<IconChip icon="house" color={2} />}
        title={picked?.label ?? ''} subtitle={picked?.area} closeLabel="Schliessen"
        stops={{ grow: 'Panel vergrössern', shrink: 'Panel verkleinern' }}
        rest={{ label: 'Übersicht', children: <StatBand inline items={[{ label: 'Räume', value: '2' }, { label: 'Fläche', value: '21 m²' }]} /> }}>
        <KeyValue dense items={[{ label: 'Fläche', value: picked?.area ?? '' }, { label: 'Fenster', value: '2' }]} />
      </Inspector>
    </Stage>
  );
}
```

## Rules

- MUST `stage.opaque-controls` Controls on a stage carry their own opaque surface: `Segment floating`, `SwitchButton floating`, buttons with `.ds-float`; never a plain or see-through control on the picture.
- MUST `stage.label` `Stage label` names what the stage shows ("Grundriss Projekt Nord"); it makes the stage a named region.
- MUST `stage.close-label` `Inspector closeLabel` names the × in the app's language.
- SHOULD `stage.controls-few` At most one `StageControls` per corner or edge, with few controls; more tools go into a `Sheet` or the page head.
- SHOULD `stage.fit` `Inspector fit` only for a short detail that is complete at the first paint; a detail that grows later would move the stage.
- NEVER `stage.modal` No scrim and no focus trap for details beside a stage: that is what `Inspector` is for; a modal over the stage is a `Sheet`.
- NEVER `stage.fixed` No own `position: fixed` panel over the stage: use `Inspector window`.

## Do and don't

**Do:** `Segment floating` keeps its words readable on a dark, light or colourful picture.

```tsx
import { useState } from 'react';
import { Segment, Stage, StageControls } from './foundation/Design.js';

export default function Example() {
  const [view, setView] = useState('plan');
  return (
    <Stage label="Plan">
      <svg viewBox="0 0 400 160" aria-hidden="true"><rect width="400" height="160" fillOpacity=".55" /></svg>
      <StageControls place="top">
        <Segment floating label="Ansicht" value={view} onChange={setView} options={[{ value: 'plan', label: 'Plan' }, { value: '3d', label: '3D' }]} />
      </StageControls>
    </Stage>
  );
}
```

**Don't:** A plain segment is drawn for the page, not for a picture: on a dark or colourful picture its track and words lose their contrast.

```tsx
import { useState } from 'react';
import { Segment, Stage, StageControls } from './foundation/Design.js';

export default function Example() {
  const [view, setView] = useState('plan');
  return (
    <Stage label="Wochenplan">
      <svg viewBox="0 0 400 160" aria-hidden="true"><rect width="400" height="160" fillOpacity=".55" /></svg>
      <StageControls place="top">
        <Segment small label="Ansicht" value={view} onChange={setView} options={[{ value: 'plan', label: 'Plan' }, { value: '3d', label: '3D' }]} />
      </StageControls>
    </Stage>
  );
}
```

## Accessibility

- `Stage` with `label` is a `region` named by it; the visual itself needs its own text alternative (an `alt`, or `aria-hidden` when the controls and the Inspector say everything).
- `Inspector` is an `<aside>` named by its title (or by `rest.label` while resting). It is not modal: the stage stays usable and the focus stays where it is.
- Escape inside the Inspector closes it. The × is a `CloseButton` with `closeLabel`; with `stops` the grab line is a button with `aria-expanded` and the labels of `stops`.
- A closing Inspector fades its last content out and is inert meanwhile; with reduced motion it goes at once.
- The app gives: `label`, `title`, `closeLabel`, and `stops` labels when it uses them.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves through the stage's controls and the Inspector in source order |
| Escape | Inside the Inspector: closes it |
| Enter, Space | Presses the focused control; on the grab button switches the stop |

## Content

- `Stage label`: what is shown, with its object: "Grundriss Projekt Nord".
- Inspector `title`: the chosen thing ("Küche"), `subtitle` one fact that places it ("Geschoss EG").
- Control labels are one or two words: "EG", "Licht", "Details".

## Props

### Stage

A stage: a photo, a canvas, a map or a 3D view that fills its box, with controls floating on it (Segment floating, SwitchButton floating, `.ds-float`) and an Inspector. Positions its children.

German search terms: Bühne, Karte, Plan, Foto, 3D, Leinwand, Ansicht.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` (required) | `ReactNode` |  | The content. |
| `label` | `string` |  |  |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### StageControls

Controls floating on a stage, at a corner or an edge; they wrap and never cover each other.

German search terms: Steuerung, Bedienelemente, Werkzeuge, Bühne, Zoom.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` (required) | `ReactNode` |  | The content. |
| `place` | `'top' \| 'bottom' \| 'top-end' \| 'bottom-end'` | `'top'` |  |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### Inspector

The details of what is chosen on a stage, beside it, not modal: no scrim, no focus trap, the stage stays usable. On a phone it lies at the bottom (at most half the height, a grab line); from 900 on it floats as a card at the stage's right, --ds-inspector-width wide. Escape inside closes it. `lead`: a mark before the title (an icon chip, a symbol). Closing, the last content fades out (--ds-duration-effects) instead of vanishing. `window`: one panel for several stages of a page, fixed at the window's edge: on a phone above the tab bar and the footer in its stop's height from the first frame (`fit`: as high as its content), the page's scroller ends above it (the stage shrinks with it, its controls stay clear); from 900 at the bottom right, as high as its content and at most half the window (the stage's bars and chips at the top stay free, a long detail scrolls inside). While it is shown `<html data-ds-inspector>` and the stage controls keep clear of it (--ds-inspector-room). `rest`: what the panel shows while nothing is chosen (figures, a hint); the panel then stays and `open` swaps in the details. `stops` (below 900): two heights, the medium (half) and the large one; the grab line becomes a button that switches them. Closing with the focus inside, the focus goes back to what had it before (the chosen object).

German search terms: Details, Eigenschaften, Seitenleiste, Auswahl, Bühne.

| Prop | Type | Default | Description |
|---|---|---|---|
| `open` (required) | `boolean` |  |  |
| `onClose` (required) | `() => void` |  |  |
| `title` (required) | `ReactNode` |  |  |
| `closeLabel` (required) | `string` |  |  |
| `children` (required) | `ReactNode` |  | The content. |
| `subtitle` | `ReactNode` |  |  |
| `lead` | `ReactNode` |  |  |
| `window` | `boolean` |  |  |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |
| `rest` | `{ title?: ReactNode; label?: string; children: ReactNode }` |  | Shown while nothing is chosen (`open` false): a title (optional), its name for assistive technology when there is no title, and the content. |
| `stops` | `{ grow: string; shrink: string }` |  | Two heights below 900; the labels of the grab button (to the large and back). |
| `fit` | `boolean` |  | A window panel below 900 as high as its content instead of its stop's height: only for details that are short and complete at the first paint; one that grows later moves the stage above it. |

## Changes

- v1.32.0: `Inspector`: closing it with the focus inside gives the focus back to what had it before.
- v1.27.0: `Inspector window` below 900: details stand in the stop's height (half the room above the tab bar, `large` 82 %), not the content's, from the first frame; the page's bottom room (`--ds-inspector-block`) is written in the commit that shows the panel (one read of its height), not a frame later by the observer. A detail that fills in after the first paint (photos, an index, a trace) moves neither the panel nor the stage. Short details leave room under them; `fit` keeps a panel as high as its content (only for details complete at the first paint). At rest (`rest`) the panel stays as high as its content.
- v1.27.0: `Inspector window` from 900: at most half the window (`--ds-inspector-max-window`, 50dvh) instead of up to the top bar; a long detail scrolls inside and no longer covers the stage's bar, chips and switches.
- v1.27.0: `Inspector stops`: the grab button shows a pressed state (`--ds-color-bg-pressed`).
- v1.27.0: `Inspector fit` (see above).
- v1.26.0: `Inspector window`: on a phone the panel lies above the tab bar and the footer (it no longer covers them) and the page's scroller ends above it (`.app-shell-main` gets a bottom margin of the panel's height, `--ds-inspector-block` on `<html>`), so a stage that fills the page shrinks with it. From 900 it sits at the bottom right, as high as its content, no longer at the top under the top bar. Head and body have the page margin inside (20, was 16), as `ds-page-margin` asks. `<html data-ds-inspector>` is set in a layout effect (before the paint).
- v1.26.0: `Inspector rest` (`{ title?, label?, children }`: the panel stays while nothing is chosen and shows it; `open` swaps in the details, closing goes back to it without a fade) and `stops` (`{ grow, shrink }`: below 900 a medium and a large height, the grab line a 44 button that switches them, `data-stop="large"`).

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Segment](https://platform-upstream.github.io/app-foundation/components/segment.md)
- [Switch button](https://platform-upstream.github.io/app-foundation/components/switch-button.md)
- [Lightbox](https://platform-upstream.github.io/app-foundation/components/lightbox.md)
- [Page layout](https://platform-upstream.github.io/app-foundation/components/page-layout.md)
- [Key-value](https://platform-upstream.github.io/app-foundation/components/key-value.md)
