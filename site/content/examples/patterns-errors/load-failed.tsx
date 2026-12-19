// title: A box that could not load
// description: The section head stays; in the box's place a sentence says what failed and Erneut versuchen tries again with a busy button.
import { useState } from 'react';
import { Amount, Button, EmptyState, Group, Row, SectionHead } from '@ds/Design';

export default function Example() {
  const [state, setState] = useState<'failed' | 'busy' | 'ok'>('failed');
  const retry = () => {
    setState('busy');
    setTimeout(() => setState('ok'), 900);
  };
  return (
    <div>
      <SectionHead title="Offene Rechnungen" />
      {state === 'ok' ? (
        <Group>
          <Row title="Stromrechnung" subtitle="Fällig am 31. Dez." value={<Amount value={1240.5} unit="CHF" />} />
          <Row title="Nebenkosten" subtitle="Fällig am 15. Jan." value={<Amount value={480} unit="CHF" />} />
        </Group>
      ) : (
        <EmptyState icon="alert" title="Konnte nicht laden" text="Die Rechnungen sind gerade nicht erreichbar. Deine Daten sind nicht verloren."
          action={<Button icon="refresh" busy={state === 'busy'} onClick={retry}>Erneut versuchen</Button>} />
      )}
    </div>
  );
}
