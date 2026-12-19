// An example in a device-sized <iframe> (/frame/?ex=…), scaled down to fit the column: the
// example meets a real phone, tablet or desktop viewport (media queries, useBreakpoint). The box
// keeps the device's aspect ratio from the first paint, so nothing shifts when it loads.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { BASE } from './data';

export const DEVICES = {
  phone: { label: 'Phone', width: 390, height: 780 },
  tablet: { label: 'Tablet', width: 820, height: 900 },
  desktop: { label: 'Desktop', width: 1440, height: 900 },
} as const;
export type Device = keyof typeof DEVICES;

export function DeviceFrame({ example, device, title }: { example: string; device: Device; title: string }) {
  const { width, height, label } = DEVICES[device];
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(Math.min(1, el.clientWidth / width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  const style = { '--docs-device-w': `${width}px`, aspectRatio: `${width} / ${height}` } as CSSProperties;
  return (
    <div className="docs-device" data-device={device} style={style} ref={box}>
      <iframe src={`${BASE}frame/?ex=${encodeURIComponent(example)}`} title={`${title} (${label}, ${width} px wide)`} loading="lazy"
        width={width} height={height} style={{ transform: `scale(${scale})` }} />
    </div>
  );
}
