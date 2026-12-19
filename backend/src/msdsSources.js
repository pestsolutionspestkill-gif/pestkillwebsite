// Official safety data sheets (SDS / MSDS) for the shop's products, as published by each brand on its own website
// (data/msdsSources.json). On start-up the server downloads each listed file once and stores it, unchanged, as a public
// "msds" document on every pack of that product that has no safety data sheet yet. A product the Owner already gave an
// SDS is never touched. Files that could not be downloaded are retried on the next start (up to 5 times).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import db, { NOW } from './db.js';
import { fetchDocument } from './utils/remoteDoc.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const MSDS_FILE = path.join(__dirname, 'data/msdsSources.json');
export const loadMsdsSources = () => JSON.parse(fs.readFileSync(MSDS_FILE, 'utf8'));

const docDescription = (s) => [s.note, `Published by ${s.manufacturer}. Source: ${s.url}`].filter(Boolean).join(' ').slice(0, 1000);

/** Packs of brand + name that have no safety data sheet yet. */
export const packsWithoutMsds = (brand, name) => db.all(`SELECT p.id FROM products p WHERE LOWER(p.brand) = LOWER(?) AND LOWER(p.name) = LOWER(?)
  AND NOT EXISTS (SELECT 1 FROM product_documents d WHERE d.product_id = p.id AND d.kind = 'msds')`, brand, name);

/** Stores one downloaded file as a public msds document on the given products. */
export const addMsds = async (productIds, { mime, data }, meta, userId = null) => {
  for (const id of productIds) {
    await db.run(`INSERT INTO product_documents (product_id, kind, title, description, manufacturer, version, revision_date, visibility, mime, data, size,
      uploaded_by, uploaded_at, updated_at) VALUES (?, 'msds', ?, ?, ?, ?, ?, 'public', ?, ?, ?, ?, ${NOW}, ${NOW})`,
    id, meta.title || 'Safety data sheet (SDS / MSDS)', meta.description || null, meta.manufacturer || null, meta.version || null,
    meta.revision_date || null, mime, data, data.length, userId);
  }
};

export const applyMsdsSources = async ({ fetcher = fetchDocument } = {}) => {
  const list = loadMsdsSources();
  const key = `msds:${list.version}`;
  const prev = await db.get('SELECT value FROM app_settings WHERE key = ?', key);
  const state = prev ? JSON.parse(prev.value) : { done: false, tries: 0 };
  if (state.done || state.tries >= 5) return null;
  const summary = { done: false, tries: state.tries + 1, products: 0, files: 0, failed: [] };
  const cache = new Map();
  for (const s of list.sources) {
    const packs = await packsWithoutMsds(s.brand, s.name);
    if (!packs.length) continue;
    try {
      if (!cache.has(s.url)) cache.set(s.url, await fetcher(s.url));
      await addMsds(packs.map((p) => p.id), cache.get(s.url), { manufacturer: s.manufacturer, version: s.version, revision_date: s.revision_date, description: docDescription(s) });
      summary.products += 1;
      summary.files += packs.length;
    } catch (e) {
      summary.failed.push({ brand: s.brand, name: s.name, error: String(e.message || e).slice(0, 160) });
    }
  }
  summary.done = summary.failed.length === 0;
  await db.run('INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value', key, JSON.stringify(summary));
  console.log(`Official safety data sheets: ${summary.products} products (${summary.files} packs) added, ${summary.failed.length} could not be downloaded.`);
  return summary;
};

// Machines, traps and tools carry no chemical, so they need no safety data sheet.
const NOT_CHEMICAL = /\b(equipment|trap|device|machine|station|tool|accessory)\b/i;

/** For the Owner: every active product (grouped by brand + name) and whether it has a safety data sheet. */
export const msdsStatus = async () => {
  const list = loadMsdsSources();
  const rows = await db.all(`SELECT p.brand, p.name, MIN(p.technical) AS technical, MIN(p.category) AS category, MIN(p.formulation) AS formulation, COUNT(*) AS packs, MIN(p.id) AS first_id,
    SUM(CASE WHEN EXISTS (SELECT 1 FROM product_documents d WHERE d.product_id = p.id AND d.kind = 'msds') THEN 1 ELSE 0 END) AS with_msds
    FROM products p WHERE p.is_active = 1 GROUP BY p.brand, p.name ORDER BY p.brand, p.name`);
  const missingNote = new Map();
  for (const [brand, items] of Object.entries(list.missing || {})) for (const [name, why] of items) missingNote.set(`${brand}|${name}`.toLowerCase(), why);
  const source = new Map(list.sources.map((s) => [`${s.brand}|${s.name}`.toLowerCase(), s.url]));
  return rows.map((r) => {
    const k = `${r.brand}|${r.name}`.toLowerCase();
    const packs = Number(r.packs); const withMsds = Number(r.with_msds);
    const chemical = !NOT_CHEMICAL.test(`${r.category || ''} ${r.formulation || ''}`) || withMsds > 0;
    return { brand: r.brand, name: r.name, technical: r.technical, category: r.category, packs, with_msds: withMsds, first_id: r.first_id,
      status: !chemical ? 'not_needed' : withMsds >= packs ? 'complete' : withMsds > 0 ? 'partial' : 'missing',
      official_url: source.get(k) || null, why_missing: missingNote.get(k) || null };
  });
};

let running = null;
export const officialRunning = () => Boolean(running);
/** Runs applyMsdsSources in the background (never twice at once). */
export const startOfficialMsds = () => {
  if (running) return running;
  running = applyMsdsSources().catch((e) => console.error('Official safety data sheets:', e.message)).finally(() => { running = null; });
  return running;
};
