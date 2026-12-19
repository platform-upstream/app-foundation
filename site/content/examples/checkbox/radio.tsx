// title: One of a few, with details
// description: RadioGroupField for a choice whose options need a second line or a value at the end.
import { useState } from 'react';
import { IconChip } from '@ds/Design';
import { RadioGroupField } from '@ds/DesignForm';

export default function Example() {
  const [account, setAccount] = useState<string | null>('privat');
  return (
    <RadioGroupField
      label="Konto"
      value={account}
      onChange={setAccount}
      options={[
        { value: 'privat', label: 'Privatkonto', subtitle: 'CH93 •••• 4521', end: '4’812.30', lead: <IconChip icon="wallet" color={2} size="sm" /> },
        { value: 'karte', label: 'Kreditkarte', subtitle: 'Visa •••• 7712', end: '−384.20', lead: <IconChip icon="card" color={7} size="sm" /> },
      ]}
    />
  );
}
