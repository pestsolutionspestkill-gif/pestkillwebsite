// Public blog library API: list (no bodies), categories and one article with its FAQs and related posts.
import express from 'express';
import { listArticles, articleCategories, articleBySlug, categoryIndex } from '../articles.js';

const router = express.Router();
const cache = (res) => res.set('Cache-Control', 'public, max-age=300');

router.get('/', (req, res) => {
  const { category, q, lang, page, pageSize } = req.query;
  cache(res).json(listArticles({
    category: typeof category === 'string' ? category.slice(0, 60) : undefined,
    q: typeof q === 'string' ? q : undefined,
    lang: typeof lang === 'string' ? lang : undefined,
    page, pageSize,
  }));
});

router.get('/categories', (_req, res) => { cache(res).json(articleCategories()); });

// All articles of one topic (titles and excerpts), e.g. /api/articles/category/bed-bugs
router.get('/category/:slug', (req, res) => {
  const c = /^[a-z0-9-]{1,60}$/.test(req.params.slug) ? categoryIndex(req.params.slug) : null;
  if (!c) return res.status(404).json({ error: 'Topic not found.' });
  cache(res).json(c);
});

router.get('/:slug', (req, res) => {
  const a = /^[a-z0-9-]{1,120}$/.test(req.params.slug) ? articleBySlug(req.params.slug) : null;
  if (!a) return res.status(404).json({ error: 'Article not found.' });
  cache(res).json(a);
});

export default router;
