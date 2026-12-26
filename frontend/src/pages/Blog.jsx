import { Link } from 'react-router-dom';
import { useState } from 'react';
import { photoFor } from '../data/media';
import './Blog.css';
import { BLOG_INDEX } from '../data/blogIndex';
import BlogLibrary, { useLibraryTotal } from '../components/BlogLibrary';

import { categorySlug } from './LibraryArticle';

const BLOG_TOPICS = ['Termite Control', 'Cockroach Control', 'Bed Bugs', 'Rodent Control', 'Mosquito Control', 'General Pest Control', 'Commercial', 'Jaipur & Rajasthan', 'Guide', 'PCO Guide', 'Specialised', 'Stored Product Pests', 'Garden Pests', 'Bird Control', 'Wood Borer', 'Wildlife'];
const blogPosts = [...BLOG_INDEX].sort((a, b) => b.date.localeCompare(a.date));
const dateLabel = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

const Blog = () => {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const library = useLibraryTotal();
  const total = blogPosts.length + (library?.total || 0);

  const categories = ['all', 'Termite Control', 'Cockroach Control', 'Rodent Control', 'Bed Bugs', 'Seasonal', 'Prevention', 'Commercial', 'FAQ', 'Guide'];

  const filteredPosts = blogPosts.filter(post => {
    if (filter !== 'all' && post.category !== filter) return false;
    if (search && !post.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="blog-page">
      <section className="blog-hero">
        <div className="container">
          <h1>Pest control guides</h1>
          <p>Medicines, methods, prices and checklists, in English, Hindi and Hinglish</p>
          {library?.total > 0 && (
            <p className="blog-hero-count"><strong>{total.toLocaleString('en-IN')}</strong> guides on pests, homes and businesses · <a href="#library">Browse the library</a></p>
          )}
        </div>
      </section>

      <BlogLibrary cats={library} />
      <section className="section">
        <div className="container">
          <h2 className="section-title">Popular guides</h2>
          <div className="blog-filters">
            <input type="text" placeholder="Search" aria-label="Search the blog" className="search-input" value={search} onChange={(e) => setSearch(e.target.value)} />
            <div className="category-filters">
              {categories.map(cat => (
                <button key={cat} className={`category-btn ${filter === cat ? 'active' : ''}`} onClick={() => setFilter(cat)}>
                  {cat === 'all' ? 'All' : cat}
                </button>
              ))}
            </div>
          </div>

          <div className="blog-grid">
            {filteredPosts.map(post => (
              <Link key={post.slug} to={`/blog/${post.slug}`} className="blog-card">
                <img className="blog-photo" src={photoFor(post.category).src} width={photoFor(post.category).width} height={photoFor(post.category).height} alt="" loading="lazy" />
                <div className="blog-content">
                  <span className="blog-category">{post.category}</span>
                  <h2>{post.title}</h2>
                  <p>{post.excerpt}</p>
                  <div className="blog-meta">
                    <span>{dateLabel(post.date)}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container blog-topics">
          <h2>Browse by topic</h2>
          <ul>{BLOG_TOPICS.map((t) => <li key={t}><Link to={`/blog/category/${categorySlug(t)}`}>{t}</Link></li>)}</ul>
        </div>
      </section>
    </div>
  );
};

export default Blog;