// title: Part of it failed
// description: What loaded is shown; the Banner counts what failed and offers one action, the failed rows carry their own state.
import { useState } from 'react';
import { Amount, Banner, Group, Row, SectionHead, Status, TextAction } from '@ds/Design';

export default function Example() {
  const [fixed, setFixed] = useState(false);
  return (
    <div className="ds-stack">
      {fixed
        ? <Banner tone="positive" icon="checkCircle">Alle 3 Konten sind aktuell.</Banner>
        : <Banner tone="warning" icon="alert" action={<TextAction onClick={() => setFixed(true)}>Erneut versuchen</TextAction>}>1 von 3 Konten konnte nicht aktualisiert werden.</Banner>}
      <div>
        <SectionHead title="Konten" count={3} />
        <Group>
          <Row title="Privatkonto" subtitle="Beispielbank" value={<Amount value={8240.1} unit="CHF" />} />
          <Row title="Sparkonto" subtitle="Beispielbank" value={<Amount value={21500} unit="CHF" />} />
          <Row title="Kreditkarte" subtitle={fixed ? 'Beispielbank' : <Status tone="warning">Stand 2. Dez.</Status>} value={<Amount value={-640.35} unit="CHF" />} />
        </Group>
      </div>
    </div>
  );
}
