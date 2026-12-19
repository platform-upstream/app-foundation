// title: Could not load
// description: The loaded data stays where there is any; the empty state only stands where nothing came.
import { Button, EmptyState } from '@ds/Design';

export default function Example() {
  return (
    <EmptyState icon="alert" title="Konnte nicht laden" text="Der Server antwortet gerade nicht."
      action={<Button icon="refresh">Erneut versuchen</Button>} />
  );
}
