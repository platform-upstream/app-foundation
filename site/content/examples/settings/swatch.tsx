// title: LookSwatch on its own
// description: One look step as a picture (a box at 60 % on the page tone), for a choice the app lays out itself: here a grid of fixed cells, a word under each. Decoration only.
import { LookSwatch } from '@ds/Design';

const STEPS = [
  { shape: 'sharp', word: 'Eckig' },
  { shape: 'soft', word: 'Weich' },
  { shape: 'rounder', word: 'Sehr rund' },
  { elevation: 'raised', word: 'Leise' },
  { elevation: 'deep', word: 'Tief' },
] as const;

export default function Example() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, var(--ds-look-tile-max))', justifyContent: 'center', gap: 'var(--ds-space-16) var(--ds-look-gap)', inlineSize: '100%' }}>
      {STEPS.map((s) => (
        <div key={s.word} style={{ display: 'grid', justifyItems: 'center', gap: 'var(--ds-space-6)' }}>
          <LookSwatch shape={'shape' in s ? s.shape : undefined} elevation={'elevation' in s ? s.elevation : undefined} />
          <span className="ds-muted">{s.word}</span>
        </div>
      ))}
    </div>
  );
}
