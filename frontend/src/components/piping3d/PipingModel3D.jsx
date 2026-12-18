import { useEffect, useRef, useState } from 'react';
import { Play, Pause, ChevronLeft, ChevronRight, RotateCcw, Move3d } from 'lucide-react';
import './PipingModel3D.css';

// The method, step by step. The text is ordinary page content (also in the pre-rendered HTML);
// the 3D picture follows the selected step.
export const STEPS = [
  { title: 'Soil preparation', hi: 'मिट्टी की तैयारी', ms: 6500,
    text: 'After the plinth beams are cast, the soil filling inside is compacted and levelled. Stones and debris are removed so the chemical can spread evenly later.' },
  { title: 'Pipe layout', hi: 'पाइप का नक्शा', ms: 6500,
    text: 'From your building drawings we mark the pipe runs: a loop inside every room along the beams, a ring around the outside of the plinth, and sleeves through the internal beams.' },
  { title: 'Laying the porous pipes', hi: 'पोरस पाइप बिछाना', ms: 7500,
    text: 'Porous pipes are laid about 6–8 inches deep in the soil and joined into one continuous, leak-tested network. The pipe wall has tiny pores along its whole length. (The model shows them on top of the soil so you can see them.)' },
  { title: 'Refill points outside', hi: 'बाहर रिफिल पॉइंट', ms: 6500,
    text: 'Lead pipes are brought out under the plinth to refill points outside the building, with a cap and a small chamber. These are the only parts that stay reachable.' },
  { title: 'Charging the termiticide', hi: 'दवा भरना', ms: 9000,
    text: 'A professional termiticide (Fipronil- or Imidacloprid-based, at the label dose) is pumped in at the refill point. It seeps out through the pores and treats the soil around every pipe.' },
  { title: 'Floor and walls go up', hi: 'फ़र्श और दीवारें', ms: 7500,
    text: 'The PCC and flooring are laid over the treated soil and construction carries on as normal. The barrier stays in the soil under the floor and around the plinth.' },
  { title: 'Termites are stopped', hi: 'दीमक रुक जाती है', ms: 8500,
    text: 'Subterranean termites come from the soil. When they reach the treated zone around and under the building, they are stopped before they reach walls, door frames and furniture.' },
  { title: 'Refill years later', hi: 'सालों बाद रिफिल', ms: 9000,
    text: 'When an inspection shows it is due, the technician pumps a fresh dose in through the outside refill points. No drilling, no broken tiles. With periodic refills the system is designed to protect for 10–15 years.' },
];

const canWebGL = () => {
  try {
    const c = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { return false; }
};

const PipingModel3D = () => {
  const wrapRef = useRef(null);
  const hostRef = useRef(null);
  const labelRef = useRef(null);
  const sceneRef = useRef(null);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState('idle'); // idle | loading | ready | failed
  const [reduced, setReduced] = useState(false);
  const [inView, setInView] = useState(false);
  const inViewRef = useRef(false);

  // Load three.js and build the model only when the section comes near the screen.
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return undefined;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
    setReduced(prefersReduced);
    let cancelled = false;
    const load = () => {
      if (!canWebGL()) { setStatus('failed'); return; }
      setStatus('loading');
      import('./scene.js').then(({ createPipingScene }) => {
        if (cancelled || !hostRef.current) return;
        try {
          sceneRef.current = createPipingScene(hostRef.current, labelRef.current, {
            reducedMotion: prefersReduced,
            startActive: inViewRef.current, // drawn only while on screen, from the first frame
            onInteract: () => setPlaying(false),
            onLost: () => { sceneRef.current?.dispose(); sceneRef.current = null; setPlaying(false); setStatus('failed'); },
          });
          setStatus('ready');
          if (!prefersReduced) setPlaying(true);
        } catch (e) {
          console.warn('3D model could not start:', e?.message);
          setStatus('failed');
        }
      }).catch(() => { if (!cancelled) setStatus('failed'); });
    };
    const near = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { near.disconnect(); load(); }
    }, { rootMargin: '400px 0px' });
    near.observe(wrap);
    // Draw only while the model is on screen.
    const onScreen = new IntersectionObserver((entries) => {
      const on = entries[entries.length - 1].isIntersecting;
      inViewRef.current = on;
      setInView(on);
      sceneRef.current?.setActive(on);
    });
    onScreen.observe(wrap);
    return () => {
      cancelled = true;
      near.disconnect();
      onScreen.disconnect();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => { sceneRef.current?.setStage(step); }, [step, status]);

  // Autoplay: move to the next step after each step's time.
  useEffect(() => {
    if (!playing || status !== 'ready' || !inView) return undefined;
    const t = setTimeout(() => setStep((s) => (s + 1) % STEPS.length), STEPS[step].ms);
    return () => clearTimeout(t);
  }, [playing, step, status, inView]);

  const go = (i) => { setPlaying(false); setStep((i + STEPS.length) % STEPS.length); };
  const current = STEPS[step];

  return (
    <div className="p3d" ref={wrapRef}>
      <div className={`p3d-stage is-${status}`}>
        <div className="p3d-host" ref={hostRef} />
        <div className="p3d-labels" ref={labelRef} aria-hidden="true" />
        <div className="p3d-top">
          <span className="p3d-chip"><Move3d size={14} /> 3D model{status === 'ready' ? ' · drag to turn' : ''}</span>
          {status === 'ready' && (
            <div className="p3d-controls">
              <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Pause the walkthrough' : 'Play the walkthrough'}>
                {playing ? <Pause size={16} /> : <Play size={16} />}
              </button>
              <button type="button" onClick={() => { setStep(0); setPlaying(!reduced); }} aria-label="Start again from step 1"><RotateCcw size={16} /></button>
            </div>
          )}
        </div>
        {status === 'loading' && <div className="p3d-msg"><span className="p3d-spinner" aria-hidden="true" /> Loading the 3D model…</div>}
        {status === 'failed' && <div className="p3d-msg">The 3D model cannot run on this device right now. The steps below and the illustrated guide further down show the same method.</div>}
        <div className="p3d-card">
          <span className="p3d-num">Step {step + 1} of {STEPS.length}</span>
          <h3>{current.title} <span lang="hi">· {current.hi}</span></h3>
          <p>{current.text}</p>
          <div className="p3d-nav">
            <button type="button" onClick={() => go(step - 1)} aria-label="Previous step"><ChevronLeft size={18} /></button>
            <div className="p3d-progress" aria-hidden="true">
              <span key={`${step}-${playing}-${inView}`} className={playing && status === 'ready' && inView ? 'run' : ''} style={{ animationDuration: `${current.ms}ms` }} />
            </div>
            <button type="button" onClick={() => go(step + 1)} aria-label="Next step"><ChevronRight size={18} /></button>
          </div>
        </div>
      </div>
      <ol className="p3d-steps" aria-label="Steps of the porous pipe method">
        {STEPS.map((s, i) => (
          <li key={s.title}>
            <button type="button" className={i === step ? 'active' : i < step ? 'done' : ''} aria-current={i === step ? 'step' : undefined} onClick={() => go(i)}>
              <span className="n">{i + 1}</span>
              <span className="t">{s.title}<small lang="hi">{s.hi}</small></span>
            </button>
          </li>
        ))}
      </ol>
      <p className="p3d-note">Model for explanation only. The real pipe layout, depth and refill points are planned from your building drawings.</p>
    </div>
  );
};

export default PipingModel3D;
