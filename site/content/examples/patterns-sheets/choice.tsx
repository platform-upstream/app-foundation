// title: A choice in a list sheet
// description: A SelectField shows the value; a tap opens a ListSheet, and a single choice closes it at once.
import { useState } from 'react';
import { ListSheet, SelectField } from '@ds/Design';

const OPTIONS = [
  { value: 'wohnen', label: 'Wohnen' },
  { value: 'energie', label: 'Energie' },
  { value: 'mobilitaet', label: 'Mobilität' },
  { value: 'freizeit', label: 'Freizeit' },
];

export default function Example() {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('energie');
  return (
    <>
      <SelectField label="Kategorie" value={OPTIONS.find((o) => o.value === value)?.label} onOpen={() => setOpen(true)} />
      <ListSheet open={open} onClose={() => setOpen(false)} title="Kategorie" closeLabel="Schliessen" options={OPTIONS} value={value} onChange={(v) => setValue(v as string)} />
    </>
  );
}
