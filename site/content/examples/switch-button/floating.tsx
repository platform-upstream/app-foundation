// title: Floating on a stage
// description: `floating` gives the button an opaque raised surface, so its words read on a dark, light or colourful picture.
import { useState } from 'react';
import { Stage, StageControls, SwitchButton } from '@ds/Design';

export default function Example() {
  const [light, setLight] = useState(true);
  return (
    <Stage label="Grundriss Erdgeschoss" className="ds-kit-stage">
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {/* A floor plan: rooms on a warm ground, as the app would draw it */}
        <rect width="400" height="300" fill="#efe6d6" />
        <g fill="#fbf7f0" stroke="#5c4a32" strokeWidth="4">
          <rect x="30" y="40" width="200" height="130" />
          <rect x="230" y="40" width="140" height="90" />
          <rect x="230" y="130" width="140" height="130" />
          <rect x="30" y="170" width="200" height="90" />
        </g>
        <g fill="#5c4a32" fontFamily="system-ui, sans-serif" fontSize="14">
          <text x="110" y="110">Wohnen</text><text x="275" y="90">Bad</text><text x="270" y="200">Küche</text><text x="105" y="220">Flur</text>
        </g>
      </svg>
      <StageControls place="top">
        <SwitchButton floating checked={light} onChange={setLight} icon="sun">Licht</SwitchButton>
      </StageControls>
    </Stage>
  );
}
