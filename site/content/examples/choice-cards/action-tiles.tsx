// title: ActionTiles
// description: One-tap entries from templates: a tap runs onSelect at once; no choice stays selected.
import { ActionTiles } from '@ds/Design';
import { toast } from '@ds/toast';

export default function Example() {
  return (
    <ActionTiles
      label="Übliche Mahlzeiten"
      onSelect={(id) => toast(`Eingetragen: ${id}`)}
      items={[
        { id: 'Müesli', title: 'Müesli', numbers: '420 kcal · 14 g', icon: 'wheat' },
        { id: 'Salat', title: 'Salat', numbers: '310 kcal · 22 g', icon: 'leaf' },
        { id: 'Suppe', title: 'Suppe', numbers: '280 kcal · 12 g', icon: 'soup' },
      ]}
    />
  );
}
