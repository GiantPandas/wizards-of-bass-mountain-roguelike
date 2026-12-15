// The arena's numbers in one place. The scene places its walls, tables and props from these,
// and bullets read the same rects for cover. Metres, room centred on the origin.
export const ROOM = { minX: -14, maxX: 14, minZ: -9, maxZ: 9 };
export const HALL = { halfZ: 2, endX: 20 };                        // hallway openings in the side walls
export const DOORS = [{ x: -16.5, z: 0 }, { x: 16.5, z: 0 }];      // where waves enter

export const TABLE_SIZE = { w: 2.6, d: 1.2, h: 1.05 };
export const TABLES = [
  { x: -6, z: -3.8 }, { x: 6, z: -3.8 },
  { x: -6, z: 3.8 }, { x: 6, z: 3.8 },
  { x: -10.5, z: -5.6 }, { x: 10.5, z: 5.6 },
];
export const BARRELS = [
  { x: -12.3, z: -7.3 }, { x: -11.2, z: -7.9 }, { x: 12.3, z: -7.3 }, { x: 11.2, z: -7.9 },
  { x: -12.3, z: 7.3 }, { x: 12.3, z: 7.3 },
];
export const CRATES = [{ x: 12.5, z: 4.6 }, { x: -12.5, z: -4.6 }];

// Everything that stops a shot and blocks line of sight, as axis-aligned rects.
export function obstacles() {
  const list = [];
  for (const t of TABLES) list.push({ x: t.x, z: t.z, hx: TABLE_SIZE.w / 2, hz: TABLE_SIZE.d / 2 });
  for (const b of BARRELS) list.push({ x: b.x, z: b.z, hx: 0.45, hz: 0.45 });
  for (const c of CRATES) list.push({ x: c.x, z: c.z, hx: 0.45, hz: 0.45 });
  return list;
}

// The main room, plus the two hallway stubs outside it.
export function inPlayfield(x, z, pad = 0) {
  if (Math.abs(x) <= ROOM.maxX - pad && Math.abs(z) <= ROOM.maxZ - pad) return true;
  return Math.abs(z) <= HALL.halfZ - pad && Math.abs(x) <= HALL.endX - pad;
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