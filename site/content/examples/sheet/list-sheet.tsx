// title: ListSheet, one choice
// description: A tap on an option picks it and closes the sheet. A SelectField opens it and shows the current value.
import { useState } from 'react';
import { ListSheet, SelectField } from '@ds/Design';

const OPTIONS = [
  { value: 'wohnen', label: 'Wohnen', count: 12 },
  { value: 'mobil', label: 'Mobilität', count: 8 },
  { value: 'energie', label: 'Energie', count: 4, hint: 'Strom, Gas, Fernwärme' },
  { value: 'freizeit', label: 'Freizeit', count: 15 },
];

export default function Example() {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('energie');
  const shown = OPTIONS.find((o) => o.value === value)?.label;
  return (
    <>
      <SelectField label="Kategorie" value={shown} onOpen={() => setOpen(true)} />
      <ListSheet open={open} onClose={() => setOpen(false)} title="Kategorie" closeLabel="Schliessen"
        options={OPTIONS} value={value} onChange={(v) => setValue(String(v))} />
    </>
  );
}
