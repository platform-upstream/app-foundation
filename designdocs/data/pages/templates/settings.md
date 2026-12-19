# Settings

> A settings page in the shell: groups in a fixed order, changes that take effect at once, the destructive action alone at the end and asked first.

Source: https://platform-upstream.github.io/app-foundation/templates/settings/

**Screen: Settings.** The settings page in the shell: groups in a fixed order, every switch takes effect at once without Save, the destructive action alone at the end and asked first. Live at phone width: https://platform-upstream.github.io/app-foundation/frame/?ex=templates/settings

```tsx
import { useState } from 'react';
import { AppShell } from './foundation/AppShell.js';
import { Button, ButtonRow, Icon, SettingRow, SettingsGroup, SettingsPage, Sheet } from './foundation/Design.js';
import { HeadButton, LargeTitle, Logo, Sidebar, SidebarProfile, TabBar, TopBar, useLargeTitle } from './foundation/DesignShell.js';
import { toast } from './foundation/toast.js';

const NAV = [
  { id: 'start', label: 'Übersicht', icon: 'house' },
  { id: 'rechnungen', label: 'Rechnungen', icon: 'receipt' },
  { id: 'konten', label: 'Konten', icon: 'landmark' },
  { id: 'einstellungen', label: 'Einstellungen', icon: 'settings' },
];

export default function Template() {
  const [current, setCurrent] = useState('einstellungen');
  const [theme, setTheme] = useState('auto');
  const [remind, setRemind] = useState(true);
  const [days, setDays] = useState('3');
  const [confirm, setConfirm] = useState(false);
  const { titleRef, collapsed } = useLargeTitle();
  const logo = <Logo label="Haushalt"><Icon name="wallet" /></Logo>;
  return (
    <AppShell
      topBar={<TopBar title="Einstellungen" collapsed={collapsed} />}
      nav={<TabBar label="Navigation" current={current} items={NAV.map((n) => ({ ...n, onClick: () => setCurrent(n.id) }))} />}
      sidebar={<Sidebar label="Seiten" brand={{ logo, name: 'Haushalt' }}
        
        sections={[{ id: 'app', items: NAV.map((n) => ({ ...n, current: current === n.id, onClick: () => setCurrent(n.id) })) }]}
        foot={<SidebarProfile name="Anna Muster" detail="Profil und Anzeige" onClick={() => setCurrent('einstellungen')} />} />}
    >
      <LargeTitle ref={titleRef} title="Einstellungen" logo={logo} />
      <div className="ds-content">
        <SettingsPage label="Einstellungen">
          <SettingsGroup title="Darstellung" id="tset-look">
            <SettingRow kind="segment" icon="contrast" label="Modus" segmentLabel="Modus" value={theme} onChange={setTheme}
              options={[{ value: 'auto', label: 'Auto' }, { value: 'light', label: 'Hell' }, { value: 'dark', label: 'Dunkel' }]} />
          </SettingsGroup>
          <SettingsGroup title="Rechnungen" id="tset-bills" foot="Erinnerungen kommen als Mitteilung auf dieses Gerät.">
            <SettingRow kind="switch" icon="bell" label="Erinnern vor Fälligkeit" checked={remind} onChange={setRemind} />
            {remind && (
              <SettingRow kind="choice" icon="clock" label="Wann" value={days} onChange={setDays} closeLabel="Schliessen"
                options={[{ value: '1', label: '1 Tag vorher' }, { value: '3', label: '3 Tage vorher' }, { value: '7', label: '1 Woche vorher' }]} />
            )}
          </SettingsGroup>
          <SettingsGroup title="Verbindungen" id="tset-links">
            <SettingRow kind="link" icon="landmark" label="Beispielbank" value="verbunden" onClick={() => toast('Beispielbank')} />
          </SettingsGroup>
          <ButtonRow align="start">
            <Button variant="danger-quiet" icon="trash" onClick={() => setConfirm(true)}>Alle Daten löschen</Button>
          </ButtonRow>
        </SettingsPage>
        <Sheet open={confirm} onClose={() => setConfirm(false)} title="Alle Daten löschen?" closeLabel="Schliessen"
          foot={<Button variant="danger" block onClick={() => { setConfirm(false); toast('Alle Daten gelöscht'); }}>Alle Daten löschen</Button>}>
          <p>Rechnungen, Belege und Verbindungen werden endgültig gelöscht. Das lässt sich nicht rückgängig machen.</p>
        </Sheet>
      </div>
    </AppShell>
  );
}
```

## What it shows

- `SettingsPage`, `SettingsGroup` and `SettingRow` (segment, switch, choice, link); a dependent row appears under the switch that enables it.
- No Save button: every change applies at once.
- `Alle Daten löschen` as a quiet danger button at the end; the `Sheet` names what is lost and the filled danger button repeats the verb.

## Adapt it

Order the groups as the pattern says (look, the app's own topics, connections, account). Put nothing destructive inside a group.

## Related

- [Settings page](https://platform-upstream.github.io/app-foundation/patterns/settings.md)
- [Settings](https://platform-upstream.github.io/app-foundation/components/settings.md)
- [Confirming](https://platform-upstream.github.io/app-foundation/patterns/confirm.md)
