import { FRETBOARD_BOTTOM_Z } from './dimensions';
import { Body } from './Body';
import { Hardware } from './Hardware';
import { Headstock } from './Headstock';
import { Neck } from './Neck';
import { Pickguard } from './Pickguard';
import { Strings } from './Strings';

export function Stratocaster() {
  return (
    <group>
      <Body />
      <group position={[0, 0, FRETBOARD_BOTTOM_Z]}>
        <Neck />
      </group>
      <Headstock />
      <Pickguard />
      <Hardware />
      <Strings />
    </group>
  );
}
