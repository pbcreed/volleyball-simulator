// Enlarges a pixel-art PNG with hard pixels on a light background, for pull requests and reviews. No dependencies.
//   node art/chatgpt-pilot/tools/enlarge.js <in.png> <out.png> [scale=8]
'use strict';
const fs = require('fs'), zlib = require('zlib');
const src = fs.readFileSync(__dirname + '/check-poses.js', 'utf8');
const readPng = new Function('fs', 'zlib', src.slice(src.indexOf('function paeth'), src.indexOf('const PAL')) + 'return readPng;')(fs, zlib);
const [inp, out, k = '8'] = process.argv.slice(2); const S = +k, img = readPng(inp), W = img.W * S, H = img.H * S;
const raw = Buffer.alloc((W * 4 + 1) * H);
for (let y = 0; y < H; y++) { raw[y * (W * 4 + 1)] = 0; for (let x = 0; x < W; x++) { const i = ((Math.floor(y / S) * img.W) + Math.floor(x / S)) * 4, o = y * (W * 4 + 1) + 1 + x * 4, a = img.d[i + 3] / 255;
  const grid = (x % (48 * S) === 0 || y % (48 * S) === 0) ? 200 : 244; // faint cell borders
  for (let c = 0; c < 3; c++) raw[o + c] = Math.round(img.d[i + c] * a + (c === 2 ? grid - 10 : grid) * (1 - a)); raw[o + 3] = 255; } }
function chunk(t, d) { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'ascii'); d.copy(b, 8); b.writeUInt32BE(crc(Buffer.concat([Buffer.from(t, 'ascii'), d])) >>> 0, 8 + d.length); return b; }
function crc(buf) { let c = -1; for (const v of buf) { c ^= v; for (let k2 = 0; k2 < 8; k2++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1)); } return ~c; }
const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 6;
fs.writeFileSync(out, Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log('Saved ' + out + ' (' + W + 'x' + H + ')');
