// Blog library: parsing, listing and the public API, on sample articles in a temporary folder.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArticle, loadArticles, listArticles, articleBySlug, articleCategories, publishedArticleRefs, categoryIndex } from '../src/articles.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'pk-articles-'));
const filler = (n) => Array.from({ length: n }, (_, i) => `Sentence number ${i} about pests in Jaipur homes and offices.`).join(' ');

const article = ({ slug, title, category, lang = 'en', date, extra = '' }) => `---
slug: ${slug}
title: ${title}
description: ${title} explained for Jaipur homes and businesses.
excerpt: A short excerpt for ${title}.
category: ${category}
lang: ${lang}
keywords: ${slug.replace(/-/g, ' ')}, pest control jaipur
${date ? `date: ${date}\n` : ''}---
${filler(20)}

## Why it matters

${filler(10)} See the [full rate list](/pricing) or [book](/book). Unsafe [link](https://evil.example) and <script>alert(1)</script>.

- **Point one:** keep food covered
- Point two

> Tip: seal gaps under doors.

## FAQs

**Q: How long does it take?**
Usually a few hours, as the technician explains.

**Q: Is it safe for kids?**
Approved products are used as per label, with precautions.

> Closing tip after the last answer.

| Area | Price |
|---|---|
| Kitchen | Free check |

## Book PestKill

Call any time. ${extra}
`;

before(() => {
  fs.writeFileSync(path.join(DIR, 'termite-guide.md'), article({ slug: 'termite-guide', title: 'Termite Guide for Jaipur', category: 'Termite Control' }));
  fs.writeFileSync(path.join(DIR, 'cockroach-guide.md'), article({ slug: 'cockroach-guide', title: 'Cockroach Gel Guide', category: 'Cockroach Control', lang: 'hinglish' }));
  fs.writeFileSync(path.join(DIR, 'termite-cost.md'), article({ slug: 'termite-cost', title: 'Termite Cost in Jaipur', category: 'Termite Control' }));
  fs.writeFileSync(path.join(DIR, 'future-post.md'), article({ slug: 'future-post', title: 'Future Post', category: 'Guide', date: '2099-01-01' }));
  fs.writeFileSync(path.join(DIR, 'broken.md'), 'no front matter here');
  fs.writeFileSync(path.join(DIR, 'wrong-name.md'), article({ slug: 'other-slug', title: 'Wrong', category: 'Guide' }));
  loadArticles({ dir: DIR, reload: true });
});

test('parses front matter, FAQs, headings and word count', () => {
  const a = parseArticle(fs.readFileSync(path.join(DIR, 'termite-guide.md'), 'utf8'), 'termite-guide');
  assert.equal(a.title, 'Termite Guide for Jaipur');
  assert.equal(a.date, '2026-12-26');
  assert.equal(a.lang, 'en');
  assert.deepEqual(a.headings, ['Why it matters', 'FAQs', 'Book PestKill']);
  assert.equal(a.faqs.length, 2);
  assert.equal(a.faqs[0].q, 'How long does it take?');
  assert.equal(a.faqs[1].a, 'Approved products are used as per label, with precautions.');
  assert.ok(!a.body.includes('**Q:'), 'questions leave the body');
  assert.ok(a.body.includes('> Closing tip after the last answer.'), 'closing text stays in the body');
  assert.ok(a.words > 200);
  assert.ok(a.readMinutes >= 1);
  assert.throws(() => parseArticle('no front matter', 'x'), /front matter/);
  assert.throws(() => parseArticle(article({ slug: 'a', title: 'A', category: 'G', lang: 'fr' }), 'a'), /lang/);
});

test('skips broken files and files whose slug does not match the name', () => {
  const { all, skipped } = loadArticles({ dir: DIR });
  assert.equal(all.size, 4);
  assert.equal(skipped.length, 2);
});

test('lists published articles with filters and pages; future dates stay hidden', () => {
  const all = listArticles({});
  assert.equal(all.total, 3);
  assert.ok(!all.items.some((a) => a.slug === 'future-post'));
  assert.ok(!('body' in all.items[0]));
  assert.equal(listArticles({ category: 'Termite Control' }).total, 2);
  assert.equal(listArticles({ lang: 'hinglish' }).total, 1);
  assert.equal(listArticles({ q: 'cockroach gel' }).items[0].slug, 'cockroach-guide');
  const p2 = listArticles({ page: 2, pageSize: 2 });
  assert.equal(p2.items.length, 1);
  assert.equal(p2.pages, 2);
  assert.equal(listArticles({ pageSize: 1000 }).pageSize, 48);
  assert.equal(articleBySlug('future-post'), null);
  assert.equal(articleBySlug('nope'), null);
  const one = articleBySlug('termite-guide');
  assert.ok(one.body.includes('## FAQs'));
  assert.ok(one.related.some((r) => r.slug === 'termite-cost'), 'same category is related');
  assert.ok(!one.related.some((r) => r.slug === 'future-post'));
  assert.deepEqual(articleCategories().categories[0], { name: 'Termite Control', slug: 'termite-control', count: 2 });
  assert.equal(publishedArticleRefs().length, 3);
  assert.equal(categoryIndex('termite-control').total, 2);
  assert.equal(categoryIndex('nope'), null);
});

test('built-in blog slugs win over library files', () => {
  loadArticles({ dir: DIR, reload: true, exclude: ['termite-cost'] });
  assert.equal(articleBySlug('termite-cost'), null);
  loadArticles({ dir: DIR, reload: true });
});

/* ---------- Public API ---------- */
const PORT = 5900 + Math.floor(Math.random() * 90);
const B = `http://127.0.0.1:${PORT}`;
let server;
let log = '';

test('API: list, categories, one article and 404', async () => {
  server = spawn(process.execPath, ['src/server.js'], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT), PGLITE_DIR: 'memory://', DATABASE_URL: '', RENDER: '', SITE_URL: '', NODE_ENV: 'test', JWT_SECRET: 'x'.repeat(40),
      OWNER_NAME: '', OWNER_EMAIL: '', OWNER_PASSWORD: '', GMAIL_USER: '', GMAIL_APP_PASSWORD: '', ARTICLES_DIR: DIR, RATE_LIMITS: 'off' },
  });
  server.stdout.on('data', (d) => { log += d; });
  server.stderr.on('data', (d) => { log += d; });
  let up = false;
  for (let i = 0; i < 120 && !up; i += 1) {
    try { up = (await fetch(`${B}/api/health`)).ok; } catch { /* starting */ }
    if (!up) await new Promise((r) => setTimeout(r, 500));
  }
  assert.ok(up, `server did not start:\n${log}`);

  let r = await fetch(`${B}/api/articles?pageSize=2`);
  let j = await r.json();
  assert.equal(r.status, 200);
  assert.equal(j.total, 3);
  assert.equal(j.items.length, 2);
  r = await fetch(`${B}/api/articles/categories`);
  j = await r.json();
  assert.equal(j.total, 3);
  r = await fetch(`${B}/api/articles/cockroach-guide`);
  j = await r.json();
  assert.equal(j.lang, 'hinglish');
  assert.equal(j.faqs.length, 2);
  assert.equal((await fetch(`${B}/api/articles/future-post`)).status, 404);
  assert.equal((await fetch(`${B}/api/articles/..%2Fetc`)).status, 404);

  // With the built website present, the article page and the sitemap are served by the server.
  if (fs.existsSync(path.join(ROOT, '../frontend/dist/index.html'))) {
    r = await fetch(`${B}/sitemap.xml`);
    const xml = await r.text();
    assert.match(xml, /\/blog\/termite-guide<\/loc><lastmod>2026-12-26<\/lastmod>/);
    assert.doesNotMatch(xml, /future-post/);
    r = await fetch(`${B}/blog/termite-guide`);
    const html = await r.text();
    assert.equal(r.status, 200);
    assert.match(html, /<title>Termite Guide for Jaipur \| PestKill<\/title>/);
    assert.match(html, /"@type":"FAQPage"/);
    assert.match(html, /Why it matters/);
    assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
    assert.ok(!html.includes('href="https://evil.example"'));
    assert.match(html, /<td>Free check<\/td>/);
    r = await fetch(`${B}/blog/category/termite-control`);
    assert.equal(r.status, 200);
    const topic = await r.text();
    assert.match(topic, /href="\/blog\/termite-guide"/);
    assert.match(topic, /"@type":"CollectionPage"/);
    assert.match(xml, /\/blog\/category\/termite-control<\/loc>/);
    assert.equal((await fetch(`${B}/blog/category/nope`)).status, 404);
    r = await fetch(`${B}/blog/no-such-article`);
    assert.equal(r.status, 404);
    assert.match(await r.text(), /noindex/);
  }
});

after(() => { server?.kill(); fs.rmSync(DIR, { recursive: true, force: true }); });

test('every article in the library is usable, with its own title and description', () => {
  const { all, skipped } = loadArticles({ dir: path.join(ROOT, 'content/articles'), reload: true });
  assert.deepEqual(skipped, []);
  assert.ok(all.size >= 900, `${all.size} articles`);
  const list = [...all.values()];
  for (const k of ['title', 'description', 'excerpt']) assert.equal(new Set(list.map((a) => a[k].toLowerCase())).size, list.length, `duplicate ${k}`);
  for (const a of list) {
    assert.ok(!/₹\s?8,500/.test(a.body), `${a.slug}: old AMC price`);
    for (const m of a.body.matchAll(/\]\(\/blog\/([a-z0-9-]+)\)/g)) assert.ok(all.has(m[1]) || !m[1].endsWith('-'), `${a.slug} links to ${m[1]}`);
  }
  loadArticles({ dir: DIR, reload: true });
});
