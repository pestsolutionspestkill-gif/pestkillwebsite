// Blog library on the /blog page: every article in backend/content/articles, with category chips,
// search, language filter and numbered pages. Loaded from /api/articles in the browser.
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, ArrowLeft, ArrowRight, Clock } from 'lucide-react';
import { api } from '../lib/api';

const PAGE_SIZE = 24;
const LANGS = [['', 'All languages'], ['en', 'English'], ['hinglish', 'Hinglish']];

export const useLibraryTotal = () => {
  const [cats, setCats] = useState(null);
  useEffect(() => {
    let live = true;
    api('/articles/categories').then((d) => live && setCats(d)).catch(() => {});
    return () => { live = false; };
  }, []);
  return cats;
};

const pageList = (page, pages) => {
  const set = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
  const sorted = [...set].sort((a, b) => a - b);
  const out = [];
  sorted.forEach((n, i) => { if (i && n - sorted[i - 1] > 1) out.push(`gap${n}`); out.push(n); });
  return out;
};

const BlogLibrary = ({ cats }) => {
  const [params] = useSearchParams();
  const asked = (params.get('q') || '').slice(0, 80);
  const [category, setCategory] = useState('');
  const [lang, setLang] = useState('');
  const [input, setInput] = useState(asked);
  const [q, setQ] = useState(asked);
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  // A search from the site search box (/blog?q=...) opens at the library.
  useEffect(() => {
    if (!asked) return undefined;
    setInput(asked);
    const t = setTimeout(() => document.getElementById('library')?.scrollIntoView({ block: 'start' }), 300);
    return () => clearTimeout(t);
  }, [asked]);

  // Search waits for a short pause in typing.
  useEffect(() => { const t = setTimeout(() => { setQ(input.trim()); setPage(1); }, 300); return () => clearTimeout(t); }, [input]);

  const query = useMemo(() => {
    const p = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
    if (category) p.set('category', category);
    if (lang) p.set('lang', lang);
    if (q) p.set('q', q);
    return `/articles?${p}`;
  }, [category, lang, q, page]);

  useEffect(() => {
    let live = true;
    setError('');
    api(query).then((d) => live && setData(d)).catch((e) => live && setError(e.message));
    return () => { live = false; };
  }, [query]);

  if (cats && cats.total === 0) return null;

  const go = (n) => {
    setPage(n);
    document.getElementById('library')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section className="section bg-surface blog-library" id="library" aria-labelledby="library-title">
      <div className="container">
        <div className="section-head">
          <h2 className="section-title" id="library-title">{cats ? `${cats.total.toLocaleString('en-IN')} guides` : 'Guides'} for homes and businesses</h2>
          <p className="section-subtitle">Each guide answers one question about one pest, trade or product, in English or Hinglish.</p>
        </div>

        <div className="bl-controls">
          <label className="bl-search">
            <Search size={17} aria-hidden="true" />
            <input type="search" placeholder="Search guides: deemak, cockroach, restaurant…" value={input} onChange={(e) => setInput(e.target.value)} aria-label="Search guides" />
          </label>
          <select value={lang} onChange={(e) => { setLang(e.target.value); setPage(1); }} aria-label="Language">
            {LANGS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>

        {cats?.categories?.length > 0 && (
          <div className="bl-chips" role="group" aria-label="Categories">
            <button type="button" className={`category-btn${!category ? ' active' : ''}`} onClick={() => { setCategory(''); setPage(1); }}>All <span>{cats.total}</span></button>
            {cats.categories.map((c) => (
              <button key={c.name} type="button" className={`category-btn${category === c.name ? ' active' : ''}`} onClick={() => { setCategory(c.name); setPage(1); }}>
                {c.name} <span>{c.count}</span>
              </button>
            ))}
          </div>
        )}

        {error && <p className="bl-empty">{error}</p>}
        {!data && !error && <div className="bl-empty"><span className="spinner" /></div>}
        {data && data.items.length === 0 && <p className="bl-empty">No guides match your search. Try another word.</p>}

        {data && data.items.length > 0 && (
          <>
            <p className="bl-count">{data.total.toLocaleString('en-IN')} guides{category ? ` in ${category}` : ''}{q ? ` for "${q}"` : ''} · page {data.page} of {data.pages}</p>
            <div className="bl-grid">
              {data.items.map((a) => (
                <Link key={a.slug} to={`/blog/${a.slug}`} className="bl-card">
                  <span className="blog-category">{a.category}</span>
                  <h3>{a.title}</h3>
                  <p>{a.excerpt}</p>
                  <span className="bl-meta"><Clock size={13} /> {a.readMinutes} min read · {a.lang === 'hinglish' ? 'Hinglish' : 'English'}</span>
                </Link>
              ))}
            </div>
            {data.pages > 1 && (
              <nav className="bl-pages" aria-label="Pages">
                <button type="button" onClick={() => go(data.page - 1)} disabled={data.page <= 1} aria-label="Previous page"><ArrowLeft size={16} /></button>
                {pageList(data.page, data.pages).map((n) => (typeof n === 'number'
                  ? <button key={n} type="button" className={n === data.page ? 'active' : ''} aria-current={n === data.page ? 'page' : undefined} onClick={() => go(n)}>{n}</button>
                  : <span key={n} className="bl-gap">…</span>))}
                <button type="button" onClick={() => go(data.page + 1)} disabled={data.page >= data.pages} aria-label="Next page"><ArrowRight size={16} /></button>
              </nav>
            )}
          </>
        )}
      </div>
    </section>
  );
};

export default BlogLibrary;
