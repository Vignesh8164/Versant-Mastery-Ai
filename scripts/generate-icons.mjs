/**
 * Generates PWA app icons with zero dependencies (pure Node + zlib).
 * Draws an indigo→purple brand tile with a white "V" and writes PNGs to
 * public/icons/. Run: node scripts/generate-icons.mjs
 */
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(__dirname, "..", "public", "icons");
mkdirSync(OUT, { recursive: true });

// ── CRC + PNG chunk plumbing ─────────────────────────────────────────────────
const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const body = Buffer.concat([typeBuf, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}
function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  // rest 0 (compression, filter, interlace)
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter: none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0))]);
}

// ── Drawing ──────────────────────────────────────────────────────────────────
const lerp = (a, b, t) => a + (b - a) * t;
function distToSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
}

function drawIcon(size, { maskable }) {
  const rgba = Buffer.alloc(size * size * 4);
  const radius = maskable ? 0 : size * 0.22;
  // V geometry
  const yTop = size * 0.3;
  const yBot = size * 0.72;
  const lx = size * 0.3;
  const rx = size * 0.7;
  const cx = size * 0.5;
  const stroke = size * 0.08;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      // rounded-corner alpha (for non-maskable)
      let outside = false;
      if (radius > 0) {
        const rx0 = Math.min(x, size - 1 - x);
        const ry0 = Math.min(y, size - 1 - y);
        if (rx0 < radius && ry0 < radius) {
          const ddx = radius - rx0;
          const ddy = radius - ry0;
          if (Math.hypot(ddx, ddy) > radius) outside = true;
        }
      }
      if (outside) {
        rgba[i] = rgba[i + 1] = rgba[i + 2] = rgba[i + 3] = 0;
        continue;
      }
      // gradient background
      const t = (x + y) / (2 * size);
      let r = lerp(99, 139, t);
      let g = lerp(102, 92, t);
      let b = lerp(241, 246, t);
      // white "V"
      const d = Math.min(distToSeg(x, y, lx, yTop, cx, yBot), distToSeg(x, y, rx, yTop, cx, yBot));
      const edge = stroke - d; // >0 inside stroke
      if (edge > 0) {
        const a = Math.max(0, Math.min(1, edge)); // 1px soft edge
        r = lerp(r, 255, a);
        g = lerp(g, 255, a);
        b = lerp(b, 255, a);
      }
      rgba[i] = Math.round(r);
      rgba[i + 1] = Math.round(g);
      rgba[i + 2] = Math.round(b);
      rgba[i + 3] = 255;
    }
  }
  return encodePng(size, size, rgba);
}

const targets = [
  { file: "icon-192.png", size: 192, maskable: false },
  { file: "icon-512.png", size: 512, maskable: false },
  { file: "maskable-512.png", size: 512, maskable: true },
  { file: "apple-touch-icon.png", size: 180, maskable: true },
];

for (const t of targets) {
  const png = drawIcon(t.size, { maskable: t.maskable });
  writeFileSync(path.join(OUT, t.file), png);
  console.log(`  ✓ ${t.file} (${t.size}px, ${png.length} bytes)`);
}
console.log("Icons written to public/icons/");
