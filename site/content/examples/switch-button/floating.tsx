// title: Floating on a stage
// description: floating gives the button an opaque raised surface, so its words read on a dark, light or colourful picture.
import { useState } from 'react';
import { Stage, StageControls, SwitchButton } from '@ds/Design';

export default function Example() {
  const [light, setLight] = useState(true);
  return (
    <Stage label="Grundriss Erdgeschoss" className="ds-kit-stage">
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="400" height="300" fill="currentColor" />
      </svg>
      <StageControls place="top">
        <SwitchButton floating checked={light} onChange={setLight} icon="sun">Licht</SwitchButton>
      </StageControls>
    </Stage>
  );
}
