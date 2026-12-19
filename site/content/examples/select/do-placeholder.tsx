// title: A placeholder before the choice
import { useState } from 'react';
import { ListSheet, SelectField } from '@ds/Design';

const ACCOUNTS = [
  { value: 'privat', label: 'Privatkonto' },
  { value: 'spar', label: 'Sparkonto' },
];

export default function Example() {
  const [open, setOpen] = useState(false);
  const [account, setAccount] = useState<string | null>(null);
  return (
    <>
      <SelectField label="Konto" value={ACCOUNTS.find((a) => a.value === account)?.label} placeholder="Konto wählen" onOpen={() => setOpen(true)} />
      <ListSheet open={open} onClose={() => setOpen(false)} title="Konto" closeLabel="Schliessen" options={ACCOUNTS} value={account ?? ''} onChange={(v) => setAccount(String(v))} />
    </>
  );
}
