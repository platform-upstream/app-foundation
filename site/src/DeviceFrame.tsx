// An example in a device: an <iframe> (/frame/?ex=…) at the device's real viewport inside a drawn
// iPhone, iPad or MacBook (own renditions in CSS, no device images). The device is laid out at its
// real size and scaled as a whole; the box it sits in gets its size from CSS alone, so nothing shifts
// when it loads. The screen scrolls inside, without visible scrollbars.
// Two sizes: `fit` (the templates, the brand builder) scales the whole device to the column and a
// height; `readable` (the example switch) never goes below a readable scale (CSS --dev-floor): a
// device too tall for the height cap keeps its width and gets a shorter screen (its top part, the
// page scrolls inside), one too wide for the stage is panned sideways (the caller shows the cue).
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactElement } from 'react';
import { BASE } from './data';

interface Spec { label: string; width: number; height: number; bar: number; body: readonly [number, number] }
/** width/height: the viewport the example meets; bar: the status bar above it; body: the whole device. */
export const DEVICES = {
  phone: { label: 'iPhone', width: 390, height: 797, bar: 47, body: [418, 872] },
  tablet: { label: 'iPad', width: 820, height: 1156, bar: 24, body: [868, 1228] },
  desktop: { label: 'MacBook', width: 1440, height: 900, bar: 0, body: [1662, 984] },
} as const satisfies Record<string, Spec>;
export type Device = keyof typeof DEVICES;

const svg = (d: ReactElement) => <svg className="ds-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>;
/** Icons for the switch (the icon set has no devices). */
export const DEVICE_ICON: Record<Device | 'fit', ReactElement> = {
  fit: svg(<path d="M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4" />),
  phone: svg(<><rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M10.5 5.5h3" /></>),
  tablet: svg(<><rect x="4.5" y="2.5" width="15" height="19" rx="2" /><path d="M11.5 18.5h1" /></>),
  desktop: svg(<><rect x="4" y="4.5" width="16" height="11" rx="1.5" /><path d="M2 19.5h20" /></>),
};

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** `message`: posted to the frame on load and on every change (the brand builder's live brand).
 *  `shell`: the example inside an app page (title and tab bar on the iPhone, sidebar on the wide devices).
 *  `onPan`: told whether the device is wider than its stage (panned sideways).
 *  `hold`: the frame's document is not loaded yet (the example switch holds it while the device
 *  morphs in: loading a page during the morph costs a slow phone its frames); it loads once hold ends
 *  and fades in when it is there. */
export function DeviceFrame({ example, device, title, message, size = 'fit', shell, onPan, hold }: { example: string; device: Device; title: string; message?: unknown; size?: 'fit' | 'readable'; shell?: boolean; onPan?: (pans: boolean) => void; hold?: boolean }) {
  const spec: Spec = DEVICES[device];
  const [bw, bh] = spec.body;
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const json = message === undefined ? null : JSON.stringify(message);
  // The latest message, also for a post that runs later (on load, and once more after it)
  const latest = useRef(json);
  latest.current = json;
  const post = () => { if (latest.current) frame.current?.contentWindow?.postMessage(JSON.parse(latest.current), location.origin); };
  useEffect(post, [json]);
  // The scale from the box's width; the part of the device cut off below (device px) from its height
  const [fit, setFit] = useState({ scale: 0, crop: 0 });
  const pans = useRef<boolean | null>(null);
  const onPanRef = useRef(onPan);
  onPanRef.current = onPan;
  useIsoLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const stage = el.parentElement;
    const measure = () => {
      // The box's own width (not its rect: the switch's morph scales the stage), snapped so the
      // device's drawn width is whole pixels (even edges; never under the floor by a rounding)
      const w = parseFloat(getComputedStyle(el).inlineSize) || el.clientWidth;
      const scale = w ? Math.ceil(w - 0.01) / bw : 0;
      const crop = size === 'readable' && scale ? Math.max(0, Math.round(bh - el.clientHeight / scale)) : 0;
      setFit((f) => (Math.abs(f.scale - scale) < 1e-4 && f.crop === crop ? f : { scale, crop }));
      if (size === 'readable' && stage) {
        const p = stage.scrollWidth > stage.clientWidth + 1;
        if (p !== pans.current) {
          // A device wider than the stage starts at its left edge, where an app's page begins
          if (p) stage.scrollLeft = 0;
          pans.current = p;
          onPanRef.current?.(p);
        }
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (stage) ro.observe(stage);
    return () => { ro.disconnect(); if (pans.current) onPanRef.current?.(false); pans.current = null; };
  }, [bw, bh, size]);
  // Once released, a held frame loads for good (a later hold does not unload it)
  const [released, setReleased] = useState(!hold);
  const held = useRef(!!hold);
  useEffect(() => { if (!hold) setReleased(true); }, [hold]);
  const [loaded, setLoaded] = useState(false);
  const { scale, crop } = fit;
  const style = { '--dw': bw, '--dh': bh, '--crop': `${crop}px` } as CSSProperties;
  // On the iPhone the frame keeps room for the home indicator under the tab bar (its safe area)
  const src = `${BASE}frame/?ex=${encodeURIComponent(example)}${shell ? '&shell=1' : ''}${device === 'phone' ? '&phone=1' : ''}`;
  return (
    <div className="docs-dev" data-device={device} data-size={size} style={style} ref={box}>
      <div className="docs-dev__body" style={{ inlineSize: bw, blockSize: bh - crop, transform: `scale(${scale})`, visibility: scale ? undefined : 'hidden' }}>
        {device === 'phone' && <><i className="docs-dev__key" data-key="action" /><i className="docs-dev__key" data-key="up" /><i className="docs-dev__key" data-key="down" /><i className="docs-dev__key" data-key="power" /></>}
        <div className="docs-dev__lid">
          <div className="docs-dev__screen">
            {spec.bar > 0 && (
              <div className="docs-dev__bar" aria-hidden="true">
                <span>9:41</span>
                <span className="docs-dev__sys">
                  {device === 'phone' && <svg className="docs-dev__signal" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>}
                  <svg className="docs-dev__wifi" viewBox="0 0 16 12"><path d="M8 12 5.6 9.3a3.4 3.4 0 0 1 4.8 0Z" /><path d="M3.9 7.4a5.8 5.8 0 0 1 8.2 0l1.3-1.5a7.8 7.8 0 0 0-10.8 0Z" /><path d="M1.6 4.9a9.1 9.1 0 0 1 12.8 0L16 3.3a11.3 11.3 0 0 0-16 0Z" /></svg>
                  <span className="docs-dev__batt" />
                </span>
              </div>
            )}
            {device === 'phone' && <span className="docs-dev__island" aria-hidden="true" />}
            {device === 'phone' && <span className="docs-dev__home" aria-hidden="true" />}
            <iframe ref={frame} onLoad={() => { if (!released) return; setLoaded(true); post(); setTimeout(post, 300); }} src={released ? src : undefined} title={`${title} (${spec.label}, ${spec.width} px wide)`} loading="lazy"
              width={spec.width} height={spec.height - crop} data-wait={!released || (held.current && !loaded) ? '' : undefined} />
          </div>
          {device !== 'phone' && <span className="docs-dev__cam" aria-hidden="true" />}
        </div>
        {device === 'desktop' && <div className="docs-dev__base" aria-hidden="true"><span /></div>}
      </div>
    </div>
  );
}
