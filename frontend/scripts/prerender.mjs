// Pre-renders every public page to static HTML after `vite build`.
//   dist/index.html            → home page (pre-rendered)
//   dist/<path>/index.html     → every other path in PRERENDER_PATHS
//   dist/_shell.html           → empty app shell for pages that are not pre-rendered
// The server (backend/src/seo.js) fills in the site address and serves these files.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const ssrEntry = path.join(root, 'dist-ssr', 'entry-server.js');

const { render, seoFor, headTags, PRERENDER_PATHS } = await import(pathToFileURL(ssrEntry).href);

const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
if (!template.includes('<!--pk-head-->') || !template.includes('<div id="root"></div>')) {
  throw new Error('index.html is missing the <!--pk-head--> marker or the empty #root element.');
}

/* ---------- Each page's own CSS and code ----------
   Pages load on demand (React.lazy), and their stylesheet used to arrive only with their code, so a
   pre-rendered page first showed unstyled and then jumped (layout shift). The page's stylesheet and a
   preload of its code are now written into its HTML. PAGE_MODULES maps paths to page modules, in the
   same way as the routes in src/App.jsx; the checks below stop the build if the two drift apart. */
const PAGE_MODULES = [
  ['^/$', null], // home page: part of the main bundle
  ['^/pricing$', 'src/pages/Pricing.jsx'],
  ['^/services$', 'src/pages/Services.jsx'],
  ['^/services/anti-termite-piping$', 'src/pages/AntiTermitePiping.jsx'],
  ['^/services/[^/]+$', 'src/pages/ServiceDetail.jsx'],
  ['^/book$', 'src/pages/BookOnline.jsx'],
  ['^/pests$', 'src/pages/PestLibrary.jsx'],
  ['^/pests/[^/]+$', 'src/pages/PestDetail.jsx'],
  ['^/knowledge(/[^/]+)?$', 'src/pages/Knowledge.jsx'],
  ['^/technical-standards$', 'src/pages/TechnicalStandards.jsx'],
  ['^/(privacy-policy|terms|shipping-delivery|replacement-policy|disclaimer)$', 'src/pages/Policy.jsx'],
  ['^/business$', 'src/pages/Business.jsx'],
  ['^/business/[^/]+$', 'src/pages/SectorPage.jsx'],
  ['^/integrated-pest-management$', 'src/pages/IPM.jsx'],
  ['^/locations$', 'src/pages/Locations.jsx'],
  ['^/careers$', 'src/pages/Careers.jsx'],
  ['^/about$', 'src/pages/About.jsx'],
  ['^/contact$', 'src/pages/Contact.jsx'],
  ['^/blog$', 'src/pages/Blog.jsx'],
  ['^/blog/[^/]+$', 'src/pages/BlogDetail.jsx'],
  ['^/termite-control$', 'src/pages/TermiteControl.jsx'],
  ['^/cockroach-control$', 'src/pages/CockroachControl.jsx'],
  ['^/bed-bug-treatment$', 'src/pages/BedBugTreatment.jsx'],
  ['^/rodent-control$', 'src/pages/RodentControl.jsx'],
  ['^/pest-control/[^/]+$', 'src/pages/CityPage.jsx'],
  ['^/shop$', 'src/pages/Shop.jsx'],
  ['^/shop/(pest|brand)/[^/]+$', 'src/pages/ShopLanding.jsx'],
  ['^/shop/dose-calculator$', 'src/pages/DosageCalculator.jsx'],
  ['^/shop/library$', 'src/pages/ShopTools.jsx'],
  ['^/shop/[^/]+$', 'src/pages/ProductDetail.jsx'],
  ['^/pco-account$', 'src/pages/PcoAccount.jsx'],
  ['^/pest-identifier$', 'src/pages/PestIdentifier.jsx'],
  ['^/track$', 'src/pages/Track.jsx'],
  ['^/verify(/[^/]+)?$', 'src/pages/Verify.jsx'],
];
// Pages that are never pre-rendered (accounts, staff console, cart, print): no mapping needed.
const NOT_PRERENDERED = ['src/pages/Dashboard.jsx', 'src/pages/Admin.jsx', 'src/pages/Login.jsx', 'src/pages/Register.jsx',
  'src/pages/ForgotPassword.jsx', 'src/pages/Cart.jsx', 'src/pages/print/PrintDocs.jsx'];

const manifest = JSON.parse(fs.readFileSync(path.join(dist, '.vite', 'manifest.json'), 'utf8'));
const closure = (key, seen = new Set()) => {
  if (seen.has(key) || !manifest[key]) return seen;
  seen.add(key);
  for (const i of manifest[key].imports || []) closure(i, seen);
  return seen;
};
const mainKeys = closure('index.html');
const mainFiles = new Set([...mainKeys].flatMap((k) => [manifest[k].file, ...(manifest[k].css || [])]));
// A page that other pages also import is bundled into a shared chunk ("_Shop-xxxx.js"), and the
// manifest then lists that chunk, named after the page, instead of the page's own entry.
const manifestKey = (mod) => {
  if (manifest[mod]) return mod;
  const name = path.basename(mod, path.extname(mod));
  const shared = (manifest['index.html'].dynamicImports || []).filter((k) => k.startsWith('_') && manifest[k]?.name === name);
  if (shared.length === 1) return shared[0];
  throw new Error(`prerender: ${mod} is not in the build manifest. Update PAGE_MODULES in scripts/prerender.mjs.`);
};
const PAGE_ASSETS = {};
for (const [, mod] of PAGE_MODULES) {
  if (!mod || PAGE_ASSETS[mod]) continue;
  const keys = [...closure(manifestKey(mod))].filter((k) => !mainKeys.has(k));
  PAGE_ASSETS[mod] = {
    css: [...new Set(keys.flatMap((k) => manifest[k].css || []))].filter((f) => !mainFiles.has(f)).map((f) => `/${f}`),
    js: keys.map((k) => `/${manifest[k].file}`),
  };
}
// Every page module that App.jsx loads on demand must be mapped above or listed as not pre-rendered.
const appSource = fs.readFileSync(path.join(root, 'src', 'App.jsx'), 'utf8');
const lazyPages = [...appSource.matchAll(/import\('\.\/(pages\/[^']+)'\)/g)].map((m) => `src/${m[1]}.jsx`);
const unmapped = [...new Set(lazyPages)].filter((m) => !PAGE_MODULES.some(([, x]) => x === m) && !NOT_PRERENDERED.includes(m));
if (unmapped.length) throw new Error(`prerender: add these pages to PAGE_MODULES (or NOT_PRERENDERED): ${unmapped.join(', ')}`);

const moduleFor = (route) => {
  const hit = PAGE_MODULES.find(([re]) => new RegExp(re).test(route));
  if (!hit) throw new Error(`prerender: no PAGE_MODULES entry for ${route}`);
  return hit[1];
};
const assetTags = (route) => {
  const a = PAGE_ASSETS[moduleFor(route)];
  if (!a) return '';
  return [...a.css.map((f) => `<link rel="stylesheet" crossorigin href="${f}">`), ...a.js.map((f) => `<link rel="modulepreload" crossorigin href="${f}">`)].join('\n    ');
};
// For the server's on-request pages (shop landing and product pages): same data, read at start-up.
fs.writeFileSync(path.join(dist, 'page-assets.json'), JSON.stringify({ rules: PAGE_MODULES, assets: PAGE_ASSETS }, null, 2));

const fill = (seo, body = '', route = null) => template
  .replace(/<title>[\s\S]*?<\/title>/, '')
  .replace('<!--pk-head-->', headTags(seo))
  .replace('</head>', route ? `  ${assetTags(route)}\n  </head>` : '</head>')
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
    fs.writeFileSync(file, fill(seo, body, route));
    ok += 1;
  } catch (err) {
    failed.push(`${route}: ${err.message}`);
  }
}

// Paths list for the server (sitemap and "is this page pre-rendered?").
fs.writeFileSync(path.join(dist, 'prerendered.json'), JSON.stringify({ builtAt: new Date().toISOString(), paths: PRERENDER_PATHS }, null, 2));

console.log(`Pre-rendered ${ok} pages.`);
if (failed.length) {
  console.error(`Could not pre-render ${failed.length} page(s); they will load as a normal app page:\n  ${failed.join('\n  ')}`);
}
