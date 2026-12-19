// Downloads one document (PDF, JPG or PNG) from a web address, e.g. a brand's official safety data sheet.
// Only https addresses on public host names are allowed, the file must be at most 5 MB, and its first bytes
// must really be a PDF, JPG or PNG. Nothing is changed in the file.
import dns from 'node:dns/promises';
import net from 'node:net';
import { ValidationError } from './validate.js';

export const MAX_DOC_BYTES = 5 * 1024 * 1024;
const TEST = process.env.NODE_ENV === 'test';

const privateIp = (ip) => {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a >= 224 || (a === 100 && b >= 64 && b <= 127);
  }
  const s = ip.toLowerCase();
  return s === '::1' || s === '::' || s.startsWith('fc') || s.startsWith('fd') || s.startsWith('fe80') || s.startsWith('::ffff:');
};

/** Checks an address before it is fetched. Returns a URL object or throws a ValidationError. */
export const checkDocUrl = async (raw) => {
  let u;
  try { u = new URL(String(raw || '').trim()); } catch { throw new ValidationError('Enter the full web address of the document, starting with https://'); }
  const localTest = TEST && u.protocol === 'http:' && u.hostname === '127.0.0.1';
  if (!localTest) {
    if (u.protocol !== 'https:') throw new ValidationError('The document link must start with https://');
    if (u.username || u.password || (u.port && u.port !== '443')) throw new ValidationError('This link cannot be used.');
    if (net.isIP(u.hostname) || !u.hostname.includes('.') || /(^|\.)(localhost|local|internal)$/i.test(u.hostname)) throw new ValidationError('This link cannot be used.');
    const addrs = await dns.lookup(u.hostname, { all: true }).catch(() => []);
    if (!addrs.length) throw new ValidationError('That website could not be found. Check the link.');
    if (addrs.some((a) => privateIp(a.address))) throw new ValidationError('This link cannot be used.');
  }
  return u;
};

const kindOf = (buf) => {
  if (buf.subarray(0, 5).toString('latin1') === '%PDF-') return 'application/pdf';
  if (buf[0] === 0xff && buf[1] === 0xd8) return 'image/jpeg';
  if (buf.subarray(1, 4).toString('latin1') === 'PNG') return 'image/png';
  return null;
};

/** Downloads the document. Returns { mime, data, finalUrl }. Redirects are followed (each one checked), at most 5. */
export const fetchDocument = async (raw, { timeoutMs = 45000 } = {}) => {
  let u = await checkDocUrl(raw);
  for (let hop = 0; hop < 6; hop += 1) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    let r;
    try {
      r = await fetch(u, { redirect: 'manual', signal: ctrl.signal, headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PestKill document fetch)', Accept: 'application/pdf,image/*;q=0.8,*/*;q=0.5' } });
    } catch (e) {
      clearTimeout(timer);
      throw new ValidationError(`Could not download the document (${e.name === 'AbortError' ? 'the website took too long' : 'the website did not answer'}).`);
    }
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) {
      clearTimeout(timer);
      u = await checkDocUrl(new URL(r.headers.get('location'), u).toString());
      continue;
    }
    try {
      if (!r.ok) throw new ValidationError(`The website answered ${r.status}; the document could not be downloaded.`);
      if (Number(r.headers.get('content-length') || 0) > MAX_DOC_BYTES) throw new ValidationError('The document is larger than 5 MB.');
      const chunks = [];
      let size = 0;
      for await (const c of r.body) {
        size += c.length;
        if (size > MAX_DOC_BYTES) throw new ValidationError('The document is larger than 5 MB.');
        chunks.push(c);
      }
      const data = Buffer.concat(chunks);
      const mime = kindOf(data);
      if (!mime || data.length < 200) throw new ValidationError('That link does not open a PDF, JPG or PNG file.');
      return { mime, data, finalUrl: u.toString() };
    } finally {
      clearTimeout(timer);
    }
  }
  throw new ValidationError('The link redirects too many times.');
};
