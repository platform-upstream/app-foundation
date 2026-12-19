// title: SplitView: list beside detail
// description: From 1024 the detail is a box beside the list and the chosen row carries selected. Below it the detail replaces the list (detailOnly), with a way back.
import { useState } from 'react';
import { Group, KeyValue, Row, SplitView, TextAction, useBreakpoint } from '@ds/Design';

const DOCS = [
  { id: 'strom', title: 'Stromrechnung März', amount: 'CHF 1’240.50', from: 'Acme Energie' },
  { id: 'offerte', title: 'Offerte Fenster', amount: 'CHF 3’900.00', from: 'Acme Bau' },
  { id: 'miete', title: 'Mietvertrag Projekt Nord', amount: 'CHF 2’100.00', from: 'Anna Muster' },
];

export default function Example() {
  const [picked, setPicked] = useState('strom');
  const [pushed, setPushed] = useState(false);
  const bp = useBreakpoint();
  const split = bp === 'split' || bp === 'wide';
  const doc = DOCS.find((d) => d.id === picked) ?? DOCS[0]!;
  return (
    <SplitView label="Gewähltes Dokument" detailOnly={pushed && !split}
      list={(
        <Group>
          {DOCS.map((d) => (
            <Row key={d.id} title={d.title} subtitle={d.from} value={d.amount} selected={split && d.id === picked} chevron={!split}
              onClick={() => { setPicked(d.id); setPushed(true); }} />
          ))}
        </Group>
      )}
      detail={(
        <div className="ds-stack">
          {!split && <div><TextAction icon="chevL" onClick={() => setPushed(false)}>Dokumente</TextAction></div>}
          <KeyValue label={doc.title} items={[{ label: 'Absender', value: doc.from }, { label: 'Betrag', value: doc.amount }]} />
        </div>
      )}
    />
  );
}
