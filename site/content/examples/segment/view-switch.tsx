// title: ViewSwitch
// description: A segment on a phone and an upright tablet, text tabs from the desk breakpoint. Resize the window to see both.
import { useState } from 'react';
import { ViewSwitch } from '@ds/Design';

export default function Example() {
  const [view, setView] = useState('gesamt');
  return (
    <ViewSwitch
      label="Sichten"
      value={view}
      onChange={setView}
      items={[{ value: 'gesamt', label: 'Gesamt' }, { value: 'konten', label: 'Konten' }, { value: 'depot', label: 'Depot' }, { value: 'plan', label: 'Plan' }]}
    />
  );
}
