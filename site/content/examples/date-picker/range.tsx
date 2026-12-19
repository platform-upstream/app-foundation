// title: A period
// description: Start and end in one frame; in the calendar the first tap sets the start, the second the end. An end before the start is an error at once.
import { useState } from 'react';
import { DateRangePicker, type DateRangeValue } from '@ds/DesignForm';

export default function Example() {
  const [range, setRange] = useState<DateRangeValue | null>({ start: '2026-12-01', end: '2026-12-31' });
  return <DateRangePicker label="Zeitraum" value={range} onChange={setRange} startName="von" endName="bis" />;
}
