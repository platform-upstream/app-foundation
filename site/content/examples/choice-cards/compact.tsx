// title: Compact with icons, hints and an empty answer
// description: compact tiles show the word and a small hint; allowEmpty lets a second tap clear the choice.
import { useState } from 'react';
import { ChoiceCards } from '@ds/Design';

export default function Example() {
  const [effort, setEffort] = useState<string | null>(null);
  return (
    <ChoiceCards
      compact
      allowEmpty
      label="Aufwand"
      value={effort}
      onChange={setEffort}
      columns={3}
      options={[
        { value: 'kurz', icon: 'timer', label: 'Kurz', hint: 'nebenbei' },
        { value: 'mittel', icon: 'clock', label: 'Mittel', hint: 'ein Block' },
        { value: 'lang', icon: 'calendar', label: 'Lang', hint: 'ein Tag' },
      ]}
    />
  );
}
