// title: Icon in art
import { useState } from 'react';
import { ChoiceCards, Icon } from '@ds/Design';

export default function Example() {
  const [prio, setPrio] = useState('normal');
  return <ChoiceCards label="Wie wichtig" value={prio} onChange={setPrio} columns={3} options={[{ value: 'tief', art: <Icon name="leaf" />, label: 'Tief' }, { value: 'normal', art: <Icon name="bell" />, label: 'Normal' }, { value: 'hoch', art: <Icon name="flame" />, label: 'Hoch' }]} />;
}
