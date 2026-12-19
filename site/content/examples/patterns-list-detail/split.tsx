// title: One list, two layouts
// description: From 1024 the detail stands beside the list and the shown row carries selected. Below, a tap pushes the detail in place of the list, with Back named after the list.
import { useState } from 'react';
import { Amount, Group, Hero, KeyValue, Row, SplitView, Status, TextAction, useBreakpoint } from '@ds/Design';

const BILLS = [
  { id: 'strom', title: 'Stromrechnung', from: 'Acme Energie', due: '31. Dez. 2026', amount: 1240.5, open: true },
  { id: 'nebenkosten', title: 'Nebenkosten', from: 'Anna Muster', due: '15. Jan. 2027', amount: 480, open: true },
  { id: 'tv', title: 'Radio und TV', from: 'Acme Medien', due: '30. Nov. 2026', amount: 195.9, open: false },
];

export default function Example() {
  const [picked, setPicked] = useState('strom');
  const [pushed, setPushed] = useState(false);
  const bp = useBreakpoint();
  const split = bp === 'split' || bp === 'wide';
  const bill = BILLS.find((b) => b.id === picked) ?? BILLS[0]!;
  return (
    <SplitView label="Gewählte Rechnung" detailOnly={pushed && !split}
      list={(
        <Group label="Rechnungen">
          {BILLS.map((b) => (
            <Row key={b.id} title={b.title} subtitle={`Fällig am ${b.due}`} value={<Amount value={b.amount} unit="CHF" />}
              selected={split && b.id === picked} onClick={() => { setPicked(b.id); setPushed(true); }} />
          ))}
        </Group>
      )}
      detail={(
        <div className="ds-stack">
          {!split && <div><TextAction icon="chevL" onClick={() => setPushed(false)}>Rechnungen</TextAction></div>}
          <Hero over="Rechnung" title={bill.title} sub={bill.from}
            tags={bill.open ? <Status pill tone="warning">Offen</Status> : <Status pill tone="positive">Bezahlt</Status>} />
          <KeyValue label="Eckdaten" items={[
            { label: 'Betrag', value: <Amount value={bill.amount} unit="CHF" /> },
            { label: 'Fällig am', value: bill.due },
            { label: 'Konto', value: 'Privatkonto' },
          ]} />
        </div>
      )}
    />
  );
}
