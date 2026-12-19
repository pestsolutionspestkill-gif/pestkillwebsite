// Store information: delivery zones, the PIN code delivery check and the "Visit us" office section.
//   GET    /api/store/info                public: delivery zones and the visit-us section
//   PUT    /api/store/info                Owner (settings.manage): edit them
//   GET    /api/store/delivery/:pin       public: PIN code delivery check
//   GET    /api/store/showroom-photo      public: the office/showroom photo
//   PUT    /api/store/showroom-photo      Owner: upload it (JPG, PNG or WebP, max 2 MB)
//   DELETE /api/store/showroom-photo      Owner: remove it
// The PestKill Super app reads and edits the same info through /api/sync/store-info.
import express from 'express';
import db, { audit, NOW } from '../db.js';
import { requirePermission, ah, rateLimit } from '../middleware/rbac.js';
import { readDataUrl } from '../utils/files.js';
import { normaliseStoreInfo, validateStoreInfo, deliveryAnswer, ZONES } from '../utils/storeInfo.js';

const router = express.Router();
const KEY = 'store_info';
const PHOTO = 'showroom';
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export const readStoreInfo = async () => {
  const row = await db.get('SELECT value FROM app_settings WHERE key = ?', KEY);
  let saved = null;
  try { saved = row ? JSON.parse(row.value) : null; } catch { saved = null; }
  return normaliseStoreInfo(saved);
};

export const saveStoreInfo = async (info) => {
  await db.run('INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value', KEY, JSON.stringify(info));
};

/** Public shape: the zone labels go with the data, and the photo is a URL when one is uploaded. */
export const publicStoreInfo = async (info) => {
  const photo = await db.get('SELECT updated_at FROM store_media WHERE key = ?', PHOTO);
  const stamp = photo?.updated_at ? new Date(photo.updated_at).getTime() || 1 : null;
  return {
    delivery: {
      note: info.delivery.note,
      zones: info.delivery.zones.map((z) => ({ ...z, ...ZONES.find((x) => x.key === z.key) })),
    },
    showroom: { ...info.showroom, photo_url: stamp ? `/api/store/showroom-photo?v=${stamp}` : null },
    updated_at: info.updated_at,
  };
};

/* ---------------- India Post lookup (post office and district for a PIN) ----------------
   Best effort: a slow or failed lookup never blocks the answer, which then uses the PIN prefix only. */
const places = new Map();
const PLACE_TTL = 24 * 60 * 60 * 1000;
const lookupPlace = async (pin) => {
  if (process.env.NODE_ENV === 'test' || process.env.PINCODE_LOOKUP === 'off') return null;
  const hit = places.get(pin);
  if (hit && Date.now() - hit.at < PLACE_TTL) return hit.place;
  try {
    const r = await fetch(`https://api.postalpincode.in/pincode/${pin}`, { signal: AbortSignal.timeout(3500), headers: { Accept: 'application/json' } });
    if (!r.ok) return null;
    const j = await r.json();
    const offices = Array.isArray(j) && j[0]?.Status === 'Success' && Array.isArray(j[0].PostOffice) ? j[0].PostOffice : [];
    const first = offices[0];
    const place = first ? {
      state: typeof first.State === 'string' ? first.State.replace(/\band\b/g, '&').slice(0, 60) : null,
      district: typeof first.District === 'string' ? first.District.slice(0, 60) : null,
      area: typeof first.Block === 'string' && first.Block !== 'NA' ? first.Block.slice(0, 60) : (typeof first.Name === 'string' ? first.Name.slice(0, 60) : null),
    } : null;
    if (places.size > 5000) places.clear();
    places.set(pin, { at: Date.now(), place });
    return place;
  } catch {
    return null;
  }
};

router.get('/info', ah(async (_req, res) => {
  res.set('Cache-Control', 'no-cache');
  res.json(await publicStoreInfo(await readStoreInfo()));
}));

router.put('/info', requirePermission('settings.manage'), ah(async (req, res) => {
  const info = validateStoreInfo(req.body, await readStoreInfo());
  await saveStoreInfo(info);
  audit(req, 'store_info.updated', 'settings', null, { parts: Object.keys(req.body || {}) });
  res.json(await publicStoreInfo(info));
}));

const pinLimit = rateLimit({ windowMs: 60 * 1000, max: 30 });
router.get('/delivery/:pin', pinLimit, ah(async (req, res) => {
  const pin = String(req.params.pin || '').trim();
  const first = deliveryAnswer(pin, await readStoreInfo());
  if (!first.ok) return res.status(400).json({ error: first.error });
  const place = pin[0] === '9' ? null : await lookupPlace(pin);
  res.json(place ? deliveryAnswer(pin, await readStoreInfo(), place) : first);
}));

router.get('/showroom-photo', ah(async (_req, res) => {
  const img = await db.get('SELECT mime, data FROM store_media WHERE key = ?', PHOTO);
  if (!img) return res.status(404).json({ error: 'No photo.' });
  res.set({ 'Content-Type': img.mime, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' });
  res.send(Buffer.from(img.data));
}));

router.put('/showroom-photo', requirePermission('settings.manage'), ah(async (req, res) => {
  const { mime, data } = readDataUrl(req.body?.dataUrl, { types: IMAGE_TYPES, maxBytes: 2 * 1024 * 1024, label: 'photo' });
  await db.run(`INSERT INTO store_media (key, mime, data, updated_at) VALUES (?, ?, ?, ${NOW})
    ON CONFLICT (key) DO UPDATE SET mime = EXCLUDED.mime, data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`, PHOTO, mime, data);
  audit(req, 'store_info.photo', 'settings', null, { bytes: data.length });
  res.json(await publicStoreInfo(await readStoreInfo()));
}));

router.delete('/showroom-photo', requirePermission('settings.manage'), ah(async (req, res) => {
  await db.run('DELETE FROM store_media WHERE key = ?', PHOTO);
  audit(req, 'store_info.photo_removed', 'settings', null);
  res.json(await publicStoreInfo(await readStoreInfo()));
}));

export default router;
