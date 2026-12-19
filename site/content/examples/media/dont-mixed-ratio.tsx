// title: Mixed ratios in one shelf
import { MediaTile, Shelf } from '@ds/Design';
import { toast } from '@ds/toast';

const cover = (shade: number) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill-opacity="${shade}"/></svg>`)}`;

export default function Example() {
  return (
    <Shelf label="Hörbücher">
      <MediaTile art={<img src={cover(0.1)} alt="" />} title="Nordwind" subtitle="Hörbuch" onClick={() => toast('Nordwind')} />
      <MediaTile ratio={2 / 3} art={<img src={cover(0.2)} alt="" />} title="Am See" subtitle="Hörbuch" onClick={() => toast('Am See')} />
      <MediaTile ratio={16 / 9} art={<img src={cover(0.3)} alt="" />} title="Abendrot" subtitle="Hörbuch" onClick={() => toast('Abendrot')} />
    </Shelf>
  );
}
