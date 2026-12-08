import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { PreloadProvider, readEmbeddedData } from './lib/preload';
import ErrorBoundary, { reloadForNewVersion } from './components/ErrorBoundary';
import './styles/index.css';

// A tab opened before a new deploy may ask for page code that no longer exists: load the new
// version once instead of failing (guarded against reload loops).
window.addEventListener('vite:preloadError', (event) => { if (reloadForNewVersion()) event.preventDefault(); });

const app = (
  <React.StrictMode>
    <ErrorBoundary>
    <PreloadProvider data={readEmbeddedData()}>
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <App />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
    </PreloadProvider>
    </ErrorBoundary>
  </React.StrictMode>
);

const container = document.getElementById('root');
// Public pages arrive pre-rendered (see scripts/prerender.mjs): attach to that HTML instead of
// rebuilding it, so content is visible before JavaScript loads. Other pages start empty.
if (container.firstElementChild) {
  ReactDOM.hydrateRoot(container, app, {
    onRecoverableError: (err) => { if (import.meta.env.DEV) console.warn('Hydration fallback:', err); },
  });
} else {
  ReactDOM.createRoot(container).render(app);
}
