// A blog library article (backend/content/articles), loaded from /api/articles/:slug. The server
// renders it with the same data (preload), so search engines and first visits get the full page.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Phone, MessageCircle, CalendarCheck, Clock, ListOrdered, User, ArrowRight, Languages, ShieldCheck } from 'lucide-react';
import { api, waLink } from '../lib/api';
import { usePreloaded } from '../lib/preload';
import { articlePhoto } from '../data/media';
import { refineHead } from '../seo/RouteSeo';
import ArticleBody, { headingId } from '../components/ArticleBody';
import businessConfig from '../data/businessConfig';
import './Blog.css';

const fmtDay = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export const categorySlug = (name) => String(name).toLowerCase().replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const ArticleCta = ({ compact = false }) => {
  const phone = businessConfig.phoneNumber;
  return (
    <aside className={`art-cta${compact ? ' compact' : ''}`} aria-label="Book PestKill">
      <div className="art-cta-text">
        <span className="art-cta-badge"><Clock size={14} /> Open 24/7</span>
        <strong>Pest problem right now? Talk to a PestKill expert.</strong>
        <span>Licensed team, 12+ years in the industry, written warranty. Call or WhatsApp any time.</span>
      </div>
      <div className="art-cta-actions">
        <a href={`tel:${phone.replace(/[^0-9+]/g, '')}`} className="btn btn-primary"><Phone size={16} /> Call {phone}</a>
        <a href={waLink(phone, 'Hi PestKill, I read your blog and need pest control.')} target="_blank" rel="noopener noreferrer" className="btn btn-outline"><MessageCircle size={16} /> WhatsApp</a>
        <Link to="/book" className="btn btn-ghost"><CalendarCheck size={16} /> Book online</Link>
      </div>
    </aside>
  );
};

const LibraryArticle = ({ slug }) => {
  const path = `/articles/${slug}`;
  const preloaded = usePreloaded(path);
  const [a, setA] = useState(preloaded?.slug === slug ? preloaded : null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let live = true;
    setMissing(false);
    setA((cur) => (cur?.slug === slug ? cur : null));
    api(path).then((d) => live && setA(d)).catch((e) => { if (live && e.status === 404) setMissing(true); });
    return () => { live = false; };
  }, [path, slug]);

  useEffect(() => {
    if (!a) return;
    const full = `${a.title} | PestKill`;
    refineHead({ title: full.length <= 65 ? full : a.title, description: a.description });
  }, [a]);

  if (missing) {
    return (
      <div className="container art-state">
        <h1>Article not found</h1>
        <p>This article may have moved. Browse all our pest control guides instead.</p>
        <Link to="/blog" className="btn btn-primary">Go to the blog</Link>
      </div>
    );
  }
  if (!a) return <div className="container art-state"><span className="spinner" /></div>;

  const photo = articlePhoto(a.photo);
  const toc = (a.headings || []).filter((h) => !/^faqs?\b|frequently asked/i.test(h));
  // Headings that carry their own number ("1. ...") are listed without a second one.
  const numbered = toc.some((h) => /^\d+[.)]\s/.test(h));

  return (
    <div className="blog-detail-page art-page">
      <section className="blog-detail-hero">
        <div className="container">
          <nav className="art-crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link> / <Link to="/blog">Blog</Link> / <Link to={`/blog/category/${categorySlug(a.category)}`}>{a.category}</Link></nav>
          <h1>{a.title}</h1>
          <p className="art-lead">{a.excerpt}</p>
          <div className="blog-detail-meta art-meta">
            <span>{fmtDay(a.date)}</span>
            <span><Clock size={14} /> {a.readMinutes} min read</span>
            <span><Languages size={14} /> {a.lang === 'hinglish' ? 'Hinglish' : 'English'}</span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container art-layout">
          <article className="art-main">
            {photo && <img className="blog-featured-photo" src={photo.src} width={photo.width} height={photo.height} alt={photo.alt} />}
            {toc.length > 2 && (
              <nav className="art-toc" aria-label="In this article">
                <strong><ListOrdered size={16} /> In this article</strong>
                <ol className={numbered ? 'own-numbers' : undefined}>
                  {toc.map((h) => <li key={h}><a href={`#${headingId(h)}`}>{h}</a></li>)}
                  {a.faqs?.length > 0 && <li><a href="#faqs">Frequently asked questions</a></li>}
                </ol>
              </nav>
            )}
            <ArticleBody body={a.body} faqs={a.faqs || []} insert={<ArticleCta compact />} insertAfterSection={2} />

            <div className="art-warranty">
              <ShieldCheck size={20} aria-hidden="true" />
              <p><strong>PestKill warranty:</strong> 3-year warranty on termite treatment, free re-visits for up to 3 months on other single treatments, and free visits for any complaint during an AMC year. Terms apply, written on your invoice.</p>
            </div>

            <div className="author-credit">
              <span className="author-icon"><User size={22} /></span>
              <div className="author-info">
                <span className="author-label">Published by</span>
                <span className="author-name">PestKill Pest Solutions, Jaipur</span>
                <span className="author-title">Pest Control Licence {businessConfig.licenceNumber}</span>
              </div>
            </div>
          </article>

          <aside className="art-side">
            <ArticleCta />
          </aside>
        </div>

        {a.related?.length > 0 && (
          <div className="container art-related">
            <h2>Read next</h2>
            <div className="art-related-grid">
              {a.related.map((r) => (
                <Link key={r.slug} to={`/blog/${r.slug}`} className="art-related-card">
                  <span className="blog-category">{r.category}</span>
                  <strong>{r.title}</strong>
                  <span className="art-related-more">{r.readMinutes} min read <ArrowRight size={14} /></span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

export default LibraryArticle;
