// New-enquiry alerts for the owner: an email and a WhatsApp message for every website request.
// Both are optional and free:
//   Email:    uses the same Gmail sender as sign-up codes (GMAIL_USER + GMAIL_APP_PASSWORD).
//             Goes to LEAD_ALERT_EMAIL (comma-separated list allowed), or OWNER_EMAIL if that is empty.
//   WhatsApp: CallMeBot (free). Follow the WhatsApp steps on callmebot.com: save their bot number,
//             send it "I allow callmebot to send me messages" on WhatsApp, and it replies with an API key.
//             Set LEAD_ALERT_WHATSAPP=91XXXXXXXXXX and CALLMEBOT_APIKEY=<that key>.
// An alert never slows down or breaks the customer's booking: failures are only logged.
import { mailConfigured, sendMail } from './mailer.js';

const TYPE_LABEL = {
  booking: 'Booking', inspection: 'Free inspection', contact: 'Contact message', quote: 'Quote request',
  order: 'Shop order', complaint: 'Complaint', warranty: 'Warranty claim', replacement: 'Replacement request',
  pco: 'PCO buyer application', job: 'Job application',
};
// eslint-disable-next-line no-control-regex -- strips control characters from customer text
const clean = (v, max = 300) => String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max);
const esc = (v) => clean(v, 2000).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const alertEmails = () => (process.env.LEAD_ALERT_EMAIL || process.env.OWNER_EMAIL || '')
  .split(',').map((s) => s.trim()).filter((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));

export const whatsappTarget = () => {
  const phone = String(process.env.LEAD_ALERT_WHATSAPP || '').replace(/\D/g, '');
  const apikey = String(process.env.CALLMEBOT_APIKEY || '').trim();
  return phone.length >= 10 && apikey ? { phone, apikey } : null;
};

// The lines of the alert, shared by email and WhatsApp.
export const leadLines = (lead) => {
  const rows = [
    ['Type', TYPE_LABEL[lead.type] || lead.type],
    ['Ref', lead.ref],
    ['Name', lead.name],
    ['Phone', lead.phone],
    ['Email', lead.email],
    ['Service', lead.service],
    ['Property', lead.property],
    ['Date', [lead.preferred_date, lead.preferred_slot].filter(Boolean).join(', ')],
    ['Estimate', lead.estimate],
    ['Coupon', lead.coupon_code],
    ['Address', [lead.address, lead.city].filter(Boolean).join(', ')],
    ['Message', clean(lead.message, 500)],
    ['From page', lead.source],
  ];
  return rows.filter(([, v]) => clean(v)).map(([k, v]) => [k, clean(v, 500)]);
};

const siteUrl = () => String(process.env.SITE_URL || '').replace(/\/+$/, '');

export const leadEmail = (lead) => {
  const lines = leadLines(lead);
  const title = `New ${TYPE_LABEL[lead.type] || 'enquiry'}: ${clean(lead.name, 60)} (${clean(lead.phone, 20)})`;
  const admin = siteUrl() ? `${siteUrl()}/admin` : '';
  return {
    subject: `PestKill: ${title}`,
    text: `${title}\n\n${lines.map(([k, v]) => `${k}: ${v}`).join('\n')}${admin ? `\n\nOpen the admin panel: ${admin}` : ''}\n`,
    html: `<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#1d1d1f">
      <p style="margin:0 0 6px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#0b8a5f;font-weight:700">PestKill website</p>
      <h1 style="margin:0 0 16px;font-size:20px">${esc(title)}</h1>
      <table style="border-collapse:collapse;width:100%;font-size:15px">${lines.map(([k, v]) => `<tr><td style="padding:6px 10px 6px 0;color:#6e6e73;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0">${esc(v)}</td></tr>`).join('')}</table>
      ${lead.phone ? `<p style="margin:18px 0 0"><a href="tel:${esc(lead.phone)}" style="background:#0b8a5f;color:#fff;padding:10px 16px;border-radius:10px;text-decoration:none;font-weight:700">Call ${esc(lead.name)}</a></p>` : ''}
    </div>`,
  };
};

export const leadWhatsappText = (lead) => {
  const lines = leadLines(lead).filter(([k]) => k !== 'From page');
  return `*PestKill: new ${TYPE_LABEL[lead.type] || 'enquiry'}*\n${lines.map(([k, v]) => `${k}: ${v}`).join('\n')}`.slice(0, 1200);
};

const sendWhatsapp = async (text) => {
  const target = whatsappTarget();
  if (!target) return false;
  const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(target.phone)}&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(target.apikey)}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const r = await fetch(url, { signal: ctrl.signal });
    if (!r.ok) throw new Error(`CallMeBot answered ${r.status}`);
    return true;
  } finally {
    clearTimeout(timer);
  }
};

// Other customer requests (shop orders, complaints, claims, applications) use the same alert.
// Takes the same fields as a lead; `type` is one of the TYPE_LABEL keys.
export const notifyOwner = (request, deps) => notifyNewLead(request, deps);

// Fire-and-forget. Returns a promise (for tests) that never rejects.
export const notifyNewLead = (lead, { mail = sendMail, whatsapp = sendWhatsapp } = {}) => {
  if (process.env.LEAD_ALERTS === 'off') return Promise.resolve({ email: false, whatsapp: false });
  const jobs = [];
  const to = alertEmails();
  jobs.push(to.length && mailConfigured()
    ? Promise.resolve().then(() => mail({ to: to.join(', '), ...leadEmail(lead) })).then(() => true)
    : Promise.resolve(false));
  jobs.push(whatsappTarget()
    ? Promise.resolve().then(() => whatsapp(leadWhatsappText(lead))).then(Boolean)
    : Promise.resolve(false));
  return Promise.allSettled(jobs).then(([e, w]) => {
    if (e.status === 'rejected') console.error(`Lead alert email failed for ${lead.ref}: ${e.reason?.message || e.reason}`);
    if (w.status === 'rejected') console.error(`Lead alert WhatsApp failed for ${lead.ref}: ${w.reason?.message || w.reason}`);
    return { email: e.status === 'fulfilled' && e.value, whatsapp: w.status === 'fulfilled' && w.value };
  });
};
