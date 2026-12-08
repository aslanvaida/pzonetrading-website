import { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { LangProvider, useLang } from './lib/i18n';
import { toQuoteCategory, type PillarId, type QuoteCategory } from './lib/content';
import { describe, type Equipment } from './components/plant/equipmentData';
import { Navbar } from './components/Navbar';
import { Hero, type IntroState } from './components/Hero';
import { MechanicalBackdrop } from './components/MechanicalBackdrop';
import { About } from './components/About';
import { BrandMarquee } from './components/BrandMarquee';
import { ProductsSection } from './components/ProductsSection';
import { SmoothScroll, useLenis, usePauseScroll, useScrollToId } from './lib/smoothScroll';
import { SolutionsSection } from './components/SolutionsSection';
import { ContactRFQ, type QuotePreset } from './components/ContactRFQ';
import { Footer } from './components/Footer';
import { INTRO_STORAGE_KEY } from './components/hero/sequence';
import { openIntroGate } from './lib/introGate';

/** Roughly how long the hero headline takes to type and its copy to settle (ms). */
const HEADLINE_MS = 3200;

/** The opening sequence is skipped for reduced motion, deep links and repeat visits this session. */
function shouldSkipIntro(): boolean {
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  } catch {
    /* ignore */
  }
  if (window.location.hash && window.location.hash !== '#home') return true;
  try {
    return window.sessionStorage.getItem(INTRO_STORAGE_KEY) === 'done';
  } catch {
    return false;
  }
}

function Page() {
  const { t, switching } = useLang();
  const lenis = useLenis();
  const scrollToId = useScrollToId();
  const [preset, setPreset] = useState<QuotePreset | null>(null);
  const [intro, setIntro] = useState<IntroState>(() => (shouldSkipIntro() ? 'done' : 'playing'));
  const [run, setRun] = useState(0); // bumping remounts the hero and replays the timeline
  const replay = useCallback(() => {
    lenis?.scrollTo(0, { immediate: true, force: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
    setIntro('playing');
    setRun((r) => r + 1);
  }, [lenis]);
  const onHandoff = useCallback(() => setIntro((s) => (s === 'playing' ? 'handoff' : s)), []);
  const onLanded = useCallback(() => {
    setIntro('done');
    try {
      window.sessionStorage.setItem(INTRO_STORAGE_KEY, 'done');
    } catch {
      /* ignore */
    }
  }, []);

  // Heavy below-the-fold work (three.js and its stages) waits until the intro has
  // landed and the headline has typed itself out, or until the visitor starts to
  // scroll, then runs in idle time. Skipped intros open the gate at once, so deep
  // links find their stages ready.
  const [skippedAtMount] = useState(() => intro === 'done');
  useEffect(() => {
    if (intro !== 'done') return;
    if (skippedAtMount) return openIntroGate();
    let idle = 0;
    const go = () => {
      cleanup();
      idle = typeof window.requestIdleCallback === 'function'
        ? window.requestIdleCallback(openIntroGate, { timeout: 1000 })
        : window.setTimeout(openIntroGate, 50);
    };
    const timer = window.setTimeout(go, HEADLINE_MS);
    const intent = ['wheel', 'touchstart', 'keydown'] as const;
    intent.forEach((e) => window.addEventListener(e, go, { passive: true, once: true }));
    function cleanup() {
      window.clearTimeout(timer);
      intent.forEach((e) => window.removeEventListener(e, go));
    }
    return () => {
      cleanup();
      if (typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(idle);
      window.clearTimeout(idle);
    };
  }, [intro, skippedAtMount]);

  // Locked until the mark lands so no scrollbar appears mid-glide and shifts the centre.
  const locked = intro !== 'done';
  usePauseScroll(locked);
  useEffect(() => {
    if (!locked) return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = 'hidden';
    // A reload would otherwise restore the old scroll position under the intro.
    const restore = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    lenis?.scrollTo(0, { immediate: true, force: true });
    window.scrollTo(0, 0);
    return () => {
      root.style.overflow = prev;
      window.history.scrollRestoration = restore;
    };
  }, [locked, lenis]);

  const requestQuote = useCallback(
    (id?: QuoteCategory | PillarId, note?: string) => {
      setPreset((p) => ({ id: id && toQuoteCategory(id), note, nonce: (p?.nonce ?? 0) + 1 }));
      // Let the drawer start closing before scrolling.
      window.setTimeout(() => scrollToId('contact'), 120);
    },
    [scrollToId],
  );

  // A machine picked in the hero plant goes to the form with its identification filled in.
  const inspect = useCallback((e: Equipment) => requestQuote(e.rfq, describe(e)), [requestQuote]);

  return (
    <div
      className="isolate transition-opacity duration-200 ease-industrial"
      style={{ opacity: switching ? 0 : 1 }}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[70] focus:rounded-[3px] focus:bg-signal-deep focus:px-4 focus:py-2 focus:text-white"
      >
        {t.nav.skip}
      </a>
      <MechanicalBackdrop show={intro !== 'playing'} />
      <Navbar hidden={intro === 'playing'} markHidden={intro !== 'done'} />
      <main id="main">
        <Hero
          key={run}
          intro={intro}
          onHandoff={onHandoff}
          onLanded={onLanded}
          onReplay={replay}
          onInspect={inspect}
        />
        {/* Same order as the navbar: Home, About, Products, Solutions, Brands, Contact */}
        <About />
        <ProductsSection onRequestQuote={requestQuote} />
        <SolutionsSection onRequestQuote={requestQuote} />
        <BrandMarquee />
        <ContactRFQ preset={preset} />
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LangProvider>
        <SmoothScroll>
          <Page />
        </SmoothScroll>
      </LangProvider>
    </MotionConfig>
  );
}
