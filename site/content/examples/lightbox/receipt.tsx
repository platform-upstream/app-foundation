// title: A picture large over the page
// description: The tile opens the Lightbox; Escape, the × or a tap beside the picture closes it, and the focus returns to the tile.
import { useState } from 'react';
import { Lightbox, MediaTile, TileGrid } from '@ds/Design';

// A drawn stand-in for a photo: shapes without colours of their own
const PICTURE = `data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 420'><rect width='640' height='420' fill-opacity='.08'/><path d='M0 420 L200 190 L330 320 L450 220 L640 420 Z' fill-opacity='.3'/><circle cx='500' cy='110' r='44' fill-opacity='.2'/></svg>")}`;

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <TileGrid label="Fotos">
        <MediaTile art={<img src={PICTURE} alt="" />} ratio={640 / 420} title="Baustelle Nord" subtitle="12. März" onClick={() => setOpen(true)} />
      </TileGrid>
      <Lightbox open={open} onClose={() => setOpen(false)} src={PICTURE} alt="Baustelle Nord, Blick nach Osten" caption="Baustelle Nord, 12. März" closeLabel="Schliessen" />
    </>
  );
}
