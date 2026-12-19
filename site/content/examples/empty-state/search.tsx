// title: No result for a search or filter
// description: Says what to change; no action when the search field itself is the way on.
import { EmptyState } from '@ds/Design';

export default function Example() {
  return <EmptyState icon="search" title="Nichts gefunden" text="Andere Wörter oder weniger Filter versuchen." />;
}
