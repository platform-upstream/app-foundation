// title: Delete last, in its own group
import { ContextMenu } from '@ds/Design';

export default function Example() {
  return (
    <div className="ds-actions--row">
      <ContextMenu label="Aktionen für Vertrag Acme" groups={[
        [
          { label: 'Teilen', icon: 'share', onSelect: () => undefined },
          { label: 'Umbenennen', icon: 'pencil', onSelect: () => undefined },
        ],
        [{ label: 'Löschen', icon: 'trash', tone: 'negative', onSelect: () => undefined }],
      ]} />
    </div>
  );
}
