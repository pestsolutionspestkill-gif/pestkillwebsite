import { lazy, Suspense, useState } from 'react';
import { Routes, Route, useLocation, Link, Navigate } from 'react-router-dom';
import RouteSeo from './seo/RouteSeo';
import ExploreDrawer from './components/ExploreDrawer';
import BottomNav from './components/BottomNav';
import { REDIRECTS } from './seo/redirects';
import { searchSite } from './lib/siteSearch';
import Navbar from './components/Navbar';
import SmoothScroll from './components/SmoothScroll';
import { FounderStrip } from './components/Founder';
import ChatWidget from './components/ai/ChatWidget';
const AntiTermitePiping = lazy(() => import('./pages/AntiTermitePiping'));
const BookOnline = lazy(() => import('./pages/BookOnline'));
const PestLibrary = lazy(() => import('./pages/PestLibrary'));
const PestDetail = lazy(() => import('./pages/PestDetail'));
const Business = lazy(() => import('./pages/Business'));
const BusinessQuote = lazy(() => import('./pages/BusinessQuote'));
const AmcPlans = lazy(() => import('./pages/AmcPlans'));
const HomeAmc = lazy(() => import('./pages/HomeAmc'));
const SampleReports = lazy(() => import('./pages/SampleReports'));
const JaipurCommercial = lazy(() => import('./pages/JaipurCommercial'));
const SectorPage = lazy(() => import('./pages/SectorPage'));
const IPM = lazy(() => import('./pages/IPM'));
const WoodBorer = lazy(() => import('./pages/WoodBorer'));
const Locations = lazy(() => import('./pages/Locations'));
const Careers = lazy(() => import('./pages/Careers'));
import Footer from './components/Footer';
import Home from './pages/Home';
const Services = lazy(() => import('./pages/Services'));
const ServiceDetail = lazy(() => import('./pages/ServiceDetail'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
const Login = lazy(() => import('./pages/Login'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const Register = lazy(() => import('./pages/Register'));
const Blog = lazy(() => import('./pages/Blog'));
const BlogCategory = lazy(() => import('./pages/BlogCategory'));
const BlogDetail = lazy(() => import('./pages/BlogDetail'));
const TermiteControl = lazy(() => import('./pages/TermiteControl'));
const CockroachControl = lazy(() => import('./pages/CockroachControl'));
const BedBugTreatment = lazy(() => import('./pages/BedBugTreatment'));
const RodentControl = lazy(() => import('./pages/RodentControl'));
const CityPage = lazy(() => import('./pages/CityPage'));
const AreaPage = lazy(() => import('./pages/AreaPage'));
const Shop = lazy(() => import('./pages/Shop'));
const DoseCalculator = lazy(() => import('./pages/DosageCalculator'));
const DocumentLibrary = lazy(() => import('./pages/ShopTools').then((m) => ({ default: m.DocumentLibrary })));
const KnowledgeIndex = lazy(() => import('./pages/Knowledge').then((m) => ({ default: m.KnowledgeIndex })));
const KnowledgeGuide = lazy(() => import('./pages/Knowledge').then((m) => ({ default: m.KnowledgeGuide })));
const ShopLanding = lazy(() => import('./pages/ShopLanding'));
const TechnicalStandards = lazy(() => import('./pages/TechnicalStandards'));
const Policy = lazy(() => import('./pages/Policy'));
const ProductDetail = lazy(() => import('./pages/ProductDetail'));
const Cart = lazy(() => import('./pages/Cart'));
const PcoAccount = lazy(() => import('./pages/PcoAccount'));
const PestIdentifier = lazy(() => import('./pages/PestIdentifier'));
const Verify = lazy(() => import('./pages/Verify'));
const Track = lazy(() => import('./pages/Track'));
const Pricing = lazy(() => import('./pages/Pricing'));
// Staff console, customer account and print pages load on demand, keeping the public site light.
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Admin = lazy(() => import('./pages/Admin'));
const PrintInvoice = lazy(() => import('./pages/print/PrintDocs').then((m) => ({ default: m.PrintInvoice })));
const PrintCertificate = lazy(() => import('./pages/print/PrintDocs').then((m) => ({ default: m.PrintCertificate })));

const PageLoading = () => <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)' }}>Loading…</div>;

// Not-found page: a search over the site and the pages most people want, so a wrong link is not a dead end.
const POPULAR = [['/pricing', 'Rate list 2026–27'], ['/book', 'Book online'], ['/shop', 'PCO shop'], ['/blog', 'Guides'], ['/contact', 'Contact us']];
const NotFound = () => {
  const [q, setQ] = useState('');
  const results = q.trim() ? searchSite(q) : [];
  return (
    <section style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: '80px 20px', textAlign: 'center' }}>
      <h1 style={{ fontSize: 'clamp(2.4rem, 6vw, 4rem)', letterSpacing: '-0.04em' }}>Page not found.</h1>
      <p style={{ color: 'var(--muted)', maxWidth: 420 }}>The page you are looking for has moved or does not exist. Search for it, or pick one of these.</p>
      <input className="form-input" style={{ maxWidth: 420, width: '100%' }} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search: deemak, cockroach, Vaishali Nagar…" aria-label="Search the site" />
      {results.length > 0 && (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8, maxWidth: 420, width: '100%', textAlign: 'left' }}>
          {results.map((r) => <li key={`${r.type}-${r.path}`}><Link to={r.path}>{r.title}</Link> <small style={{ color: 'var(--muted)' }}>{r.type}</small></li>)}
        </ul>
      )}
      <nav aria-label="Popular pages" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
        <Link to="/" className="btn btn-primary">Back to home</Link>
        {POPULAR.map(([to, label]) => <Link key={to} to={to} className="btn btn-outline">{label}</Link>)}
      </nav>
    </section>
  );
};

function App() {
  const { pathname } = useLocation();
  const consoleMode = pathname.startsWith('/admin') || pathname.startsWith('/print');
  const hasFounderSection = pathname === '/' || pathname === '/about';
  return (
    <div className="app">
      <SmoothScroll />
      <RouteSeo />
      {!consoleMode && <Navbar />}
      <main style={{ minHeight: '100vh', paddingTop: consoleMode ? 0 : 'var(--nav-h)' }}>
        <Suspense fallback={<PageLoading />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/services" element={<Services />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/services/anti-termite-piping" element={<AntiTermitePiping />} />
          <Route path="/services/:slug" element={<ServiceDetail />} />
          <Route path="/book" element={<BookOnline />} />
          <Route path="/pests" element={<PestLibrary />} />
          <Route path="/knowledge" element={<KnowledgeIndex />} />
          <Route path="/knowledge/:slug" element={<KnowledgeGuide />} />
          <Route path="/technical-standards" element={<TechnicalStandards />} />
          {['privacy-policy', 'terms', 'shipping-delivery', 'replacement-policy', 'disclaimer'].map((s) => <Route key={s} path={`/${s}`} element={<Policy slug={s} />} />)}
          <Route path="/pests/:slug" element={<PestDetail />} />
          <Route path="/business" element={<Business />} />
          <Route path="/business/quote" element={<BusinessQuote />} />
          <Route path="/business/amc-plans" element={<AmcPlans />} />
          <Route path="/home-amc-plans" element={<HomeAmc />} />
          <Route path="/business/sample-reports" element={<SampleReports />} />
          <Route path="/business/:slug" element={<SectorPage />} />
          <Route path="/commercial-pest-control-jaipur" element={<JaipurCommercial />} />
          <Route path="/commercial-pest-control-jaipur/:slug" element={<JaipurCommercial />} />
          <Route path="/integrated-pest-management" element={<IPM />} />
          <Route path="/wood-borer-treatment" element={<WoodBorer />} />
          <Route path="/locations" element={<Locations />} />
          <Route path="/careers" element={<Careers />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/dashboard/*" element={<Dashboard />} />
          <Route path="/admin/*" element={<Admin />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/category/:category" element={<BlogCategory />} />
          <Route path="/blog/:slug" element={<BlogDetail />} />
          <Route path="/termite-control" element={<TermiteControl />} />
          <Route path="/cockroach-control" element={<CockroachControl />} />
          <Route path="/bed-bug-treatment" element={<BedBugTreatment />} />
          <Route path="/rodent-control" element={<RodentControl />} />
          <Route path="/pest-control/:city" element={<CityPage />} />
          <Route path="/pest-control/jaipur/:area" element={<AreaPage />} />
          {Object.entries(REDIRECTS).map(([from, to]) => <Route key={from} path={from} element={<Navigate to={to} replace />} />)}
          <Route path="/shop" element={<Shop />} />
          <Route path="/shop/pest/:key" element={<ShopLanding kind="pest" />} />
          <Route path="/shop/brand/:key" element={<ShopLanding kind="brand" />} />
          <Route path="/shop/category/:key" element={<ShopLanding kind="category" />} />
          <Route path="/shop/dose-calculator" element={<DoseCalculator />} />
          <Route path="/shop/library" element={<DocumentLibrary />} />
          <Route path="/shop/:slug" element={<ProductDetail />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/pco-account" element={<PcoAccount />} />
          <Route path="/pest-identifier" element={<PestIdentifier />} />
          <Route path="/track" element={<Track />} />
          <Route path="/verify" element={<Verify />} />
          <Route path="/verify/:ref" element={<Verify />} />
          <Route path="/print/invoice/:id" element={<PrintInvoice />} />
          <Route path="/print/certificate/:ref" element={<PrintCertificate />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
      </main>
      {!consoleMode && !hasFounderSection && <FounderStrip />}
      {!consoleMode && <Footer />}
      {!consoleMode && <ExploreDrawer />}
      {!consoleMode && <BottomNav />}
      {!consoleMode && <ChatWidget />}
    </div>
  );
}

export default App;