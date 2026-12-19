// title: A settings page
// description: Groups in the fixed order; every switch and choice takes effect at once, without Save. The one destructive action stands alone at the end and asks first.
import { useState } from 'react';
import { Button, ButtonRow, SettingRow, SettingsGroup, SettingsPage, Sheet } from '@ds/Design';
import { toast } from '@ds/toast';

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
