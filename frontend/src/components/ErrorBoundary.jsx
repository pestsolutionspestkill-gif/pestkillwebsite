import { Component } from 'react';
import businessConfig from '../data/businessConfig';

// Keeps one broken page from blanking the whole website, and recovers from the most common
// production failure: a tab opened before a new deploy asks for page code that no longer exists.

const RELOAD_KEY = 'pk_reload_at';

/** True for "the page's code could not be downloaded" errors (usually: a new version was deployed). */
export const isChunkError = (error) => /dynamically imported module|Importing a module script failed|ChunkLoadError|Loading (CSS )?chunk|Unable to preload CSS/i
  .test(String(error?.message || error || ''));

/**
 * Reloads the page once to pick up the new version. Returns false (and does nothing) when a reload
 * was already tried in the last 30 seconds, so a real outage never turns into a reload loop.
 */
export const reloadForNewVersion = () => {
  try {
    if (Date.now() - Number(sessionStorage.getItem(RELOAD_KEY) || 0) < 30000) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    return false; // storage blocked: cannot guard against loops, so do not reload automatically
  }
  window.location.reload();
  return true;
};

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    if (isChunkError(error) && reloadForNewVersion()) return;
    console.error('Page error:', error, info?.componentStack);
  }

  componentDidUpdate(prev) {
    // Moving to another page clears the error, so the menu keeps working.
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    const update = isChunkError(this.state.error);
    const { phoneNumber } = businessConfig;
    return (
      <section role="alert" style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: '80px 20px', textAlign: 'center' }}>
        <h1 style={{ fontSize: 'clamp(1.8rem, 5vw, 2.6rem)', letterSpacing: '-0.03em' }}>
          {update ? 'The website has been updated.' : 'Sorry, this page could not be shown.'}
        </h1>
        <p style={{ color: 'var(--muted)', maxWidth: 460 }}>
          {update ? 'Reload the page to get the latest version.' : 'Please reload the page. If it keeps happening, call or WhatsApp us and we will help you directly.'}
        </p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Reload page</button>
          <a href="/" className="btn btn-white">Home</a>
          <a href={`tel:${phoneNumber}`} className="btn btn-white">Call {phoneNumber}</a>
        </div>
      </section>
    );
  }
}
