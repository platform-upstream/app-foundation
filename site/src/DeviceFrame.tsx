// An example in a device: an <iframe> (/frame/?ex=…) at the device's real viewport inside a drawn
// iPhone, iPad or MacBook (own renditions in CSS, no device images). The device is laid out at its
// real size and scaled as a whole to the column and a maximum height; the box it sits in has the
// device's aspect ratio from the first paint, so nothing shifts when it loads. The screen scrolls
// inside, without visible scrollbars.
import { useEffect, useRef, useState, type CSSProperties, type ReactElement } from 'react';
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

/** `message`: posted to the frame on load and on every change (the brand builder's live brand). */
export function DeviceFrame({ example, device, title, message }: { example: string; device: Device; title: string; message?: unknown }) {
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
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / bw));
    ro.observe(el);
    return () => ro.disconnect();
  }, [bw]);
  const style = { '--dw': bw, '--dh': bh } as CSSProperties;
  return (
    <div className="docs-dev" data-device={device} style={style} ref={box}>
      <div className="docs-dev__body" style={{ inlineSize: bw, blockSize: bh, transform: `scale(${scale})`, visibility: scale ? undefined : 'hidden' }}>
        {device === 'phone' && <><i className="docs-dev__key" data-key="action" /><i className="docs-dev__key" data-key="up" /><i className="docs-dev__key" data-key="down" /><i className="docs-dev__key" data-key="power" /></>}
        <div className="docs-dev__lid">
          <div className="docs-dev__screen">
            {spec.bar > 0 && <div className="docs-dev__bar" aria-hidden="true"><span>9:41</span><span className="docs-dev__batt" /></div>}
            {device === 'phone' && <span className="docs-dev__island" aria-hidden="true" />}
            <iframe ref={frame} onLoad={() => { post(); setTimeout(post, 300); }} src={`${BASE}frame/?ex=${encodeURIComponent(example)}`} title={`${title} (${spec.label}, ${spec.width} px wide)`} loading="lazy"
              width={spec.width} height={spec.height} />
          </div>
          {device !== 'phone' && <span className="docs-dev__cam" aria-hidden="true" />}
        </div>
        {device === 'desktop' && <div className="docs-dev__base" aria-hidden="true"><span /></div>}
      </div>
    </div>
  );
}
