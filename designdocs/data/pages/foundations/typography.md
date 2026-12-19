# Typography

> The system font, a fixed type scale from 12 to 34 in px with fixed line heights, tabular figures and a 14 px floor.

Source: https://platform-upstream.github.io/app-foundation/foundations/typography/

Type uses the platform's own face: SF on Apple, Segoe on Windows, Roboto on Android, and on Linux
Inter if the app ships it, then Noto Sans, Liberation Sans, Arial. A brand may name its own face
(Foundations, Brands). Sizes are px, not rem: the design must not change with an app's root font
size, and browser zoom scales px anyway. Larger text is its own setting (`data-text-size="large"`).

## Scale

| Token | Size | Line height token | Line height |
|---|---|---|---|
| `--ds-type-34` | 34px | `--ds-leading-34` | 41px |
| `--ds-type-28` | 28px | `--ds-leading-28` | 34px |
| `--ds-type-22` | 22px | `--ds-leading-22` | 28px |
| `--ds-type-17` | 17px | `--ds-leading-17` | 22px |
| `--ds-type-16` | 16px | `--ds-leading-16` | 22px |
| `--ds-type-15` | 15px |  |  |
| `--ds-type-14` | 14px | `--ds-leading-14` | 20px |
| `--ds-type-12` | 12px | `--ds-leading-12` | 16px |

| Use | Size | Token |
|---|---|---|
| Large title on a phone | 34 | `--ds-largetitle-size` (`--ds-type-34`) |
| Page title on a desktop | 28 in a 56 px head | `--ds-largetitle-size-desk` (`--ds-type-28`) |
| Hero figure, detail title | 22–34 | `--ds-type-22` and up |
| Body, row titles, fields | 16 (15–17) | `--ds-type-16` |
| Section head | 16, semibold | `--ds-section-size`, `--ds-section-weight` |
| Secondary text, labels, help | 14 | `--ds-type-14` |
| Tab labels, badges | 12–13 | the module's small places only |

Every size is `calc(size × --ds-text-scale)` and has its line height `--ds-leading-N`, a fixed px
value per size, not tied to the font. Fields always use 16 so iOS does not zoom into them.

## Weights

`--ds-weight-regular` 400, `-medium` 500, `-semibold` 600, `-bold` 700. Row titles are 500
(`--ds-row-title-weight`), unread 600; section heads 600; the chosen tab label 700. A brand
changes them through the component tokens, not in app CSS.

## Figures

Amounts are always tabular (`font-variant-numeric: tabular-nums`) in `--ds-font-numeric`, so
columns of numbers line up and a changing value does not shift its neighbours. Hero figures may
use the brand's display face.

## Titles

- Titles never hyphenate (`hyphens: manual`): "Wassergebühren" breaks at its own hyphen or not
  at all.
- `LargeTitle` shrinks a long title to 80 % and then gives it its own line; the buttons keep
  their words.
- Density comes from the grid and the width, not from smaller type: body 15–16, secondary text
  at least 14.

## Rules

- MUST `typography.tokens` Set sizes, line heights and weights with `--ds-type-*`, `--ds-leading-*` and `--ds-weight-*`.
- MUST `typography.floor` Keep text at 14 px or more; smaller only in the module's own places (tab labels, badges, counts).
- MUST `typography.tabular` Show amounts and figures with tabular figures (`Amount`, `--ds-font-numeric`).
- SHOULD `typography.rich-not-small` Fit more by layout (columns, a figure with an icon) rather than by smaller type.
- NEVER `typography.no-rem` No rem or em lengths for type in app CSS; the scale is px and the text-size setting scales it.
- NEVER `typography.no-hyphen-titles` No automatic hyphenation in titles and labels.

## Related

- [Brands](https://platform-upstream.github.io/app-foundation/foundations/brands.md)
- [Tokens](https://platform-upstream.github.io/app-foundation/foundations/tokens.md)
- [Numbers](https://platform-upstream.github.io/app-foundation/content/numbers.md)
- [Accessibility](https://platform-upstream.github.io/app-foundation/accessibility.md)
