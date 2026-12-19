// title: An unsure suggestion
// description: unsure swaps the mark for an alert sign: the AI is not sure, the person decides.
import { Button, SuggestCard } from '@ds/Design';

export default function Example() {
  return (
    <SuggestCard kind="Ablage" unsure to="Projekt Nord › Verträge" source="Ähnlich wie 1 Dokument"
      actions={<><Button variant="primary" size="small">Ablegen</Button><Button variant="text" size="small">Andere Mappe</Button></>} />
  );
}
