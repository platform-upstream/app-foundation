---
title: Files
group: Inputs
summary: Choose files with a button or drop them anywhere in the window.
blurb: Choose files or drop them on the window.
components: [FileButton, DropHint, CropSheet]
classes: [.ds-drophint, .ds-crop]
related: [components/button, components/toast, patterns/loading]
---

`FileButton` opens the file dialog, `useFileDrop` takes files dropped anywhere in the window and
`DropHint` shows where they go (`./foundation/DesignFile.js`). Both hand over only files that fit
`accept`; the others are named in an error toast, or go to `onReject`. Reading and uploading stay in
the app. `CropSheet` lets the person choose the square part of a picture (a profile picture) and
hands over a JPEG.

<!-- example: files/button -->

## When to use

- Adding documents, photos or an import file.

## When not to use

- Taking a photo with a live preview: the app's own camera page.

## Rules

- MUST `files.button-first` Dropping is an extra: the same files can always be chosen with a button.
- MUST `files.busy` Set `busy` on the button and `disabled` on the drop while an upload runs.
- SHOULD `files.crop` A picture that is shown as a square or a circle goes through `CropSheet`; do not cut out the middle unasked.
- SHOULD `files.accept` Give both the same `accept` and `multiple`.

## Accessibility

- A plain button; the file input is hidden and never a tab stop. `DropHint` is decorative and hidden from screen readers.

## Keyboard

| Key | Action |
|---|---|
| Enter, Space | Open the file dialog |

## Content

- The button says what is added ("Beleg hinzufügen"), not "Datei wählen".
