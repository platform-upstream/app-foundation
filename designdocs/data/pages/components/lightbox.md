# Lightbox

> Shows one picture large over the page in a modal dialog, with a caption and a close button.

Source: https://platform-upstream.github.io/app-foundation/components/lightbox/

Status: Stable · since v1.24.0 · last changed v1.32.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { Lightbox } from './foundation/Design.js';
```

A `Lightbox` puts one picture over the whole page: a photo, a scanned document, an attachment.
It is a modal `<dialog>` in the top layer, rendered into `document.body`; Escape, the × and a tap
beside the picture close it, and the focus returns to what opened it.

**Example: The open Lightbox.** The picture as large as fits over a dark scrim, the caption under it, the × in the corner. Drawn in place here; in an app it covers the whole window (the code of a real one is under "A picture large over the page").

```tsx
import { CloseButton } from './foundation/Design.js';

// A drawn stand-in for a photo: shapes without colours of their own
const PICTURE = `data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 420'><rect width='640' height='420' fill='white'/><rect width='640' height='420' fill-opacity='.08'/><path d='M0 420 L200 190 L330 320 L450 220 L640 420 Z' fill-opacity='.3'/><circle cx='500' cy='110' r='44' fill-opacity='.2'/></svg>")}`;

// A picture of what <Lightbox open> renders, for this page only: an app never writes this markup.
export default function Example() {
  return (
    <div className="ds-lightbox" inert>
      <CloseButton label="Schliessen" onClick={() => {}} className="ds-lightbox__close" />
      <figure className="ds-lightbox__figure">
        <img src={PICTURE} alt="Baustelle Nord, Blick nach Osten" />
        <figcaption>Baustelle Nord, 12. März</figcaption>
      </figure>
    </div>
  );
}
```

**Example: A picture large over the page.** The tile opens the Lightbox; Escape, the × or a tap beside the picture closes it, and the focus returns to the tile.

```tsx
import { useState } from 'react';
import { Lightbox, MediaTile, TileGrid } from './foundation/Design.js';

// A drawn stand-in for a photo: shapes without colours of their own
const PICTURE = `data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 420'><rect width='640' height='420' fill-opacity='.08'/><path d='M0 420 L200 190 L330 320 L450 220 L640 420 Z' fill-opacity='.3'/><circle cx='500' cy='110' r='44' fill-opacity='.2'/></svg>")}`;

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <TileGrid label="Fotos">
        <MediaTile art={<img src={PICTURE} alt="" />} ratio={640 / 420} title="Baustelle Nord" subtitle="12. März" onClick={() => setOpen(true)} />
      </TileGrid>
      <Lightbox open={open} onClose={() => setOpen(false)} src={PICTURE} alt="Baustelle Nord, Blick nach Osten" caption="Baustelle Nord, 12. März" closeLabel="Schliessen" />
    </>
  );
}
```

## When to use

- A thumbnail (a `MediaTile`, a row lead, a picture in a detail) that the person wants to see large.
- A scan or a photo attached to an entry, opened from a "Beleg ansehen" button.

## When not to use

- A picture with controls on it (a map, a floor plan, a canvas): `Stage` with `StageControls`.
- A document with several pages, text to select or zoom: the app's own viewer page, or the file opened in the browser.
- A gallery to swipe through: a page with a `TileGrid`; the Lightbox shows one picture.
- Text or a form: `Sheet`.

**Example: Opened from a button.** A document scan or an attachment behind a plain action. alt describes the picture, caption adds context under it.

```tsx
import { useState } from 'react';
import { Button, Lightbox } from './foundation/Design.js';

const PICTURE = `data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 420'><rect width='300' height='420' fill-opacity='.06'/><rect x='30' y='40' width='160' height='16' fill-opacity='.4'/><rect x='30' y='90' width='240' height='8' fill-opacity='.2'/><rect x='30' y='110' width='220' height='8' fill-opacity='.2'/><rect x='30' y='130' width='230' height='8' fill-opacity='.2'/><rect x='180' y='360' width='90' height='16' fill-opacity='.4'/></svg>")}`;

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <div className="ds-actions--row">
      <Button icon="file" onClick={() => setOpen(true)}>Beleg ansehen</Button>
      <Lightbox open={open} onClose={() => setOpen(false)} src={PICTURE} alt="Beleg Stromrechnung März, eine Seite" caption="Stromrechnung März · CHF 1’240.50" closeLabel="Schliessen" />
    </div>
  );
}
```

## Rules

- MUST `lightbox.alt` `alt` describes the picture in words ("Baustelle Nord, Blick nach Osten"); it is also the dialog's accessible name.
- MUST `lightbox.close-label` `closeLabel` names the × in the app's language ("Schliessen").
- MUST `lightbox.module-only` A picture over the page is a `Lightbox`, never an own fixed layer or an own `<dialog>` (lint `design/no-raw-dialog`).
- SHOULD `lightbox.caption` `caption` adds what the picture does not show (date, place, amount); it does not repeat `alt`.
- SHOULD `lightbox.size` `src` points to a picture large enough for the screen; the thumbnail stays small.
- NEVER `lightbox.actions` No buttons other than the ×; actions on the picture (delete, share) stay with the entry it belongs to.

## Accessibility

- The dialog is modal (`showModal()`): the page behind is inert, the dialog is named by `alt`.
- The picture keeps its `alt`; `caption` is a `figcaption` under it.
- The × is a `CloseButton` with `closeLabel`; on close the focus returns to the element that had it before.
- The app gives: `alt`, `closeLabel`, and an opener that is a button or a link (`MediaTile onClick`, `Button`).

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves to the × |
| Escape | Closes the lightbox |
| Enter, Space | On the ×: closes it |

## Content

- `alt` says what is on the picture, not "Bild" or the file name.
- `caption` is short and factual: "Stromrechnung März · CHF 1’240.50".

## Props

### Lightbox

A picture large over the page (a modal <dialog>: top layer, Escape and a tap outside close, focus returns). `caption` under it.

German search terms: Bild, Vergrößerung, Vollbild, Foto, Beleg, anzeigen, zoomen.

| Prop | Type | Default | Description |
|---|---|---|---|
| `open` (required) | `boolean` |  | Shown or not; the app owns the state. |
| `onClose` (required) | `() => void` |  | Called on ×, Escape or a tap outside the picture; set `open` to false there. |
| `src` (required) | `string` |  | The picture's URL. |
| `alt` (required) | `string` |  | The picture's alt text, also the dialog's name. |
| `closeLabel` (required) | `string` |  | The close button's name ("Schliessen"). |
| `caption` | `ReactNode` |  | A line under the picture. |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

## Changes

- v1.32.0: `Lightbox` keeps `onClose` in a ref: an inline handler no longer closes, refocuses and reopens it on every render of the parent.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Media tiles](https://platform-upstream.github.io/app-foundation/components/media.md)
- [Sheet](https://platform-upstream.github.io/app-foundation/components/sheet.md)
- [Stage](https://platform-upstream.github.io/app-foundation/components/stage.md)
