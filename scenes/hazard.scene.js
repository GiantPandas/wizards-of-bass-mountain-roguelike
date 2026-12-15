import { node, Node3D } from 'draum';
import { Hazard } from '../scripts/hazard.js';

// A lingering field: spawned where a cinder or slime dies. No collision body — the script
// measures the wizard's distance itself, so shapes and bullets walk through it freely.
export default node(Hazard, { name: 'Hazard', groups: ['field'] });
