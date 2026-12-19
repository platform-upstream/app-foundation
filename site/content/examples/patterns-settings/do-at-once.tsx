// title: A switch that takes effect
import { useState } from 'react';
import { SettingRow, SettingsGroup } from '@ds/Design';

export default function Example() {
  const [compact, setCompact] = useState(true);
  return (
    <SettingsGroup title="Darstellung" id="pset-do">
      <SettingRow kind="switch" label="Kompakte Listen" hint="Mehr Zeilen auf einen Blick" checked={compact} onChange={setCompact} />
    </SettingsGroup>
  );
}
