// title: The state as a variant
import { useState } from 'react';
import { Button } from '@ds/Design';

export default function Example() {
  const [on, setOn] = useState(true);
  return <Button variant={on ? 'tinted' : 'secondary'} onClick={() => setOn((v) => !v)}>Leitungen</Button>;
}
