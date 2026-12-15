import { node } from 'draum';
import { Bullet } from '../scripts/bullet.js';

// The bullet scene, plus the hook scripts/bullet.js uses to crack open into children:
// a split can only be instanced through this scene, so the class never imports it back.
const scene = node(Bullet, { name: 'Bullet', groups: ['bullet'] });
Bullet.spawnFromScene = (props) => scene.instantiate(props);

export default scene;
