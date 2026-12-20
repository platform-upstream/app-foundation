# Form

> A page that takes a new entry: labels on top, two short fields side by side, an amount, a date in a `DatePicker`, Save at the end (on a phone in the bar above the keyboard).

Source: https://platform-upstream.github.io/app-foundation/templates/form/

**Screen: Form.** A page that takes a new entry: labels on top, two short fields side by side in a FieldRow, the amount in a NumberField, the date in a DatePicker with quick picks; Save at the end of the form, on a phone in the bar above the keyboard. Live at phone width: https://platform-upstream.github.io/app-foundation/frame/?ex=templates/form

```tsx
import { useState } from 'react';
import { AppShell } from './foundation/AppShell.js';
import { ActionBar, Button, ButtonRow, Field, FieldRow, Icon, NumberField, Select, TextArea, useBreakpoint } from './foundation/Design.js';
import { HeadButton, LargeTitle, Logo, Sidebar, SidebarProfile, TabBar, TopBar, useLargeTitle } from './foundation/DesignShell.js';
import { toast } from './foundation/toast.js';
import { DatePicker } from './foundation/DesignForm.js';

const NAV = [
  { id: 'start', label: 'Übersicht', icon: 'house' },
  { id: 'rechnungen', label: 'Rechnungen', icon: 'receipt' },
  { id: 'konten', label: 'Konten', icon: 'landmark' },
  { id: 'einstellungen', label: 'Einstellungen', icon: 'settings' },
];

export default function Template() {
  const [current, setCurrent] = useState('rechnungen');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState<number | null>(null);
  const [due, setDue] = useState<string | null>('2026-12-31');
  const [account, setAccount] = useState('privat');
  const [tried, setTried] = useState(false);
  const { titleRef, collapsed } = useLargeTitle();
  const desk = ['desk', 'split', 'wide'].includes(useBreakpoint());
  const logo = <Logo label="Haushalt"><Icon name="wallet" /></Logo>;
  const save = () => {
    setTried(true);
    if (title.trim() && amount != null) toast('Rechnung gespeichert');
  };
  return (
    <AppShell
      topBar={<TopBar mode="bar" title="Rechnung erfassen" titleFollows collapsed={collapsed} back={{ label: 'Rechnungen', onClick: () => toast('Zurück') }} />}
      footer={desk ? undefined : <ActionBar phoneOnly><Button variant="primary" icon="check" onClick={save}>Speichern</Button></ActionBar>}
      sidebar={<Sidebar label="Seiten" brand={{ logo, name: 'Haushalt' }}
        sections={[{ id: 'app', items: NAV.map((n) => ({ ...n, current: current === n.id, onClick: () => setCurrent(n.id) })) }]}
        foot={<SidebarProfile name="Anna Muster" detail="Profil und Anzeige" onClick={() => setCurrent('einstellungen')} />} />}
    >
      <LargeTitle ref={titleRef} title="Rechnung erfassen" lead="Betrag und Fälligkeit stehen auf der Rechnung, meist oben rechts." />
      <div className="ds-content">
        <form className="ds-stack" noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
          <Field label="Name" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="z. B. Stromrechnung" autoComplete="off"
            error={tried && !title.trim() ? 'Bitte einen Namen eingeben.' : undefined} />
          <FieldRow>
            <NumberField label="Betrag" value={amount} onChange={setAmount} decimals={2} unit="CHF" invalidText="Bitte einen Betrag eingeben."
              error={tried && amount == null ? 'Bitte einen Betrag eingeben.' : undefined} />
            <DatePicker label="Fällig am" value={due} onChange={setDue} />
          </FieldRow>
          <Select label="Konto" value={account} onChange={(e) => setAccount(e.target.value)}>
            <option value="privat">Privatkonto</option>
            <option value="spar">Sparkonto</option>
          </Select>
          <TextArea label="Notiz (optional)" rows={3} />
          {desk && (
            <ButtonRow>
              <Button onClick={() => toast('Abgebrochen')}>Abbrechen</Button>
              <Button variant="primary" icon="check" type="submit">Speichern</Button>
            </ButtonRow>
          )}
        </form>
      </div>
    </AppShell>
  );
}
```

## What it shows

- `Field`, `NumberField` (CHF, two decimals) and `DatePicker` (with quick picks); `FieldRow` puts amount and date side by side and stacks them on a narrow phone.
- Errors appear after the first Save, at the field, in a sentence that says what to do.
- On a phone Save stands in the `ActionBar` (the shell's footer, above the keyboard); on a desktop in a `ButtonRow` at the form's end.

## Adapt it

Mark the optional field, not the required ones. Keep the form one column; a second column only through `FieldRow` for short fields that belong together.

## Related

- [Forms](https://platform-upstream.github.io/app-foundation/patterns/forms.md)
- [Validation](https://platform-upstream.github.io/app-foundation/patterns/validation.md)
- [Field](https://platform-upstream.github.io/app-foundation/components/field.md)
- [Select](https://platform-upstream.github.io/app-foundation/components/select.md)
