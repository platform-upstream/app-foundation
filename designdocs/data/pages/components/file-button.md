# Files

> Choose files with a button or drop them anywhere in the window.

Source: https://platform-upstream.github.io/app-foundation/components/file-button/

Status: Stable · since v1.49.0 · last changed v1.54.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { FileButton, DropHint, CropSheet } from './foundation/DesignFile.js';
```

`FileButton` opens the file dialog, `useFileDrop` takes files dropped anywhere in the window and
`DropHint` shows where they go (`./foundation/DesignFile.js`). Both hand over only files that fit
`accept`; the others are named in an error toast, or go to `onReject`. Reading and uploading stay in
the app. `CropSheet` lets the person choose the square part of a picture (a profile picture) and
hands over a JPEG.

**Example: Choose or drop files.** The button opens the file dialog; files dropped anywhere in the window go the same way.

```tsx
import { useState } from 'react';
import { Group, Row } from './foundation/Design.js';
import { DropHint, FileButton, useFileDrop } from './foundation/DesignFile.js';

const RULES = { accept: '.pdf,image/*', multiple: true } as const;

export default function Example() {
  const [names, setNames] = useState<string[]>([]);
  const add = (files: File[]) => setNames((all) => [...files.map((f) => f.name), ...all].slice(0, 3));
  const { over } = useFileDrop(add, RULES);
  return (
    <>
      <FileButton {...RULES} onFiles={add}>Beleg hinzufügen</FileButton>
      {names.length > 0 && <Group>{names.map((n, i) => <Row key={`${n}-${i}`} title={n} />)}</Group>}
      <DropHint show={over} title="Belege hier ablegen" text="PDF und Bilder" />
    </>
  );
}
```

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

## Props

### FileButton

A button that opens the file dialog and hands over the files that fit. The same file can be chosen again (after an edit, after an error).

German search terms: Datei, hochladen, Upload, auswählen, Anhang, Import, Foto, PDF.

| Prop | Type | Default | Description |
|---|---|---|---|
| `onFiles` (required) | `(files: File[]) => void` |  | Called with the chosen files that fit; never with an empty list. |
| `children` (required) | `ReactNode` |  | The words: what is added ("Beleg hinzufügen"). |
| `variant` | `ButtonVariant` |  | As for `Button` (default secondary). |
| `size` | `'compact' \| 'small'` |  | `compact`: the field height; `small`: a row's end or a section head. |
| `block` | `boolean` |  | As wide as its box (a phone's single main action). |
| `icon` | `IconLike` | `'plus'` | The icon before the words (default a plus). |
| `busy` | `boolean` |  | While the files are read or sent: a spinner, no second choice. |
| `capture` | `'environment' \| 'user'` |  | Opens the camera on a phone: `environment` (back) or `user` (front). |
| `accept` | `string` |  | The types taken, as in the HTML attribute: ".csv,application/pdf,image/*". Without it every type. |
| `multiple` | `boolean` |  | Several files at once. Without it the first is taken and the rest reported. |
| `onReject` | `(rejected: FileRejection[]) => void` |  | Files that were not taken, with the reason. Default: an error toast names them (needs `Toasts`). |
| `text` | `Partial<FileText>` |  | The words of that toast; the rest stays German. |

Also takes the native <button> attributes.

### DropHint

The surface over the window while files are dragged over it, above open sheets too. It takes no pointer events, so the drag never enters or leaves because of it.

German search terms: ablegen, hineinziehen, Drag and Drop, Dateien ziehen, Ablagefläche.

| Prop | Type | Default | Description |
|---|---|---|---|
| `show` (required) | `boolean` |  | `over` of `useFileDrop`. |
| `title` (required) | `ReactNode` |  | What to do ("Dokumente hier ablegen"). |
| `text` | `ReactNode` |  | A line under it: what fits, what happens then ("PDF und Fotos, Paper liest sie"). |
| `icon` | `IconLike` | `'upload'` | The icon (default an upload arrow). |

### CropSheet

Choosing the square part of a picture (a profile picture): drag it, pinch or use the slider.

German search terms: Ausschnitt, zuschneiden, Profilbild, Foto, Bild.

| Prop | Type | Default | Description |
|---|---|---|---|
| `file` (required) | `File \| null` |  | The chosen picture; the sheet is open while there is one. |
| `onClose` (required) | `() => void` |  | Closed without a choice. Set `file` to null there. |
| `onCrop` (required) | `(picture: Blob) => void` |  | The chosen square as a JPEG. Set `file` to null there. |
| `onError` (required) | `() => void` |  | The picture cannot be read (a damaged file, a format the browser does not know). |
| `labels` (required) | `{ title: string; close: string; apply: string; zoom: string; area: string }` |  | The app's words. |
| `size` | `number` | `512` | The side of the result in px (default 512). |
| `round` | `boolean` |  | Shows the round face a profile picture gets; the result stays a square. |

## Changes

- v1.54.0: `CropSheet` (`DesignFile.tsx`): the person chooses the square part of a picture (drag, pinch, slider).

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Button](https://platform-upstream.github.io/app-foundation/components/button.md)
- [Toast](https://platform-upstream.github.io/app-foundation/components/toast.md)
- [Loading](https://platform-upstream.github.io/app-foundation/patterns/loading.md)
