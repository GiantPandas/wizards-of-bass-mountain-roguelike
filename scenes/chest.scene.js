import { node, Area3D, CollisionShape3D } from 'draum';
import { Chest } from '../scripts/chest.js';

// mask 4: only the wizard (layer 4) can open it, not the shapes.
export default node(Chest, { name: 'Chest', mask: 4 }, [
  node(CollisionShape3D, { name: 'Trigger', shape: 'sphere', radius: 1.0 }),
]);