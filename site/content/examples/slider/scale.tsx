// title: Scale, mark and −/+
// description: scale shows round values under the track, mark a standard in bold, stepper adds −/+ for fine steps.
import { useState } from 'react';
import { Slider } from '@ds/Design';

export default function Example() {
  const [rate, setRate] = useState(15);
  return (
    <Slider
      label="Sparquote"
      value={rate}
      min={0}
      max={40}
      onChange={setRate}
      format={(v) => `${v} %`}
      scale
      mark={20}
      stepper={{ less: 'Ein Prozent weniger', more: 'Ein Prozent mehr' }}
      help="Empfohlen sind 20 % des Lohns."
    />
  );
}
