// title: A date without calendar
// description: A birthday or a date far back is typed faster than paged to.
import { useState } from 'react';
import { DateField } from '@ds/DesignForm';

export default function Example() {
  const [date, setDate] = useState<string | null>(null);
  return <DateField label="Geburtstag" value={date} onChange={setDate} max="2026-12-19" />;
}
