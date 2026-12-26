// Time slots offered by the website's booking form (frontend/src/pages/BookOnline.jsx keeps the same list).
// PestKill is open 24 hours, all 7 days, so the slots run through the evening and the night.
export const BOOKING_SLOTS = [
  { id: 'morning', label: 'Morning', time: '9:00 AM – 12:00 PM' },
  { id: 'afternoon', label: 'Afternoon', time: '12:00 PM – 3:00 PM' },
  { id: 'evening', label: 'Evening', time: '3:00 PM – 7:00 PM' },
  { id: 'late-evening', label: 'Late evening', time: '7:00 PM – 10:00 PM' },
  { id: 'night', label: 'Night', time: '10:00 PM – 6:00 AM' },
];

// The form sends "Label (time)". Empty is allowed for request types that have no slot.
export const validBookingSlot = (value) => {
  if (!value) return true;
  return BOOKING_SLOTS.some((s) => value === `${s.label} (${s.time})` || value === s.label);
};
