// The arena's numbers in one place. Three room layouts cycle per visit (a counter in
// localStorage picks one at load), so every session can get a different floor plan.
// The scene places its walls, tables and props from these, and bullets read the same
// rects for cover. Metres, room centred on the origin.
export const ROOM = { minX: -12, maxX: 12, minZ: -7, maxZ: 7 };
export const HALL = { halfZ: 2, endX: 17, halfX: 2, endZ: 12 }; // hallway openings and outer ends
// Four gates: spawn just inside each tunnel (x, z), escape at the portal (ex, ez).
export const DOORS = [
  { x: -14.5, z: 0, ex: -16.6, ez: 0 },   // west gate
  { x: 14.5, z: 0, ex: 16.6, ez: 0 },     // east gate
  { x: 0, z: -9.5, ex: 0, ez: -11.6 },    // north gate
  { x: 0, z: 9.5, ex: 0, ez: 11.6 },      // south gate
];

export const TABLE_SIZE = { w: 2.6, d: 1.2, h: 1.05 };

const CROSS = {
  name: 'The Cross',
  tables: [
    { x: -5, z: -3.2 }, { x: 5, z: -3.2 },
    { x: -5, z: 3.2 }, { x: 5, z: 3.2 },
    { x: -9, z: 4.6 }, { x: 9, z: -4.6 },
  ],
  barrels: [
    { x: -10.6, z: -5.6 }, { x: -9.5, z: -6.1 }, { x: 10.6, z: -5.6 }, { x: 9.5, z: -6.1 },
    { x: -10.6, z: 5.6 }, { x: 10.6, z: 5.6 },
  ],
  crates: [{ x: 10.8, z: 3.2 }, { x: -10.8, z: -3.2 }],
  pillars: [],
};

// A ring of stone pillars between the rug and the corners: more cover, less open floor.
const PILLAR_RING = {
  name: 'The Pillar Ring',
  // tables keep clear of the wizard's start at (0, 5) and the gate axes
  tables: [{ x: -6, z: 5.5 }, { x: 6, z: -5.5 }],
  barrels: [
    { x: -10.6, z: -5.6 }, { x: 10.6, z: -5.6 },
    { x: -10.6, z: 5.6 }, { x: 10.6, z: 5.6 },
  ],
  crates: [{ x: -9.5, z: 0 }, { x: 9.5, z: 0 }],
  pillars: [
    { x: -6.5, z: -3.8, w: 1.8, d: 1.8 }, { x: 6.5, z: -3.8, w: 1.8, d: 1.8 },
    { x: -6.5, z: 3.8, w: 1.8, d: 1.8 }, { x: 6.5, z: 3.8, w: 1.8, d: 1.8 },
  ],
};

// Two long walls across the room split it into lanes: the east and west gates are no
// longer a straight walk, shapes and shots have to route through the middle or around.
const LANES = {
  name: 'The Lanes',
  tables: [
    { x: -8, z: -4.6 }, { x: 8, z: -4.6 },
    { x: -8, z: 4.6 }, { x: 8, z: 4.6 },
  ],
  barrels: [{ x: -3, z: -5.5 }, { x: 3, z: -5.5 }, { x: -3, z: 5.5 }, { x: 3, z: 5.5 }],
  crates: [{ x: -10.8, z: 0 }, { x: 10.8, z: 0 }],
  pillars: [
    { x: -7, z: 0, w: 6, d: 1 }, { x: 7, z: 0, w: 6, d: 1 },
  ],
};

export const LAYOUTS = [CROSS, PILLAR_RING, LANES];

// One layout per page load, cycling through the list so repeated visits see new rooms.
let variant = 0;
try {
  const n = Number(localStorage.getItem('wobm-layout') ?? '0');
  variant = (Number.isFinite(n) ? Math.abs(Math.trunc(n)) : 0) % LAYOUTS.length;
  localStorage.setItem('wobm-layout', String((Number.isFinite(n) ? Math.trunc(n) : 0) + 1));
} catch {
  // no storage (private mode etc.): always the cross room
}

export const LAYOUT = LAYOUTS[variant];
export const TABLES = LAYOUT.tables;
export const BARRELS = LAYOUT.barrels;
export const CRATES = LAYOUT.crates;
export const PILLARS = LAYOUT.pillars;

// Everything that stops a shot and blocks line of sight, as axis-aligned rects.
export function obstacles() {
  const list = [];
  for (const t of TABLES) list.push({ x: t.x, z: t.z, hx: TABLE_SIZE.w / 2, hz: TABLE_SIZE.d / 2 });
  for (const b of BARRELS) list.push({ x: b.x, z: b.z, hx: 0.45, hz: 0.45 });
  for (const c of CRATES) list.push({ x: c.x, z: c.z, hx: 0.45, hz: 0.45 });
  for (const p of PILLARS) list.push({ x: p.x, z: p.z, hx: p.w / 2, hz: p.d / 2 });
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
