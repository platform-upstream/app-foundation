// Choosing and dropping files (app-foundation registry module `design`): FileButton, useFileDrop,
// DropHint and CropSheet (the part of a picture). They hand over the files and say which ones do
// not fit; reading, uploading and
// showing progress stay in the app. A file of its own: only pages that take files load it.
// Registry-owned: do not edit in an application; `frontend-registry check` fails on any change.
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Button, IconChip, Sheet, Slider, type ButtonVariant, type IconLike } from './Design.js';
import { toast } from './toast.js';

/** Why a file was not taken: its type is not in `accept`, only one file is allowed, or it is a folder. */
export type FileRejectReason = 'type' | 'count' | 'folder';
export interface FileRejection { file: File; reason: FileRejectReason }

/** The words of the default message about files that were not taken. */
export interface FileText {
  /** The files have another type than `accept`; `names` as one string, `accept` readable ("PDF, JPG"). */
  type: (names: string, accept: string) => string;
  /** More than one file where one is allowed; the first was taken. */
  count: string;
  folder: (names: string) => string;
}

export const FILE_TEXT_DE: FileText = {
  type: (names, accept) => `${names} passt hier nicht. Erlaubt: ${accept}.`,
  count: 'Hier geht nur eine Datei. Die erste ist übernommen.',
  folder: (names) => `${names} ist ein Ordner. Wähle die Dateien darin.`,
};

// What a browser leaves empty or names differently per system (Windows calls a CSV an Excel file)
const TYPE_OF: Record<string, string> = {
  csv: 'text/csv', pdf: 'application/pdf', json: 'application/json', txt: 'text/plain', xml: 'text/xml',
  heic: 'image/heic', heif: 'image/heif', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml',
};
const parts = (accept: string) => accept.split(',').map((p) => p.trim().toLowerCase()).filter(Boolean);
const extension = (name: string) => /\.([^.]+)$/.exec(name.toLowerCase())?.[1] ?? '';

/** Whether a file fits an `accept` list (".csv", "application/pdf", "image/*"), by its type or,
 *  where the system gives none or another one, by its extension. The file dialog lets people pick
 *  other files too, and a drop knows no `accept`. */
export function fileAccepted(file: Pick<File, 'name' | 'type'>, accept?: string): boolean {
  const list = accept ? parts(accept) : [];
  if (!list.length) return true;
  const ext = extension(file.name);
  const types = [file.type.toLowerCase(), TYPE_OF[ext] ?? ''].filter(Boolean);
  return list.some((p) => {
    if (p === '*/*' || p === '*') return true;
    if (p.startsWith('.')) return file.name.toLowerCase().endsWith(p);
    return types.some((type) => (p.endsWith('/*') ? type.startsWith(p.slice(0, -1)) : type === p));
  });
}

const KINDS: Record<string, string> = { 'image/*': 'Bilder', 'video/*': 'Videos', 'audio/*': 'Audio', 'text/*': 'Text', 'image/jpeg': 'JPG', 'image/svg+xml': 'SVG', 'text/plain': 'TXT' };
/** ".pdf,image/*" as a person reads it: "PDF, Bilder". */
const readable = (accept: string) => [...new Set(parts(accept).map((p) => KINDS[p] ?? p.replace(/^\.|^.*\//, '').toUpperCase()))].join(', ');

function tellRejected(rejected: readonly FileRejection[], accept: string, text: FileText): void {
  const names = (reason: FileRejectReason) => {
    const all = rejected.filter((r) => r.reason === reason).map((r) => `«${r.file.name}»`);
    return all.length > 2 ? `${all.slice(0, 2).join(', ')} +${all.length - 2}` : all.join(', ');
  };
  const lines = [names('type') && text.type(names('type'), readable(accept)), names('folder') && text.folder(names('folder')), names('count') && text.count].filter(Boolean) as string[];
  if (lines.length) toast(lines[0]!, { tone: 'error', detail: lines.slice(1).join(' ') || undefined });
}

export interface FileRules {
  /** The types taken, as in the HTML attribute: ".csv,application/pdf,image/*". Without it every type. */
  accept?: string;
  /** Several files at once. Without it the first is taken and the rest reported. */
  multiple?: boolean;
  /** Files that were not taken, with the reason. Default: an error toast names them (needs `Toasts`). */
  onReject?: (rejected: FileRejection[]) => void;
  /** The words of that toast; the rest stays German. */
  text?: Partial<FileText>;
}

/** Sorts what came in and tells both sides. */
function take(files: readonly File[], folders: ReadonlySet<File>, onFiles: (files: File[]) => void, { accept = '', multiple, onReject, text }: FileRules): void {
  const good: File[] = [];
  const rejected: FileRejection[] = [];
  for (const file of files) {
    if (folders.has(file)) rejected.push({ file, reason: 'folder' });
    else if (!fileAccepted(file, accept)) rejected.push({ file, reason: 'type' });
    else if (!multiple && good.length) rejected.push({ file, reason: 'count' });
    else good.push(file);
  }
  if (rejected.length) { if (onReject) onReject(rejected); else tellRejected(rejected, accept, { ...FILE_TEXT_DE, ...text }); }
  if (good.length) onFiles(good);
}

export interface FileButtonProps extends FileRules, Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'type' | 'onClick'> {
  /** Called with the chosen files that fit; never with an empty list. */
  onFiles: (files: File[]) => void;
  /** The words: what is added ("Beleg hinzufügen"). */
  children: ReactNode;
  /** As for `Button` (default secondary). */
  variant?: ButtonVariant;
  /** `compact`: the field height; `small`: a row's end or a section head. */
  size?: 'compact' | 'small';
  /** As wide as its box (a phone's single main action). */
  block?: boolean;
  /** The icon before the words (default a plus). */
  icon?: IconLike;
  /** While the files are read or sent: a spinner, no second choice. */
  busy?: boolean;
  /** Opens the camera on a phone: `environment` (back) or `user` (front). */
  capture?: 'environment' | 'user';
}

/** A button that opens the file dialog and hands over the files that fit. The same file can be
 *  chosen again (after an edit, after an error). */
export function FileButton({ onFiles, accept, multiple, onReject, text, capture, icon = 'plus', children, ...button }: FileButtonProps) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button icon={icon} {...button} onClick={() => input.current?.click()}>{children}</Button>
      <input ref={input} type="file" hidden tabIndex={-1} accept={accept} multiple={multiple} capture={capture} onChange={(e) => {
        const files = Array.from(e.target.files ?? []);
        e.target.value = ''; // else the same file again is no change and nothing happens
        take(files, new Set(), onFiles, { accept, multiple, onReject, text });
      }} />
    </>
  );
}

export interface UseFileDropOptions extends FileRules {
  /** Takes no files now (an upload runs); a dropped file still never replaces the page. */
  disabled?: boolean;
}

/**
 * Files dropped anywhere in the window. `over` is true while files are dragged over it: show
 * `DropHint` then. It follows the element under the pointer, so it does not flicker over children.
 * One per page; text and images dragged inside the page are left alone.
 *
 *   const { over } = useFileDrop(addFiles, { accept: '.pdf,image/*', multiple: true });
 *   <DropHint show={over} title="Dokumente hier ablegen" />
 */
export function useFileDrop(onFiles: (files: File[]) => void, options: UseFileDropOptions = {}): { over: boolean } {
  const [over, setOver] = useState(false);
  const latest = useRef({ onFiles, options });
  latest.current = { onFiles, options };
  const disabled = Boolean(options.disabled);
  useEffect(() => {
    // The element entered last. The browser sends the next element's dragenter before the old
    // one's dragleave: only a leave from the last entered one leaves the window. (A counter goes
    // wrong when an element disappears during the drag; relatedTarget is empty in Safari.)
    let last: EventTarget | null = null;
    const files = (e: DragEvent) => e.dataTransfer != null && Array.from(e.dataTransfer.types).includes('Files');
    const end = () => { last = null; setOver(false); };
    const enter = (e: DragEvent) => { if (!files(e)) return; e.preventDefault(); last = e.target; if (!disabled) setOver(true); };
    const move = (e: DragEvent) => {
      if (!files(e)) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = disabled ? 'none' : 'copy';
    };
    const leave = (e: DragEvent) => { if (e.target === last) end(); };
    const drop = (e: DragEvent) => {
      end();
      if (!files(e) || !e.dataTransfer) return;
      const taken = e.defaultPrevented; // a drop area inside the page took them
      e.preventDefault();
      if (disabled || taken) return;
      const folders = new Set<File>();
      for (const item of Array.from(e.dataTransfer.items)) {
        const file = item.kind === 'file' && item.webkitGetAsEntry?.()?.isDirectory ? item.getAsFile() : null;
        if (file) folders.add(file);
      }
      const dropped = Array.from(e.dataTransfer.files);
      // A folder comes as a File of its name without a type; getAsFile gives another object for it
      const names = new Set([...folders].map((f) => f.name));
      take(dropped, new Set(dropped.filter((f) => f.type === '' && names.has(f.name))), latest.current.onFiles, latest.current.options);
    };
    // No pointer events come during a drag: one means it is over, however it ended
    const idle = () => { if (last) end(); };
    addEventListener('dragenter', enter);
    addEventListener('dragover', move);
    addEventListener('dragleave', leave);
    addEventListener('drop', drop);
    addEventListener('pointermove', idle);
    return () => {
      removeEventListener('dragenter', enter);
      removeEventListener('dragover', move);
      removeEventListener('dragleave', leave);
      removeEventListener('drop', drop);
      removeEventListener('pointermove', idle);
      setOver(false);
    };
  }, [disabled]);
  return { over };
}

export interface DropHintProps {
  /** `over` of `useFileDrop`. */
  show: boolean;
  /** What to do ("Dokumente hier ablegen"). */
  title: ReactNode;
  /** A line under it: what fits, what happens then ("PDF und Fotos, Paper liest sie"). */
  text?: ReactNode;
  /** The icon (default an upload arrow). */
  icon?: IconLike;
}

/** The surface over the window while files are dragged over it, above open sheets too. It takes no
 *  pointer events, so the drag never enters or leaves because of it. */
export function DropHint({ show, title, text, icon = 'upload' }: DropHintProps) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // The top layer (a popover), else an open modal sheet would lie over it
    const el = ref.current;
    if (!show || !el || typeof el.showPopover !== 'function') return;
    el.setAttribute('popover', 'manual');
    el.showPopover();
  }, [show]);
  if (!show) return null;
  // In the body: a page's own layout rules (gaps between blocks) do not reach it
  return createPortal((
    <div ref={ref} className="ds-drophint" aria-hidden="true">
      <div className="ds-drophint__box">
        <IconChip icon={icon} color="accent" size="lg" />
        <p className="ds-drophint__title">{title}</p>
        {text != null && <p className="ds-drophint__text">{text}</p>}
      </div>
    </div>
  ), document.body);
}

/** Where the middle of the crop lies (shares of the square's side, 0 = the picture's middle) and how
 *  far it is zoomed in (1 = the shorter side fills the square). */
export interface CropView { x: number; y: number; zoom: number }
export const CROP_ZOOM_MAX = 4;

/** Keeps a view inside the picture: no empty edge in the square. */
export function clampCrop({ x, y, zoom }: CropView, width: number, height: number): CropView {
  const z = Math.min(CROP_ZOOM_MAX, Math.max(1, zoom));
  const short = Math.min(width, height);
  const room = (side: number) => Math.max(0, ((side / short) * z - 1) / 2);
  const within = (v: number, max: number) => Math.min(max, Math.max(-max, v)) || 0;
  return { x: within(x, room(width)), y: within(y, room(height)), zoom: z };
}

/** The square of a view in the picture's own pixels. */
export function cropArea({ x, y, zoom }: CropView, width: number, height: number): { left: number; top: number; side: number } {
  const side = Math.min(width, height) / zoom;
  return { left: width / 2 - x * side - side / 2, top: height / 2 - y * side - side / 2, side };
}

export interface CropSheetProps {
  /** The chosen picture; the sheet is open while there is one. */
  file: File | null;
  /** Closed without a choice. Set `file` to null there. */
  onClose: () => void;
  /** The chosen square as a JPEG. Set `file` to null there. */
  onCrop: (picture: Blob) => void;
  /** The picture cannot be read (a damaged file, a format the browser does not know). */
  onError: () => void;
  /** The app's words. */
  labels: { title: string; close: string; apply: string; zoom: string; area: string };
  /** The side of the result in px (default 512). */
  size?: number;
  /** Shows the round face a profile picture gets; the result stays a square. */
  round?: boolean;
}

/** Choosing the square part of a picture (a profile picture): drag it, pinch or use the slider. */
export function CropSheet({ file, onClose, onCrop, onError, labels, size = 512, round }: CropSheetProps) {
  const [source, setSource] = useState<string>();
  const [natural, setNatural] = useState<{ width: number; height: number } | null>(null);
  const [view, setView] = useState<CropView>({ x: 0, y: 0, zoom: 1 });
  const image = useRef<HTMLImageElement>(null);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  useEffect(() => {
    if (!file) return undefined;
    const url = URL.createObjectURL(file);
    setSource(url); setNatural(null); setView({ x: 0, y: 0, zoom: 1 });
    fingers.current.clear();
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const move = (change: (v: CropView) => CropView) => { if (natural) setView((v) => clampCrop(change(v), natural.width, natural.height)); };
  const zoomTo = (v: CropView, zoom: number): CropView => {
    const z = Math.min(CROP_ZOOM_MAX, Math.max(1, zoom));
    return { x: (v.x * z) / v.zoom, y: (v.y * z) / v.zoom, zoom: z }; // the middle stays the middle
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const drag = (e: PointerEvent<HTMLDivElement>) => {
    const from = fingers.current.get(e.pointerId);
    if (!from) return;
    const to = { x: e.clientX, y: e.clientY };
    const side = e.currentTarget.clientWidth;
    const other = [...fingers.current].find(([id]) => id !== e.pointerId)?.[1];
    fingers.current.set(e.pointerId, to);
    const share = other ? 2 : 1; // two fingers move their middle
    const spread = other ? Math.hypot(to.x - other.x, to.y - other.y) / Math.max(1, Math.hypot(from.x - other.x, from.y - other.y)) : 1;
    move((v) => { const z = zoomTo(v, v.zoom * spread); return { ...z, x: z.x + (to.x - from.x) / side / share, y: z.y + (to.y - from.y) / side / share }; });
  };
  const up = (e: PointerEvent<HTMLDivElement>) => { fingers.current.delete(e.pointerId); };
  const keys = (e: KeyboardEvent) => {
    const [x, y] = ({ ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, [number, number]>)[e.key] ?? [0, 0];
    if (!x && !y) return;
    e.preventDefault();
    move((v) => ({ ...v, x: v.x + x * 0.05, y: v.y + y * 0.05 }));
  };
  const apply = () => {
    const pen = Object.assign(document.createElement('canvas'), { width: size, height: size }).getContext('2d');
    if (!pen || !image.current || !natural) return;
    const { left, top, side } = cropArea(view, natural.width, natural.height);
    pen.fillStyle = 'white'; // a transparent picture gets paper, not black
    pen.fillRect(0, 0, size, size);
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(image.current, left, top, side, side, 0, 0, size, size);
    pen.canvas.toBlob((blob) => (blob ? onCrop(blob) : onError()), 'image/jpeg', 0.88);
  };
  const short = natural ? Math.min(natural.width, natural.height) : 1;
  return (
    <Sheet open={file != null} onClose={onClose} title={labels.title} closeLabel={labels.close} foot={<Button variant="primary" block disabled={!natural} onClick={apply}>{labels.apply}</Button>}>
      <div className={`ds-crop${round ? ' ds-crop--round' : ''}`} role="group" aria-label={labels.area} tabIndex={0} data-sheet-no-drag="" onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up} onKeyDown={keys}>
        {source && (
          <img ref={image} src={source} alt="" draggable={false} onError={onError}
            onLoad={(e) => setNatural({ width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight })}
            style={natural
              ? { width: `${(natural.width / short) * view.zoom * 100}%`, height: `${(natural.height / short) * view.zoom * 100}%`, transform: 'translate(-50%, -50%)', marginLeft: `${view.x * 100}%`, marginTop: `${view.y * 100}%` }
              : { visibility: 'hidden' }} />
        )}
      </div>
      <Slider label={labels.zoom} value={view.zoom} min={1} max={CROP_ZOOM_MAX} step={0.1} format={(v) => `${v.toLocaleString(undefined, { maximumFractionDigits: 1 })}×`} onChange={(zoom) => move((v) => zoomTo(v, zoom))} />
    </Sheet>
  );
}
