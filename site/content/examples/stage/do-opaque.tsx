// title: Controls on their own opaque surface
import { useState } from 'react';
import { Segment, Stage, StageControls } from '@ds/Design';

export default function Example() {
  const [view, setView] = useState('plan');
  return (
    <Stage label="Plan">
      <svg viewBox="0 0 400 160" aria-hidden="true"><rect width="400" height="160" fillOpacity=".55" /></svg>
      <StageControls place="top">
        <Segment floating label="Ansicht" value={view} onChange={setView} options={[{ value: 'plan', label: 'Plan' }, { value: '3d', label: '3D' }]} />
      </StageControls>
    </Stage>
  );
}
