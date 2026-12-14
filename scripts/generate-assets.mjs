import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

// CRC32 table for valid PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter None
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const compressed = zlib.deflateSync(raw, { level: 6 });

  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function mixColor(c1, c2, t) {
  return [
    Math.round(lerp(c1[0], c2[0], t)),
    Math.round(lerp(c1[1], c2[1], t)),
    Math.round(lerp(c1[2], c2[2], t)),
  ];
}

function blendPixel(buf, idx, r, g, b, a) {
  if (a <= 0) return;
  if (a >= 1) {
    buf[idx] = r;
    buf[idx + 1] = g;
    buf[idx + 2] = b;
    buf[idx + 3] = 255;
    return;
  }
  const inv = 1 - a;
  buf[idx] = Math.round(r * a + buf[idx] * inv);
  buf[idx + 1] = Math.round(g * a + buf[idx + 1] * inv);
  buf[idx + 2] = Math.round(b * a + buf[idx + 2] * inv);
  buf[idx + 3] = Math.round(255 * (a + (buf[idx + 3] / 255) * inv));
}

function sdfRoundRect(px, py, cx, cy, hw, hh, r) {
  const dx = Math.abs(px - cx) - (hw - r);
  const dy = Math.abs(py - cy) - (hh - r);
  const ox = Math.max(dx, 0);
  const oy = Math.max(dy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(dx, dy), 0) - r;
}

function renderAppIcon(size, { maskable = false, round = false, foregroundOnly = false } = {}) {
  const buf = Buffer.alloc(size * size * 4);
  const scale = maskable || foregroundOnly ? 0.72 : 1.0;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const u = (x + 0.5) / size; // 0..1
      const v = (y + 0.5) / size; // 0..1

      if (!foregroundOnly) {
        // Optional circle mask for ic_launcher_round
        let bgAlpha = 1;
        if (round) {
          const dist = Math.hypot(u - 0.5, v - 0.5) - 0.49;
          bgAlpha = clamp(0.5 - dist * size, 0, 1);
        }
        const bg = mixColor([247, 241, 188], [229, 218, 136], v);
        buf[idx] = bg[0];
        buf[idx + 1] = bg[1];
        buf[idx + 2] = bg[2];
        buf[idx + 3] = Math.round(bgAlpha * 255);
      }

      // Map into inner normalized coordinates (-0.5..0.5) scaled
      const nx = (u - 0.5) / scale + 0.5;
      const ny = (v - 0.5) / scale + 0.5;

      // Outer pearlescent card
      const cardDist = sdfRoundRect(nx, ny, 0.5, 0.5, 0.375, 0.375, 0.145);
      const borderDist = sdfRoundRect(nx, ny, 0.5, 0.5, 0.392, 0.392, 0.155);

      if (borderDist < 2 / size) {
        const ba = clamp(0.5 - borderDist * size * 0.8, 0, 1);
        blendPixel(buf, idx, 185, 178, 142, ba);
      }
      if (cardDist < 2 / size) {
        const ca = clamp(0.5 - cardDist * size * 0.8, 0, 1);
        const cardT = clamp((ny - 0.12) / 0.76, 0, 1);
        const c = mixColor([255, 255, 255], [234, 230, 215], cardT);
        blendPixel(buf, idx, c[0], c[1], c[2], ca);
      }

      // Tile 1: Top-Left Blue (tall)
      const t1 = sdfRoundRect(nx, ny, 0.34, 0.39, 0.14, 0.19, 0.055);
      if (t1 < 2 / size) {
        const a = clamp(0.5 - t1 * size * 0.9, 0, 1);
        const col = mixColor([53, 149, 214], [29, 120, 184], clamp((ny - 0.2) / 0.38, 0, 1));
        blendPixel(buf, idx, col[0], col[1], col[2], a);
        // Sun inside tile 1
        const sunD = Math.hypot(nx - 0.29, ny - 0.30) - 0.042;
        if (sunD < 2 / size) {
          blendPixel(buf, idx, 255, 242, 184, clamp(0.5 - sunD * size, 0, 1) * a);
        }
        // Mountain ridge inside tile 1
        const ridgeY = 0.49 - Math.max(0, 0.09 - Math.abs(nx - 0.30) * 1.1) - Math.max(0, 0.06 - Math.abs(nx - 0.42) * 1.2);
        if (ny > ridgeY) {
          blendPixel(buf, idx, 18, 85, 135, 0.55 * a);
        }
      }

      // Tile 2: Top-Right Glossy Orange
      const t2 = sdfRoundRect(nx, ny, 0.66, 0.325, 0.14, 0.125, 0.055);
      if (t2 < 2 / size) {
        const a = clamp(0.5 - t2 * size * 0.9, 0, 1);
        const col = mixColor([255, 165, 69], [221, 105, 0], clamp((ny - 0.2) / 0.25, 0, 1));
        blendPixel(buf, idx, col[0], col[1], col[2], a);
        const ring = Math.hypot(nx - 0.66, ny - 0.325);
        if (ring < 0.062) {
          blendPixel(buf, idx, 255, 255, 255, 0.28 * a);
        }
        if (ring < 0.03) {
          blendPixel(buf, idx, 255, 255, 255, 0.95 * a);
        }
      }

      // Tile 3: Bottom-Left Mint
      const t3 = sdfRoundRect(nx, ny, 0.34, 0.71, 0.14, 0.09, 0.05);
      if (t3 < 2 / size) {
        const a = clamp(0.5 - t3 * size * 0.9, 0, 1);
        const col = mixColor([41, 163, 119], [22, 128, 90], clamp((ny - 0.62) / 0.18, 0, 1));
        blendPixel(buf, idx, col[0], col[1], col[2], a);
        const wave = Math.abs(ny - (0.71 + Math.sin((nx - 0.22) * 24) * 0.024));
        if (wave < 0.011 && nx > 0.24 && nx < 0.44) {
          blendPixel(buf, idx, 255, 255, 255, 0.85 * a);
        }
      }

      // Tile 4: Bottom-Right Tall Coral
      const t4 = sdfRoundRect(nx, ny, 0.66, 0.645, 0.14, 0.155, 0.055);
      if (t4 < 2 / size) {
        const a = clamp(0.5 - t4 * size * 0.9, 0, 1);
        const col = mixColor([229, 85, 125], [201, 59, 98], clamp((ny - 0.49) / 0.31, 0, 1));
        blendPixel(buf, idx, col[0], col[1], col[2], a);
        // Inner white frame outline
        const innerOuter = sdfRoundRect(nx, ny, 0.66, 0.645, 0.082, 0.062, 0.025);
        const innerHole = sdfRoundRect(nx, ny, 0.66, 0.645, 0.062, 0.042, 0.015);
        if (innerOuter < 0 && innerHole > 0) {
          blendPixel(buf, idx, 255, 255, 255, 0.92 * a);
        }
        const dot = Math.hypot(nx - 0.625, ny - 0.628);
        if (dot < 0.018) {
          blendPixel(buf, idx, 255, 255, 255, 0.95 * a);
        }
      }
    }
  }

  return encodePNG(size, size, buf);
}

function renderSamplePhoto(variant, size = 600) {
  const buf = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = y / (size - 1);
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1);
      const idx = (y * size + x) * 4;
      let col = [240, 230, 200];

      if (variant === 1) {
        // Golden Sunset Horizon
        col = v < 0.58
          ? mixColor([255, 126, 95], [254, 210, 134], v / 0.58)
          : mixColor([236, 134, 96], [82, 54, 79], (v - 0.58) / 0.42);
        const sunD = Math.hypot(u - 0.52, v - 0.42);
        if (sunD < 0.14) col = mixColor([255, 248, 214], col, clamp((sunD - 0.11) / 0.03, 0, 1));
        const m1 = 0.62 - 0.12 * Math.sin(u * Math.PI * 1.6 + 0.4) - 0.05 * Math.cos(u * 9);
        const m2 = 0.72 - 0.08 * Math.sin(u * Math.PI * 2.4 + 1.2);
        if (v > m1 && v < 0.66) col = [132, 68, 86];
        if (v > m2 && v < 0.78) col = [86, 46, 70];
        if (v >= 0.78) {
          const ripple = Math.sin(v * 90 + Math.sin(u * 16) * 2) * 0.5 + 0.5;
          const glint = Math.abs(u - 0.52) < 0.18 ? (1 - Math.abs(u - 0.52) / 0.18) * ripple : 0;
          col = mixColor([78, 50, 74], [255, 224, 156], glint * 0.75);
        }
      } else if (variant === 2) {
        // Coastal Blue Lagoon
        col = v < 0.45
          ? mixColor([47, 137, 214], [176, 228, 250], v / 0.45)
          : mixColor([18, 168, 178], [13, 98, 140], (v - 0.45) / 0.55);
        // Fluffy clouds
        const c1 = Math.hypot((u - 0.28) * 0.7, (v - 0.22) * 1.8);
        const c2 = Math.hypot((u - 0.72) * 0.65, (v - 0.17) * 2.0);
        if (c1 < 0.11 || c2 < 0.1) col = mixColor(col, [255, 255, 255], 0.85);
        // Foam waves
        const shore = 0.76 + 0.04 * Math.sin(u * 7.5);
        if (v > shore) col = mixColor([244, 224, 178], [219, 189, 134], (v - shore) / 0.24);
        else if (v > shore - 0.025) col = [242, 252, 255];
        else if (v > 0.45) {
          const wave = Math.sin(v * 65 + Math.sin(u * 12) * 2);
          if (wave > 0.84) col = mixColor(col, [222, 250, 255], 0.55);
        }
      } else if (variant === 3) {
        // Pine Mountain Mist
        col = mixColor([215, 240, 228], [135, 198, 173], v);
        const peak1 = 0.42 + Math.abs(u - 0.32) * 0.55;
        const peak2 = 0.36 + Math.abs(u - 0.72) * 0.62;
        if (v > Math.min(peak1, peak2)) col = mixColor([70, 132, 112], [175, 218, 200], clamp((v - 0.36) * 1.4, 0, 0.55));
        const hill = 0.64 + 0.06 * Math.sin(u * 5.2);
        if (v > hill) col = [30, 96, 75];
        const fg = 0.79 + 0.04 * Math.cos(u * 8.4) - Math.abs(((u * 18) % 1) - 0.5) * 0.09;
        if (v > fg) col = [17, 64, 50];
      } else if (variant === 4) {
        // Coral Botanical Bloom
        const dx = u - 0.5;
        const dy = v - 0.5;
        const r = Math.hypot(dx, dy);
        const ang = Math.atan2(dy, dx);
        col = mixColor([255, 236, 224], [248, 198, 188], r * 1.3);
        const petalOuter = 0.33 + 0.08 * Math.cos(ang * 6);
        const petalInner = 0.22 + 0.055 * Math.cos(ang * 6 + Math.PI / 6);
        if (r < petalOuter) col = mixColor([236, 98, 132], [201, 59, 98], r / petalOuter);
        if (r < petalInner) col = mixColor([255, 174, 152], [242, 114, 134], r / petalInner);
        if (r < 0.09) col = mixColor([255, 238, 156], [238, 152, 46], r / 0.09);
      } else if (variant === 5) {
        // Lavender Twilight Hills
        col = mixColor([48, 35, 92], [186, 128, 198], v);
        // Stars
        const cellX = Math.floor(u * 26);
        const cellY = Math.floor(v * 26);
        const hash = Math.sin(cellX * 127.1 + cellY * 311.7) * 43758.5453;
        const frac = hash - Math.floor(hash);
        if (frac > 0.93 && v < 0.55) {
          const sx = (cellX + 0.5) / 26;
          const sy = (cellY + 0.5) / 26;
          if (Math.hypot(u - sx, v - sy) < 0.0055) col = [255, 250, 224];
        }
        // Crescent moon
        const moonA = Math.hypot(u - 0.72, v - 0.24);
        const moonB = Math.hypot(u - 0.76, v - 0.21);
        if (moonA < 0.09 && moonB > 0.075) col = [255, 245, 204];
        if (v > 0.62 + 0.07 * Math.sin(u * 4.8)) col = [74, 48, 116];
        if (v > 0.76 + 0.06 * Math.cos(u * 6.2 + 1)) col = [42, 26, 74];
      } else if (variant === 6) {
        // Desert Terracotta Dunes
        col = mixColor([252, 220, 168], [242, 164, 108], v);
        const d1 = 0.48 + 0.09 * Math.sin(u * 4.5 + 0.3);
        const d2 = 0.64 + 0.1 * Math.sin(u * 5.2 + 2.1);
        const d3 = 0.8 + 0.07 * Math.sin(u * 6.0 + 4.0);
        if (v > d1) col = u < 0.58 ? [228, 134, 72] : [196, 102, 54];
        if (v > d2) col = u > 0.35 ? [208, 104, 52] : [168, 76, 40];
        if (v > d3) col = [142, 62, 34];
      } else if (variant === 7) {
        // Studio Citrus Geometric
        col = [252, 244, 212];
        if (u > 0.5 && v < 0.5) col = [255, 162, 64];
        if (u < 0.5 && v > 0.5) col = [34, 148, 134];
        const arch = Math.hypot(u - 0.36, v - 0.38);
        if (arch < 0.24) col = [232, 92, 68];
        if (Math.hypot(u - 0.68, v - 0.68) < 0.21) col = [46, 114, 180];
        if (Math.hypot(u - 0.68, v - 0.68) < 0.09) col = [255, 226, 128];
      } else {
        // Warm Dusk Skyline
        col = mixColor([255, 178, 128], [134, 96, 152], v);
        const sun = Math.hypot(u - 0.3, v - 0.34);
        if (sun < 0.13) col = [255, 236, 186];
        const bldgIdx = Math.floor(u * 10);
        const heights = [0.58, 0.46, 0.54, 0.38, 0.5, 0.42, 0.6, 0.44, 0.52, 0.48];
        const top = heights[clamp(bldgIdx, 0, 9)];
        if (v > top) {
          col = bldgIdx % 2 === 0 ? [58, 46, 76] : [44, 34, 62];
          const wx = (u * 10) % 1;
          const wy = (v * 20) % 1;
          if (wx > 0.24 && wx < 0.42 && wy > 0.25 && wy < 0.65 && (bldgIdx + Math.floor(v * 20)) % 3 !== 0) {
            col = [255, 224, 136];
          }
          if (wx > 0.58 && wx < 0.76 && wy > 0.25 && wy < 0.65 && (bldgIdx + Math.floor(v * 20)) % 2 === 0) {
            col = [255, 210, 120];
          }
        }
      }

      buf[idx] = col[0];
      buf[idx + 1] = col[1];
      buf[idx + 2] = col[2];
      buf[idx + 3] = 255;
    }
  }
  return encodePNG(size, size, buf);
}

const publicDir = path.resolve('public');
const samplesDir = path.join(publicDir, 'samples');
fs.mkdirSync(samplesDir, { recursive: true });

// 1. PWA & Web icons
fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), renderAppIcon(192));
fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), renderAppIcon(512));
fs.writeFileSync(path.join(publicDir, 'pwa-maskable-512x512.png'), renderAppIcon(512, { maskable: true }));
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), renderAppIcon(180));
console.log('Generated PWA icons in public/');

// 2. Local offline starter sample photos (8 items -> demonstrates 5-item infinite scroll!)
for (let i = 1; i <= 8; i++) {
  fs.writeFileSync(path.join(samplesDir, `sample-${i}.png`), renderSamplePhoto(i, 600));
}
console.log('Generated 8 local sample photos in public/samples/');

// 3. Android launcher mipmap icons (if android/ directory already exists)
const androidResDir = path.resolve('android/app/src/main/res');
if (fs.existsSync(androidResDir)) {
  const densities = [
    { name: 'mipmap-mdpi', size: 48, fg: 108 },
    { name: 'mipmap-hdpi', size: 72, fg: 162 },
    { name: 'mipmap-xhdpi', size: 96, fg: 216 },
    { name: 'mipmap-xxhdpi', size: 144, fg: 324 },
    { name: 'mipmap-xxxhdpi', size: 192, fg: 432 },
  ];
  for (const d of densities) {
    const dir = path.join(androidResDir, d.name);
    if (fs.existsSync(dir)) {
      fs.writeFileSync(path.join(dir, 'ic_launcher.png'), renderAppIcon(d.size));
      fs.writeFileSync(path.join(dir, 'ic_launcher_round.png'), renderAppIcon(d.size, { round: true }));
      fs.writeFileSync(path.join(dir, 'ic_launcher_foreground.png'), renderAppIcon(d.fg, { foregroundOnly: true }));
    }
  }
  const valuesBg = path.join(androidResDir, 'values', 'ic_launcher_background.xml');
  if (fs.existsSync(path.dirname(valuesBg))) {
    fs.writeFileSync(
      valuesBg,
      `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#EFE7A3</color>\n</resources>\n`
    );
  }
  // Remove Capacitor's vector foreground XML if present so PNG foreground is used cleanly
  const drawableFg = path.join(androidResDir, 'drawable', 'ic_launcher_foreground.xml');
  if (fs.existsSync(drawableFg)) fs.unlinkSync(drawableFg);
  const drawableV24Fg = path.join(androidResDir, 'drawable-v24', 'ic_launcher_foreground.xml');
  if (fs.existsSync(drawableV24Fg)) fs.unlinkSync(drawableV24Fg);
  console.log('Updated Android mipmap launcher icons!');
}
