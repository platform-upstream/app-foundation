// title: The head of a detail
// description: Over-line with its kind, title, sub-line, a state as a Status pill, and the detail's actions.
import { Button, Hero, IconChip, Status } from '@ds/Design';
import { toast } from '@ds/toast';

export default function Example() {
  return (
    <Hero
      over={<><IconChip icon="receipt" color={3} size="sm" /> Rechnung · Energie Nord</>}
      title="Stromrechnung Dezember"
      sub="fällig am 4. Januar"
      tags={<Status pill tone="accent">offen</Status>}
      actions={<><Button icon="share" onClick={() => toast('Geteilt')}>Teilen</Button><Button variant="primary" icon="check" onClick={() => toast('Bezahlt')}>Bezahlt</Button></>}
    />
  );
}
