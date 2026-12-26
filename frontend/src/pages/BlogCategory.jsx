// All guides of one topic (/blog/category/:slug), as plain links so readers and search engines reach every article.
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { api } from '../lib/api';
import { usePreloaded } from '../lib/preload';
import './Blog.css';

const BlogCategory = () => {
  const { category } = useParams();
  const path = `/articles/category/${category}`;
  const preloaded = usePreloaded(path);
  const [data, setData] = useState(preloaded?.slug === category ? preloaded : null);
  const [missing, setMissing] = useState(false);
  const [q, setQ] = useState('');
  useEffect(() => {
    let live = true;
    setMissing(false);
    setData((cur) => (cur?.slug === category ? cur : null));
    api(path).then((d) => live && setData(d)).catch((e) => { if (live && e.status === 404) setMissing(true); });
    return () => { live = false; };
  }, [path, category]);
  const items = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return (data?.items || []).filter((a) => words.every((w) => `${a.title} ${a.excerpt}`.toLowerCase().includes(w)));
  }, [data, q]);

  if (missing) return <div className="container art-state"><h1>Topic not found</h1><Link to="/blog" className="btn btn-primary">Go to the blog</Link></div>;
  if (!data) return <div className="container art-state"><span className="spinner" /></div>;
  const groups = [['en', 'In English'], ['hinglish', 'In Hinglish']].map(([l, label]) => [label, items.filter((a) => a.lang === l)]).filter(([, g]) => g.length);
  return (
    <div className="blog-page blog-topic">
      <section className="blog-hero">
        <div className="container">
          <nav className="art-crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link> / <Link to="/blog">Blog</Link> / <span>{data.name}</span></nav>
          <h1>{data.name}</h1>
          <p>{data.total} guides, each on one question.</p>
        </div>
      </section>
      <section className="section">
        <div className="container">
          <label className="bl-search"><Search size={17} aria-hidden="true" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search in ${data.name}`} aria-label={`Search in ${data.name}`} /></label>
          {groups.length === 0 && <p className="bl-empty">No guide matches. Try another word.</p>}
          {groups.map(([label, list]) => (
            <div key={label} className="topic-group">
              <h2>{label}</h2>
              <ul>{list.map((a) => <li key={a.slug}><Link to={`/blog/${a.slug}`}><strong>{a.title}</strong><span>{a.excerpt}</span></Link></li>)}</ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default BlogCategory;
