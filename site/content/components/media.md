---
title: Media tiles
group: Lists
summary: A picture with its title under it (an album, a film, a person), in a sideways Shelf or a TileGrid.
blurb: A picture with its title under it.
components: [MediaTile, Shelf, TileGrid]
classes: [.ds-media, .ds-media__art, .ds-media__art--round, .ds-media__badge, .ds-media__title, .ds-media__sub, .ds-shelf, .ds-tilegrid]
related: [components/list, components/section-head, components/lightbox, components/icon-chip]
---

A `MediaTile` is a picture with a title and a subtitle under it, a link or a button as a whole.
A `Shelf` puts tiles in one row that scrolls sideways under its section head; a `TileGrid` puts
them in as many columns as fit.

<!-- example: media/shelf -->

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

<!-- example: media/grid -->

## Rules

- MUST `media.label` A `Shelf` always has a `label`, a `TileGrid` one when the page has more than one grid; use the section head's words.
- MUST `media.title` Every tile has a `title`; the picture alone does not name it.
- MUST `media.art-alt` The picture in `art` is decorative (`alt=""`), as the title names the tile; never repeat the title in `alt`.
- SHOULD `media.one-ratio` All tiles of one shelf or grid share one `ratio`, so titles line up.
- SHOULD `media.badge-short` A `badge` is one short word or a number ("neu", "3"), on few tiles.
- NEVER `media.own-scroller` No own sideways scroller or grid for tiles: `Shelf` brings snap and edge fade, `TileGrid` the column minimum.

## Do and don't

::: do media/do-one-ratio
One ratio: pictures and titles stand on one line.
:::

::: dont media/dont-mixed-ratio
Three ratios in one shelf: the titles jump up and down.
:::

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
