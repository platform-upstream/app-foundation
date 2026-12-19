// title: Progress
// description: A share of a whole: value of max (default 1), text above the bar, tone for a budget near its end, thin inside a row.
import { Progress } from '@ds/Design';

export default function Example() {
  return (
    <div className="ds-pane ds-stack">
      <Progress value={616} max={1867} label="Lebensmittel ausgegeben" text="Lebensmittel CHF 616 von 1’867" />
      <Progress value={0.94} tone="warning" label="Ausgehen" text="Ausgehen 94 %" />
      <Progress value={0.62} thin label="Projekt Nord" text="Projekt Nord 62 %" />
    </div>
  );
}
