// ?probe=handover: v1.54 for e2e/v154.spec.ts: a sheet that hands over to another, what a leaving sheet shows, rows that glide, and the small parts of that version
import { useState } from 'react';
import { Avatar, Button, Chip, ChipRow, Disclosure, EmptyState, Group, PullIndicator, Row, Sheet } from '../foundation/Design.js';
import { CropSheet, FileButton } from '../foundation/DesignFile.js';
import { HeadButton } from '../foundation/DesignShell.js';

const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const PULL = { pull: 'Ziehen zum Aktualisieren', ready: 'Loslassen zum Aktualisieren', busy: 'Aktualisiere' };

export function Handover() {
  const [sheet, setSheet] = useState<'list' | 'detail' | null>(null);
  const [entry, setEntry] = useState<string | null>(null);
  const [rows, setRows] = useState(['Fenster', 'Herd', 'Küche', 'Müll']);
  const [file, setFile] = useState<File | null>(null);
  const [cropped, setCropped] = useState('');
  const [keyed, setKeyed] = useState<string | null>(null);
  const [days, setDays] = useState<string[]>(['Mi']);
  return (
    <>
      <Button id="opener" onClick={() => setSheet('list')}>Liste öffnen</Button> <Button onClick={() => setEntry('Strom')}>Eintrag öffnen</Button>
      <Sheet open={sheet === 'list'} onClose={() => setSheet(null)} title="Liste" closeLabel="Schließen"><Button onClick={() => setSheet('detail')}>Weiter</Button></Sheet>
      <Sheet open={sheet === 'detail'} onClose={() => setSheet(null)} title="Detail" closeLabel="Schließen"><p>Der Eintrag im Einzelnen.</p></Sheet>
      <Sheet open={entry != null} onClose={() => setEntry(null)} title={entry ?? 'Leer'} subtitle={entry ? 'Beispiel Energie AG' : undefined} closeLabel="Schließen"
        foot={entry ? <Button block onClick={() => setEntry(null)}>Fertig</Button> : undefined}>{entry && <p>Inhalt zu {entry}</p>}</Sheet>
      <Button onClick={() => setKeyed('Erstes')}>Mit Schlüssel</Button>
      {keyed && <Sheet key={keyed} open onClose={() => setKeyed(null)} title={keyed} closeLabel="Schließen"><Button onClick={() => setKeyed('Zweites')}>Zum zweiten</Button></Sheet>}
      {/* design-allow: an app's own button is what this probe is about */}
      <Group label="Eigener Knopf"><Row title="Mit eigenem Knopf" endAction={<button type="button" style={{ font: 'inherit', padding: 'var(--ds-space-8) var(--ds-space-12)' }} onClick={() => setEntry('Knopf')}>Eigener</button>} /></Group>
      <Group label="Gleitet" glide>{rows.map((r) => <Row key={r} title={r} onClick={() => setRows([...rows.filter((x) => x !== r), r])} />)}</Group>
      <Disclosure title="Montag" summary="2 Aufgaben" flush defaultOpen><Group label="Montag"><Row title="Fenster putzen" onClick={() => undefined} /><Row title="Herd reinigen" onClick={() => undefined} /></Group></Disclosure>
      <ChipRow label="Wochentage" equal>{DAYS.map((d) => <Chip key={d} selected={days.includes(d)} onClick={() => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d])}>{d}</Chip>)}</ChipRow>
      <HeadButton label="Neu" icon="plus" filled onClick={() => undefined} />
      <span data-testid="face"><Avatar name="Anna Muster" color={3} large /></span>
      <EmptyState art={<svg viewBox="0 0 200 120"><rect x="40" y="20" width="120" height="80" rx="12" fill="currentColor" opacity=".2" /></svg>} title="Alles erledigt" text="Heute steht nichts mehr an." />
      <FileButton accept="image/*" onFiles={([f]) => setFile(f ?? null)}>Bild wählen</FileButton>
      <output data-testid="cropped">{cropped && <img src={cropped} alt="Ausschnitt" width="96" height="96" />}</output>
      <CropSheet file={file} round size={64} onClose={() => setFile(null)} onError={() => { setFile(null); setCropped(''); }} onCrop={(b) => { setFile(null); setCropped(URL.createObjectURL(b)); }}
        labels={{ title: 'Ausschnitt wählen', close: 'Schließen', apply: 'Übernehmen', zoom: 'Vergrößerung', area: 'Bild verschieben' }} />
      <div data-testid="pull"><PullIndicator pull={36} ready={false} busy={false} labels={PULL} /><PullIndicator pull={72} ready busy labels={PULL} /></div>
    </>
  );
}
