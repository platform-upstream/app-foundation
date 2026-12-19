# Motion

> Short movement only where it carries meaning, durations and easings as tokens, nothing moving under reduced motion.

Source: https://platform-upstream.github.io/app-foundation/foundations/motion/

Motion explains a change of place: the tab mark slides to the chosen tab, a sheet rises from the
edge, a dismissed toast fades. It never decorates. Every movement runs under
`prefers-reduced-motion: no-preference`; with reduced motion the spatial durations become
instant and the press scale 1.

Each easing as a graph with a moving dot and ball (slowed down to read):

| Token | Curve |
|---|---|
| `--ds-ease-standard` | cubic-bezier(0.32, 0.72, 0, 1) |
| `--ds-ease-exit` | cubic-bezier(0.4, 0, 1, 1) |
| `--ds-ease-press` | cubic-bezier(0.16, 1, 0.3, 1) |
| `--ds-ease-spatial` | linear(0, 0.025, 0.087, 0.171, 0.264, 0.358, 0.45, 0.535, 0.612, 0.68, 0.739, 0.79, 0.833, 0.868, 0.897, 0.921, 0.94, 0.955, 0.967, 0.976, 0.984, 0.989, 0.993, 0.996, 1) |
| `--ds-ease-effects` | linear(0, 0.049, 0.157, 0.284, 0.41, 0.525, 0.623, 0.705, 0.771, 0.824, 0.866, 0.898, 0.923, 0.942, 0.957, 0.968, 0.976, 0.982, 0.987, 0.99, 0.993, 0.995, 0.996, 0.997, 1) |
| `--ds-ease-lens` | linear(0, 0.21 6%, 0.58 14%, 0.88 23%, 1.04 33%, 1.07 40%, 1.04 50%, 1.005 62%, 0.996 75%, 1) |

*Takeaway:* entrances decelerate, exits accelerate, the lens springs past its end and settles; reduced motion stops them.

| Token | Value | Reduced motion |
|---|---|---|
| `--ds-ease-standard` | cubic-bezier(0.32, 0.72, 0, 1) |  |
| `--ds-ease-exit` | cubic-bezier(0.4, 0, 1, 1) |  |
| `--ds-ease-press` | cubic-bezier(0.16, 1, 0.3, 1) |  |
| `--ds-ease-spatial` | linear(0, 0.025, 0.087, 0.171, 0.264, 0.358, 0.45, 0.535, 0.612, 0.68, 0.739, 0.79, 0.833, 0.868, 0.897, 0.921, 0.94, 0.955, 0.967, 0.976, 0.984, 0.989, 0.993, 0.996, 1) |  |
| `--ds-ease-effects` | linear(0, 0.049, 0.157, 0.284, 0.41, 0.525, 0.623, 0.705, 0.771, 0.824, 0.866, 0.898, 0.923, 0.942, 0.957, 0.968, 0.976, 0.982, 0.987, 0.99, 0.993, 0.995, 0.996, 0.997, 1) |  |
| `--ds-ease-lens` | linear(0, 0.21 6%, 0.58 14%, 0.88 23%, 1.04 33%, 1.07 40%, 1.04 50%, 1.005 62%, 0.996 75%, 1) |  |
| `--ds-duration-instant` | 1ms |  |
| `--ds-duration-press` | 60ms |  |
| `--ds-duration-tap` | 120ms |  |
| `--ds-duration-fast` | 140ms |  |
| `--ds-duration-release` | 150ms |  |
| `--ds-duration-button` | 160ms |  |
| `--ds-duration-effects` | 210ms |  |
| `--ds-duration-spatial` | 220ms | 1ms |
| `--ds-duration-slow` | 300ms |  |
| `--ds-duration-sheet` | 500ms | 150ms |
| `--ds-duration-lens` | 520ms | 1ms |
| `--ds-duration-fade-out` | 600ms |  |
| `--ds-duration-spin` | 800ms |  |
| `--ds-duration-ki` | 3200ms |  |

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

## Related

- [Tokens](https://platform-upstream.github.io/app-foundation/foundations/tokens.md)
- [Navigation](https://platform-upstream.github.io/app-foundation/patterns/navigation.md)
- [Loading](https://platform-upstream.github.io/app-foundation/patterns/loading.md)
- [Accessibility](https://platform-upstream.github.io/app-foundation/accessibility.md)
