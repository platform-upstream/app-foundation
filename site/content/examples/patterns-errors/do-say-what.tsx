// title: What failed and the way out
import { Button, EmptyState } from '@ds/Design';

export default function Example() {
  return (
    <EmptyState icon="alert" title="Konnte nicht laden" text="Die Belege sind gerade nicht erreichbar."
      action={<Button icon="refresh">Erneut versuchen</Button>} />
  );
}
