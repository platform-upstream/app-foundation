---
title: Lightbox
group: Overlays
summary: Shows one picture large over the page in a modal dialog, with a caption and a close button.
blurb: One picture large over the page.
components: [Lightbox]
classes: [.ds-lightbox]
related: [components/media, components/sheet, components/stage]
---

A `Lightbox` puts one picture over the whole page: a photo, a scanned document, an attachment.
It is a modal `<dialog>` in the top layer, rendered into `document.body`; Escape, the × and a tap
beside the picture close it, and the focus returns to what opened it.

<!-- example: lightbox/open -->

<!-- example: lightbox/receipt -->

## When to use

- A thumbnail (a `MediaTile`, a row lead, a picture in a detail) that the person wants to see large.
- A scan or a photo attached to an entry, opened from a "Beleg ansehen" button.

## When not to use

- A picture with controls on it (a map, a floor plan, a canvas): `Stage` with `StageControls`.
- A document with several pages, text to select or zoom: the app's own viewer page, or the file opened in the browser.
- A gallery to swipe through: a page with a `TileGrid`; the Lightbox shows one picture.
- Text or a form: `Sheet`.

<!-- example: lightbox/button -->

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
