// title: The search stays, the way back too
import { EmptyState, Search, TextAction } from '@ds/Design';

export default function Example() {
  return (
    <div className="ds-stack">
      <Search value="Heizöl" onChange={() => undefined} placeholder="Belege durchsuchen" clearLabel="Suche leeren" />
      <EmptyState icon="search" text="Kein Beleg passt zu «Heizöl»." action={<TextAction>Suche leeren</TextAction>} />
    </div>
  );
}
