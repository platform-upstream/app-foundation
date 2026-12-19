// title: Icon in icon
import { useState } from 'react';
import { ChoiceCards } from '@ds/Design';

export default function Example() {
  const [prio, setPrio] = useState('normal');
  return <ChoiceCards label="Wie wichtig" value={prio} onChange={setPrio} columns={3} options={[{ value: 'tief', icon: 'leaf', label: 'Tief' }, { value: 'normal', icon: 'bell', label: 'Normal' }, { value: 'hoch', icon: 'flame', label: 'Hoch' }]} />;
}
