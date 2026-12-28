// title: Days of the week
// description: Equal columns on one line for a few very short words.
import { useState } from 'react';
import { Chip, ChipRow } from '@ds/Design';

const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

export default function Example() {
  const [days, setDays] = useState<string[]>(['Mo', 'Do']);
  const toggle = (day: string) => setDays(days.includes(day) ? days.filter((d) => d !== day) : [...days, day]);
  return (
    <ChipRow label="Wochentage" equal>
      {DAYS.map((day) => <Chip key={day} selected={days.includes(day)} onClick={() => toggle(day)}>{day}</Chip>)}
    </ChipRow>
  );
}
