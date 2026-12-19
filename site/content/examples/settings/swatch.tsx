// title: LookSwatch on its own
// description: One look step as a picture (a box at 60 % on the page tone), for a choice the app lays out itself. Decoration only.
import { LookSwatch } from '@ds/Design';

export default function Example() {
  return (
    <div className="ds-actions--row">
      <LookSwatch shape="sharp" />
      <LookSwatch shape="soft" />
      <LookSwatch shape="rounder" />
      <LookSwatch elevation="raised" />
      <LookSwatch elevation="deep" />
    </div>
  );
}
