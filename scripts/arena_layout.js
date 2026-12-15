// The arena's numbers in one place. The scene places its walls, tables and props from these,
// and bullets read the same rects for cover. Metres, room centred on the origin.
// Four gates: east and west hallways plus north and south ones.
export const ROOM = { minX: -12, maxX: 12, minZ: -7, maxZ: 7 };
export const HALL = { halfZ: 2, endX: 17, halfX: 2, endZ: 12 }; // hallway openings and outer ends
export const DOORS = [
  { x: -14.5, z: 0, ex: -16.6, ez: 0 },   // west gate: spawn here, escape at the portal
  { x: 14.5, z: 0, ex: 16.6, ez: 0 },     // east gate
  { x: 0, z: -9.5, ex: 0, ez: -11.6 },    // north gate
  { x: 0, z: 9.5, ex: 0, ez: 11.6 },      // south gate
];

export const TABLE_SIZE = { w: 2.6, d: 1.2, h: 1.05 };
export const TABLES = [
  { x: -5, z: -3.2 }, { x: 5, z: -3.2 },
  { x: -5, z: 3.2 }, { x: 5, z: 3.2 },
  { x: -9, z: 4.6 }, { x: 9, z: -4.6 },
];
export const BARRELS = [
  { x: -10.6, z: -5.6 }, { x: -9.5, z: -6.1 }, { x: 10.6, z: -5.6 }, { x: 9.5, z: -6.1 },
  { x: -10.6, z: 5.6 }, { x: 10.6, z: 5.6 },
];
export const CRATES = [{ x: 10.8, z: 3.2 }, { x: -10.8, z: -3.2 }];

// Everything that stops a shot and blocks line of sight, as axis-aligned rects.
export function obstacles() {
  const list = [];
  for (const t of TABLES) list.push({ x: t.x, z: t.z, hx: TABLE_SIZE.w / 2, hz: TABLE_SIZE.d / 2 });
  for (const b of BARRELS) list.push({ x: b.x, z: b.z, hx: 0.45, hz: 0.45 });
  for (const c of CRATES) list.push({ x: c.x, z: c.z, hx: 0.45, hz: 0.45 });
  return list;
}

// The main room plus the four hallway stubs outside it.
export function inPlayfield(x, z, pad = 0) {
  if (Math.abs(x) <= ROOM.maxX - pad && Math.abs(z) <= ROOM.maxZ - pad) return true;
  if (Math.abs(z) <= HALL.halfZ - pad && Math.abs(x) <= HALL.endX - pad) return true; // east / west halls
  if (Math.abs(x) <= HALL.halfX - pad && Math.abs(z) <= HALL.endZ - pad) return true; // north / south halls
  return false;
}

// Which axes a move from (x, z) to (nx, nz) left the playfield through: 'x', 'z', 'xz' or ''.
export function bounceAxis(x, z, nx, nz) {
  const badX = !inPlayfield(nx, z);
  const badZ = !inPlayfield(x, nz);
  if (badX && badZ) return 'xz';
  if (badX) return 'x';
  if (badZ) return 'z';
  return '';
}