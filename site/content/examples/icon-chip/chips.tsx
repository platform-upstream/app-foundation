// title: Icon chips
// description: A filled tile in a data colour (1–8), accent or neutral; sizes sm, md (40) and lg; round, text instead of an icon, outline for something planned.
import { IconChip } from '@ds/Design';

const SLOTS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

export default function Example() {
  return (
    <div className="ds-stack">
      <div className="ds-actions--row">
        {SLOTS.slice(0, 5).map((c) => <IconChip key={c} icon="tag" color={c} />)}
      </div>
      <div className="ds-actions--row">
        {SLOTS.slice(5).map((c) => <IconChip key={c} icon="tag" color={c} />)}
        <IconChip icon="zap" color="accent" />
        <IconChip icon="folder" color="neutral" />
      </div>
      <div className="ds-actions--row">
        <IconChip icon="wallet" color={5} size="sm" />
        <IconChip icon="wallet" color={5} />
        <IconChip icon="wallet" color={5} size="md" />
        <IconChip icon="wallet" color={5} size="lg" />
      </div>
      <div className="ds-actions--row">
        <IconChip icon="user" color={2} size="md" round />
        <IconChip text="12" color={4} size="md" />
        <IconChip icon="clock" color="neutral" size="md" outline label="geplant" />
      </div>
    </div>
  );
}
