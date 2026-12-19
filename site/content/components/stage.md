---
title: Stage
group: Layout
summary: A picture, map, plan or canvas that fills its box, with floating controls and an inspector.
blurb: A picture or map with floating controls.
components: [Stage, StageControls, Inspector]
classes: [.ds-stage, .ds-stage__controls, .ds-float, .ds-inspector]
related: [components/segment, components/switch-button, components/lightbox, components/page-layout, components/key-value]
---

A `Stage` holds a visual that is the page's subject: a floor plan, a map, a photo, a 3D view. Its
first child (an `img`, `canvas`, `video` or `svg`) fills the box. `StageControls` float on it at a
corner or an edge; `Inspector` shows the details of what is chosen beside it, without a scrim and
without taking the focus away from the stage.

<!-- example: stage/plan -->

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

<!-- example: stage/rest -->

## Rules

- MUST `stage.opaque-controls` Controls on a stage carry their own opaque surface: `Segment floating`, `SwitchButton floating`, buttons with `.ds-float`; never a plain or see-through control on the picture.
- MUST `stage.label` `Stage label` names what the stage shows ("Grundriss Projekt Nord"); it makes the stage a named region.
- MUST `stage.close-label` `Inspector closeLabel` names the × in the app's language.
- SHOULD `stage.controls-few` At most one `StageControls` per corner or edge, with few controls; more tools go into a `Sheet` or the page head.
- SHOULD `stage.fit` `Inspector fit` only for a short detail that is complete at the first paint; a detail that grows later would move the stage.
- NEVER `stage.modal` No scrim and no focus trap for details beside a stage: that is what `Inspector` is for; a modal over the stage is a `Sheet`.
- NEVER `stage.fixed` No own `position: fixed` panel over the stage: use `Inspector window`.

## Do and don't

::: do stage/do-opaque
`Segment floating` keeps its words readable on a dark, light or colourful picture.
:::

::: dont stage/dont-plain
A plain segment is drawn for the page, not for a picture: on a dark or colourful picture its track and words lose their contrast.
:::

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
