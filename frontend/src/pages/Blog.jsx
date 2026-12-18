import { Link } from 'react-router-dom';
import { useState } from 'react';
import { Bug, Zap, Shield, BedDouble, CloudRain, Leaf, HelpCircle, Building2, Sparkles } from 'lucide-react';
import './Blog.css';

const categoryColors = {
  'Termite Control': '#1a7a4a',
  'Cockroach Control': '#7a1a1a',
  'Rodent Control': '#4a3a1a',
  'Bed Bugs': '#1a3a7a',
  'Seasonal': '#2a5a7a',
  'Prevention': '#3a6a2a',
  'Commercial': '#4a3a6a',
  'FAQ': '#6a4a2a',
  'Guide': '#1a4a6a',
};

const categoryIcons = {
  'Termite Control': <Bug size={32} />,
  'Cockroach Control': <Zap size={32} />,
  'Rodent Control': <Shield size={32} />,
  'Bed Bugs': <BedDouble size={32} />,
  'Seasonal': <CloudRain size={32} />,
  'Prevention': <Leaf size={32} />,
  'Commercial': <Building2 size={32} />,
  'FAQ': <HelpCircle size={32} />,
  'Guide': <Sparkles size={32} />,
};

const blogPosts = [
  { 
    _id: '0', 
    slug: 'anti-termite-piping-treatment', 
    title: 'Anti-Termite Piping Treatment using Porous Pipes (Pre-Construction)', 
    excerpt: 'Learn about the most effective pre-construction termite treatment method, designed to protect for 10–15 years with periodic refills.',
    image: '🔧', 
    category: 'Termite Control', 
    date: '2026-04-20', 
    readTime: '8 min read',
    author: 'PestKill Expert Team'
  },
  { 
    _id: '1', 
    slug: 'termite-prevention-tips', 
    title: '10 Effective Termite Prevention Tips for Your Home', 
    excerpt: 'Learn how to protect your home from termite infestations with these proven prevention methods.',
    image: '🐛', 
    category: 'Termite Control', 
    date: '2026-01-15', 
    readTime: '5 min read',
    author: 'PestKill Expert Team'
  },
  { 
    _id: '2', 
    slug: 'why-cockroaches-in-home', 
    title: 'Why Do Cockroaches Invade Your Home?', 
    excerpt: 'Understanding the causes of cockroach infestations and how to prevent them.',
    image: '🐜', 
    category: 'Cockroach Control', 
    date: '2026-01-12', 
    readTime: '4 min read',
    author: 'PestKill Expert Team'
  },
  { 
    _id: '3', 
    slug: 'rodent-dangers-health', 
    title: 'Health Dangers of Rodent Infestations', 
    excerpt: 'Rats and mice can spread serious diseases. Learn about the health risks.',
    image: '🐀', 
    category: 'Rodent Control', 
    date: '2026-01-10', 
    readTime: '6 min read',
    author: 'PestKill Expert Team'
  },
  { 
    _id: '4', 
    slug: 'bed-bugs-signs', 
    title: 'How to Identify Bed Bug Infestations Early', 
    excerpt: 'Spot the warning signs of bed bugs before they spread.',
    image: '🛏️', 
    category: 'Bed Bugs', 
    date: '2026-01-08', 
    readTime: '4 min read',
    author: 'PestKill Expert Team'
  },
  { 
    _id: '5', 
    slug: 'monsoon-pest-control', 
    title: 'Monsoon Pest Control: Essential Guide', 
    excerpt: 'Rainy season brings increased pest activity. Protect your home now.',
    image: '🌧️', 
    category: 'Seasonal', 
    date: '2026-01-05', 
    readTime: '5 min read',
    author: 'PestKill Expert Team'
  },
  { 
    _id: '6', 
    slug: 'kitchen-pest-prevention', 
    title: 'Kitchen Pest Prevention Guide', 
    excerpt: 'Keep your kitchen pest-free with these simple tips.',
    image: '🍳', 
    category: 'Prevention', 
    date: '2026-01-03', 
    readTime: '4 min read',
    author: 'PestKill Expert Team'
  },
  { 
    _id: '7', 
    slug: 'office-pest-control', 
    title: 'Office Pest Control: A Complete Guide', 
    excerpt: 'Maintain a pest-free workplace with these professional tips.',
    image: '🏢', 
    category: 'Commercial', 
    date: '2025-12-28', 
    readTime: '5 min read',
    author: 'PestKill Expert Team'
  },
  { 
    _id: '8', 
    slug: 'pest-control-warehouse', 
    title: 'Warehouse Pest Management Guide', 
    excerpt: 'Industrial pest control solutions for warehouses and factories.',
    image: '🏭', 
    category: 'Commercial', 
    date: '2025-12-25', 
    readTime: '6 min read',
    author: 'PestKill Expert Team'
  },
  { 
    _id: '9', 
    slug: 'home-hygiene-tips', 
    title: 'Home Hygiene Tips to Prevent Pests', 
    excerpt: 'Essential cleaning habits that keep pests away.',
    image: '🧹', 
    category: 'Prevention', 
    date: '2025-12-22', 
    readTime: '4 min read',
    author: 'PestKill Expert Team'
  },
  { 
    _id: '10', 
    slug: 'natural-pest-control', 
    title: 'Natural vs Chemical Pest Control', 
    excerpt: 'Compare organic and chemical pest control methods for your home.',
    image: '🌿', 
    category: 'Prevention', 
    date: '2025-12-20', 
    readTime: '5 min read',
    author: 'PestKill Expert Team'
  },
  { 
    _id: '11', 
    slug: 'pest-control-questions', 
    title: '15 Questions About Pest Control - Answered', 
    excerpt: 'Expert answers to the most commonly asked pest control questions.',
    image: '❓', 
    category: 'FAQ', 
    date: '2025-12-18', 
    readTime: '7 min read',
    author: 'PestKill Expert Team'
  },
  { 
    _id: '12', 
    slug: 'restaurant-pest-control', 
    title: 'Restaurant Pest Control: Complete Guide', 
    excerpt: 'Food safety and pest management for restaurants.',
    image: '🍽️', 
    category: 'Commercial', 
    date: '2025-12-15', 
    readTime: '6 min read',
    author: 'PestKill Expert Team'
  },
  { 
    _id: '13', 
    slug: 'pest-control-warranty', 
    title: 'Understanding Pest Control Warranty Options', 
    excerpt: 'What warranty means and why it matters for your protection.',
    image: '🛡️', 
    category: 'Guide', 
    date: '2025-12-12', 
    readTime: '4 min read',
    author: 'PestKill Expert Team'
  },
  { 
    _id: '14', 
    slug: 'seasonal-pest-calendar', 
    title: 'Seasonal Pest Calendar: Year-Round Protection', 
    excerpt: 'Know when each pest type is most active throughout the year.',
    image: '📅', 
    category: 'Seasonal', 
    date: '2025-12-10', 
    readTime: '5 min read',
    author: 'PestKill Expert Team'
  },
  { 
    _id: '15', 
    slug: 'pest-control-costs', 
    title: 'Pest Control Services: What to Expect to Pay', 
    excerpt: 'Transparent pricing guide for pest control services.',
    image: '💰', 
    category: 'Guide', 
    date: '2025-12-08', 
    readTime: '4 min read',
    author: 'PestKill Expert Team'
  },
];

const Blog = () => {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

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
          <h1>Pest Control <span className="text-gradient">Blog</span></h1>
          <p>Expert tips, guides, and information for a pest-free home</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="blog-filters">
            <input type="text" placeholder="Search blogs..." className="search-input" value={search} onChange={(e) => setSearch(e.target.value)} />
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
              <Link key={post._id} to={`/blog/${post.slug}`} className="blog-card">
                <div className="blog-image" style={{background: categoryColors[post.category] || '#0B1F3A', display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', minHeight:'120px'}}>
                  {categoryIcons[post.category] || <Sparkles size={32} />}
                </div>
                <div className="blog-content">
                  <span className="blog-category">{post.category}</span>
                  <h3>{post.title}</h3>
                  <p>{post.excerpt}</p>
                  <div className="blog-meta">
                    <span>{post.date}</span> · <span>{post.readTime}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Blog;