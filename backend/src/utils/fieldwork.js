// Field work helpers: Indian calendar day, phone location, chemical lists and automatic check-in.
import db, { NOW } from '../db.js';
import { str, ValidationError } from './validate.js';

/** Today's date in India (YYYY-MM-DD). */
export const istDay = (d = new Date()) => new Date(d.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

/** { lat, lng } from the browser, or nulls when the person did not share a location. */
export const readLocation = (v) => {
  if (!v || v.lat == null || v.lng == null) return { lat: null, lng: null };
  const lat = Number(v.lat);
  const lng = Number(v.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) throw new ValidationError('Invalid location.');
  return { lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6 };
};

export const CHEMICAL_UNITS = ['ml', 'L', 'g', 'kg', 'nos', 'tube', 'sachet', 'station'];

/** Chemicals used on a job: [{ name, qty, unit }], up to 20 lines. */
export const readChemicals = (list) => {
  if (!Array.isArray(list)) throw new ValidationError('Chemicals must be a list.');
  if (list.length > 20) throw new ValidationError('Up to 20 chemicals per job.');
  return list.filter((c) => c && String(c.name || '').trim()).map((c) => {
    const qty = Number(c.qty);
    if (!(qty > 0) || qty > 100000) throw new ValidationError(`Enter the quantity used for ${String(c.name).slice(0, 60)}.`);
    const unit = CHEMICAL_UNITS.includes(c.unit) ? c.unit : null;
    if (!unit) throw new ValidationError(`Choose a unit for ${String(c.name).slice(0, 60)}.`);
    return { name: str(c.name, { field: 'Chemical name', min: 2, max: 120, required: true }), qty: Math.round(qty * 1000) / 1000, unit };
  });
};

/** "Fipronil 0.05% gel 20 g, Imidacloprid 30.5 SC 50 ml" — shown on reports and certificates. */
export const chemicalsSummary = (list) => list.map((c) => `${c.name} ${c.qty} ${c.unit}`).join(', ');

/** Records today's attendance when field staff start work without checking in first. */
export const autoCheckIn = async (userId, loc) => {
  await db.run(`INSERT INTO attendance (user_id, day, check_in, check_in_lat, check_in_lng, auto, note)
    VALUES (?, ?, ${NOW}, ?, ?, 1, 'Checked in automatically when the first job started') ON CONFLICT (user_id, day) DO NOTHING`,
  userId, istDay(), loc.lat, loc.lng);
};
