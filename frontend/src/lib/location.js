// The phone's location for check-in and job start/finish. Resolves to null when the person declines,
// the device has no location, or it takes too long — work is never blocked by it.
export const currentLocation = (timeoutMs = 8000) => new Promise((resolve) => {
  if (typeof navigator === 'undefined' || !navigator.geolocation) { resolve(null); return; }
  const done = (v) => { clearTimeout(timer); resolve(v); };
  const timer = setTimeout(() => resolve(null), timeoutMs + 500);
  navigator.geolocation.getCurrentPosition(
    (p) => done({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: Math.round(p.coords.accuracy) }),
    () => done(null),
    { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 60000 },
  );
});

export const mapLink = (lat, lng) => `https://www.google.com/maps?q=${lat},${lng}`;
