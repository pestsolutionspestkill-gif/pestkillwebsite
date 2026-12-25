// Home page shop section (popular products with prices) and the shop page helpers: most searched
// termite chemicals, a 3-step product finder and the PIN code delivery check. Products come from the live catalogue
// ("popular" = the Owner's product order in Admin → Products, packs with a visible price only).
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShoppingBag, Search, MessageCircle, ChevronRight, RotateCcw } from 'lucide-react';
import { api } from '../lib/api';
import { priceInfo, rupees } from '../lib/shop';
import { TERMITE_LINKS, FINDER_PESTS, FINDER_PLACES, finderAdvice } from '../data/homeShop';
import businessConfig from '../data/businessConfig';
import PackShot from './PackShot';
import DeliveryCheck from './DeliveryCheck';
import { LicenceLine } from './Credentials';
import './HomeShop.css';

export const MiniProduct = ({ p }) => {
  const info = priceInfo(p);
  return (
    <Link to={`/shop/${p.slug}`} className="hs-card">
      <div className="hs-media">
        <PackShot product={p} />
        {info.off > 0 && <span className="hs-deal">{info.off}% off</span>}
      </div>
      <span className="hs-brand">{p.brand}</span>
      <strong className="hs-name">{p.name}</strong>
      <span className="hs-tech">{p.technical}</span>
      <span className="hs-pack">{p.pack_size}</span>
      {info.onRequest
        ? <span className="hs-price on-request">Price on request</span>
        : <span className="hs-price">{rupees(info.pay)}{info.mrp != null && info.pay < info.mrp && <s>{rupees(info.mrp)}</s>}</span>}
    </Link>
  );
};

const useProducts = (path) => {
  const [state, setState] = useState({ path: null, data: null, error: '' });
  useEffect(() => {
    if (!path) return undefined;
    let live = true;
    api(path).then((d) => live && setState({ path, data: d.products || [], error: '' }))
      .catch((e) => live && setState({ path, data: null, error: e.message }));
    return () => { live = false; };
  }, [path]);
  return state.path === path ? state : { path, data: null, error: '' };
};

const Finder = () => {
  const [pest, setPest] = useState('');
  const [place, setPlace] = useState('');
  const advice = pest && place ? finderAdvice(pest, place) : null;
  const { data, error } = useProducts(advice?.products || null);
  const pestLabel = FINDER_PESTS.find((x) => x.key === pest)?.label;
  const step = !pest ? 1 : !place ? 2 : 3;
  return (
    <div className="hs-finder" id="product-finder">
      <div className="hs-finder-head">
        <h3>Find the right product in 3 steps</h3>
        <ol className="hs-steps" aria-label="Steps">
          {['Pick the pest', 'Tell us where', 'See what fits'].map((t, i) => <li key={t} className={step === i + 1 ? 'on' : step > i + 1 ? 'done' : ''}>{i + 1}. {t}</li>)}
        </ol>
      </div>
      {step === 1 && (
        <div className="hs-options" role="group" aria-label="Pest">
          {FINDER_PESTS.map((x) => <button key={x.key} type="button" className="hs-opt" onClick={() => setPest(x.key)}>{x.label}<small lang="hi">{x.hi}</small></button>)}
        </div>
      )}
      {step === 2 && (
        <>
          <p className="hs-picked">Pest: <strong>{pestLabel}</strong> <button type="button" className="hs-textbtn" onClick={() => setPest('')}>Change</button></p>
          <div className="hs-options" role="group" aria-label="Where">
            {FINDER_PLACES.map((x) => <button key={x.key} type="button" className="hs-opt" onClick={() => setPlace(x.key)}>{x.label}</button>)}
          </div>
        </>
      )}
      {step === 3 && (
        <div className="hs-result" aria-live="polite">
          <p className="hs-picked">
            <strong>{pestLabel}</strong> · {FINDER_PLACES.find((x) => x.key === place)?.label}
            <button type="button" className="hs-textbtn" onClick={() => { setPest(''); setPlace(''); }}><RotateCcw size={13} /> Start again</button>
          </p>
          {advice.tips.map((t) => (
            <Link key={t.to} to={t.to} className="hs-tip"><span><strong>{t.label}</strong><small>{t.note}</small></span><ChevronRight size={18} /></Link>
          ))}
          {error && <p className="form-error">{error}</p>}
          {!data && !error && <div className="hs-loading"><span className="hs-spin" /> Loading products…</div>}
          {data && data.length === 0 && (
            <p className="hs-empty">No matching products are listed yet. <a href={`https://wa.me/${businessConfig.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(`Hello PestKill, which product do you suggest for ${pestLabel}?`)}`} target="_blank" rel="noopener noreferrer">Ask us on WhatsApp</a>.</p>
          )}
          {data && data.length > 0 && <div className="hs-grid small">{data.map((p) => <MiniProduct key={p.id} p={p} />)}</div>}
          <Link to={advice.shopLink} className="btn btn-outline btn-sm">{advice.shopLabel} <ArrowRight size={15} /></Link>
        </div>
      )}
    </div>
  );
};

/** Termite chemical links, the 3-step finder, delivery check and bulk orders. Shown on /shop under the products. */
export const ShopHelp = () => (
  <section className="section-sm shop-help">
    <div className="container">
      <div className="hs-termite">
        <span><Search size={15} /> Most searched termite chemicals:</span>
        {TERMITE_LINKS.map((t) => <Link key={t.slug} to={`/shop/${t.slug}`}>{t.label}</Link>)}
        <Link to="/shop/pest/termite" className="more">All termiticides <ArrowRight size={13} /></Link>
      </div>

      <div className="hs-lower">
        <Finder />
        <div className="hs-side">
          <DeliveryCheck />
          <div className="hs-bulk">
            <strong>Bulk or project order?</strong>
            <p>Builders, plywood units and PCOs: ask for a trade price on large packs.</p>
            <a href={`https://wa.me/${businessConfig.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent('Hello PestKill, I need a trade price for a bulk order.')}`} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm"><MessageCircle size={15} /> Ask on WhatsApp</a>
            <Link to="/shop/category/equipment" className="hs-link">Sprayers &amp; equipment <ArrowRight size={13} /></Link>
          </div>
        </div>
      </div>
    </div>
  </section>
);

const HomeShop = () => {
  const { data, error } = useProducts('/products?priced=1&limit=4');
  return (
    <section className="section home-shop" id="shop">
      <div className="container">
        <div className="hs-head">
          <div>
            <h2 className="section-title">Genuine professional products, with prices</h2>
            <p className="section-subtitle">Sealed packs from {businessConfig.brands.length} authorised brands, a GST invoice with every order and dispatch from Jaipur.</p>
            <LicenceLine kind="sale" />
          </div>
          <Link to="/shop" className="btn btn-navy"><ShoppingBag size={16} /> Open the shop</Link>
        </div>

        <h3 className="hs-sub">Popular products</h3>
        {error && <p className="form-error">{error}</p>}
        {!data && !error && <div className="hs-grid">{Array.from({ length: 4 }, (_, i) => <div key={i} className="hs-card skeleton" aria-hidden="true" />)}</div>}
        {data && data.length > 0 && <div className="hs-grid">{data.map((p) => <MiniProduct key={p.id} p={p} />)}</div>}
        {data && data.length === 0 && <p className="hs-empty">Products are being updated. <Link to="/shop">Browse the full catalogue</Link>.</p>}
      </div>
    </section>
  );
};

export default HomeShop;
