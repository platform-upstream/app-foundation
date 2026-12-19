// title: The first start
// description: The page stands as it will later: the head and the section, and in its box what will appear and the one action that starts.
import { Button, EmptyState, SectionHead } from '@ds/Design';

export default function Example() {
  return (
    <div>
      <SectionHead title="Konten" />
      <EmptyState icon="landmark" title="Noch kein Konto" text="Verbundene Konten zeigen hier ihren Stand; die Buchungen kommen jeden Morgen dazu."
        action={<Button variant="primary" icon="plus">Konto verbinden</Button>} />
    </div>
  );
}
