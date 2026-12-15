import { node } from 'draum';
import { Beam } from '../scripts/beam.js';

// The beam scene, plus the hook scripts/wizard.js uses to flash a cut: instancing goes
// through this scene so the class never imports it back.
const scene = node(Beam, { name: 'Beam', groups: ['beam'] });
Beam.spawnFromScene = (props) => scene.instantiate(props);

export default scene;
