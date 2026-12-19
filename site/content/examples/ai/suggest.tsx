// title: SuggestCard under a row
// description: A suggestion of the AI: what kind, from and to, where it comes from, and two actions. The main action filled, the second a text button.
import { useState } from 'react';
import { Button, Group, Row, SuggestCard } from '@ds/Design';

export default function Example() {
  const [state, setState] = useState<'open' | 'taken' | 'changed'>('open');
  return (
    <Group>
      <Row title="Bahnbillett" subtitle={state === 'taken' ? 'Mobilität › Bahn' : 'Sonstiges'} value="CHF 84.60"
        after={state === 'open' ? (
          <SuggestCard kind="Kategorie" from="Sonstiges" to="Mobilität › Bahn" source="2 Buchungen von Acme Reisen"
            actions={<><Button variant="primary" size="small" onClick={() => setState('taken')}>Übernehmen</Button><Button variant="text" size="small" onClick={() => setState('changed')}>Ändern</Button></>} />
        ) : undefined} />
    </Group>
  );
}
