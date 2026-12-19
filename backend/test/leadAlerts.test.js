// Owner alerts for new website enquiries (email + WhatsApp). No network: senders are stubbed.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { notifyNewLead, leadEmail, leadWhatsappText, alertEmails, whatsappTarget } from '../src/utils/leadAlerts.js';

const KEYS = ['LEAD_ALERT_EMAIL', 'OWNER_EMAIL', 'LEAD_ALERT_WHATSAPP', 'CALLMEBOT_APIKEY', 'GMAIL_USER', 'GMAIL_APP_PASSWORD', 'SMTP_USER', 'SMTP_PASS', 'LEAD_ALERTS', 'SITE_URL'];
beforeEach(() => { for (const k of KEYS) delete process.env[k]; });

const lead = { ref: 'PKTEST1', type: 'inspection', name: 'Ravi <b>Kumar</b>', phone: '9829012345', service: 'Termite control', property: '2BHK', city: 'Jaipur', message: 'Line one\nline two', source: '/termite-control' };

test('nothing is sent when alerts are not set up', async () => {
  let calls = 0;
  const r = await notifyNewLead(lead, { mail: async () => { calls += 1; }, whatsapp: async () => { calls += 1; } });
  assert.deepEqual(r, { email: false, whatsapp: false });
  assert.equal(calls, 0);
});

test('email goes to LEAD_ALERT_EMAIL (or OWNER_EMAIL) when Gmail is set up', async () => {
  process.env.GMAIL_USER = 'sender@gmail.com';
  process.env.GMAIL_APP_PASSWORD = 'abcd efgh ijkl mnop';
  process.env.OWNER_EMAIL = 'owner@example.com';
  assert.deepEqual(alertEmails(), ['owner@example.com']);
  process.env.LEAD_ALERT_EMAIL = 'a@example.com, b@example.com, not-an-email';
  const sent = [];
  const r = await notifyNewLead(lead, { mail: async (m) => { sent.push(m); }, whatsapp: async () => true });
  assert.equal(r.email, true);
  assert.equal(r.whatsapp, false);
  assert.equal(sent[0].to, 'a@example.com, b@example.com');
  assert.match(sent[0].subject, /Free inspection/);
  assert.match(sent[0].text, /Phone: 9829012345/);
  assert.doesNotMatch(sent[0].html, /<b>Kumar/); // customer text is escaped
});

test('WhatsApp needs both the number and the CallMeBot key', async () => {
  process.env.LEAD_ALERT_WHATSAPP = '+91 98290 12345';
  assert.equal(whatsappTarget(), null);
  process.env.CALLMEBOT_APIKEY = '123456';
  assert.deepEqual(whatsappTarget(), { phone: '919829012345', apikey: '123456' });
  const texts = [];
  const r = await notifyNewLead(lead, { mail: async () => {}, whatsapp: async (t) => { texts.push(t); return true; } });
  assert.equal(r.whatsapp, true);
  assert.match(texts[0], /new Free inspection/);
  assert.match(texts[0], /Termite control/);
});

test('a failing sender never throws', async () => {
  process.env.GMAIL_USER = 's@gmail.com';
  process.env.GMAIL_APP_PASSWORD = 'x';
  process.env.OWNER_EMAIL = 'o@example.com';
  process.env.LEAD_ALERT_WHATSAPP = '919829012345';
  process.env.CALLMEBOT_APIKEY = 'k';
  const orig = console.error;
  console.error = () => {};
  try {
    const r = await notifyNewLead(lead, { mail: async () => { throw new Error('smtp down'); }, whatsapp: async () => { throw new Error('timeout'); } });
    assert.deepEqual(r, { email: false, whatsapp: false });
  } finally { console.error = orig; }
});

test('LEAD_ALERTS=off turns both off', async () => {
  process.env.LEAD_ALERTS = 'off';
  process.env.LEAD_ALERT_WHATSAPP = '919829012345';
  process.env.CALLMEBOT_APIKEY = 'k';
  let calls = 0;
  await notifyNewLead(lead, { mail: async () => { calls += 1; }, whatsapp: async () => { calls += 1; } });
  assert.equal(calls, 0);
});

test('message text stays clean', () => {
  const e = leadEmail(lead);
  assert.doesNotMatch(e.subject, /\n/);
  assert.ok(leadWhatsappText(lead).length <= 1200);
});

test('shop orders, complaints and applications get their own alert label', () => {
  const order = leadEmail({ type: 'order', ref: 'Order #12', name: 'Shree Pest Care', phone: '9876543210', estimate: 'Rs 4500 (3 items, cod)' });
  assert.match(order.subject, /New Shop order: Shree Pest Care/);
  assert.match(leadWhatsappText({ type: 'complaint', ref: 'Complaint #4', name: 'Asha', phone: '9876543210', message: 'Cockroaches came back' }), /new Complaint/);
  assert.match(leadEmail({ type: 'job', name: 'Ravi', phone: '9876543210' }).subject, /New Job application/);
});
