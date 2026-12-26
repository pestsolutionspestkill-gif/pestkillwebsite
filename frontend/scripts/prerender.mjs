// Pre-renders every public page to static HTML after `vite build`.
//   dist/index.html            → home page (pre-rendered)
//   dist/<path>/index.html     → every other path in PRERENDER_PATHS
//   dist/_shell.html           → empty app shell for pages that are not pre-rendered
// The server (backend/src/seo.js) fills in the site address and serves these files.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { matchRoutes } from 'react-router-dom';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const ssrEntry = path.join(root, 'dist-ssr', 'entry-server.js');

const { render, seoFor, headTags, PRERENDER_PATHS } = await import(pathToFileURL(ssrEntry).href);

const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
if (!template.includes('<!--pk-head-->') || !template.includes('<div id="root"></div>')) {
  throw new Error('index.html is missing the <!--pk-head--> marker or the empty #root element.');
}

/* Each page loads its own code and CSS chunk. Put that CSS (and a preload of the code) in the page's
   <head>, so the pre-rendered HTML is styled from the first paint. Routes and page files are read
   from src/App.jsx, chunk names from Vite's manifest. */
const manifest = JSON.parse(fs.readFileSync(path.join(dist, '.vite', 'manifest.json'), 'utf8'));
const appSource = fs.readFileSync(path.join(root, 'src', 'App.jsx'), 'utf8');
const lazyFile = Object.fromEntries([...appSource.matchAll(/const (\w+) = lazy\(\(\) => import\('\.\/([^']+)'\)/g)].map((m) => [m[1], `src/${m[2]}.jsx`]));
const routes = [...appSource.matchAll(/<Route path="([^"]+)" element=\{<(\w+)/g)].map((m) => ({ path: m[1], file: lazyFile[m[2]] }));
const pageLinks = (route) => {
  const file = matchRoutes(routes, route)?.[0]?.route.file || (/^\/(privacy-policy|terms|shipping-delivery|replacement-policy|disclaimer)$/.test(route) ? lazyFile.Policy : null);
  if (!file || !manifest[file]) return '';
  const css = new Set();
  const js = new Set();
  const visit = (key) => {
    const c = manifest[key];
    if (!c || js.has(c.file) || c.isEntry) return;
    js.add(c.file);
    (c.imports || []).forEach(visit);
    (c.css || []).forEach((x) => css.add(x));
  };
  visit(file);
  return [...[...css].map((x) => `<link rel="stylesheet" crossorigin href="/${x}">`), ...[...js].map((x) => `<link rel="modulepreload" crossorigin href="/${x}">`)].join('\n    ');
};

const fill = (seo, body = '') => template
  .replace('</head>', `    ${pageLinks(seo.path)}\n  </head>`)
  .replace(/<title>[\s\S]*?<\/title>/, '')
  .replace('<!--pk-head-->', headTags(seo))
  .replace('<div id="root"></div>', `<div id="root">${body}</div>`);

// Empty shell: the server adds the right head for each request.
fs.writeFileSync(path.join(dist, '_shell.html'), template);

let ok = 0;
const failed = [];
for (const route of PRERENDER_PATHS) {
  const seo = seoFor(route);
  if (seo.status !== 200 || seo.noindex || seo.dynamic) continue;
  try {
    const body = await render(route);
    const file = route === '/' ? path.join(dist, 'index.html') : path.join(dist, route.slice(1), 'index.html');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, fill(seo, body));
    ok += 1;
  } catch (err) {
    failed.push(`${route}: ${err.message}`);
  }
}

// Paths list for the server (sitemap and "is this page pre-rendered?").
fs.writeFileSync(path.join(dist, 'prerendered.json'), JSON.stringify({ builtAt: new Date().toISOString(), paths: PRERENDER_PATHS, links: { product: pageLinks('/shop/x'), list: pageLinks('/shop/pest/x'), article: pageLinks('/blog/x'), articles: pageLinks('/blog/category/x') } }, null, 2));

console.log(`Pre-rendered ${ok} pages.`);
if (failed.length) {
  console.error(`Could not pre-render ${failed.length} page(s); they will load as a normal app page:\n  ${failed.join('\n  ')}`);
}
