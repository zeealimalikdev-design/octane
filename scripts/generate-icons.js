import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

function createPng(width, height, drawFn) {
  // RGBA buffer
  const stride = width * 4 + 1; // 1 filter byte per line
  const raw = Buffer.alloc(stride * height, 0);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * stride;
    raw[rowOffset] = 0; // Filter type 0 (None)
    for (let x = 0; x < width; x++) {
      const pxOffset = rowOffset + 1 + x * 4;
      const [r, g, b, a] = drawFn(x, y, width, height);
      raw[pxOffset] = r;
      raw[pxOffset + 1] = g;
      raw[pxOffset + 2] = b;
      raw[pxOffset + 3] = a;
    }
  }

  const deflated = zlib.deflateSync(raw);

  // PNG header
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  function makeChunk(type, data) {
    const len = data.length;
    const buf = Buffer.alloc(len + 12);
    buf.writeUInt32BE(len, 0);
    buf.write(type, 4, 4, 'ascii');
    data.copy(buf, 8);
    // CRC
    const crc = crc32(Buffer.concat([Buffer.from(type, 'ascii'), data]));
    buf.writeUInt32BE(crc, len + 8);
    return buf;
  }

  const idatChunk = makeChunk('IDAT', deflated);
  const ihdrChunk = makeChunk('IHDR', ihdr);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

// standard CRC32
function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (-(crc & 1) & 0xedb88320);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

// Automotive PAW badge drawer
function drawAutomotiveBadge(x, y, w, h) {
  const cx = w / 2;
  const cy = h / 2;
  const dx = x - cx;
  const dy = y - cy;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const maxR = w * 0.46;

  // Background circle
  if (dist > maxR) {
    return [0, 0, 0, 0]; // transparent
  }

  // Outer rim (gold/amber metallic)
  if (dist > maxR - 8) {
    return [234, 179, 8, 255]; // amber-500
  }

  // Inner ring
  if (dist > maxR - 14) {
    return [22, 27, 34, 255]; // charcoal dark
  }

  // Inner dark face gradient
  const grad = 16 + Math.floor((1 - dist / maxR) * 20);
  
  // Speedometer needle or gauge arc
  const angle = Math.atan2(dy, dx); // -pi to pi
  if (dist > maxR * 0.55 && dist < maxR * 0.75 && angle > -2.5 && angle < 0.9) {
    return [56, 189, 248, 255]; // sky blue gauge
  }

  // Central Car Silhouette / PAW emblem
  const nx = (x - cx) / (w * 0.35);
  const ny = (y - cy) / (h * 0.35);

  // Car body shape approximation
  if (ny > -0.2 && ny < 0.4 && Math.abs(nx) < 0.7) {
    // Car roof/cabin
    if (ny < 0.05 && Math.abs(nx) < 0.45) {
      return [245, 158, 11, 255]; // Amber cabin
    }
    // Car lower body
    if (ny >= 0.05 && ny < 0.3) {
      return [234, 179, 8, 255]; // Gold body
    }
    // Wheels
    if (ny >= 0.25 && (Math.abs(nx - 0.45) < 0.15 || Math.abs(nx + 0.45) < 0.15)) {
      return [255, 255, 255, 255]; // Wheel hubs
    }
  }

  return [grad, grad + 2, grad + 6, 255];
}

const outDir = path.resolve('public', 'icons');
fs.writeFileSync(path.join(outDir, 'icon-192.png'), createPng(192, 192, drawAutomotiveBadge));
fs.writeFileSync(path.join(outDir, 'icon-512.png'), createPng(512, 512, drawAutomotiveBadge));
fs.writeFileSync(path.join(outDir, 'icon-512-maskable.png'), createPng(512, 512, (x, y, w, h) => {
  // Maskable: solid dark background with center emblem
  const color = drawAutomotiveBadge(x, y, w, h);
  if (color[3] === 0) return [17, 20, 27, 255];
  return color;
}));

// Favicon SVG
const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#f59e0b" />
      <stop offset="100%" stop-color="#d97706" />
    </linearGradient>
  </defs>
  <circle cx="50" cy="50" r="48" fill="#12151b" stroke="#eab308" stroke-width="3"/>
  <path d="M 22 55 Q 35 25 50 25 Q 65 25 78 55 L 75 62 L 25 62 Z" fill="url(#g)"/>
  <circle cx="34" cy="62" r="7" fill="#0b0d11" stroke="#38bdf8" stroke-width="2"/>
  <circle cx="66" cy="62" r="7" fill="#0b0d11" stroke="#38bdf8" stroke-width="2"/>
  <path d="M 32 45 L 68 45" stroke="#12151b" stroke-width="2.5" stroke-linecap="round"/>
</svg>`;

fs.writeFileSync(path.resolve('public', 'favicon.svg'), svgIcon);
console.log('Icons generated successfully.');
