// title: Tones and sizes
// description: Neutral by default; accent sets one action apart, negative is for deleting. size="sm" is 32 visible with the same 44 target.
import { IconButton } from '@ds/Design';

export default function Example() {
  return (
    <div className="ds-stack">
      <div className="ds-actions--row">
        <IconButton icon="pencil" label="Bearbeiten" />
        <IconButton icon="share" label="Teilen" />
        <IconButton icon="plus" label="Hinzufügen" tone="accent" />
        <IconButton icon="trash" label="Löschen" tone="negative" />
      </div>
      <div className="ds-actions--row">
        <IconButton icon="pencil" label="Bearbeiten" size="sm" />
        <IconButton icon="ellipsis" label="Mehr Aktionen" size="sm" />
      </div>
    </div>
  );
}
