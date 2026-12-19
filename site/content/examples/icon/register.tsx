// title: An own glyph with registerIcons
// description: Register the app's glyphs once at start (24-grid stroke SVG inner markup from the app's code); every icon prop can then name them.
import { Button, Group, IconChip, Row, registerIcons } from '@ds/Design';

registerIcons({
  meter: '<circle cx="12" cy="13" r="8"/><path d="M12 13l4-4"/><path d="M8 5.5V3h8v2.5"/>',
});

export default function Example() {
  return (
    <div className="ds-stack">
      <Group label="Zähler">
        <Row title="Stromzähler" subtitle="Stand 30. November" lead={<IconChip icon="meter" color={3} />} />
      </Group>
      <div className="ds-actions--row">
        <Button icon="meter">Zählerstand erfassen</Button>
      </div>
    </div>
  );
}
