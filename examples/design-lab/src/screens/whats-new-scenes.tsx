// The lab's own pictures for the "What's new" walk-through, drawn from WhatsNewKit.tsx the way an app
// does: a file of its own (loaded with the cards), its default export the pictures by name.
import { Bunch, Finger, Mark, Paper, Shape, Sign, Tag, Words } from '../foundation/WhatsNewKit.js';
import type { WhatsNewOwnScenes } from '../foundation/WhatsNewScenes.js';

const FOLDERS = ['Verträge', 'Steuern', 'Wohnen'];
const STEPS = ['Beleg lesen', 'Absender finden', 'Ablegen'];

const scenes: WhatsNewOwnScenes = {
  // A receipt gets another folder
  move: () => (
    <>
      <Paper x={0} y={14} w={150} h={180}>
        <Sign x={14} y={14} name="file" box={32} />
        <Words x={14} y={54} b>Stromrechnung</Words>
        <Shape x={14} y={78} w={122} h={7} /><Shape x={14} y={92} w={104} h={7} /><Shape x={14} y={106} w={114} h={7} />
        <Words x={14} y={130} size={11} c="muted">Ordner</Words>
        <Words x={14} y={145} b out={2}>Eingang</Words>
        <Words x={14} y={145} b in={2} c="accent">Wohnen</Words>
      </Paper>
      <Bunch x={166} y={14} in={1}>
        <Paper w={164} h={180}>
          <Words x={14} y={14} b>Ordner wählen</Words>
          <Shape x={8} y={[42, 42, 126]} w={148} h={38} r={9} c="soft" in={2} />
          {FOLDERS.map((name, k) => (
            <Bunch key={name} x={16} y={50 + k * 42} in={1} late={k + 1}><Sign name="folder" size={20} /><Words x={30} y={3}>{name}</Words></Bunch>
          ))}
          <Finger x={110} y={145} at={2} />
        </Paper>
      </Bunch>
      <Finger x={60} y={162} at={0} />
    </>
  ),
  // A run with a failing step
  plan: () => (
    <Paper x={25} y={5} w={280} h={206}>
      <Words x={18} y={14} b>Ablauf</Words>
      {STEPS.map((name, k) => (
        <Bunch key={name}>
          {k < 2 && <Shape x={27} y={70 + k * 48} w={2} h={28} r={1} c="line" />}
          <Mark x={18} y={50 + k * 48} is={k === 0 ? 'done' : k === 1 ? ['busy', 'fail', 'done'] : ['wait', 'wait', 'done']} />
          <Words x={50} y={51 + k * 48} b>{name}</Words>
        </Bunch>
      ))}
      <Words x={50} y={68} size={11} c="muted">nach 2 Sekunden</Words>
      <Tag x={50} y={117} tone="bad" in={1} out={2}>Kein Absender im Bild</Tag>
      <Words x={50} y={117} size={11} c="muted" in={2}>aus dem Briefkopf gelesen</Words>
      <Words x={50} y={165} size={11} c="muted" in={2} late={2}>in Wohnen</Words>
    </Paper>
  ),
};
export default scenes;
