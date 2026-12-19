// title: Nothing there yet
// description: Says what will appear here and offers the one action that fills it.
import { Button, EmptyState } from '@ds/Design';

export default function Example() {
  return (
    <div className="ds-pane">
      <EmptyState
        icon="receipt"
        title="Noch keine Belege"
        text="Fotografierte oder hochgeladene Belege erscheinen hier, nach Monat sortiert."
        action={<Button variant="primary" icon="upload">Beleg hochladen</Button>}
      />
    </div>
  );
}
