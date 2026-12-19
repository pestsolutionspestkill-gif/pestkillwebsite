import { useEffect, useState } from 'react';
import { refineHead } from '../seo/RouteSeo';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronRight, Minus, Plus, ShieldAlert, BadgeCheck, ReceiptText, Truck, Zap, MessageCircle } from 'lucide-react';
import businessConfig from '../data/businessConfig';
import { api } from '../lib/api';
import { usePreloaded } from '../lib/preload';
import { useCart } from '../context/CartContext';
import PackShot from '../components/PackShot';
import ProductExtras from '../components/ProductExtras';
import { BuyerBanner, AddToCart, Price } from './Shop';
import { priceInfo, rupees } from '../lib/shop';
import './Shop.css';
import { LicenceLine } from '../components/Credentials';
import { RecentlyViewed, ShareProduct, rememberProduct } from '../components/RecentlyViewed';
import ProductReviews, { RatingPill } from '../components/ProductReviews';
import DeliveryCheck from '../components/DeliveryCheck';

const ProductDetail = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { add } = useCart();
  // The server sends this product with the page; it is refreshed below (e.g. PCO prices after login).
  const preloaded = usePreloaded(`/products/${slug}`);
  const [p, setP] = useState(preloaded);
  const [error, setError] = useState('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    let live = true;
    setP((cur) => (cur?.slug === slug ? cur : null)); setError(''); setQty(1);
    api(`/products/${encodeURIComponent(slug)}`).then((d) => live && setP(d)).catch((e) => live && setError(e.message));
    return () => { live = false; };
  }, [slug]);

  // Page title for client-side visits (the server already sends it on a direct load).
  useEffect(() => {
    if (!p) return;
    // Same format as the server (backend/src/seo.js), so the title never changes after loading.
    const name = [p.brand, p.name, p.pack_size].filter(Boolean).join(' ');
    const title = `${name} Price & Uses | PestKill`;
    refineHead({ title: title.length > 65 ? `${name} Price | PestKill` : title });
  }, [p]);

  useEffect(() => { if (p?.slug === slug) rememberProduct(p); }, [p, slug]);

  if (error) return <div className="container pd-state"><h2>Product not found</h2><p>{error}</p><Link to="/shop" className="btn btn-primary">Back to shop</Link></div>;
  if (!p) return <div className="container pd-state"><span className="spinner" /></div>;

  const info = priceInfo(p);
  const buyNow = () => { add(p.id, qty); navigate('/cart'); };

  return (
    <div className="pd-page">
      <div className="container">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link to="/shop">Shop</Link><ChevronRight size={14} />
          <Link to={`/shop?brand=${encodeURIComponent(p.brand)}`}>{p.brand}</Link><ChevronRight size={14} />
          <span>{p.name}</span>
        </nav>

        <div className="pd-grid">
          <div className={`pd-media${p.image_url ? ' zoomable' : ''}`}
            onMouseMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              e.currentTarget.style.setProperty('--zx', `${((e.clientX - r.left) / r.width) * 100}%`);
              e.currentTarget.style.setProperty('--zy', `${((e.clientY - r.top) / r.height) * 100}%`);
            }}>
            <PackShot product={p} />
            {!p.image_url && <span className="pd-media-note">Illustration — the delivered pack carries the manufacturer's label, batch and expiry.</span>}
            {p.image_url && p.image_meta?.credit && <span className="pd-media-note">Photo: {p.image_meta.credit}</span>}
          </div>

          <div className="pd-info">
            <Link to={`/shop?brand=${encodeURIComponent(p.brand)}`} className="pcard-brand">{p.brand}</Link>
            <h1>{p.name} <span>{p.pack_size}</span></h1>
            {p.technical && <p className="pd-tech">{p.technical}</p>}
            {p.rating_avg != null
              ? <a href="#reviews" className="pd-rating"><RatingPill avg={p.rating_avg} count={p.rating_count} large /> <span>ratings &amp; reviews</span></a>
              : <a href="#reviews" className="pd-rating pd-rating-none">Be the first to rate this product</a>}

            <Price product={p} large />

            {p.variants?.length > 1 && (
              <div className="pd-variants">
                <h4>Pack size</h4>
                <div>
                  {p.variants.map((v) => (
                    <Link key={v.id} to={`/shop/${v.slug}`} className={v.id === p.id ? 'active' : ''}>
                      <strong>{v.pack_size}</strong>
                      <span>{v.price != null ? rupees(v.price) : 'On request'}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {!info.onRequest && p.in_stock && (
              <div className="pd-buy">
                <div className="qty">
                  <button type="button" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease quantity"><Minus size={16} /></button>
                  <input value={qty} inputMode="numeric" onChange={(e) => setQty(Math.max(1, Math.min(999, parseInt(e.target.value, 10) || 1)))} aria-label="Quantity" />
                  <button type="button" onClick={() => setQty(Math.min(999, qty + 1))} aria-label="Increase quantity"><Plus size={16} /></button>
                </div>
                <AddToCart product={p} qty={qty} />
                <button type="button" className="btn btn-navy btn-sm" onClick={buyNow}><Zap size={15} /> Buy now</button>
              </div>
            )}
            {(info.onRequest || !p.in_stock) && <div className="pd-buy"><AddToCart product={p} /></div>}
            <a className="pd-bulk" target="_blank" rel="noopener noreferrer"
              href={`https://wa.me/${businessConfig.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hi PestKill, I need a bulk price for ${p.brand} ${p.name} (${p.pack_size}). Quantity: `)}`}>
              <MessageCircle size={16} /> Bulk order? Get a trade price on WhatsApp
            </a>
            <ShareProduct title={`${p.brand} ${p.name} (${p.pack_size}) at PestKill`} />
            {p.stock != null && p.stock > 0 && p.stock <= 10 && <p className="pd-stock">Only {p.stock} left in stock</p>}
            <div className="pd-delivery"><DeliveryCheck compact title="Delivery to your PIN code" /></div>

            <ul className="pd-assure">
              <li><BadgeCheck size={17} /> Genuine product, sealed manufacturer pack</li>
              <li><ReceiptText size={17} /> Invoice with every order</li>
              <li><Truck size={17} /> Delivered across India from Jaipur; timeline and any delivery charge confirmed before dispatch</li>
              <li><ReceiptText size={17} /> Expired on arrival? Replaced with a fresh lot. <Link to="/replacement-policy">Replacement policy</Link></li>
            </ul>

            <BuyerBanner />

            <dl className="pd-specs">
              <div><dt>Brand</dt><dd>{p.brand}</dd></div>
              <div><dt>Active ingredient</dt><dd>{p.technical || '—'}</dd></div>
              <div><dt>Formulation</dt><dd>{p.formulation || '—'}</dd></div>
              <div><dt>Category</dt><dd>{p.category}</dd></div>
              <div><dt>Pack size</dt><dd>{p.pack_size}</dd></div>
              {p.usage_info && <div><dt>Used for</dt><dd>{p.usage_info}</dd></div>}
            </dl>

            <div className="pd-safety">
              <ShieldAlert size={18} />
              <p>For professional use by licensed pest control operators. Read the label and leaflet before use, wear protective equipment, and keep away from children, food and animals.</p>
            </div>
            <LicenceLine kind="sale" />

            <ProductExtras product={p} />
          </div>
        </div>

        <ProductReviews product={p} />

        {p.equivalents?.length > 0 && (
          <section className="pd-equiv">
            <h2>Same active ingredient, other brands</h2>
            <p>{p.technical}</p>
            <div>
              {p.equivalents.map((e) => (
                <Link key={e.id} to={`/shop/${e.slug}`}>
                  <span className="pcard-brand">{e.brand}</span>
                  <strong>{e.name}</strong>
                  <span>{e.pack_size} · {e.price == null ? 'Price on request' : e.price === e.mrp ? `MRP ${rupees(e.price)}` : rupees(e.price)}</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        <RecentlyViewed exclude={p.slug} />
      </div>
      {!info.onRequest && p.in_stock && (
        <div className="pd-sticky" role="region" aria-label="Buy">
          <div><strong>{rupees(info.pay)}</strong>{info.off > 0 && <span>{info.off}% off</span>}</div>
          <AddToCart product={p} qty={qty} />
          <button type="button" className="btn btn-navy btn-sm" onClick={buyNow}><Zap size={15} /> Buy now</button>
        </div>
      )}
    </div>
  );
};

export default ProductDetail;
