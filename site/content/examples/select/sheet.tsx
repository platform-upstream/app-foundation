// title: SelectField with a list sheet
// description: Looks like a field, is a button; the ListSheet holds the options with counts and hints and closes on pick.
import { useState } from 'react';
import { ListSheet, SelectField } from '@ds/Design';

const CATEGORIES = [
  { value: 'energie', label: 'Energie', count: 12 },
  { value: 'versicherung', label: 'Versicherung', count: 4, hint: 'Haftpflicht, Hausrat' },
  { value: 'wohnen', label: 'Wohnen', count: 9 },
  { value: 'mobilitaet', label: 'Mobilität', count: 7 },
];

export default function Example() {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState('energie');
  return (
    <>
      <SelectField label="Kategorie" value={CATEGORIES.find((c) => c.value === category)?.label} onOpen={() => setOpen(true)} />
      <ListSheet open={open} onClose={() => setOpen(false)} title="Kategorie" closeLabel="Schliessen" options={CATEGORIES} value={category} onChange={(v) => setCategory(String(v))} />
    </>
  );
}
