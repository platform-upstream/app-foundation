// title: Three figures that matter
import { StatBand } from '@ds/Design';

export default function Example() {
  return (
    <StatBand items={[
      { label: 'Im Eingang', value: 8 },
      { label: 'Diese Woche fällig', value: 2, tone: 'warning' },
      { label: 'Überfällig', value: 1, tone: 'negative' },
    ]} />
  );
}
