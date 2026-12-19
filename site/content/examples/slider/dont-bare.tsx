// title: A bare number
import { useState } from 'react';
import { Slider } from '@ds/Design';

export default function Example() {
  const [rate, setRate] = useState(20);
  return <Slider label="Sparquote" value={rate} min={0} max={40} onChange={setRate} />;
}
