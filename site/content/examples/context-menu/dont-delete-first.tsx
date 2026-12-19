// title: Delete first, between ordinary entries
import { ContextMenu } from '@ds/Design';

export default function Example() {
  return (
    <div className="ds-actions--row">
      <ContextMenu label="Aktionen für Vertrag Acme" groups={[
        [
          { label: 'Löschen', icon: 'trash', onSelect: () => undefined },
          { label: 'Teilen', icon: 'share', onSelect: () => undefined },
          { label: 'Umbenennen', icon: 'pencil', onSelect: () => undefined },
        ],
      ]} />
    </div>
  );
}
