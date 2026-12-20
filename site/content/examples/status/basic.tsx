// title: Status, stamp and badge
// description: Status is a state in its colour (dot or icon and words), pill tints it; Stamp is a framed mark; Badge a count on an icon.
import { Badge, Stamp, Status } from '@ds/Design';

export default function Example() {
  return (
    <div className="ds-stack">
      <div className="ds-actions--row">
        <Status tone="positive" icon="checkCircle">Bezahlt</Status>
        <Status tone="warning">Bald fällig</Status>
        <Status tone="negative">Überfällig</Status>
        <Status tone="neutral">Entwurf</Status>
      </div>
      <div className="ds-actions--row">
        <Status pill tone="accent">Offen</Status>
        <Status pill tone="positive">Im Plan</Status>
        <Status pill tone="warning" icon="clock">2 Tage</Status>
      </div>
      <div className="ds-actions--row">
        <Stamp tone="positive">Bezahlt</Stamp>
        <Stamp tone="negative">Gekündigt</Stamp>
        <Stamp>Projekt Nord</Stamp>
      </div>
      <div className="ds-actions--row">
        <Badge count={7} label="7 neue Dokumente" />
        <Badge count={3} label="3 offene Aufgaben" tone="accent" />
        <Badge count={128} label="128 ungelesen" />
      </div>
    </div>
  );
}
