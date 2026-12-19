// title: A date, typed or picked
// description: Day, month and year are typed in segments (the digit keypad); the button opens the calendar (a sheet on a phone, a popover from 744) with quick picks. A date after max is an error at once.
import { useState } from 'react';
import { DatePicker } from '@ds/DesignForm';

export default function Example() {
  const [date, setDate] = useState<string | null>('2026-12-06');
  return <DatePicker label="Datum" value={date} onChange={setDate} max="2026-12-19" quick={['today', 'yesterday']} help="Wann die Buchung belastet wurde" />;
}
