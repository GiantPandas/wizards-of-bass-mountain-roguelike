import { node, Area3D, CollisionShape3D } from 'draum';
import { Pickup } from '../scripts/pickup.js';

// mask 4: only the wizard (layer 4) can pick hearts up, not the shapes.
export default node(Pickup, { name: 'Heart', mask: 4 }, [
  node(CollisionShape3D, { name: 'Trigger', shape: 'sphere', radius: 0.7 }),
]);
