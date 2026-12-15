import { node, CharacterBody3D, CollisionShape3D } from 'draum';
import { Enemy } from '../scripts/enemy.js';

// One shape. The director instances this with the stats of a kind from KINDS.
export default node(Enemy, { name: 'Enemy', groups: ['enemy'], layer: 2, mask: 5 }, [
  node(CollisionShape3D, { shape: 'capsule', radius: 0.45, height: 1.0 }),
]);