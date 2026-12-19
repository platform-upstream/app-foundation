// title: Mixed ratios in one shelf
import { MediaTile, Shelf } from '@ds/Design';
import { toast } from '@ds/toast';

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
