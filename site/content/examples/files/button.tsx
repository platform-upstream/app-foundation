// title: Choose or drop files
// description: The button opens the file dialog; files dropped anywhere in the window go the same way.
import { useState } from 'react';
import { Group, Row } from '@ds/Design';
import { DropHint, FileButton, useFileDrop } from '@ds/DesignFile';

const RULES = { accept: '.pdf,image/*', multiple: true } as const;

export default function Example() {
  const [names, setNames] = useState<string[]>([]);
  const add = (files: File[]) => setNames((all) => [...files.map((f) => f.name), ...all].slice(0, 3));
  const { over } = useFileDrop(add, RULES);
  return (
    <>
      <FileButton {...RULES} onFiles={add}>Beleg hinzufügen</FileButton>
      {names.length > 0 && <Group>{names.map((n, i) => <Row key={`${n}-${i}`} title={n} />)}</Group>}
      <DropHint show={over} title="Belege hier ablegen" text="PDF und Bilder" />
    </>
  );
}
