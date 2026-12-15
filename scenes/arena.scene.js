import { node, Node3D, StaticBody3D, CollisionShape3D, MeshInstance3D, OmniLight3D } from 'draum';
import { Torch } from '../scripts/torch.js';
import { TABLES, BARRELS, CRATES, PILLARS, TABLE_SIZE } from '../scripts/arena_layout.js';

// The dungeon room: stone floor, four hallway stubs with glowing portals in the walls,
// tables and barrels to hide behind, torches on the walls. Positions come from arena_layout.
// Walls are drawn as a textured band plus a top cap (and posts at every end) so no face is
// stretched: each face gets bricks that stay about a metre wide however long the wall is.
const floorMat = { map: 'textures/floor.png', repeat: [6.5, 4], roughness: 0.95 };
const hallFloorMat = { map: 'textures/floor.png', repeat: [1.25, 1], roughness: 0.95 };
const woodMat = { map: 'textures/wood.png', repeat: [1.3, 0.6], roughness: 0.75 };

function wall(name, position, size) {
  const [w, h, d] = size;
  const bandH = 2.1;
  const long = w >= d; // the axis the wall runs along
  const runLen = long ? w : d;
  const thick = long ? d : w;
  const bandMat = { map: 'textures/wall.png', repeat: [runLen / 4, bandH / 4], roughness: 0.9 };
  const capMat = { map: 'textures/wall.png', repeat: [thick / 4, runLen / 4], roughness: 0.9 };
  const postMat = { map: 'textures/wall.png', repeat: [0.27, 0.6], roughness: 0.9 };
  const end = long ? w / 2 - 0.53 : d / 2 - 0.53;
  return node(StaticBody3D, { name, position }, [
    node(CollisionShape3D, { shape: 'box', size }),
    node(MeshInstance3D, { mesh: { shape: 'box', size: [w, bandH, d] }, material: bandMat, position: [0, -0.15, 0] }),
    node(MeshInstance3D, { mesh: { shape: 'box', size: [w + 0.15, 0.3, d + 0.15] }, material: capMat, position: [0, 1.05, 0] }),
    node(MeshInstance3D, { mesh: { shape: 'box', size: [1.06, 2.4, 1.06] }, material: postMat, position: long ? [-end, 0, 0] : [0, 0, -end] }),
    node(MeshInstance3D, { mesh: { shape: 'box', size: [1.06, 2.4, 1.06] }, material: postMat, position: long ? [end, 0, 0] : [0, 0, end] }),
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

// stone pillar: floor-to-ceiling block, cover for shots and line of sight
function pillar(i) {
  const p = PILLARS[i];
  const size = [p.w, 2.4, p.d];
  return node(StaticBody3D, { name: `Pillar${i}`, position: [p.x, 0, p.z] }, [
    node(CollisionShape3D, { shape: 'box', size, position: [0, 1.2, 0] }),
    node(MeshInstance3D, { mesh: { shape: 'box', size }, material: { map: 'textures/wall.png', repeat: [Math.max(p.w, p.d) / 4, 0.6], roughness: 0.9 }, position: [0, 1.2, 0] }),
    node(MeshInstance3D, { mesh: { shape: 'box', size: [p.w + 0.2, 0.22, p.d + 0.2] }, material: { map: 'textures/wall.png', repeat: [Math.max(p.w, p.d) / 4, 0.1], roughness: 0.9 }, position: [0, 2.35, 0] }),
  ]);
}

function portal(name, position, size, lightPosition) {
  return [
    node(MeshInstance3D, { name, mesh: { shape: 'box', size }, material: { color: '#a44cff', emissive: '#a44cff', emissiveIntensity: 2.4 }, position }),
    node(OmniLight3D, { name: `${name}Light`, color: '#9a4fff', energy: 4.5, range: 11, position: lightPosition }),
  ];
}

export default node(Node3D, { name: 'Arena' }, [
  // ground the characters walk on: room and four halls
  node(StaticBody3D, { name: 'Ground', position: [0, -0.5, 0] }, [
    node(CollisionShape3D, { shape: 'box', size: [26, 1, 16] }),
  ]),
  node(StaticBody3D, { name: 'GroundWestHall', position: [-14.5, -0.5, 0] }, [
    node(CollisionShape3D, { shape: 'box', size: [6, 1, 6] }),
  ]),
  node(StaticBody3D, { name: 'GroundEastHall', position: [14.5, -0.5, 0] }, [
    node(CollisionShape3D, { shape: 'box', size: [6, 1, 6] }),
  ]),
  node(StaticBody3D, { name: 'GroundNorthHall', position: [0, -0.5, -9.5] }, [
    node(CollisionShape3D, { shape: 'box', size: [6, 1, 6] }),
  ]),
  node(StaticBody3D, { name: 'GroundSouthHall', position: [0, -0.5, 9.5] }, [
    node(CollisionShape3D, { shape: 'box', size: [6, 1, 6] }),
  ]),

  // floors and the rug under the pedestal
  node(MeshInstance3D, { name: 'Floor', mesh: { shape: 'plane', size: [26, 16] }, material: floorMat }),
  // hallway floors sit 1 cm under the room floor where they overlap at the gate mouths,
  // so nothing z-fights and there is no hole in any threshold
  node(MeshInstance3D, { name: 'FloorWest', mesh: { shape: 'plane', size: [5, 4] }, material: hallFloorMat, position: [-14.5, -0.01, 0] }),
  node(MeshInstance3D, { name: 'FloorEast', mesh: { shape: 'plane', size: [5, 4] }, material: hallFloorMat, position: [14.5, -0.01, 0] }),
  node(MeshInstance3D, { name: 'FloorNorth', mesh: { shape: 'plane', size: [4, 5] }, material: hallFloorMat, position: [0, -0.01, -9.5] }),
  node(MeshInstance3D, { name: 'FloorSouth', mesh: { shape: 'plane', size: [4, 5] }, material: hallFloorMat, position: [0, -0.01, 9.5] }),
  node(MeshInstance3D, { name: 'Rug', mesh: { shape: 'plane', size: [9, 6] }, material: { map: 'textures/rug.png', roughness: 1 }, position: [0, 0.02, 0] }),

  // the room's walls, with a gate gap in every side
  wall('WallNorthWest', [-7, 1.2, -7.5], [10, 2.4, 1]),
  wall('WallNorthEast', [7, 1.2, -7.5], [10, 2.4, 1]),
  wall('WallSouthWest', [-7, 1.2, 7.5], [10, 2.4, 1]),
  wall('WallSouthEast', [7, 1.2, 7.5], [10, 2.4, 1]),
  wall('WallWestNorth', [-12.5, 1.2, -4.5], [1, 2.4, 5]),
  wall('WallWestSouth', [-12.5, 1.2, 4.5], [1, 2.4, 5]),
  wall('WallEastNorth', [12.5, 1.2, -4.5], [1, 2.4, 5]),
  wall('WallEastSouth', [12.5, 1.2, 4.5], [1, 2.4, 5]),

  // the four hallways: side walls, end caps and glowing portals at their mouths
  wall('HallWestSideNorth', [-14.5, 1.2, -2.5], [5, 2.4, 1]),
  wall('HallWestSideSouth', [-14.5, 1.2, 2.5], [5, 2.4, 1]),
  wall('HallEastSideNorth', [14.5, 1.2, -2.5], [5, 2.4, 1]),
  wall('HallEastSideSouth', [14.5, 1.2, 2.5], [5, 2.4, 1]),
  wall('HallNorthSideWest', [-2.5, 1.2, -9.5], [1, 2.4, 5]),
  wall('HallNorthSideEast', [2.5, 1.2, -9.5], [1, 2.4, 5]),
  wall('HallSouthSideWest', [-2.5, 1.2, 9.5], [1, 2.4, 5]),
  wall('HallSouthSideEast', [2.5, 1.2, 9.5], [1, 2.4, 5]),
  wall('HallWestEnd', [-17.5, 1.2, 0], [1, 2.4, 5]),
  wall('HallEastEnd', [17.5, 1.2, 0], [1, 2.4, 5]),
  wall('HallNorthEnd', [0, 1.2, -12.5], [5, 2.4, 1]),
  wall('HallSouthEnd', [0, 1.2, 12.5], [5, 2.4, 1]),
  ...portal('PortalWest', [-16.85, 1.1, 0], [0.35, 2.2, 4.2], [-15, 1.6, 0]),
  ...portal('PortalEast', [16.85, 1.1, 0], [0.35, 2.2, 4.2], [15, 1.6, 0]),
  ...portal('PortalNorth', [0, 1.1, -11.85], [4.2, 2.2, 0.35], [0, 1.6, -10]),
  ...portal('PortalSouth', [0, 1.1, 11.85], [4.2, 2.2, 0.35], [0, 1.6, 10]),

  // whatever this layout's cover is: tables, barrels, crates and stone pillars
  ...TABLES.map((_, i) => table(i)),
  ...BARRELS.map((_, i) => barrel(i)),
  ...CRATES.map((_, i) => crate(i)),
  ...PILLARS.map((_, i) => pillar(i)),

  // torches on the north and south walls, clear of the gates
  node(Torch, { name: 'Torch0', position: [-6, 0, -6.7] }),
  node(Torch, { name: 'Torch1', position: [6, 0, -6.7] }),
  node(Torch, { name: 'Torch2', position: [-6, 0, 6.7] }),
  node(Torch, { name: 'Torch3', position: [6, 0, 6.7] }),
]);