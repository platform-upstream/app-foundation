// ?probe=form|rows (and extreme|interrupt, extreme.tsx; ai, ai.tsx; handover, handover.tsx): the cases of the 2026-12 code review, for e2e/v148.spec.ts (no demo screen)
import { useState } from 'react';
import {
  Avatar, Button, ChoiceCards, Form, Group, Icon, IconButton, NumberField, Row, SelectField, Slider, Table, ViewSwitch,
  confirmSheet, type FormErrors,
} from '../foundation/Design.js';
import { Field } from '../foundation/Design.js';
import { Ai } from './ai.js';
import { Extreme, Interrupt } from './extreme.js';
import { Handover } from './handover.js';

export function Probe({ kind }: { kind: string }) {
  if (kind === 'extreme') return <Extreme />;
  if (kind === 'ai') return <Ai />;
  if (kind === 'handover') return <Handover />;
  if (kind === 'interrupt') return <Interrupt />;
  return kind === 'form' ? <Forms /> : <Rows />;
}

function Forms() {
  const [log, setLog] = useState('');
  const [amount, setAmount] = useState<number | null>(null);
  const [name, setName] = useState('Max');
  const [errors, setErrors] = useState<FormErrors | undefined>({ name: 'Name vergeben' });
  return (
    <>
      <output data-testid="log">{log}</output>
      <Form data-testid="check" validate={() => ({ menge: amount == null ? 'Menge fehlt' : '', art: 'Art fehlt', anteil: 'Anteil zu klein', format: 'Format fehlt' })}
        onInvalid={(n) => setLog(`invalid ${n}`)} onSubmit={() => setLog('sent')}>
        <NumberField label="Menge" name="menge" value={amount} onChange={setAmount} invalidText="Keine Zahl" />
        <SelectField label="Art" name="art" placeholder="Art wählen" onOpen={() => undefined} />
        <Slider label="Anteil" name="anteil" value={2} min={0} max={10} />
        <ChoiceCards label="Format" name="format" value={null} onChange={() => undefined} options={[{ value: 'a', label: 'A', icon: 'file' }, { value: 'b', label: 'B', icon: 'file' }]} />
        <Button type="submit">Prüfen</Button> <Button type="reset">Zurück</Button>
      </Form>
      <Form data-testid="server" errors={errors} onInvalid={(n) => setLog(`invalid ${n}`)} onSubmit={() => { setLog(`sent ${name}`); if (name === 'Max') setErrors({ name: 'Name vergeben' }); }}>
        <Field label="Name" name="name" value={name} onChange={(e) => setName(e.target.value)} />
        <Button type="submit">Senden</Button>
      </Form>
      <Form data-testid="lost" validate={() => ({ nirgends: 'Fehlt' })} onInvalid={(n) => setLog(`lost ${n}`)} onSubmit={() => setLog('sent')}>
        <Button type="submit">Ohne Feld</Button>
      </Form>
    </>
  );
}

function Rows() {
  const [log, setLog] = useState('');
  const [view, setView] = useState('open');
  const [photo, setPhoto] = useState('/missing.png');
  return (
    <>
      <output data-testid="log">{log}</output>
      <ViewSwitch label="Ansicht" value={view} onChange={setView} items={[{ id: 'open', label: 'Offen', count: 3 }, { id: 'all', label: 'Alle', count: 12 }]} />
      <Group label="Links">
        <Row title="Gewählt" subtitle={['Beispiel Energie AG', 'Versicherung']} value="−42.10" id="linked" href="#x" selected onClick={() => setLog('row click')} link={({ children, ...rest }) => <a data-router="" {...rest}>{children}</a>} />
        <Row title="Mit Zeit" subtitle={['Lebensmittel', 'Karte']} value="−20.30" meta="09:41" />
        <Row title="Gelesen" done />
        <Row title="Vergangen" done="strike" end={<Icon name="check" size="xl" />} />
      </Group>
      <Group choice={{ label: 'Kategorie', value: 'weg', onChange: setLog }}><Row title="Eins" option="1" disabled /><Row title="Zwei" option="2" /><Row title="Drei" option="3" /></Group>
      <ChoiceCards label="Karten" value="b" onChange={setLog} options={[{ value: 'a', label: 'A', icon: 'file' }, { value: 'b', label: 'B', icon: 'file', disabled: true }]} />
      <Table label="Tabelle" rows={[{ id: '1' }]} rowKey={(r) => r.id} onRow={() => setLog('row open')} foot={{ a: 'Summe' }}
        columns={[{ id: 'a', head: 'Name', cell: () => 'Zeile' }, { id: 'b', head: 'Aktion', cell: () => <IconButton icon="trash" label="Weg damit" onClick={() => setLog('delete')} /> }]} />
      <span data-testid="avatar"><Avatar name="Anna Muster" photo={photo} /></span>
      <Button onClick={() => setPhoto('/pwa/icon-192.png')}>Foto</Button>
      <Button onClick={() => { void confirmSheet({ title: '„Strom“ löschen?', text: 'Der Beleg ist danach weg.', confirm: 'Löschen', danger: true }).then((yes) => setLog(`antwort ${yes}`)); }}>Fragen</Button>
    </>
  );
}
