// title: Choice with pictures
// description: A radio group of tiles; the chosen tile is tinted with a check. Arrow keys move the choice.
import { useState } from 'react';
import { ChoiceCards } from '@ds/Design';

export default function Example() {
  const [symbol, setSymbol] = useState('haus');
  return (
    <ChoiceCards
      label="Symbol"
      value={symbol}
      onChange={setSymbol}
      columns={4}
      options={[
        { value: 'haus', art: '🏠', label: 'Haus' },
        { value: 'auto', art: '🚗', label: 'Auto' },
        { value: 'reise', art: '✈️', label: 'Reise' },
        { value: 'essen', art: '🍽️', label: 'Essen' },
      ]}
    />
  );
}
