// title: Icon in art
import { useState } from 'react';
import { ChoiceCards, Icon } from '@ds/Design';

export default function Example() {
  const [prio, setPrio] = useState('normal');
  return <ChoiceCards label="Wie wichtig" value={prio} onChange={setPrio} columns={3} options={[{ value: 'tief', art: <span><Icon name="leaf" /></span>, label: 'Tief' }, { value: 'normal', art: <span><Icon name="bell" /></span>, label: 'Normal' }, { value: 'hoch', art: <span><Icon name="flame" /></span>, label: 'Hoch' }]} />;
}
