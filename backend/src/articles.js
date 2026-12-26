// Blog article library: Markdown files in backend/content/articles/<slug>.md, loaded once and kept in
// memory. Each file has a front-matter block (slug, title, description, excerpt, category, lang,
// keywords, optional date) and a body with ## headings, lists, **bold**, [text](/path) links, "> " tips
// and a "## FAQs" section of "**Q: …?**" lines, each followed by its answer.
// An article is live once its date (Indian calendar) has arrived, so future-dated files publish
// themselves on that day without a new deploy.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../content/articles');
export const DEFAULT_DATE = '2026-12-26';
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const LANGS = ['en', 'hinglish'];
const REQUIRED = ['slug', 'title', 'description', 'excerpt', 'category', 'lang'];

const istToday = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
// Control characters (other than tab and new lines) are dropped.
const clean = (s) => [...String(s ?? '')].filter((c) => { const n = c.charCodeAt(0); return n >= 32 || n === 9 || n === 10 || n === 13; }).join('').trim();

/** Parses one article file. Throws with a reason when it is not usable. */
export const parseArticle = (text, fileSlug) => {
  const m = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(text);
  if (!m) throw new Error('no front matter');
  const fm = {};
  for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i > 0) fm[line.slice(0, i).trim().toLowerCase()] = clean(line.slice(i + 1)).replace(/^(["'])(.*)\1$/, '$2');
  }
  for (const k of REQUIRED) if (!fm[k]) throw new Error(`missing ${k}`);
  if (!SLUG.test(fm.slug)) throw new Error('bad slug');
  if (fileSlug && fm.slug !== fileSlug) throw new Error('slug does not match the file name');
  if (!LANGS.includes(fm.lang)) throw new Error('lang must be en or hinglish');
  const date = fm.date || DEFAULT_DATE;
  if (!DAY.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) throw new Error('bad date');
  const body = m[2].replace(/\r\n/g, '\n').trim();
  if (body.length < 200) throw new Error('body too short');

  // FAQs: the "## FAQs" section, "**Q: …**" lines followed by the answer. The questions leave the body
  // (the page shows them as an accordion); closing text after the last answer stays in it.
  const faqs = [];
  const faqMatch = /^## FAQs?\s*$([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(body);
  let shown = body;
  if (faqMatch) {
    const parts = faqMatch[1].trim().split(/^\*\*Q:\s*/m);
    let tail = '';
    parts.slice(1).forEach((p, n) => {
      const m2 = /^([\s\S]+?)\*\*\s*\n+([\s\S]*)$/.exec(p.trim());
      if (!m2) return;
      let answer = m2[2].trim();
      if (n === parts.length - 2) {
        const [first, ...rest] = answer.split(/\n\s*\n/);
        answer = first;
        tail = rest.join('\n\n').trim();
      }
      const question = clean(m2[1]);
      answer = clean(answer.replace(/^A:\s*/, '').replace(/\s*\n+\s*/g, ' '));
      if (question && answer) faqs.push({ q: question, a: answer });
    });
    if (faqs.length) shown = `${body.slice(0, faqMatch.index)}## FAQs\n\n${tail ? `${tail}\n\n` : ''}${body.slice(faqMatch.index + faqMatch[0].length)}`.trim();
  }
  const words = (body.match(/[\p{L}\p{N}]+/gu) || []).length;
  const headings = [...body.matchAll(/^## (.+)$/gm)].map((h) => clean(h[1].replace(/\*\*/g, '')));
  return {
    slug: fm.slug,
    title: fm.title.slice(0, 160),
    description: fm.description.slice(0, 200),
    excerpt: fm.excerpt.slice(0, 300),
    category: fm.category.slice(0, 60),
    lang: fm.lang,
    photo: /^[A-Za-z-]{2,30}$/.test(fm.photo || '') && fm.photo !== 'none' ? fm.photo : null,
    keywords: (fm.keywords || '').split(',').map((k) => clean(k)).filter(Boolean).slice(0, 12),
    date,
    words,
    readMinutes: Math.max(1, Math.round(words / 200)),
    headings,
    faqs,
    body: shown,
  };
};

const summary = (a) => ({
  slug: a.slug, title: a.title, excerpt: a.excerpt, description: a.description, category: a.category,
  lang: a.lang, date: a.date, readMinutes: a.readMinutes, words: a.words,
});

let store = null;

/** Loads every article from the folder (ARTICLES_DIR or backend/content/articles). Reloads when called again with reload. */
export const loadArticles = ({ dir = process.env.ARTICLES_DIR || DEFAULT_DIR, reload = false, exclude = [] } = {}) => {
  if (store && !reload) return store;
  const all = new Map();
  const skipped = [];
  const excluded = new Set(exclude);
  let files = [];
  try { files = fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort(); } catch { /* no folder yet */ }
  for (const f of files) {
    const fileSlug = f.slice(0, -3);
    try {
      if (excluded.has(fileSlug)) throw new Error('slug is used by a built-in blog post');
      const a = parseArticle(fs.readFileSync(path.join(dir, f), 'utf8'), fileSlug);
      all.set(a.slug, a);
    } catch (err) {
      skipped.push(`${f}: ${err.message}`);
    }
  }
  if (skipped.length) console.warn(`Articles skipped (${skipped.length}):\n  ${skipped.slice(0, 50).join('\n  ')}`);

  store = { all, skipped, dir };
  return store;
};

// Related articles: shared topic words (title and keywords), then the same category. Worked out the
// first time an article is opened, so a large library does not slow the server's start.
const COMMON = new Set(['with', 'from', 'your', 'home', 'jaipur', 'pest', 'control', 'what', 'when', 'which', 'before', 'after', 'kaise', 'karein', 'liye', 'treatment']);
const topicWords = (a) => {
  a.topic ??= new Set(`${a.keywords.join(' ')} ${a.title}`.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !COMMON.has(w)));
  return a.topic;
};
const relatedTo = (a) => {
  a.related ??= [...loadArticles().all.values()].filter((b) => b.slug !== a.slug)
    .map((b) => {
      let score = b.category === a.category ? 1 : 0;
      for (const w of topicWords(b)) if (topicWords(a).has(w)) score += 1;
      return [score + (b.lang === a.lang ? 0.5 : 0), b.slug];
    })
    .filter(([s]) => s > 1)
    .sort((x, y) => y[0] - x[0] || x[1].localeCompare(y[1]))
    .slice(0, 12)
    .map(([, slug]) => slug);
  return a.related;
};

export const categorySlug = (name) => String(name).toLowerCase().replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** Every published article of one category (titles only), for the topic pages. null = no such topic. */
export const categoryIndex = (slug) => {
  const items = published().filter((a) => categorySlug(a.category) === slug);
  if (!items.length) return null;
  return { slug, name: items[0].category, total: items.length,
    items: items.map((a) => ({ slug: a.slug, title: a.title, excerpt: a.excerpt, lang: a.lang })).sort((x, y) => x.title.localeCompare(y.title)) };
};

/** Built-in (bundled) blog slugs win over library files with the same name. */
export const setExcludedSlugs = (slugs) => { loadArticles({ reload: true, exclude: slugs }); };

const published = () => {
  const today = istToday();
  return [...loadArticles().all.values()].filter((a) => a.date <= today);
};

/** One published article with its body, FAQs and up to 6 published related articles, or null. */
export const articleBySlug = (slug) => {
  const a = loadArticles().all.get(String(slug || ''));
  if (!a || a.date > istToday()) return null;
  const live = new Set(published().map((x) => x.slug));
  const related = relatedTo(a).filter((s) => live.has(s)).slice(0, 6).map((s) => summary(loadArticles().all.get(s)));
  const { related: _r, topic: _t, ...rest } = a;
  return { ...rest, related };
};

/** Paginated list of published articles (newest first, then title; a search ranks by how well it fits). */
export const listArticles = ({ category, q, lang, page = 1, pageSize = 24 } = {}) => {
  const size = Math.min(48, Math.max(1, Number.parseInt(pageSize, 10) || 24));
  const want = Math.max(1, Number.parseInt(page, 10) || 1);
  const needle = String(q || '').toLowerCase().trim().slice(0, 80);
  let rows = published();
  if (category) rows = rows.filter((a) => a.category === String(category));
  if (lang && LANGS.includes(lang)) rows = rows.filter((a) => a.lang === lang);
  const terms = needle.split(/\s+/).filter(Boolean);
  if (terms.length) {
    rows = rows.filter((a) => {
      const hay = `${a.title} ${a.excerpt} ${a.keywords.join(' ')} ${a.category}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
  }
  // A search puts guides with the words in their title first, then in their keywords.
  const rank = new Map(rows.map((a) => {
    const title = a.title.toLowerCase();
    const keys = a.keywords.join(' ').toLowerCase();
    return [a, terms.reduce((n, t) => n + (title.includes(t) ? 2 : 0) + (title.startsWith(t) ? 1 : 0) + (keys.includes(t) ? 1 : 0), 0)];
  }));
  rows.sort((x, y) => rank.get(y) - rank.get(x) || y.date.localeCompare(x.date) || x.title.localeCompare(y.title));
  const total = rows.length;
  const pages = Math.max(1, Math.ceil(total / size));
  return { total, page: want, pages, pageSize: size, items: rows.slice((want - 1) * size, want * size).map(summary) };
};

/** Categories of published articles with counts, largest first. */
export const articleCategories = () => {
  const counts = new Map();
  for (const a of published()) counts.set(a.category, (counts.get(a.category) || 0) + 1);
  return { total: [...counts.values()].reduce((s, n) => s + n, 0), categories: [...counts].map(([name, count]) => ({ name, slug: categorySlug(name), count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)) };
};

/** Slug and date of every published article (sitemap). */
export const publishedArticleRefs = () => published().map((a) => ({ slug: a.slug, date: a.date }));
