// title: A grid of posters and people
// description: TileGrid fills as many columns as fit; ratio sets the picture's shape (2/3 a poster), round a person.
import { MediaTile, SectionHead, TileGrid } from '@ds/Design';
import { toast } from '@ds/toast';

const picture = (shade: number) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 180"><rect width="120" height="180" fill-opacity="${shade}"/><rect x="20" y="110" width="80" height="10" fill-opacity="0.2"/></svg>`)}`;

const FILMS = ['Die Brücke', 'Winterreise', 'Nachtzug', 'Hafenstadt'];
const PEOPLE = ['Anna Muster', 'Ben Beispiel', 'Cleo Muster'];

export default function Example() {
  return (
    <div>
      <SectionHead title="Filme" count={FILMS.length} />
      <TileGrid label="Filme">
        {FILMS.map((t, i) => (
          <MediaTile key={t} ratio={2 / 3} art={<img src={picture(0.1 + i * 0.07)} alt="" />} title={t} subtitle="Film" onClick={() => toast(t)} />
        ))}
      </TileGrid>
      <SectionHead title="Personen" />
      <TileGrid label="Personen">
        {PEOPLE.map((p, i) => (
          <MediaTile key={p} round art={<img src={picture(0.12 + i * 0.08)} alt="" />} title={p} onClick={() => toast(p)} />
        ))}
      </TileGrid>
    </div>
  );
}
