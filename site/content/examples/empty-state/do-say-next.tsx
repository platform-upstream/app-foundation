// title: Says why and what next
import { Button, EmptyState } from '@ds/Design';

export default function Example() {
  return (
    <EmptyState icon="receipt" title="Noch keine Belege" text="Fotografiere einen Beleg oder lade ein PDF hoch."
      action={<Button variant="tinted" icon="scan">Beleg scannen</Button>} />
  );
}
