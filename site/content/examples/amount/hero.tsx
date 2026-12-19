// title: A hero amount
// description: hero sets the amount large, for the balance at the head of an account.
import { useState } from 'react';
import { Amount, Button } from '@ds/Design';

export default function Example() {
  const [masked, setMasked] = useState(false);
  return (
    <div className="ds-stack">
      <Amount value={18240.1} unit="CHF" hero masked={masked} />
      <div className="ds-actions--row">
        <Button size="compact" icon="eyeOff" onClick={() => setMasked((m) => !m)}>{masked ? 'Beträge zeigen' : 'Beträge verbergen'}</Button>
      </div>
    </div>
  );
}
