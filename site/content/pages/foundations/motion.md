---
title: Motion
summary: Short movement only where it carries meaning, durations and easings as tokens, nothing moving under reduced motion.
blurb: Short movement only where it means something.
order: 6
related: [foundations/tokens, patterns/navigation, patterns/loading, accessibility]
---

Motion explains a change of place: the tab mark slides to the chosen tab, a sheet rises from the
edge, a dismissed toast fades. It never decorates. Every movement runs under
`prefers-reduced-motion: no-preference`; with reduced motion the spatial durations become
instant and the press scale 1.

<!-- widget: v-motion-curves -->

<!-- widget: motion -->

## Which token

| Token | Value | For |
|---|---|---|
| `--ds-duration-press`, `-release` | 60 / 150 ms | the press state of a control |
| `--ds-duration-tap` | 120 ms | a quick change of colour after a tap |
| `--ds-duration-fast` | 140 ms | colour follows, page cross-fade, view-transition groups |
| `--ds-duration-button` | 160 ms | button hover and state |
| `--ds-duration-effects` | 210 ms | fades of content (inspector, toast) |
| `--ds-duration-spatial` | 220 ms | the sliding tab mark and sidebar pill |
| `--ds-duration-slow` | 300 ms | larger changes inside a page |
| `--ds-duration-sheet` | 500 ms | a sheet entering |
| `--ds-duration-instant` | 1 ms | "no movement"; a press state also needs `transition: none` |

Easings: `--ds-ease-standard`, `-exit` (leaving), `-spatial` (things that move), `-effects`
(fades), `-press`.

## Navigation by kind

- Tab, segment and page switches on touch happen at once.
- A push or pop lets only the incoming page enter; the shell stays painted in every frame.
- A short cross-fade only with a mouse, outside WebKit (`viewTransition(update, { kind })`).
- A switch inside a page (segment, tabs, chips, search) starts no transition: head, segment and
  search stay and the list changes at once.
- An app names only its content in a view transition, never the scroller or the shell parts.

## No entrance on every load

Content appears where it belongs. An entrance animation runs once per session at most
(`useEntrance` with `once: 'session'`); a second visit of a page shows no animation.

## Reduced motion and transparency

Under `prefers-reduced-motion: reduce` the tab mark, sidebar pill and lens jump, the sheet uses
the short release duration and buttons do not scale. Under `prefers-reduced-transparency` or
more contrast, glass becomes opaque. The matrix runs every route with reduced motion and checks
that nothing keeps running.

## Rules

- MUST `motion.reduced` Put every animation and transition of app CSS under `@media (prefers-reduced-motion: no-preference)`.
- MUST `motion.tokens` Take durations and easings from `--ds-duration-*` and `--ds-ease-*`; raw values fail `design-check`.
- SHOULD `motion.meaning` Animate only a change of place or state the person caused; keep it at or under `--ds-duration-slow` except sheets.
- NEVER `motion.no-entrance` No entrance animation on every page load or every tab switch.
- NEVER `motion.no-shell` Never name, fade or morph the shell parts (top bar, tab bar, sidebar) in a view transition.
