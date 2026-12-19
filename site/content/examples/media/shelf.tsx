// title: A shelf of covers
// description: Media tiles in a row that scrolls sideways under its section head; badge marks a new one.
import { MediaTile, SectionHead, Shelf } from '@ds/Design';
import { toast } from '@ds/toast';

const cover = (shade: number) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill-opacity="${shade}"/><circle cx="60" cy="60" r="30" fill-opacity="0.18"/></svg>`)}`;

const ALBUMS = ['Morgenlicht', 'Nordwind', 'Stille Stunden', 'Am See', 'Projekt Nord', 'Abendrot'];

export default function Example() {
  return (
    <div>
      <SectionHead title="Zuletzt gehört" />
      <Shelf label="Zuletzt gehört">
        {ALBUMS.map((t, i) => (
          <MediaTile
            key={t}
            art={<img src={cover(0.08 + i * 0.06)} alt="" />}
            title={t}
            subtitle="Album"
            badge={i === 0 ? 'neu' : undefined}
            onClick={() => toast(t)}
          />
        ))}
      </Shelf>
    </div>
  );
}
