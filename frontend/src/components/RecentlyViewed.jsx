import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, X, Share2, Link2, Check, MessageCircle } from 'lucide-react';
import './RecentlyViewed.css';

// Products this browser opened recently, newest first. Only display details are kept (no prices,
// which can change), and nothing leaves the device.
const KEY = 'pk_recent';
const MAX = 8;
const read = () => {
  try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.filter((x) => x && x.slug) : []; } catch { return []; }
};
const write = (list) => { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* storage full or blocked */ } };

export const rememberProduct = (p) => {
  if (!p?.slug) return;
  const item = { slug: p.slug, brand: p.brand, name: p.name, pack: p.pack_size, image: p.image_url || null };
  write([item, ...read().filter((x) => x.slug !== p.slug)].slice(0, MAX));
};

/** "Recently viewed" strip. Rendered after mount only, so pre-rendered HTML always matches. */
export const RecentlyViewed = ({ exclude, title = 'Recently viewed' }) => {
  const [items, setItems] = useState([]);
  useEffect(() => { setItems(read().filter((x) => x.slug !== exclude)); }, [exclude]);
  if (!items.length) return null;
  const clear = () => { write([]); setItems([]); };
  return (
    <section className="rv" aria-label={title}>
      <div className="rv-head">
        <h2><Clock size={18} /> {title}</h2>
        <button type="button" className="rv-clear" onClick={clear}><X size={14} /> Clear</button>
      </div>
      <div className="rv-row">
        {items.map((x) => (
          <Link key={x.slug} to={`/shop/${x.slug}`} className="rv-item">
            <span className="rv-img">{x.image ? <img src={x.image} alt="" loading="lazy" /> : <span aria-hidden="true">{(x.brand || '?')[0]}</span>}</span>
            <span className="rv-text"><small>{x.brand}</small><strong>{x.name}</strong><span>{x.pack}</span></span>
          </Link>
        ))}
      </div>
    </section>
  );
};

/** Share a page: the phone's share sheet where available, plus WhatsApp and copy-link. */
export const ShareProduct = ({ title }) => {
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);
  useEffect(() => { setCanShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function'); }, []);
  const url = () => window.location.href.split('#')[0];
  const copy = async () => {
    try { await navigator.clipboard.writeText(url()); } catch {
      const t = Object.assign(document.createElement('textarea'), { value: url() });
      document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove();
    }
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="share-row">
      <span>Share</span>
      {canShare && <button type="button" onClick={() => navigator.share({ title, url: url() }).catch(() => {})} aria-label="Share"><Share2 size={15} /></button>}
      <a href={`https://wa.me/?text=${encodeURIComponent(title)}`} onClick={(e) => { e.currentTarget.href = `https://wa.me/?text=${encodeURIComponent(`${title} ${url()}`)}`; }}
        target="_blank" rel="noopener noreferrer" aria-label="Share on WhatsApp"><MessageCircle size={15} /></a>
      <button type="button" onClick={copy} aria-label="Copy link">{copied ? <Check size={15} /> : <Link2 size={15} />}</button>
      <span className="share-done" role="status">{copied ? 'Link copied' : ''}</span>
    </div>
  );
};
