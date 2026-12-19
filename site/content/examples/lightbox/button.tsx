// title: Opened from a button
// description: A document scan or an attachment behind a plain action. alt describes the picture, caption adds context under it.
import { useState } from 'react';
import { Button, Lightbox } from '@ds/Design';

const PICTURE = `data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 420'><rect width='300' height='420' fill-opacity='.06'/><rect x='30' y='40' width='160' height='16' fill-opacity='.4'/><rect x='30' y='90' width='240' height='8' fill-opacity='.2'/><rect x='30' y='110' width='220' height='8' fill-opacity='.2'/><rect x='30' y='130' width='230' height='8' fill-opacity='.2'/><rect x='180' y='360' width='90' height='16' fill-opacity='.4'/></svg>")}`;

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <div className="ds-actions--row">
      <Button icon="file" onClick={() => setOpen(true)}>Beleg ansehen</Button>
      <Lightbox open={open} onClose={() => setOpen(false)} src={PICTURE} alt="Beleg Stromrechnung März, eine Seite" caption="Stromrechnung März · CHF 1’240.50" closeLabel="Schliessen" />
    </div>
  );
}
