// Writes the game's tileable textures into textures/. Run from the game folder:
//   node .tools/make_textures.mjs
// (kept in a dot folder: draum check scans every non-hidden file as game code)
// Pure node, no dependencies: builds RGBA pixels and encodes PNG by hand.
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

// ---- png encoding ----------------------------------------------------------
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return ~c >>> 0;
}

function chunk(type, data) {
  const out = Buffer.alloc(8 + data.length + 4);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}

function png(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter: none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type: RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---- helpers ---------------------------------------------------------------
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// stable per-cell hash so bricks tile without storing anything
function hash2(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >>> 13)) | 0;
  h = Math.imul(h, 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

function hsl(h, s, l) {
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
}

function canvas(size) {
  return { size, data: Buffer.alloc(size * size * 4) };
}

function put(c, x, y, r, g, b) {
  const i = (y * c.size + x) * 4;
  c.data[i] = r; c.data[i + 1] = g; c.data[i + 2] = b; c.data[i + 3] = 255;
}

// ---- the four textures -----------------------------------------------------
// Stone floor: 4x4 m per tile, 1 m bricks, running bond, mortar and wear.
function floorTexture() {
  const S = 512, B = 128, M = 5;
  const c = canvas(S);
  for (let y = 0; y < S; y++) {
    const row = Math.floor(y / B);
    const off = (row % 2) * (B / 2);
    for (let x = 0; x < S; x++) {
      const bx = Math.floor(((x + off) % S) / B);
      const mortar = (y % B) < M || ((x + off) % B) < M;
      const cell = hash2(bx, row);
      if (mortar) {
        const n = (hash2(x, y) % 7) - 3;
        put(c, x, y, 22 + n, 16 + n, 34 + n);
        continue;
      }
      let [h, s, l] = [264 + (cell % 11) - 5, 16, 32 + (cell % 9) - 4];
      if (cell % 11 === 0) l -= 5;                       // worn bricks sit darker
      const n = (hash2(x * 3, y * 5) % 9) - 4;           // speckle
      const [r, g, b] = hsl(h, s, l + n * 0.7);
      put(c, x, y, r, g, b);
    }
  }
  return c;
}

// Dungeon wall: same family but lighter, with a bevel per brick row.
function wallTexture() {
  const S = 512, BW = 128, BH = 64, M = 4;
  const c = canvas(S);
  for (let y = 0; y < S; y++) {
    const row = Math.floor(y / BH);
    const off = (row % 2) * (BW / 2);
    const inRow = y % BH;
    for (let x = 0; x < S; x++) {
      const bx = Math.floor(((x + off) % S) / BW);
      const mortar = inRow < M || ((x + off) % BW) < M;
      const cell = hash2(bx, row);
      if (mortar) {
        const n = (hash2(x, y) % 7) - 3;
        put(c, x, y, 18 + n, 13 + n, 28 + n);
        continue;
      }
      let l = 38 + (cell % 9) - 4;
      if (inRow < M + 3) l += 8;                         // lit top edge
      if (inRow > BH - M - 3) l -= 7;                    // shaded bottom edge
      if (cell % 13 === 0) l -= 6;
      const n = (hash2(x * 3, y * 7) % 9) - 4;
      const [r, g, b] = hsl(262 + (cell % 9) - 4, 15, l + n * 0.6);
      put(c, x, y, r, g, b);
    }
  }
  return c;
}

// Wood: vertical planks with grain, for tables, barrels and crates.
function woodTexture() {
  const S = 256, P = 64;
  const c = canvas(S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const plank = Math.floor(x / P);
      const seam = x % P < 3;
      if (seam) { put(c, x, y, 36, 22, 14); continue; }
      const cell = hash2(plank, 7);
      let l = 35 + (cell % 7) - 3;
      // grain: wavering vertical streaks
      const g = Math.sin(y * 0.22 + plank * 5.1 + Math.sin(y * 0.06 + plank * 2.3) * 4);
      l += g * 3.5;
      const n = (hash2(x, y) % 7) - 3;
      const [r, gg, b] = hsl(26 + (cell % 7), 40, l + n * 0.8);
      put(c, x, y, r, gg, b);
    }
  }
  return c;
}

// The rug under the pedestal: woven violet with a border and a lattice.
function rugTexture() {
  const S = 256;
  const c = canvas(S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const d = Math.min(x, y, S - 1 - x, S - 1 - y);
      let h = 272, s = 40, l = 25;
      if (d < 10) { h = 276; s = 48; l = 34; }                       // outer border
      else if (d >= 16 && d < 20) { h = 276; s = 42; l = 30; }        // inner line
      const n = (hash2(x * 5, y * 3) % 9) - 4;                        // weave noise
      const [r, g, b] = hsl(h + (n % 5), s, l + n * 0.8);
      put(c, x, y, r, g, b);
    }
  }
  return c;
}

// ---- write them out --------------------------------------------------------
mkdirSync('textures', { recursive: true });
const jobs = [
  ['floor.png', floorTexture()],
  ['wall.png', wallTexture()],
  ['wood.png', woodTexture()],
  ['rug.png', rugTexture()],
];
for (const [name, c] of jobs) {
  writeFileSync(`textures/${name}`, png(c.size, c.size, c.data));
}
console.log('wrote ' + jobs.map(([n]) => `textures/${n}`).join(', '));