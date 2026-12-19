// title: With an action
// description: One TextAction at the end that resolves the state.
import { useState } from 'react';
import { Banner, TextAction } from '@ds/Design';

export default function Example() {
  const [linked, setLinked] = useState(false);
  return linked
    ? <Banner tone="positive">Das Konto Acme ist wieder verbunden.</Banner>
    : <Banner tone="negative" action={<TextAction onClick={() => setLinked(true)}>Verbinden</TextAction>}>Das Konto Acme ist nicht mehr verbunden. Buchungen ab 3. März fehlen.</Banner>;
}
