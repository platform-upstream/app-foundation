// title: Shares and a ring
// description: The parts of one whole with their legend; one share as a ring.
import { ProgressRing, ShareBar } from '@ds/DesignChart';

export default function Example() {
  return (
    <div className="ds-pane ds-stack">
      <ShareBar label="Ausgaben Dezember" parts={[
        { label: 'Wohnen', value: 1850, color: 1 }, { label: 'Lebensmittel', value: 912, color: 3 },
        { label: 'Vorsorge', value: 588, color: 5 }, { label: 'Übriges', value: 410, color: 'neutral' },
      ]} />
      <ProgressRing size="lg" label="Schritte heute" value={6240} max={8000} valueText="6’240 von 8’000">6’240<small>von 8’000</small></ProgressRing>
    </div>
  );
}
