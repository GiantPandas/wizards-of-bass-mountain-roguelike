import { node } from 'draum';
import { Shockwave } from '../scripts/shockwave.js';

// The shockwave scene, plus the hook scripts/wizard.js uses to roll one out.
const scene = node(Shockwave, { name: 'Shockwave', groups: ['shockwave'] });
Shockwave.spawnFromScene = (props) => scene.instantiate(props);

export default scene;
