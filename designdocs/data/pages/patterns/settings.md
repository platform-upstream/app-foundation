# Settings page

> All settings on one page of groups and rows; every change takes effect and is saved at once, without Save; a destructive action stands alone at the end and asks first.

Source: https://platform-upstream.github.io/app-foundation/patterns/settings/

Settings are the one page where a person changes how the app behaves. It reads like iOS
settings: groups of rows under section heads, one column at the form width, built from
`SettingsPage`, `SettingsGroup` and `SettingRow` (Components, Settings).

**Example: A settings page.** Groups in the fixed order; every switch and choice takes effect at once, without Save. The one destructive action stands alone at the end and asks first.

```tsx
import { useState } from 'react';
import { Button, ButtonRow, SettingRow, SettingsGroup, SettingsPage, Sheet } from './foundation/Design.js';
import { toast } from './foundation/toast.js';

export default function Example() {
  const [lang, setLang] = useState('auto');
  const [remind, setRemind] = useState(true);
  const [days, setDays] = useState('3');
  const [confirm, setConfirm] = useState(false);
  return (
    <SettingsPage label="Einstellungen">
      <SettingsGroup title="Allgemein" id="pset-general">
        <SettingRow kind="segment" icon="textSize" label="Sprache" segmentLabel="Sprache" value={lang} onChange={setLang}
          options={[{ value: 'auto', label: 'Auto' }, { value: 'de', label: 'DE' }, { value: 'en', label: 'EN' }]} />
      </SettingsGroup>
      <SettingsGroup title="Rechnungen" id="pset-bills" foot="Erinnerungen kommen als Mitteilung auf dieses Gerät.">
        <SettingRow kind="switch" icon="bell" label="Erinnern vor Fälligkeit" hint="Eine Mitteilung, bevor eine Rechnung fällig wird" checked={remind} onChange={setRemind} />
        {remind && (
          <SettingRow kind="choice" icon="clock" label="Wann" value={days} onChange={setDays} closeLabel="Schliessen"
            options={[{ value: '1', label: '1 Tag vorher' }, { value: '3', label: '3 Tage vorher' }, { value: '7', label: '1 Woche vorher' }]} />
        )}
      </SettingsGroup>
      <SettingsGroup title="Verbindungen" id="pset-links">
        <SettingRow kind="link" icon="landmark" label="Beispielbank" value="verbunden" onClick={() => undefined} />
      </SettingsGroup>
      <ButtonRow align="start">
        <Button variant="danger-quiet" icon="trash" onClick={() => setConfirm(true)}>Alle Daten löschen</Button>
      </ButtonRow>
      <Sheet open={confirm} onClose={() => setConfirm(false)} title="Alle Daten löschen?" closeLabel="Schliessen"
        foot={<Button variant="danger" block onClick={() => { setConfirm(false); toast('Alle Daten gelöscht'); }}>Alle Daten löschen</Button>}>
        <p>Rechnungen, Belege und Verbindungen dieses Kontos werden endgültig gelöscht. Das lässt sich nicht rückgängig machen.</p>
      </Sheet>
    </SettingsPage>
  );
}
```

## Order

1. The person: photo, name, account (from the profile module).
2. "Allgemein": language, appearance.
3. The app's own switches and choices, grouped by topic ("Rechnungen", "Erinnerungen").
4. Connections: banks, mail, imports, each a `link` row with its state ("verbunden").
5. Pages below: data, export, help.
6. Last, apart: the destructive action ("Alle Daten löschen", "Konto trennen").

## Changes take effect at once

- A switch, segment or choice applies on the tap and saves in the background, like a toggle in a
  list (Patterns, Loading, Optimistic changes). No Save, no Cancel, no "Änderungen verwerfen".
- A failed save turns the row back and reports with an error toast.
- A setting that depends on another shows only while that one is on; it appears under it, never
  above, so nothing above the tapped row moves.
- A setting that needs a permission asks for it when it is switched on (Patterns, Onboarding).

**Do:** The switch is the change; it is saved as it flips.

```tsx
import { useState } from 'react';
import { SettingRow, SettingsGroup } from './foundation/Design.js';

export default function Example() {
  const [compact, setCompact] = useState(true);
  return (
    <SettingsGroup title="Darstellung" id="pset-do">
      <SettingRow kind="switch" label="Kompakte Listen" hint="Mehr Zeilen auf einen Blick" checked={compact} onChange={setCompact} />
    </SettingsGroup>
  );
}
```

**Don't:** A Save button under switches: a changed switch looks done but is lost when the person leaves.

```tsx
import { useState } from 'react';
import { Button, ButtonRow, SettingRow, SettingsGroup } from './foundation/Design.js';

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
```

## Destructive at the end

The action that deletes or disconnects stands alone under the last group, as a `danger-quiet`
button, never as a row between other settings. It asks once in a sheet, because it cannot be
undone (Patterns, Confirming).

## Rules

- MUST `settings-page.at-once` Apply and save every change on the tap; no Save, Cancel or discard on the settings page.
- MUST `settings-page.roll-back` Turn a setting back and report with an error toast when its save fails.
- MUST `settings-page.destructive-last` Put a destructive action alone at the end of the page as a `danger-quiet` button that confirms in a sheet.
- SHOULD `settings-page.dependent-below` Show a dependent setting only while its parent is on, directly under it.
- NEVER `settings-page.no-danger-row` No destructive action as a row among ordinary settings.

## Related

- [Settings](https://platform-upstream.github.io/app-foundation/components/settings.md)
- [Confirming](https://platform-upstream.github.io/app-foundation/patterns/confirm.md)
- [First start](https://platform-upstream.github.io/app-foundation/patterns/onboarding.md)
- [Sheet](https://platform-upstream.github.io/app-foundation/components/sheet.md)
