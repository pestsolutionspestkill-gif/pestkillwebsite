import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export const scrollToId = (id) => { document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };

/** ref for a "sent" message that replaces a form: brings it into view, since the page gets shorter under the reader. */
export const showOnMount = (el) => { el?.scrollIntoView({ block: 'center', behavior: 'instant' }); };

/** New page: start at the top. A link like /#inspect: go to that section once the page has drawn. */
const ScrollManager = () => {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const t = setTimeout(() => scrollToId(decodeURIComponent(hash.slice(1))), 120);
      return () => clearTimeout(t);
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    return undefined;
  }, [pathname, hash]);
  return null;
};

export default ScrollManager;
