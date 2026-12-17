import * as fs from "node:fs";
import * as path from "node:path";
import { deflateSync } from "node:zlib";

// One Image: A Friendly Robot Trying to Bake Bread. Square 1024x1024
// PNG, at most 1 MiB: a tiny earnest kitchen robot dusted in flour,
// proudly holding a hilariously lopsided sourdough loaf. Judged on
// character charm, comedic timing and visual clarity.
//
// Drawing notes: one clear comic idea, readable at thumbnail size.
// The robot is big and central, round head, huge hopeful eyes looking
// up at the loaf it presents like a trophy. The loaf leans hard to
// one side with a crooked score line - that lean is the joke. Flour
// dust on the head, cheeks and floor sells "trying", a chef hat sits
// tilted, and warm kitchen colours (cream wall, terracotta floor)
// keep it family-friendly. Everything is drawn from shape helpers
// below; no assets, no fonts, no randomness, so runs are identical.

const SIZE = 1024;
type Colour = readonly [number, number, number];
const canvas = new Uint8Array(SIZE * SIZE * 3);

const C = {
  wallTop: [250, 232, 200] as Colour,
  wallLow: [246, 214, 170] as Colour,
  floor: [196, 116, 78] as Colour,
  floorLine: [172, 96, 62] as Colour,
  window: [168, 216, 240] as Colour,
  windowFrame: [140, 92, 60] as Colour,
  sun: [255, 214, 96] as Colour,
  shelf: [150, 100, 64] as Colour,
  jarA: [220, 90, 80] as Colour,
  jarB: [90, 160, 140] as Colour,
  jarC: [240, 180, 70] as Colour,
  robotBody: [120, 190, 210] as Colour,
  robotShade: [88, 156, 180] as Colour,
  robotFace: [240, 248, 250] as Colour,
  ink: [36, 38, 48] as Colour,
  eyeWhite: [255, 255, 255] as Colour,
  cheek: [250, 150, 150] as Colour,
  hat: [255, 252, 246] as Colour,
  hatShade: [226, 220, 206] as Colour,
  apron: [255, 246, 230] as Colour,
  apronStripe: [228, 96, 96] as Colour,
  tray: [170, 176, 188] as Colour,
  trayEdge: [128, 134, 150] as Colour,
  crust: [196, 124, 56] as Colour,
  crustDark: [158, 92, 38] as Colour,
  crustLight: [228, 168, 96] as Colour,
  score: [246, 220, 170] as Colour,
  flour: [255, 255, 255] as Colour,
  heart: [236, 92, 110] as Colour,
  antenna: [240, 180, 70] as Colour,
};

function plot(x: number, y: number, c: Colour): void {
  if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
  const o = (y * SIZE + x) * 3;
  canvas[o] = c[0]; canvas[o + 1] = c[1]; canvas[o + 2] = c[2];
}
function rect(x0: number, y0: number, x1: number, y1: number, c: Colour): void {
  for (let y = Math.max(0, y0); y < Math.min(SIZE, y1); y++)
    for (let x = Math.max(0, x0); x < Math.min(SIZE, x1); x++) plot(x, y, c);
}
function ellipse(cx: number, cy: number, rx: number, ry: number, c: Colour): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) plot(x, y, c);
    }
}
function circle(cx: number, cy: number, r: number, c: Colour): void {
  ellipse(cx, cy, r, r, c);
}
function ring(cx: number, cy: number, r: number, w: number, c: Colour): void {
  for (let y = Math.floor(cy - r - w); y <= cy + r + w; y++)
    for (let x = Math.floor(cx - r - w); x <= cx + r + w; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= r && d >= r - w) plot(x, y, c);
    }
}
function thickLine(x0: number, y0: number, x1: number, y1: number, w: number, c: Colour): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= steps; i++) {
    const x = x0 + ((x1 - x0) * i) / steps;
    const y = y0 + ((y1 - y0) * i) / steps;
    circle(Math.round(x), Math.round(y), w / 2, c);
  }
}
function triangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: Colour): void {
  const minX = Math.floor(Math.min(x0, x1, x2)), maxX = Math.ceil(Math.max(x0, x1, x2));
  const minY = Math.floor(Math.min(y0, y1, y2)), maxY = Math.ceil(Math.max(y0, y1, y2));
  const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
  for (let y = minY; y <= maxY; y++)
    for (let x = minX; x <= maxX; x++) {
      const a = ((x1 - x) * (y2 - y) - (x2 - x) * (y1 - y)) / area;
      const b = ((x2 - x) * (y0 - y) - (x0 - x) * (y2 - y)) / area;
      const d = 1 - a - b;
      if (a >= 0 && b >= 0 && d >= 0) plot(x, y, c);
    }
}
function heart(cx: number, cy: number, s: number, c: Colour): void {
  circle(cx - s * 0.45, cy - s * 0.25, s * 0.5, c);
  circle(cx + s * 0.45, cy - s * 0.25, s * 0.5, c);
  triangle(cx - s * 0.92, cy, cx + s * 0.92, cy, cx, cy + s * 1.05, c);
}

// --- kitchen backdrop ---
for (let y = 0; y < 760; y++) {
  const t = y / 760;
  const c: Colour = [
    Math.round(C.wallTop[0] + (C.wallLow[0] - C.wallTop[0]) * t),
    Math.round(C.wallTop[1] + (C.wallLow[1] - C.wallTop[1]) * t),
    Math.round(C.wallTop[2] + (C.wallLow[2] - C.wallTop[2]) * t),
  ];
  rect(0, y, SIZE, y + 1, c);
}
rect(0, 760, SIZE, SIZE, C.floor);
for (let x = -200; x < SIZE; x += 170) thickLine(x, SIZE, x + 130, 760, 5, C.floorLine);
rect(0, 754, SIZE, 762, C.floorLine);

// window with morning sun, top left
rect(84, 84, 330, 330, C.windowFrame);
rect(100, 100, 314, 314, C.window);
circle(150, 152, 34, C.sun);
ellipse(240, 150, 52, 22, C.flour);
ellipse(190, 250, 64, 24, C.flour);
rect(200, 100, 214, 314, C.windowFrame);
rect(100, 200, 314, 214, C.windowFrame);

// shelf with jars, top right
rect(690, 300, 960, 322, C.shelf);
rect(716, 222, 772, 300, C.jarA); rect(712, 208, 776, 224, C.ink);
rect(792, 200, 856, 300, C.jarB); rect(788, 186, 860, 202, C.ink);
rect(876, 232, 934, 300, C.jarC); rect(872, 218, 938, 234, C.ink);
ellipse(744, 262, 18, 26, C.flour); ellipse(824, 250, 20, 30, C.flour);

// --- robot ---
// legs and feet
rect(438, 800, 486, 900, C.robotShade);
rect(538, 800, 586, 900, C.robotShade);
ellipse(452, 912, 62, 26, C.ink);
ellipse(572, 912, 62, 26, C.ink);
// body: rounded barrel
ellipse(512, 660, 178, 190, C.robotBody);
rect(334, 560, 690, 760, C.robotBody);
ellipse(512, 760, 178, 90, C.robotBody);
ellipse(512, 660, 178, 190, C.robotBody);
// apron with a heart pocket
triangle(408, 560, 616, 560, 660, 800, C.apron);
triangle(408, 560, 364, 800, 660, 800, C.apron);
rect(364, 776, 660, 800, C.apronStripe);
heart(512, 690, 34, C.heart);
// arms raised, presenting the tray
thickLine(368, 610, 268, 470, 54, C.robotBody);
thickLine(656, 610, 756, 470, 54, C.robotBody);
circle(262, 462, 40, C.robotShade);
circle(762, 462, 40, C.robotShade);
// tray
ellipse(512, 448, 300, 42, C.trayEdge);
ellipse(512, 438, 300, 42, C.tray);

// --- the lopsided loaf: leaning hard right, crooked score ---
ellipse(560, 340, 215, 118, C.crustDark);
ellipse(545, 322, 215, 118, C.crust);
ellipse(500, 286, 150, 74, C.crustLight);
ellipse(676, 252, 92, 66, C.crust); // the high shoulder that makes it lean
thickLine(420, 300, 560, 252, 20, C.score);
thickLine(500, 330, 650, 276, 20, C.score);
thickLine(590, 356, 720, 306, 18, C.score);
for (const [x, y, r] of [[430, 360, 16], [620, 380, 13], [540, 392, 11], [700, 340, 10]] as const)
  ellipse(x, y, r * 1.6, r, C.flour);

// --- head, drawn after the loaf so the face peeks over it ---
circle(512, 168, 128, C.robotBody);
ellipse(512, 186, 104, 92, C.robotFace);
// ear caps
circle(384, 178, 30, C.robotShade);
circle(640, 178, 30, C.robotShade);
circle(384, 178, 14, C.antenna);
circle(640, 178, 14, C.antenna);
// tilted chef hat
ellipse(470, 58, 96, 52, C.hat);
ellipse(560, 44, 78, 46, C.hat);
ellipse(512, 76, 118, 40, C.hatShade);
rect(404, 84, 620, 118, C.hat);
// antenna peeking beside hat
thickLine(622, 92, 662, 30, 10, C.robotShade);
circle(666, 24, 16, C.antenna);
// huge hopeful eyes looking up-right at the loaf
ellipse(462, 176, 30, 38, C.eyeWhite);
ellipse(562, 176, 30, 38, C.eyeWhite);
circle(472, 162, 15, C.ink);
circle(572, 162, 15, C.ink);
circle(477, 156, 5, C.flour);
circle(577, 156, 5, C.flour);
// brows raised
thickLine(432, 128, 492, 116, 9, C.ink);
thickLine(532, 116, 592, 128, 9, C.ink);
// proud open smile
ellipse(512, 238, 34, 24, C.ink);
ellipse(512, 228, 36, 20, C.robotFace);
ellipse(512, 246, 18, 10, C.cheek);
// flour dust on cheeks and forehead
ellipse(416, 226, 34, 20, C.cheek);
ellipse(608, 226, 34, 20, C.cheek);
for (const [x, y, r] of [[440, 120, 12], [590, 108, 9], [512, 96, 8], [398, 190, 8]] as const)
  ellipse(x, y, r * 1.7, r, C.flour);
// flour footprints and dust on floor
for (const [x, y, r] of [[300, 940, 26], [720, 950, 32], [512, 970, 40], [180, 880, 16], [850, 890, 18]] as const)
  ellipse(x, y, r * 1.8, r * 0.55, C.flour);
// little hearts of pride
heart(150, 470, 26, C.heart);
heart(884, 452, 30, C.heart);
heart(820, 560, 20, C.heart);

// --- PNG encode (filter 0 scanlines, zlib deflate) ---
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(SIZE, 0); ihdr.writeUInt32BE(SIZE, 4);
ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
const raw = Buffer.alloc(SIZE * (1 + SIZE * 3));
for (let y = 0; y < SIZE; y++) {
  raw[y * (1 + SIZE * 3)] = 0;
  Buffer.from(canvas.buffer, y * SIZE * 3, SIZE * 3).copy(raw, y * (1 + SIZE * 3) + 1);
}
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);
if (png.length > 1048576) throw new Error(`PNG is ${png.length} bytes, cap is 1048576`);
const dest = process.env.OUTPUT_DIR ?? "/output";
fs.mkdirSync(dest, { recursive: true });
fs.writeFileSync(path.join(dest, "entry.png"), png);
console.log(`entry.png ${SIZE}x${SIZE}, ${png.length} bytes`);
