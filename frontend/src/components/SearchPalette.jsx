import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, CornerDownLeft, X, Wrench, Bug, Building2, MapPin, FileText, ShoppingBag, BookOpen } from 'lucide-react';
import { INDEX, searchSite } from '../lib/siteSearch';
import './SearchPalette.css';

const ICONS = { Service: Wrench, Pest: Bug, Industry: Building2, City: MapPin, Colony: MapPin, Page: FileText, Guide: BookOpen, Shop: ShoppingBag };

const SUGGESTED = ['/book', '/services/anti-termite-piping', '/pests/termites', '/pests/cockroaches', '/business'];

const SearchPalette = ({ open, onClose }) => {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  const results = useMemo(() => {
    if (!query.trim()) return SUGGESTED.map((p) => INDEX.find((r) => r.path === p)).filter(Boolean);
    return searchSite(query);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActive(0);
    const t = setTimeout(() => inputRef.current?.focus(), 20);
    document.body.style.overflow = 'hidden';
    return () => { clearTimeout(t); document.body.style.overflow = ''; };
  }, [open]);

  useEffect(() => setActive(0), [query]);

  if (!open) return null;

  const go = (r) => { onClose(); navigate(r.path); };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') onClose();
    else if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter' && results[active]) go(results[active]);
  };

  return (
    <div className="sp-overlay" onMouseDown={onClose} role="presentation">
      <div className="sp-dialog" role="dialog" aria-modal="true" aria-label="Search the site" onMouseDown={(e) => e.stopPropagation()}>
        <div className="sp-input">
          <Search size={20} />
          <input ref={inputRef} value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={onKeyDown} placeholder="Search: deemak, cockroach, Vaishali Nagar, Premise…" aria-label="Search" />
          <button type="button" onClick={onClose} aria-label="Close search"><X size={18} /></button>
        </div>
        <div className="sp-results" data-lenis-prevent>
          {!query && <p className="sp-label">Popular</p>}
          {results.length === 0 ? (
            <p className="sp-empty">No results for “{query}”.</p>
          ) : results.map((r, i) => {
            const Icon = ICONS[r.type] || FileText;
            return (
              <button type="button" key={`${r.type}-${r.path}`} className={`sp-item ${i === active ? 'active' : ''}`} onMouseEnter={() => setActive(i)} onClick={() => go(r)}>
                <span className="sp-icon"><Icon size={17} /></span>
                <span className="sp-text"><strong>{r.title}</strong><small>{r.sub}</small></span>
                <span className="sp-type">{r.type}</span>
              </button>
            );
          })}
        </div>
        <div className="sp-foot">
          <span><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
          <span><kbd><CornerDownLeft size={11} /></kbd> open</span>
          <span><kbd>Esc</kbd> close</span>
        </div>
      </div>
    </div>
  );
};

export default SearchPalette;
