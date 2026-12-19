import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calculator, Factory, Hammer, Home as HomeIcon, MessageCircle, Plus, Minus, FlaskConical, Droplets } from 'lucide-react';
import { api } from '../lib/api';
import businessConfig from '../data/businessConfig';
import { WOOD_RATE, WOOD_DOSE, WOOD_FAQS, woodMix, woodSolutionFrom } from '../data/woodBorer';
import { MiniProduct } from '../components/HomeShop';
import DeliveryCheck from '../components/DeliveryCheck';
import '../components/HomeShop.css';
import './Hub.css';
import './WoodBorer.css';

const wa = (text) => `https://wa.me/${businessConfig.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
const fmtMl = (ml) => (ml >= 1000 ? `${(ml / 1000).toLocaleString('en-IN', { maximumFractionDigits: 2 })} L` : `${Math.round(ml).toLocaleString('en-IN')} ml`);

const WoodCalculator = () => {
  const [mode, setMode] = useState('solution');
  const [litres, setLitres] = useState('100');
  const [productMl, setProductMl] = useState('1000');
  const mix = mode === 'solution' ? woodMix(litres) : null;
  const made = mode === 'product' ? woodSolutionFrom(productMl) : null;
  return (
    <div className="wb-calc" id="calculator">
      <div className="wb-calc-head">
        <Calculator size={20} />
        <div>
          <h3>Wood treatment calculator</h3>
          <p>{WOOD_DOSE.product} ({WOOD_DOSE.technical}): 1 litre in 99 litres of water ({WOOD_DOSE.strength}), as printed in the {WOOD_DOSE.source}.</p>
        </div>
      </div>
      <div className="wb-tabs" role="tablist" aria-label="Calculate">
        <button type="button" role="tab" aria-selected={mode === 'solution'} className={mode === 'solution' ? 'on' : ''} onClick={() => setMode('solution')}>I know how much solution I need</button>
        <button type="button" role="tab" aria-selected={mode === 'product'} className={mode === 'product' ? 'on' : ''} onClick={() => setMode('product')}>I know how much chemical I have</button>
      </div>
      {mode === 'solution' ? (
        <label className="wb-field">Finished solution needed (litres), e.g. dip tank or glue-mix water
          <input type="number" min="1" max="100000" step="1" inputMode="decimal" value={litres} onChange={(e) => setLitres(e.target.value)} />
        </label>
      ) : (
        <label className="wb-field">Chemical you have (ml)
          <input type="number" min="10" max="1000000" step="10" inputMode="decimal" value={productMl} onChange={(e) => setProductMl(e.target.value)} />
        </label>
      )}
      {mode === 'solution' && mix && (
        <div className="wb-out">
          <div><FlaskConical size={18} /><span>Chemical</span><strong>{fmtMl(mix.productMl)}</strong></div>
          <div><Droplets size={18} /><span>Water</span><strong>{fmtMl(mix.waterMl)}</strong></div>
        </div>
      )}
      {mode === 'product' && made != null && (
        <div className="wb-out">
          <div><Droplets size={18} /><span>Finished solution</span><strong>{made.toLocaleString('en-IN', { maximumFractionDigits: 1 })} L</strong></div>
          <div><FlaskConical size={18} /><span>Water to add</span><strong>{fmtMl(made * 1000 - Number(productMl))}</strong></div>
        </div>
      )}
      {!mix && !made && <p className="wb-hint">Enter a number above zero.</p>}
      <p className="wb-small">Use: {WOOD_DOSE.uses.toLowerCase()}. For any other product, use the dilution printed on its own label. Wear gloves and a mask, and keep treated wood away from food.</p>
      <Link to={`/shop/${WOOD_DOSE.slug}`} className="btn btn-outline btn-sm">See {WOOD_DOSE.product} <ArrowRight size={15} /></Link>
    </div>
  );
};

const WoodProducts = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    api('/products?q=wood%20borer').then((d) => live && setData(d.products || [])).catch((e) => live && setError(e.message));
    return () => { live = false; };
  }, []);
  if (error) return <p className="form-error">{error}</p>;
  if (!data) return <div className="hs-loading"><span className="hs-spin" /> Loading products…</div>;
  if (!data.length) return <p className="hs-empty">Products are being updated. <a href={wa('Hello PestKill, I need wood borer treatment chemicals.')} target="_blank" rel="noopener noreferrer">Ask on WhatsApp</a>.</p>;
  return <div className="hs-grid">{data.slice(0, 12).map((p) => <MiniProduct key={p.id} p={p} />)}</div>;
};

const WoodBorer = () => {
  const [open, setOpen] = useState(0);
  return (
    <div className="hub-page wb-page">
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow light">Wood borer · Plywood · Handicraft</span>
          <h1>Wood borer treatment <span className="text-gradient">and wood chemicals</span></h1>
          <p lang="hi" className="wb-hi">लकड़ी के घुन (वुड बोरर) का इलाज और प्लाइवुड के लिए दवा</p>
          <p>Treatment for doors, frames, furniture and old havelis, and genuine wood treatment chemicals for plywood, veneer, furniture and handicraft units, with a dose calculator.</p>
          <div className="wb-hero-actions">
            <Link to="/book" className="btn btn-primary btn-lg">Book wood borer treatment</Link>
            <a href="#calculator" className="btn btn-ghost btn-lg"><Calculator size={18} /> Dose calculator</a>
          </div>
        </div>
      </section>

      <section className="section-sm">
        <div className="container wb-paths">
          <div className="wb-path">
            <HomeIcon size={22} />
            <h2>Homes, offices and havelis</h2>
            <p>Our technicians treat doors, frames, beams and furniture where they stand.</p>
            {WOOD_RATE && <p className="wb-price">₹{WOOD_RATE.min}–{WOOD_RATE.max} <small>{WOOD_RATE.unit} + GST</small></p>}
            <Link to="/book" className="btn btn-navy btn-sm">Book a visit <ArrowRight size={15} /></Link>
          </div>
          <div className="wb-path">
            <Factory size={22} />
            <h2>Plywood and veneer units</h2>
            <p>Chemicals for glue-line poisoning, veneer dipping and board treatment, in sealed packs with a GST invoice.</p>
            <a href={wa('Hello PestKill, I need wood treatment chemicals for my plywood/veneer unit. Monthly quantity: ')} target="_blank" rel="noopener noreferrer" className="btn btn-navy btn-sm"><MessageCircle size={15} /> Trade price on WhatsApp</a>
          </div>
          <div className="wb-path">
            <Hammer size={22} />
            <h2>Furniture and handicraft makers</h2>
            <p>Protect wooden furniture, frames and handicraft items before they leave your workshop, with dipping or brushing.</p>
            <Link to="/pco-account" className="btn btn-navy btn-sm">Open a buyer account <ArrowRight size={15} /></Link>
          </div>
        </div>
      </section>

      <section className="section-sm bg-surface">
        <div className="container wb-calc-wrap">
          <WoodCalculator />
          <div className="wb-side">
            <DeliveryCheck title="Delivery of chemicals to your PIN code" />
            <div className="wb-note">
              <strong>Signs of wood borer</strong>
              <ul>
                <li>Small round holes in the wood surface</li>
                <li>Fine powder, like flour, below furniture or frames</li>
                <li>Wood that crumbles when pressed</li>
              </ul>
              <Link to="/pests/termites" className="hs-link dark">Is it termites instead? <ArrowRight size={13} /></Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section-sm">
        <div className="container">
          <div className="section-head left">
            <span className="eyebrow">Products</span>
            <h2 className="section-title">Wood borer chemicals</h2>
            <p className="section-subtitle">Products whose makers list wood borers among their uses. Prices and packs as in the shop.</p>
          </div>
          <WoodProducts />
          <p className="wb-more"><Link to="/shop/pest/termite">All termite and wood chemicals <ArrowRight size={15} /></Link></p>
        </div>
      </section>

      <section className="section-sm bg-surface">
        <div className="container wb-faq">
          <h2>Questions, answered</h2>
          {WOOD_FAQS.map((f, i) => (
            <div key={f.q} className={`faq-row ${open === i ? 'open' : ''}`}>
              <button type="button" className="faq-q" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
                <span>{f.q}</span>{open === i ? <Minus size={18} /> : <Plus size={18} />}
              </button>
              <div className="faq-a"><p>{f.a}</p></div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default WoodBorer;
