// ?probe=extreme: values real people have and demo data never shows, for e2e/extreme.spec.ts. Each
// block says what it tends to break. ?probe=interrupt: things that open and close, to turn round.
import { useState } from 'react';
import {
  Amount, Avatar, Banner, Button, Chip, ChipRow, EmptyState, Group, Hero, IconChip, Initials, KeyValue, Progress, Row, SectionHead,
  StatBand, Status, SuggestCard, Table,
} from '../foundation/Design.js';
import { DatePicker } from '../foundation/DesignForm.js';
import { toast } from '../foundation/toast.js';

const LONG = 'Rechtsschutzversicherungsgesellschaftsangelegenheiten';
const MAIL = 'bartholomew.fitzgerald@northwind-industries-holdings.example.com';
const NAMES = ['Aleksandra Wiśniewska-Kowalczyk', 'J', 'Đặng Thị Ngọc Hân', '王秀英', 'dana', '🦊 Fox', '👩🏽‍💻 Priya', '  Sam   Lee '];
const none = () => undefined;

export function Extreme() {
  return (
    <>
      <Hero title={`${LONG} und ${MAIL}`} value={<Amount value={-12345678.9} unit="CHF" />} sub={[LONG, MAIL]} />
      <SectionHead title={LONG} count={1284} action={<Button size="small">Alle anzeigen</Button>} />
      <Group label="Namen">
        {NAMES.map((name) => <Row key={name} lead={<Initials name={name} />} title={name} subtitle={MAIL} value={<Amount value={0} />} />)}
        <Row lead={<Avatar name="" />} title="Ohne Namen" subtitle="" />
      </Group>
      <Group label="Zeilen">
        <Row lead={<IconChip icon="file" />} title={LONG} subtitle={[MAIL, LONG]} value={<Amount value={-12345678.9} unit="CHF" />} meta="vor 1284 Stunden" />
        <Row title={LONG} wrap subtitle={MAIL} subtitleWrap value="+1’234’567.89" valueTone="positive" />
        <Row title={MAIL} toggle={{ checked: true, onChange: none }} />
        <Row title="Q3 Bericht, FINAL (überarbeitet) v12 [freigegeben].pdf" endAction={<Button size="small">Wiederherstellen</Button>} />
        <Row title="Vorschlag" after={<SuggestCard kind="Kategorie" from={LONG} to={LONG} source={MAIL} actions={<><Button variant="primary" size="small">Übernehmen</Button><Button variant="text" size="small">Ändern</Button></>} />} />
      </Group>
      <StatBand items={[{ label: LONG, value: '12’345’678.90' }, { label: 'Null', value: '0' }, { label: 'Anteil', value: '142 %' }]} />
      <KeyValue items={[{ label: LONG, value: MAIL }, { label: 'Leer', value: '' }, { label: 'Betrag', value: '−12’345’678.90' }]} />
      <Progress label="Über dem Ziel" value={142} max={100} text="142 %" />
      <Progress label="Unter null" value={-3} max={100} text="−3 %" />
      <Progress label="Ohne Ziel" value={0} max={0} text="0 von 0" />
      <ChipRow label="Schlagworte" wrap>{[LONG, 'a', MAIL, 'dringend'].map((text) => <Chip key={text} onClick={none}>{text}</Chip>)}</ChipRow>
      <Status pill tone="warning">Einladung vor 1284 Tagen abgelaufen</Status>
      <Banner tone="warning" action={<Button size="small">Nochmals versuchen</Button>}>{`${LONG}: ${MAIL}`}</Banner>
      <Table label="Tabelle" rows={[{ id: '1' }]} rowKey={(r) => r.id} columns={[{ id: 'a', head: LONG, cell: () => MAIL }, { id: 'b', head: 'Betrag', cell: () => '−12’345’678.90' }]} />
      <Group label="Leer"><Row title="Einzige Zeile" /></Group>
      <EmptyState title={LONG} text={MAIL} action={<Button>Von vorn beginnen</Button>} />
    </>
  );
}

export function Interrupt() {
  const [date, setDate] = useState<string | null>('2026-12-22');
  return (
    <>
      <Button onClick={() => { (window as unknown as { away: () => void }).away = toast('Archiviert', { undo: none }); }}>Melden</Button>
      <DatePicker label="Datum" value={date} onChange={setDate} />
    </>
  );
}
