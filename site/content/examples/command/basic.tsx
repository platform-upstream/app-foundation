// title: Pages, actions and content
// description: The app's pages and actions are there at once; documents come from the server while the last result stays.
import { Button } from '@ds/Design';
import { CommandSheet, useCommandSheet, type CommandGroup } from '@ds/DesignCommand';

const GROUPS: CommandGroup[] = [
  { title: 'Aktionen', items: [{ id: 'action:new', label: 'Beleg erfassen', icon: 'plus', color: 'accent', onSelect: () => undefined }] },
  { title: 'Seiten', items: [
    { id: 'page:documents', label: 'Dokumente', icon: 'archive', href: '#documents', aliases: ['Ablage'] },
    { id: 'page:contracts', label: 'Verträge', icon: 'fileCheck', href: '#contracts', aliases: ['Abos'], keys: 'g v' },
  ] },
];
const search = async (query: string): Promise<CommandGroup[]> => {
  await new Promise((resolve) => setTimeout(resolve, 500));
  return [{ title: 'Dokumente', items: [{ id: `doc:${query}`, label: `Rechnung ${query}`, detail: 'Example Energie AG', icon: 'receipt', onSelect: () => undefined }] }];
};

export default function Example() {
  const palette = useCommandSheet({ shortcut: false });
  return (
    <>
      <Button icon="search" onClick={() => palette.show()}>Suchen</Button>
      <CommandSheet {...palette.sheet} groups={GROUPS} search={search} />
    </>
  );
}
