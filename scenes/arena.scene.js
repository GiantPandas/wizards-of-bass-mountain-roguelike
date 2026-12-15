import { node, Node3D, StaticBody3D, CollisionShape3D, MeshInstance3D, OmniLight3D } from 'draum';
import { Torch } from '../scripts/torch.js';
import { ROOM, TABLES, BARRELS, CRATES, TABLE_SIZE } from '../scripts/arena_layout.js';

// The dungeon room: stone floor, two hallway stubs with glowing portals in the side walls,
// tables and barrels to hide behind, torches on the walls. Positions come from arena_layout.
const floorMat = { map: 'textures/floor.png', repeat: [7.5, 5], roughness: 0.95 };
const hallFloorMat = { map: 'textures/floor.png', repeat: [1.6, 1], roughness: 0.95 };
const wallMat = (u) => ({ map: 'textures/wall.png', repeat: [u, 0.6], roughness: 0.9 });
const woodMat = { map: 'textures/wood.png', repeat: [1.3, 0.6], roughness: 0.75 };

function wall(name, position, size, repeat) {
  return node(StaticBody3D, { name, position }, [
    node(CollisionShape3D, { shape: 'box', size }),
    node(MeshInstance3D, { mesh: { shape: 'box', size }, material: wallMat(repeat) }),
  ]);
}

function table(i) {
  const t = TABLES[i];
  return node(StaticBody3D, { name: `Table${i}`, position: [t.x, 0, t.z] }, [
    node(CollisionShape3D, { shape: 'box', size: [TABLE_SIZE.w, TABLE_SIZE.h, TABLE_SIZE.d], position: [0, TABLE_SIZE.h / 2, 0] }),
    node(MeshInstance3D, { mesh: { shape: 'box', size: [TABLE_SIZE.w, 0.16, TABLE_SIZE.d] }, material: woodMat, position: [0, 0.97, 0] }),
    node(MeshInstance3D, { mesh: { shape: 'box', size: [TABLE_SIZE.w - 0.3, 0.85, TABLE_SIZE.d - 0.25] }, material: { color: '#5a3418', roughness: 0.8 }, position: [0, 0.45, 0] }),
  ]);
}

function barrel(i) {
  const b = BARRELS[i];
  return node(StaticBody3D, { name: `Barrel${i}`, position: [b.x, 0, b.z] }, [
    node(CollisionShape3D, { shape: 'cylinder', radius: 0.45, height: 0.9, position: [0, 0.45, 0] }),
    node(MeshInstance3D, { mesh: { shape: 'cylinder', radius: 0.45, height: 0.9 }, material: { map: 'textures/wood.png', repeat: [3, 1], roughness: 0.8 }, position: [0, 0.45, 0] }),
  ]);
}

function crate(i) {
  const c = CRATES[i];
  return node(StaticBody3D, { name: `Crate${i}`, position: [c.x, 0, c.z] }, [
    node(CollisionShape3D, { shape: 'box', size: [0.9, 0.9, 0.9], position: [0, 0.45, 0] }),
    node(MeshInstance3D, { mesh: { shape: 'box', size: [0.9, 0.9, 0.9] }, material: { map: 'textures/wood.png', repeat: [0.45, 0.45], roughness: 0.8 }, position: [0, 0.45, 0] }),
  ]);
}

export default node(Node3D, { name: 'Arena' }, [
  // ground the characters walk on, main room and both hallways
  node(StaticBody3D, { name: 'Ground', position: [0, -0.5, 0] }, [
    node(CollisionShape3D, { shape: 'box', size: [32, 1, 22] }),
  ]),
  node(StaticBody3D, { name: 'GroundWestHall', position: [-17.5, -0.5, 0] }, [
    node(CollisionShape3D, { shape: 'box', size: [7, 1, 6] }),
  ]),
  node(StaticBody3D, { name: 'GroundEastHall', position: [17.5, -0.5, 0] }, [
    node(CollisionShape3D, { shape: 'box', size: [7, 1, 6] }),
  ]),

  // floors and the rug under the pedestal
  node(MeshInstance3D, { name: 'Floor', mesh: { shape: 'plane', size: [30, 20] }, material: floorMat }),
  node(MeshInstance3D, { name: 'FloorWest', mesh: { shape: 'plane', size: [6.5, 4] }, material: hallFloorMat, position: [-17.2, 0, 0] }),
  node(MeshInstance3D, { name: 'FloorEast', mesh: { shape: 'plane', size: [6.5, 4] }, material: hallFloorMat, position: [17.2, 0, 0] }),
  node(MeshInstance3D, { name: 'Rug', mesh: { shape: 'plane', size: [11, 8] }, material: { map: 'textures/rug.png', roughness: 1 }, position: [0, 0.02, 0] }),

  // the room's walls, with a gap in each side wall for a hallway
  wall('WallNorth', [0, 1.2, -9.5], [30, 2.4, 1], 7.5),
  wall('WallSouth', [0, 1.2, 9.5], [30, 2.4, 1], 7.5),
  wall('WallWestNorth', [-14.5, 1.2, -6], [1, 2.4, 8], 2),
  wall('WallWestSouth', [-14.5, 1.2, 6], [1, 2.4, 8], 2),
  wall('WallEastNorth', [14.5, 1.2, -6], [1, 2.4, 8], 2),
  wall('WallEastSouth', [14.5, 1.2, 6], [1, 2.4, 8], 2),

  // the two hallways: side walls, end caps and the purple portals at their mouths
  wall('HallWestSideNorth', [-17.25, 1.2, -2.5], [6.5, 2.4, 1], 1.6),
  wall('HallWestSideSouth', [-17.25, 1.2, 2.5], [6.5, 2.4, 1], 1.6),
  wall('HallEastSideNorth', [17.25, 1.2, -2.5], [6.5, 2.4, 1], 1.6),
  wall('HallEastSideSouth', [17.25, 1.2, 2.5], [6.5, 2.4, 1], 1.6),
  wall('HallWestEnd', [-20.5, 1.2, 0], [1, 2.4, 6], 1.5),
  wall('HallEastEnd', [20.5, 1.2, 0], [1, 2.4, 6], 1.5),
  node(MeshInstance3D, { name: 'PortalWest', mesh: { shape: 'box', size: [0.35, 2.2, 4.2] }, material: { color: '#a44cff', emissive: '#a44cff', emissiveIntensity: 2.4 }, position: [-19.85, 1.1, 0] }),
  node(MeshInstance3D, { name: 'PortalEast', mesh: { shape: 'box', size: [0.35, 2.2, 4.2] }, material: { color: '#a44cff', emissive: '#a44cff', emissiveIntensity: 2.4 }, position: [19.85, 1.1, 0] }),
  node(OmniLight3D, { name: 'PortalLightWest', color: '#9a4fff', energy: 4.5, range: 11, position: [-18, 1.6, 0] }),
  node(OmniLight3D, { name: 'PortalLightEast', color: '#9a4fff', energy: 4.5, range: 11, position: [18, 1.6, 0] }),

  // tables to hide behind, barrels and crates along the walls
  table(0), table(1), table(2), table(3), table(4), table(5),
  barrel(0), barrel(1), barrel(2), barrel(3), barrel(4), barrel(5),
  crate(0), crate(1),

  // torches on the north and south walls
  node(Torch, { name: 'Torch0', position: [-8, 0, -8.7] }),
  node(Torch, { name: 'Torch1', position: [8, 0, -8.7] }),
  node(Torch, { name: 'Torch2', position: [-8, 0, 8.7] }),
  node(Torch, { name: 'Torch3', position: [8, 0, 8.7] }),
]);