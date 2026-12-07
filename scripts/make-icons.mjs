// Draws the app icons as PNGs, with no dependencies: a ring split into three
// arcs (carbo, proteína, gordura) around a plate, on the warm dark ground.
// Same rasteriser as Halter's icon script.
// Run: npm run icons
import { Buffer } from 'node:buffer';
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const BG = [0x1f, 0x1d, 0x1a];
const WHITE = [0xff, 0xff, 0xff];

/* PNG encoding */

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (kind, data) => {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(kind, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
};
function png(size, rgba) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bit depth
  header[9] = 6; // RGBA
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const PEACH = [0xf5, 0xc9, 0x8c];
const SAGE = [0xb9, 0xd0, 0xa8];
const LILAC = [0xe2, 0xcb, 0xe6];
const CREAM = [0xfb, 0xf8, 0xf3];

/* Shapes, in a 0..100 design space */

const circle = (r) => (x, y) => (x - 50) ** 2 + (y - 50) ** 2 <= r * r;
const roundedSquare = (r) => (x, y) => {
  const dx = Math.max(Math.abs(x - 50) - (50 - r), 0);
  const dy = Math.max(Math.abs(y - 50) - (50 - r), 0);
  return dx * dx + dy * dy <= r * r;
};
const full = () => true;

/** Ring between radii, from angle a to b (degrees, clockwise from the top). */
const arc = (inner, outer, a, b) => (x, y) => {
  const d2 = (x - 50) ** 2 + (y - 50) ** 2;
  if (d2 < inner * inner || d2 > outer * outer) return false;
  const deg = ((Math.atan2(x - 50, -(y - 50)) * 180) / Math.PI + 360) % 360;
  return deg >= a && deg <= b;
};

function mark({ c1, c2, c3, plate }) {
  return [
    { shape: arc(25, 36, 8, 152), color: c1 },
    { shape: arc(25, 36, 164, 248), color: c2 },
    { shape: arc(25, 36, 260, 352), color: c3 },
    { shape: circle(15), color: plate },
  ];
}

/* Rasteriser */

function render(size, layers, { scale = 1, samples = 4 } = {}) {
  const out = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const u = ((px + (sx + 0.5) / samples) / size) * 100;
          const v = ((py + (sy + 0.5) / samples) / size) * 100;
          const x = 50 + (u - 50) / scale;
          const y = 50 + (v - 50) / scale;
          let color = null;
          for (const layer of layers) {
            const inside = layer.background
              ? layer.shape(u, v)
              : layer.shape(x, y);
            if (inside) color = layer.color;
          }
          if (color) {
            r += color[0];
            g += color[1];
            b += color[2];
            a += 1;
          }
        }
      }
      const i = (py * size + px) * 4;
      out[i] = a ? Math.round(r / a) : 0;
      out[i + 1] = a ? Math.round(g / a) : 0;
      out[i + 2] = a ? Math.round(b / a) : 0;
      out[i + 3] = Math.round((a / (samples * samples)) * 255);
    }
  }
  return png(size, out);
}

const background = (shape) => ({ shape, color: BG, background: true });
const colors = { c1: PEACH, c2: SAGE, c3: LILAC, plate: CREAM };
const mono = { c1: WHITE, c2: WHITE, c3: WHITE, plate: WHITE };

const dir = new URL('../assets/icon/', import.meta.url);
mkdirSync(dir, { recursive: true });
const write = (name, data) => {
  writeFileSync(new URL(name, dir), data);
  console.log(`assets/icon/${name}`);
};

write('icon.png', render(1024, [background(full), ...mark(colors)]));
write(
  'splash-icon.png',
  render(512, [background(roundedSquare(22)), ...mark(colors)]),
);
write('adaptive-foreground.png', render(1024, mark(colors), { scale: 0.8 }));
write('adaptive-monochrome.png', render(1024, mark(mono), { scale: 0.8 }));
