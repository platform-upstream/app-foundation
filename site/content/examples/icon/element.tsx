// title: An own icon component
// description: Every icon prop also takes a React element. Give an own stroke icon the class ds-i and each slot sizes and strokes it like the module's glyphs.
import { Button, IconChip } from '@ds/Design';

function Sprout({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
      <path d="M12 21v-9" />
      <path d="M12 12c0-4 3-6 7-6 0 4-3 6-7 6z" />
      <path d="M12 14c0-3-2-5-6-5 0 3 2 5 6 5z" />
    </svg>
  );
}

export default function Example() {
  return (
    <div className="ds-actions--row">
      <IconChip icon={<Sprout className="ds-i" />} color={2} />
      <Button icon={<Sprout className="ds-i" />}>Pflanze hinzufügen</Button>
    </div>
  );
}
