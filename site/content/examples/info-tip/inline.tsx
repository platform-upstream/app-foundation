// title: InfoTip beside a figure
// description: Explains a term that the label cannot hold. The tip has a title and one or two sentences.
import { InfoTip } from '@ds/Design';

export default function Example() {
  return (
    <div className="ds-actions--row">
      <span>Verfügbar: CHF 1’240.50</span>
      <InfoTip label="Was heisst verfügbar?" title="Verfügbar">Kontostand minus geplante Zahlungen bis Monatsende.</InfoTip>
    </div>
  );
}
