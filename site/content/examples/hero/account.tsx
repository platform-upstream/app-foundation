// title: An account with its balance and jumps
// description: A hero amount in sub, jumps as text actions under the head, the course as a Spark after it.
import { Amount, Hero, Spark, TextAction } from '@ds/Design';
import { toast } from '@ds/toast';

export default function Example() {
  return (
    <div>
      <Hero
        over="Beispielbank · Privatkonto"
        title="Privatkonto"
        sub={<Amount value={8240.1} unit="CHF" hero />}
        jumps={<><TextAction onClick={() => toast('Buchungen')}>Buchungen</TextAction><TextAction onClick={() => toast('Daueraufträge')}>Daueraufträge</TextAction></>}
      />
      <Spark values={[8, 7.6, 8.1, 7.9, 8.4, 8.2, 8.9, 8.24]} area label="Saldo 8 Wochen, zuletzt CHF 8’240" />
    </div>
  );
}
