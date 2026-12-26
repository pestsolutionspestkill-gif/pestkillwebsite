// The booking form's time slots, including the evening and night slots for a 24/7 service.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOOKING_SLOTS, validBookingSlot } from '../src/utils/bookingSlots.js';

test('the form sends "Label (time)" and the server accepts every listed slot', () => {
  for (const s of BOOKING_SLOTS) assert.ok(validBookingSlot(`${s.label} (${s.time})`), s.id);
  assert.ok(validBookingSlot('Night (10:00 PM – 6:00 AM)'));
  assert.ok(validBookingSlot('Late evening (7:00 PM – 10:00 PM)'));
});

test('an unknown slot is refused, and no slot is allowed for other request types', () => {
  assert.equal(validBookingSlot('Midnight (12:00 AM – 1:00 AM)'), false);
  assert.equal(validBookingSlot(''), true);
  assert.equal(validBookingSlot(null), true);
});

test('the website form lists the same slots as the server', async () => {
  const fs = await import('node:fs');
  const src = fs.readFileSync(new URL('../../frontend/src/pages/BookOnline.jsx', import.meta.url), 'utf8');
  for (const s of BOOKING_SLOTS) assert.ok(src.includes(`label: '${s.label}', time: '${s.time}'`), s.id);
});
