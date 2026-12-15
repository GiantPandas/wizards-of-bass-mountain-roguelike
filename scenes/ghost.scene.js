import { node, Area3D, CollisionShape3D } from 'draum';
import { Ghost } from '../scripts/ghost.js';

// mask 4: only the wizard can bring a lost baby home through its ghost.
export default node(Ghost, { name: 'Ghost', mask: 4 }, [
  node(CollisionShape3D, { name: 'Trigger', shape: 'sphere', radius: 0.8 }),
]);
