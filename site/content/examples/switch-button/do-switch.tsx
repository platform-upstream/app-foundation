// title: The state on the switch
import { useState } from 'react';
import { SwitchButton } from '@ds/Design';

export default function Example() {
  const [on, setOn] = useState(true);
  return <SwitchButton checked={on} onChange={setOn}>Leitungen</SwitchButton>;
}
