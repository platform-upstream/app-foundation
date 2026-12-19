// title: Nothing here yet, with the first step
// description: An icon, a title, a sentence and one action that fills the list.
import { Button, EmptyState } from '@ds/Design';

export default function Example() {
  return (
    <EmptyState icon="inbox" title="Alles erledigt" text="Im Eingang liegt nichts mehr. Neue Dokumente erscheinen hier."
      action={<Button variant="tinted" icon="upload">Dokument hochladen</Button>} />
  );
}
