// title: Skeleton variants
// description: text (a line, width as a share), hero (a large figure), chip (a lead), block (fills its box). They are hidden from assistive technology.
import { Skeleton } from '@ds/Design';

export default function Example() {
  return (
    <div className="ds-pane" role="status" aria-label="Übersicht wird geladen">
      <div className="ds-stack">
        <Skeleton variant="hero" width="40%" />
        <Skeleton width="70%" />
        <Skeleton width="55%" />
        <Skeleton variant="chip" />
      </div>
    </div>
  );
}
