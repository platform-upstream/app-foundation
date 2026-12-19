// title: One sentence, one action
import { Button, EmptyState } from '@ds/Design';

export default function Example() {
  return (
    <EmptyState icon="receipt" title="Noch keine Belege" text="Fotografierte oder hochgeladene Belege erscheinen hier."
      action={<Button variant="primary" icon="scan">Beleg scannen</Button>} />
  );
}
