# Media tiles

> A picture with its title under it (an album, a film, a person), in a sideways Shelf or a TileGrid.

Source: https://platform-upstream.github.io/app-foundation/components/media/

Status: Stable · since v1.24.0 · last changed v1.25.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { MediaTile, Shelf, TileGrid } from './foundation/Design.js';
```

A `MediaTile` is a picture with a title and a subtitle under it, a link or a button as a whole.
A `Shelf` puts tiles in one row that scrolls sideways under its section head; a `TileGrid` puts
them in as many columns as fit.

**Example: A shelf of covers.** Media tiles in a row that scrolls sideways under its section head; badge marks a new one.

```tsx
import { MediaTile, SectionHead, Shelf } from './foundation/Design.js';
import { toast } from './foundation/toast.js';

// A cover: a two-tone gradient with a sun, one hue per title
const cover = (shade: number) => {
  const hue = Math.round(shade * 1200) % 360;
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 70% 62%)"/><stop offset="1" stop-color="hsl(${(hue + 40) % 360} 60% 38%)"/></linearGradient></defs><rect width="120" height="120" fill="url(#g)"/><circle cx="84" cy="36" r="16" fill="#fff" fill-opacity="0.55"/><path d="M0 92 L40 64 L72 86 L120 58 V120 H0 Z" fill="#000" fill-opacity="0.18"/></svg>`)}`;
};

const ALBUMS = ['Morgenlicht', 'Nordwind', 'Stille Stunden', 'Am See', 'Projekt Nord', 'Abendrot'];

export default function Example() {
  return (
    <div>
      <SectionHead title="Zuletzt gehört" />
      <Shelf label="Zuletzt gehört">
        {ALBUMS.map((t, i) => (
          <MediaTile
            key={t}
            art={<img src={cover(0.08 + i * 0.06)} alt="" />}
            title={t}
            subtitle="Album"
            badge={i === 0 ? 'neu' : undefined}
            onClick={() => toast(t)}
          />
        ))}
      </Shelf>
    </div>
  );
}
```

## When to use

- Things people recognise by their picture: albums, books, films, recipes, people.
- A short selection on an overview (recent, suggested): `Shelf` under a `SectionHead`.
- The whole collection on its own page: `TileGrid`.
- A person or an artist: `round`; a poster: `ratio={2 / 3}`; a video still: `ratio={16 / 9}`.

## When not to use

- Entries people find by their name, date or amount: a `Group` of `Row`s (a thumbnail goes in the lead as `IconChip logo` or `PageLead src`).
- A choice with pictures: `ChoiceCards`.
- One-tap entries that start something: `ActionTiles`.
- A single large picture: `Lightbox` (opened from a tile).

**Example: A grid of posters and people.** TileGrid fills as many columns as fit; ratio sets the picture's shape (2/3 a poster), round a person.

```tsx
import { MediaTile, SectionHead, TileGrid } from './foundation/Design.js';
import { toast } from './foundation/toast.js';

// A poster: a two-tone gradient with a sun and hills, one hue per title (as the shelf's covers)
const poster = (n: number) => {
  const hue = (200 + n * 47) % 360;
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 180"><defs><linearGradient id="g" x1="0" y1="0" x2="0.6" y2="1"><stop offset="0" stop-color="hsl(${hue} 65% 64%)"/><stop offset="1" stop-color="hsl(${(hue + 35) % 360} 55% 34%)"/></linearGradient></defs><rect width="120" height="180" fill="url(#g)"/><circle cx="82" cy="52" r="18" fill="#fff" fill-opacity="0.55"/><path d="M0 138 L44 100 L76 126 L120 92 V180 H0 Z" fill="#000" fill-opacity="0.2"/></svg>`)}`;
};
// A portrait: a soft gradient with a head and shoulders
const portrait = (n: number) => {
  const hue = (20 + n * 70) % 360;
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 60% 72%)"/><stop offset="1" stop-color="hsl(${(hue + 30) % 360} 50% 48%)"/></linearGradient></defs><rect width="120" height="120" fill="url(#g)"/><circle cx="60" cy="48" r="20" fill="#fff" fill-opacity="0.7"/><path d="M24 120 C26 88 44 76 60 76 C76 76 94 88 96 120 Z" fill="#fff" fill-opacity="0.7"/></svg>`)}`;
};

const FILMS = ['Die Brücke', 'Winterreise', 'Nachtzug', 'Hafenstadt'];
const PEOPLE = ['Anna Muster', 'Ben Beispiel', 'Cleo Muster'];

export default function Example() {
  return (
    <div>
      <SectionHead title="Filme" count={FILMS.length} />
      <TileGrid label="Filme">
        {FILMS.map((t, i) => (
          <MediaTile key={t} ratio={2 / 3} art={<img src={poster(i)} alt="" />} title={t} subtitle="Film" onClick={() => toast(t)} />
        ))}
      </TileGrid>
      <SectionHead title="Personen" />
      <TileGrid label="Personen">
        {PEOPLE.map((p, i) => (
          <MediaTile key={p} round art={<img src={portrait(i)} alt="" />} title={p} onClick={() => toast(p)} />
        ))}
      </TileGrid>
    </div>
  );
}
```

## Rules

- MUST `media.label` A `Shelf` always has a `label`, a `TileGrid` one when the page has more than one grid; use the section head's words.
- MUST `media.title` Every tile has a `title`; the picture alone does not name it.
- MUST `media.art-alt` The picture in `art` is decorative (`alt=""`), as the title names the tile; never repeat the title in `alt`.
- SHOULD `media.one-ratio` All tiles of one shelf or grid share one `ratio`, so titles line up.
- SHOULD `media.badge-short` A `badge` is one short word or a number ("neu", "3"), on few tiles.
- NEVER `media.own-scroller` No own sideways scroller or grid for tiles: `Shelf` brings snap and edge fade, `TileGrid` the column minimum.

## Do and don't

**Do:** One ratio: pictures and titles stand on one line.

```tsx
import { MediaTile, Shelf } from './foundation/Design.js';
import { toast } from './foundation/toast.js';

// A cover: a two-tone gradient with a sun, one hue per title
const cover = (shade: number) => {
  const hue = Math.round(shade * 1200) % 360;
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 70% 62%)"/><stop offset="1" stop-color="hsl(${(hue + 40) % 360} 60% 38%)"/></linearGradient></defs><rect width="120" height="120" fill="url(#g)"/><circle cx="84" cy="36" r="16" fill="#fff" fill-opacity="0.55"/><path d="M0 92 L40 64 L72 86 L120 58 V120 H0 Z" fill="#000" fill-opacity="0.18"/></svg>`)}`;
};

export default function Example() {
  return (
    <Shelf label="Hörbücher">
      <MediaTile art={<img src={cover(0.1)} alt="" />} title="Nordwind" subtitle="Hörbuch" onClick={() => toast('Nordwind')} />
      <MediaTile art={<img src={cover(0.2)} alt="" />} title="Am See" subtitle="Hörbuch" onClick={() => toast('Am See')} />
      <MediaTile art={<img src={cover(0.3)} alt="" />} title="Abendrot" subtitle="Hörbuch" onClick={() => toast('Abendrot')} />
    </Shelf>
  );
}
```

**Don't:** Three ratios in one shelf: the titles jump up and down.

```tsx
import { MediaTile, Shelf } from './foundation/Design.js';
import { toast } from './foundation/toast.js';

// A cover: a two-tone gradient with a sun, one hue per title
const cover = (shade: number) => {
  const hue = Math.round(shade * 1200) % 360;
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 70% 62%)"/><stop offset="1" stop-color="hsl(${(hue + 40) % 360} 60% 38%)"/></linearGradient></defs><rect width="120" height="120" fill="url(#g)"/><circle cx="84" cy="36" r="16" fill="#fff" fill-opacity="0.55"/><path d="M0 92 L40 64 L72 86 L120 58 V120 H0 Z" fill="#000" fill-opacity="0.18"/></svg>`)}`;
};

export default function Example() {
  return (
    <Shelf label="Hörbücher">
      <MediaTile art={<img src={cover(0.1)} alt="" />} title="Nordwind" subtitle="Hörbuch" onClick={() => toast('Nordwind')} />
      <MediaTile ratio={2 / 3} art={<img src={cover(0.2)} alt="" />} title="Am See" subtitle="Hörbuch" onClick={() => toast('Am See')} />
      <MediaTile ratio={16 / 9} art={<img src={cover(0.3)} alt="" />} title="Abendrot" subtitle="Hörbuch" onClick={() => toast('Abendrot')} />
    </Shelf>
  );
}
```

## Accessibility

- `Shelf` and `TileGrid` render a `<ul>` (named by `label`), each tile in its own `<li>`.
- A tile with `href` is a link, with `onClick` a `<button>`; its name is its title, subtitle and badge.
- The shelf scrolls with a trackpad, a finger or Shift and the wheel; every tile is also reached with Tab, which scrolls it into view.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves to the next tile |
| Enter | Opens a link tile or presses a button tile |
| Space | Presses a button tile |

## Content

- Title: the work's or the person's name, as written by its source.
- Subtitle: one word or a short phrase of kind or source ("Album", "Hörbuch", "2024").
- Badge: lower case, one word ("neu").

## Props

### MediaTile

A picture with its title under it (an album, a book, a film): a link or a button as a whole.

German search terms: Bild, Kachel, Medien, Album, Buch, Film, Cover.

| Prop | Type | Default | Description |
|---|---|---|---|
| `art` (required) | `ReactNode` |  | The picture (an <img>, a cover); `ratio` its shape (1 square, 16/9, 2/3 a poster). |
| `title` (required) | `ReactNode` |  | The title under the picture. |
| `subtitle` | `ReactNode` |  | A muted line under the title (the artist, the year). |
| `ratio` | `number` |  | The picture's width to height (default 1, square). |
| `round` | `boolean` |  | A round picture (a person, an artist). |
| `badge` | `ReactNode` |  | A small mark on the picture's corner (a count, "neu"): text, on its own surface. |
| `href` | `string` |  | Makes the tile a link to this URL. |
| `onClick` | `() => void` |  | Makes the tile a button (or runs with the link). |
| `link` | `TabsLink` |  | The app router's link component for `href`; default a plain <a>. |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### Shelf

A row of media tiles that scrolls sideways (edge fade, snap), under its section head.

German search terms: Regal, Reihe, Karussell, Medien, wischen, seitlich.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` (required) | `string` |  | The list's name for screen readers (usually the section head's words). |
| `children` (required) | `ReactNode` |  | The media tiles, one list item each. |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### TileGrid

Media tiles in as many columns as fit (--ds-media-tile-min).

German search terms: Raster, Kacheln, Galerie, Medien, Bilder.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` (required) | `ReactNode` |  | The media tiles, one list item each. |
| `label` | `string` |  | The list's name for screen readers. |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

## Changes

- v1.25.0: `MediaTile` titles hyphenate.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [List](https://platform-upstream.github.io/app-foundation/components/list.md)
- [Section head](https://platform-upstream.github.io/app-foundation/components/section-head.md)
- [Lightbox](https://platform-upstream.github.io/app-foundation/components/lightbox.md)
- [Icon chip and leads](https://platform-upstream.github.io/app-foundation/components/icon-chip.md)
