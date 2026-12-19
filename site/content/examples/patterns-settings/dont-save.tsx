// title: A Save button under the switches
import { useState } from 'react';
import { Button, ButtonRow, SettingRow, SettingsGroup } from '@ds/Design';

export default function Example() {
  const [compact, setCompact] = useState(true);
  return (
    <div className="ds-stack">
      <SettingsGroup title="Listen" id="pset-dont">
        <SettingRow kind="switch" label="Kompakte Listen" hint="Mehr Zeilen auf einen Blick" checked={compact} onChange={setCompact} />
      </SettingsGroup>
      <ButtonRow>
        <Button variant="primary">Einstellungen speichern</Button>
      </ButtonRow>
    </div>
  );
}
