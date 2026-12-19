// title: Bars without words
import { Progress } from '@ds/Design';

export default function Example() {
  return (
    <div className="ds-pane ds-stack">
      <Progress value={0.33} label="Lebensmittel" />
      <Progress value={0.94} tone="warning" label="Ausgehen" />
    </div>
  );
}
