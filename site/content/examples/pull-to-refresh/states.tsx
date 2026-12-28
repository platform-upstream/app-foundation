// title: The three states
// description: Half pulled, far enough to let go, and while the refresh runs.
import { PullIndicator } from '@ds/Design';

const LABELS = { pull: 'Ziehen zum Aktualisieren', ready: 'Loslassen zum Aktualisieren', busy: 'Aktualisiere' };

export default function Example() {
  return (
    <>
      <PullIndicator pull={40} ready={false} busy={false} labels={LABELS} />
      <PullIndicator pull={72} ready busy={false} labels={LABELS} />
      <PullIndicator pull={72} ready={false} busy labels={LABELS} />
    </>
  );
}
