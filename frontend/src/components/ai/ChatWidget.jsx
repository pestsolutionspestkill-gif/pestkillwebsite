// "Ask PestKill AI" button on every public page. The chat itself loads on first open.
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { MessagesSquare, X } from 'lucide-react';
import './ChatWidget.css';

const AiChat = lazy(() => import('./AiChat'));

const ChatWidget = () => {
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false); // keep the chat mounted after the first open
  const launcher = useRef(null);
  const opener = useRef(null); // focus goes back here on close: the launcher, or the button in the phone bottom bar

  // Opened from anywhere on the site: <button data-open-ai> or window.dispatchEvent(new Event('pk:open-ai')).
  useEffect(() => {
    const show = () => { setUsed(true); setOpen(true); };
    const onClick = (e) => { if (e.target.closest?.('[data-open-ai]')) { e.preventDefault(); opener.current = e.target.closest('[data-open-ai]'); show(); } };
    window.addEventListener('pk:open-ai', show);
    document.addEventListener('click', onClick);
    return () => { window.removeEventListener('pk:open-ai', show); document.removeEventListener('click', onClick); };
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); (opener.current || launcher.current)?.focus(); } };
    document.addEventListener('keydown', onKey);
    document.documentElement.classList.add('pk-ai-open');
    return () => { document.removeEventListener('keydown', onKey); document.documentElement.classList.remove('pk-ai-open'); };
  }, [open]);

  const close = () => { setOpen(false); (opener.current || launcher.current)?.focus(); };

  return (
    <>
      <button ref={launcher} type="button" className={`pk-ai-launcher${open ? ' is-open' : ''}`} aria-expanded={open} aria-controls="pk-ai-panel"
        onClick={() => { opener.current = null; setUsed(true); setOpen((o) => !o); }} aria-label={open ? 'Close PestKill AI' : 'Ask PestKill AI'}>
        {open ? <X size={22} /> : <MessagesSquare size={20} />}
        <span className="pk-ai-launcher-text">Ask PestKill AI</span>
      </button>
      {used && (
        <div id="pk-ai-panel" className={`pk-ai-panel${open ? ' is-open' : ''}`} role="dialog" aria-modal="false" aria-labelledby="pk-ai-title" hidden={!open}>
          <Suspense fallback={<div className="pk-ai-loading"><span className="spinner" /></div>}>
            <AiChat onClose={close} />
          </Suspense>
        </div>
      )}
    </>
  );
};

export default ChatWidget;
