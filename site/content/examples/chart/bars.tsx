// title: Columns with a goal
// description: The last column in full colour, its name and value above; finger, mouse and arrow keys read the others.
import { Bars } from '@ds/DesignChart';

const STEPS = [6240, 9120, 4380, 11020, 7650, 8890, 7240];
const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

export default function Example() {
  return (
    <div className="ds-pane">
      <Bars label="Schritte je Tag" goal={{ value: 8000, label: 'Ziel 8’000' }} items={STEPS.map((value, i) => ({ value, label: DAYS[i] ?? '' }))} />
    </div>
  );
}
