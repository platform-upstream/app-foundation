// title: A grid of posters and people
// description: TileGrid fills as many columns as fit; ratio sets the picture's shape (2/3 a poster), round a person.
import { MediaTile, SectionHead, TileGrid } from '@ds/Design';
import { toast } from '@ds/toast';

// A poster: a two-tone gradient with a sun and hills, one hue per title (as the shelf's covers)
const poster = (n: number) => {
  const hue = (200 + n * 47) % 360;
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 180"><defs><linearGradient id="g" x1="0" y1="0" x2="0.6" y2="1"><stop offset="0" stop-color="hsl(${hue} 65% 64%)"/><stop offset="1" stop-color="hsl(${(hue + 35) % 360} 55% 34%)"/></linearGradient></defs><rect width="120" height="180" fill="url(#g)"/><circle cx="82" cy="52" r="18" fill="#fff" fill-opacity="0.55"/><path d="M0 138 L44 100 L76 126 L120 92 V180 H0 Z" fill="#000" fill-opacity="0.2"/></svg>`)}`;
};
// A portrait: a soft gradient with a head and shoulders
const portrait = (n: number) => {
  const hue = (20 + n * 70) % 360;
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 60% 72%)"/><stop offset="1" stop-color="hsl(${(hue + 30) % 360} 50% 48%)"/></linearGradient></defs><rect width="120" height="120" fill="url(#g)"/><circle cx="60" cy="48" r="20" fill="#fff" fill-opacity="0.7"/><path d="M24 120 C26 88 44 76 60 76 C76 76 94 88 96 120 Z" fill="#fff" fill-opacity="0.7"/></svg>`)}`;
};

const FILMS = ['Die Brücke', 'Winterreise', 'Nachtzug', 'Hafenstadt'];
const PEOPLE = ['Anna Muster', 'Ben Beispiel', 'Cleo Muster'];

export default function Example() {
  return (
    <div>
      <SectionHead title="Filme" count={FILMS.length} />
      <TileGrid label="Filme">
        {FILMS.map((t, i) => (
          <MediaTile key={t} ratio={2 / 3} art={<img src={poster(i)} alt="" />} title={t} subtitle="Film" onClick={() => toast(t)} />
        ))}
      </TileGrid>
      <SectionHead title="Personen" />
      <TileGrid label="Personen">
        {PEOPLE.map((p, i) => (
          <MediaTile key={p} round art={<img src={portrait(i)} alt="" />} title={p} onClick={() => toast(p)} />
        ))}
      </TileGrid>
    </div>
  );
}
