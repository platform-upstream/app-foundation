// title: The open Lightbox
// description: The picture as large as fits over a dark scrim, the caption under it, the × in the corner. Drawn in place here; in an app it covers the whole window (the code of a real one is under "A picture large over the page").
// layout: open
import { CloseButton } from '@ds/Design';

// A drawn stand-in for a photo: shapes without colours of their own
const PICTURE = `data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 420'><rect width='640' height='420' fill='white'/><rect width='640' height='420' fill-opacity='.08'/><path d='M0 420 L200 190 L330 320 L450 220 L640 420 Z' fill-opacity='.3'/><circle cx='500' cy='110' r='44' fill-opacity='.2'/></svg>")}`;

// A picture of what <Lightbox open> renders, for this page only: an app never writes this markup.
export default function Example() {
  return (
    <div className="ds-lightbox" inert>
      <CloseButton label="Schliessen" onClick={() => {}} className="ds-lightbox__close" />
      <figure className="ds-lightbox__figure">
        <img src={PICTURE} alt="Baustelle Nord, Blick nach Osten" />
        <figcaption>Baustelle Nord, 12. März</figcaption>
      </figure>
    </div>
  );
}
