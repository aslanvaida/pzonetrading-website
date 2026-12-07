import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { ArrowRight, MapPin, RotateCcw, Zap } from 'lucide-react';
import { useLang } from '../lib/i18n';
import { EASE } from '../lib/motion';
import { Magnetic } from './ui';
import { HeroPlantSchematic } from './plant/HeroPlantSchematic';
import type { Equipment } from './plant/equipmentData';
import { TypewriterHeadline } from './TypewriterHeadline';
import { OpeningStage } from './hero/OpeningStage';
import { StageCanvas } from './hero/StageCanvas';
import { FRAME_MS, T } from './hero/sequence';

/** playing → mark on stage; handoff → hero reveals while the mark glides to the nav; done → settled. */
export type IntroState = 'playing' | 'handoff' | 'done';

/** Delay between successive pieces of hero copy (s). */
const STAGGER = 0.08;

/**
 * The site container minus the hero panel's own inset (10px, md 16px), so hero
 * content shares the navbar's exact left and right edges at every width.
 */
/** Shared by the eyebrow and the SEC-01 marker, so both sit on one baseline. */
const EYEBROW_TYPE = 'font-mono text-[11px] leading-4 sm:text-xs';
const HERO_TOP = 'pt-28 sm:pt-32 lg:pt-[13vh]';
const HERO_CONTAINER = 'mx-auto w-full max-w-[1408px] px-2.5 md:px-6';

function useRiyadhClock() {
  const fmt = () =>
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Riyadh',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date());
  const [time, setTime] = useState(fmt);
  useEffect(() => {
    const id = window.setInterval(() => setTime(fmt()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return time;
}

function HeroStrip({ show, onReplay, surge, onSurge }: { show: boolean; onReplay?: () => void; surge: boolean; onSurge: () => void }) {
  const { t } = useLang();
  const time = useRiyadhClock();
  const reduce = useReducedMotion();
  const instant = reduce === true;
  const cell = 'flex items-center gap-2.5 px-5 py-4 md:px-6';

  return (
    <motion.div
      initial={{ opacity: instant && show ? 1 : 0 }}
      animate={{ opacity: show ? 1 : 0 }}
      transition={instant ? { duration: 0 } : { duration: 0.8, ease: EASE, delay: show ? 0.55 : 0 }}
      className="relative z-20 border-t border-white/10 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-dark"
    >
      <div className={`${HERO_CONTAINER} flex items-stretch justify-between divide-x divide-white/10 *:first:ps-0 *:last:pe-0`}>
        <p className={`${cell} min-w-0`}>
          <MapPin className="h-3.5 w-3.5 shrink-0 text-signal" strokeWidth={1.5} aria-hidden="true" />
          <span className="max-sm:leading-relaxed sm:truncate">{t.hero.address}</span>
        </p>
        <p className={`${cell} hidden md:flex`}>
          <span className="h-1.5 w-1.5 rounded-full bg-signal" aria-hidden="true" />
          <span>{t.hero.localTime}</span>
          <time dir="ltr" className="tabular-nums text-white/80">{time}</time>
        </p>
        <p className={`${cell} hidden lg:flex`}>
          <button
            type="button"
            onClick={onSurge}
            aria-pressed={surge}
            className={`-my-1.5 inline-flex items-center gap-2 rounded-[2px] border px-2.5 py-1.5 uppercase transition-[color,border-color,box-shadow] duration-300 ${
              surge
                ? 'border-signal text-white shadow-[0_0_14px_rgba(0,174,239,0.45)]'
                : 'border-white/15 hover:border-signal/60 hover:text-white'
            }`}
          >
            <Zap className={`h-3 w-3 ${surge ? 'fill-signal text-signal' : 'text-signal'}`} strokeWidth={1.75} aria-hidden="true" />
            {t.hero.load.label}: {surge ? t.hero.load.peak : t.hero.load.nominal}
          </button>
        </p>
        {onReplay && (
          <p className={`${cell} shrink-0`}>
            <button
              type="button"
              onClick={onReplay}
              aria-label={t.hero.replay}
              title={t.hero.replay}
              className="group -m-1.5 p-1.5 transition-colors hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5 transition-transform duration-500 ease-industrial group-hover:-rotate-90" strokeWidth={1.5} aria-hidden="true" />
            </button>
          </p>
        )}
        <a href="#about" className={`${cell} shrink-0 text-white/70 transition-colors hover:text-white`}>
          <span>{t.hero.scroll}</span>
          <span className="relative block h-8 w-px overflow-hidden bg-white/15" aria-hidden="true">
            <motion.span
              className="absolute inset-x-0 top-0 h-1/2 bg-signal"
              animate={reduce ? undefined : { y: ['-100%', '200%'] }}
              transition={{ duration: 1.8, ease: EASE, repeat: Infinity, repeatDelay: 0.4 }}
            />
          </span>
        </a>
      </div>
    </motion.div>
  );
}

export function Hero({ intro, onHandoff, onLanded, onReplay, onInspect }: {
  intro: IntroState;
  onHandoff: () => void;
  onLanded: () => void;
  onReplay: () => void;
  onInspect: (e: Equipment) => void;
}) {
  const { t } = useLang();
  const playing = useRef(intro === 'playing').current; // fixed for this mount
  const contentRef = useRef<HTMLDivElement>(null);
  const stopRef = useRef<() => void>(() => undefined);
  const callbacks = useRef({ onHandoff, onLanded });
  callbacks.current = { onHandoff, onLanded };
  const revealed = intro !== 'playing';
  const [surge, setSurge] = useState(false);
  const [inspected, setInspected] = useState(false);
  // The copy under the headline follows the typing, so the page is usable early.
  const [typing, setTyping] = useState(false);
  const instant = useReducedMotion() === true;
  const still = instant || !playing;

  // The frame's light border arrives by transform only. The hero is laid out at its
  // final, inset geometry from the first frame; during the intro the border ring is
  // scaled out past the section's clipped edge, then eases back in at the hand-off.
  // No padding, height or radius ever animates, so the plant never re-lays out.
  const ringRef = useRef<HTMLDivElement>(null);
  const [ringOut, setRingOut] = useState('none');
  useLayoutEffect(() => {
    const ring = ringRef.current;
    const section = ring?.parentElement;
    if (!ring || !section || !playing) return;
    const fit = () => {
      const w = ring.offsetWidth;
      const h = ring.offsetHeight;
      if (!w || !h) return;
      setRingOut(`scale(${((section.offsetWidth + 4) / w).toFixed(4)}, ${((section.offsetHeight + 4) / h).toFixed(4)})`);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(section);
    return () => ro.disconnect();
  }, [playing]);

  // ── Master clock: the only timeline. Everything below derives from it. ──
  const clock = useMotionValue(playing ? 0 : T.END);
  const ambient = useTransform(clock, [T.HANDOFF, T.END], [1, 0]);

  /** Drives the master clock on rAF from performance.now(). */
  useEffect(() => {
    if (!playing) return;
    let cancelled = false;
    let raf = 0;
    let handed = false;
    // The page's first frame (style, layout and paint of every section) is the
    // heaviest of the visit. The timeline starts only once it has been presented,
    // so the opening's first beats are never swallowed by it.
    let t0 = -1;
    let warmup = 2;

    const tick = (now: number) => {
      if (cancelled) return;
      if (warmup > 0) {
        warmup -= 1;
        raf = requestAnimationFrame(tick);
        return;
      }
      if (t0 < 0) t0 = now;
      const v = Math.min(T.END, (now - t0) / 1000);
      clock.set(v);
      if (!handed && v >= T.HANDOFF) {
        handed = true;
        callbacks.current.onHandoff();
      }
      if (v >= T.END) {
        callbacks.current.onLanded();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    stopRef.current = () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
    return () => stopRef.current();
  }, [playing, clock]);

  const skip = () => {
    stopRef.current();
    clock.set(T.END);
    callbacks.current.onLanded();
  };

  // Hero copy is not focusable or announced until it is revealed.
  useEffect(() => {
    if (contentRef.current) contentRef.current.inert = !revealed;
  }, [revealed]);

  const follow = revealed && (typing || still);

  /**
   * Copy emerges from the haze: a fade and a short rise. Opacity and transform only,
   * so the reveal composites on the GPU while the mark is still gliding.
   */
  const reveal = (step: number, on = revealed) => {
    const hidden = { opacity: 0, y: 12 };
    const shown = { opacity: 1, y: 0 };
    return {
      initial: still && on ? { opacity: 1, y: 0 } : hidden,
      animate: !on ? hidden : still ? { opacity: 1, y: 0 } : shown,
      transition: instant ? { duration: 0 } : { duration: 0.85, ease: EASE, delay: on ? step * STAGGER : 0 },
    };
  };

  return (
    <section id="home" className="relative overflow-hidden p-2.5 md:p-4">
      <div className="relative isolate flex min-h-[calc(100svh-20px)] flex-col overflow-hidden rounded-[4px] text-white md:min-h-[calc(100svh-32px)]">
        {/* Intro geometry only: it fades out in the hand-off, leaving the refinery backdrop. */}
        {/* While the intro plays the field shares the stage's fixed dvh box, so its spokes meet
            the mark even when the hero frame is taller than a phone screen. */}
        <motion.div aria-hidden="true" className={`pointer-events-none -z-20 ${intro === 'done' ? 'absolute inset-0' : 'fixed inset-0 h-dvh min-h-[100dvh] w-full'}`} style={{ opacity: ambient }}>
          <StageCanvas clock={clock} />
        </motion.div>
        <div className="relative flex flex-1 flex-col">
        <HeroPlantSchematic live={revealed} still={still} touring={intro === 'done'} surge={surge} onSelect={onInspect} onFirstInspect={() => setInspected(true)} />
        {/* Obsidian falloff between the plant and the copy: solid behind the text column,
            clear by 60% so the plant keeps its full scale. It fades out below the copy so
            the low switchgear bays still read across the bottom. Desktop only: phones stack. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[11] max-md:hidden ltr:bg-[linear-gradient(90deg,#070A10_0%,#070A10_34%,rgba(7,10,16,0.78)_46%,rgba(7,10,16,0)_60%)] rtl:bg-[linear-gradient(270deg,#070A10_0%,#070A10_34%,rgba(7,10,16,0.78)_46%,rgba(7,10,16,0)_60%)]"
          style={{
            maskImage: 'linear-gradient(to bottom, #000 0%, #000 62%, transparent 84%)',
            WebkitMaskImage: 'linear-gradient(to bottom, #000 0%, #000 62%, transparent 84%)',
          }}
        />
        {/* Blueprint marker on the eyebrow's baseline */}
        <div aria-hidden="true" className={`${HERO_CONTAINER} ${HERO_TOP} pointer-events-none absolute inset-x-0 top-0 z-20 max-xl:hidden`}>
          {/* The offset lives outside the LTR label so it follows the page direction */}
          <motion.div {...reveal(0)} className="ms-[40%] w-fit">
          <p dir="ltr" className={`flex items-center gap-3 ${EYEBROW_TYPE} tracking-[0.12em] text-signal/60`}>
            <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-signal/50"><path d="M8 0V16M0 8H16" stroke="currentColor" fill="none" /></svg>
            SEC-01 // 27.00°N
          </p>
          <p className={`mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#8FA3B8] transition-opacity duration-700 ${inspected ? 'opacity-0' : 'opacity-80'}`}>
            {t.hero.hint}
          </p>
          </motion.div>
        </div>
        {/* Copy stays in the open upper corner; its box lets the pointer through to the plant.
            On phones its bottom padding reserves the plant's height (847:1400 of the panel
            width), so a short screen grows the hero instead of overlapping the drawing. */}
        <div ref={contentRef} className={`${HERO_CONTAINER} pointer-events-none relative z-20 flex-1 pb-16 max-md:pb-[calc((100vw-20px)*0.605-8px)] ${HERO_TOP} *:pointer-events-auto *:w-fit`}>
          <motion.p
            {...reveal(0)}
            className={`flex items-center gap-3 ${EYEBROW_TYPE} uppercase tracking-[0.22em] text-signal`}
          >
            <span className="h-1.5 w-1.5 shrink-0 bg-signal shadow-[0_0_10px_rgba(0,174,239,0.6)]" aria-hidden="true" />
            {t.hero.eyebrow}
            {/* Title-block datum */}
            <span className="h-px w-10 shrink-0 bg-signal/35 max-sm:hidden" aria-hidden="true" />
          </motion.p>

          {/* Types itself out once the mark has landed; the negative margin cancels the first letter's side bearing. */}
          <TypewriterHeadline
            lines={t.hero.title}
            start={intro === 'done'}
            instant={instant}
            onStart={() => setTyping(true)}
            className="mt-4 ltr:-ml-[0.05em] rtl:*:leading-[1.4]"
          />

          <motion.p
            {...reveal(2, follow)}
            className="mt-3.5 max-w-[460px] ltr:-ml-[0.08em] text-sm font-light leading-[1.65] text-[#94A8BF] [text-wrap:pretty] sm:text-base lg:max-w-[540px] lg:text-[16.5px]"
          >
            {t.hero.support.map((part, i) => (
              <span key={i} className={part.strong ? 'font-normal text-[#DCE6F2]' : undefined}>{part.text}</span>
            ))}
          </motion.p>

          <motion.div {...reveal(3, follow)} className="mt-7 flex flex-wrap items-center gap-3">
            <Magnetic>
              <a
                href="#products"
                className="group inline-flex h-11 items-center gap-2.5 rounded-[2px] border border-[#56D2FF]/40 bg-linear-to-b from-[#19B9F5] to-[#0096D6] px-6 text-[13px] font-medium tracking-[0.02em] text-[#050911] shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_8px_24px_-8px_rgba(0,174,239,0.5)] transition-all duration-300 ease-industrial hover:brightness-110"
              >
                {t.hero.primary}
                <ArrowRight
                  className="h-4 w-4 transition-all duration-300 ease-industrial group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              </a>
            </Magnetic>
            <a
              href="#contact"
              className="inline-flex h-11 items-center rounded-[2px] border border-white/15 bg-[#0B121F]/35 px-6 text-[13px] font-normal tracking-[0.02em] text-[#E2ECF7] backdrop-blur-md transition-all duration-300 hover:border-[#00AEEF]/60 hover:bg-[#0B121F]/60 hover:text-white"
            >
              {t.hero.secondary}
            </a>
          </motion.div>

          <motion.p {...reveal(4, follow)} className="mt-6 w-[460px]! max-w-full border-t border-white/10 pt-3.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#8FA3B8]">
            {t.hero.proof}
          </motion.p>
        </div>
        </div>

        <HeroStrip show={revealed} onReplay={instant ? undefined : onReplay} surge={surge} onSurge={() => setSurge((v) => !v)} />
      </div>

      {/* The frame's border: a ring around the frame's box, outside it, so it never covers content. */}
      <div
        ref={ringRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-2.5 rounded-[4px] shadow-[0_0_0_24px_var(--color-canvas)] md:inset-4"
        style={{
          transform: revealed ? 'none' : ringOut,
          opacity: revealed || ringOut === 'none' ? 1 : 0,
          willChange: playing ? 'transform, opacity' : undefined,
          transition: revealed && playing && !instant
            ? `transform ${FRAME_MS}ms cubic-bezier(0.22,1,0.36,1), opacity ${FRAME_MS / 2}ms linear`
            : undefined,
        }}
      />

      {intro !== 'done' && (
        <OpeningStage
          clock={clock}
          mode={intro === 'playing' ? 'playing' : 'handoff'}
          onSkip={skip}
        />
      )}
    </section>
  );
}
