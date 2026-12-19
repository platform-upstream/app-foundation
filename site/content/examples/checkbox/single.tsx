// title: A confirmation and a set of options
// description: The whole row is the target (44 px or more); the box is 24 px.
import { useState } from 'react';
import { CheckboxField, CheckboxGroupField } from '@ds/DesignForm';

export default function Example() {
  const [done, setDone] = useState(false);
  const [options, setOptions] = useState<string[]>(['beleg']);
  return (
    <>
      <CheckboxGroupField
        label="Optionen"
        value={options}
        onChange={setOptions}
        options={[
          { value: 'beleg', label: 'Beleg aufbewahren', subtitle: '10 Jahre, für die Steuer' },
          { value: 'teilen', label: 'Mit Partner teilen' },
          { value: 'steuer', label: 'Steuerlich absetzbar' },
        ]}
      />
      <CheckboxField label="Beleg ist vollständig" subtitle="Betrag, Datum und Händler sind lesbar" checked={done} onChange={setDone} />
    </>
  );
}
