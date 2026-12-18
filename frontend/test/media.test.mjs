import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { media, pestMedia, sectorMedia, photoProps } from '../src/data/media.js';

const PUBLIC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');

// Width of a WebP file, read from its header (lossy VP8, lossless VP8L or extended VP8X).
const webpWidth = (file) => {
  const b = fs.readFileSync(file);
  assert.equal(b.toString('ascii', 0, 4), 'RIFF', `${file} is not a WebP file`);
  const kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8 ') return b.readUInt16LE(26) & 0x3fff;
  if (kind === 'VP8L') return 1 + (((b[22] & 0x3f) << 8) | b[21]);
  if (kind === 'VP8X') return 1 + b.readUIntLE(24, 3);
  throw new Error(`${file}: unknown WebP type ${kind}`);
};

test('every photo has WebP copies whose real widths match the srcset', () => {
  const all = [...Object.values(media), ...Object.values(pestMedia), ...Object.values(sectorMedia)];
  assert.ok(all.length >= 20);
  for (const m of all) {
    assert.ok(fs.existsSync(path.join(PUBLIC, m.src)), `${m.src} (JPG fallback) exists`);
    const parts = m.srcSet.split(', ').map((s) => s.split(' '));
    assert.equal(parts.length, 3, m.src);
    for (const [url, w] of parts) {
      const file = path.join(PUBLIC, url);
      assert.ok(fs.existsSync(file), `${url} exists`);
      assert.equal(`${webpWidth(file)}w`, w, `${url} width matches the srcset`);
    }
  }
});

test('photoProps gives src, srcset, sizes and alt', () => {
  const p = photoProps(media.technician, '100vw');
  assert.deepEqual(Object.keys(p).sort(), ['alt', 'sizes', 'src', 'srcSet']);
  assert.equal(p.src, '/images/technician.jpg');
  assert.match(p.srcSet, /technician-320\.webp 320w, \/images\/technician-640\.webp 640w, \/images\/technician\.webp 1400w/);
});
