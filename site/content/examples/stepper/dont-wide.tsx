// title: A stepper for an amount
import { useState } from 'react';
import { Stepper } from '@ds/Design';

export default function Example() {
  const [amount, setAmount] = useState(840);
  return <Stepper label="Betrag" value={amount} min={0} onChange={setAmount} less="Weniger" more="Mehr" text={(v) => `CHF ${v}`} />;
}
