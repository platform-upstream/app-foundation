// title: Icons by name
// description: Stroke icons from design-icons.ts; size and colour come from the slot they stand in. Without label they are decorative.
import { Icon } from '@ds/Design';

const NAMES = ['calendar', 'receipt', 'wallet', 'mail', 'bell', 'search', 'settings', 'trash'] as const;

export default function Example() {
  return (
    <div className="ds-actions--row">
      {NAMES.map((n) => <Icon key={n} name={n} />)}
      <Icon name="alert" label="Warnung" />
    </div>
  );
}
