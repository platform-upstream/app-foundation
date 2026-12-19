// title: Every number at once
import { StatBand } from '@ds/Design';

export default function Example() {
  return (
    <StatBand items={[
      { label: 'Im Eingang', value: 8 },
      { label: 'Diese Woche fällig', value: 2, tone: 'warning' },
      { label: 'Überfällig', value: 1, tone: 'negative' },
      { label: 'Abgelegt', value: 214, tone: 'positive' },
      { label: 'Geteilt', value: 12, tone: 'neutral' },
      { label: 'Gelöscht', value: 3, tone: 'negative' },
      { label: 'Entwürfe', value: 5, tone: 'warning' },
    ]} />
  );
}
