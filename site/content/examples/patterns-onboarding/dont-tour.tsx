// title: A welcome with a tour
import { Button, ButtonRow, EmptyState } from '@ds/Design';

export default function Example() {
  return (
    <EmptyState icon="rocket" title="Willkommen!" text="Entdecke alle Funktionen in einer kurzen Tour in 5 Schritten."
      action={<ButtonRow><Button>Später</Button><Button variant="primary">Tour starten</Button></ButtonRow>} />
  );
}
