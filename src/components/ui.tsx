import { useRef, type PointerEvent, type ReactNode } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { MECHANICAL_SPRING, VIEWPORT, fadeUp, stagger } from '../lib/motion';
import { useLang } from '../lib/i18n';
import type { Lang } from '../lib/content';
import { PowerZoneLogo } from './PowerZoneLogo';

export const CONTAINER = 'mx-auto w-full max-w-[1440px] px-5 md:px-10';

/**
 * Brand lockup: isometric mark + wordmark. `slot` marks the navbar instance the
 * opening sequence glides into; `markHidden` keeps that slot empty until it lands.
 */
export function Logo({ className = '', slot = false, markHidden = false }: {
  className?: string;
  slot?: boolean;
  markHidden?: boolean;
}) {
  return (
    <a href="#home" className={`group flex items-center gap-3 ${className}`} aria-label="Power Zone Trading Est. — Home">
      <span
        data-pz-logo-slot={slot ? '' : undefined}
        className="block h-9 w-9 shrink-0 transition-transform duration-500 ease-industrial group-hover:-translate-y-0.5"
        style={{ opacity: markHidden ? 0 : 1 }}
      >
        <PowerZoneLogo className="h-full w-full" />
      </span>
      <span className="leading-none" dir="ltr">
        <span className="block font-display text-[15px] font-semibold tracking-[0.04em]">POWER ZONE</span>
        <span className="mt-1 block font-mono text-[10px] tracking-[0.22em] opacity-60">TRADING EST.</span>
      </span>
    </a>
  );
}

/** Arrow that slides out and a twin that slides in on parent `group` hover. Mirrors in RTL. */
export function ArrowSlide({ className = '' }: { className?: string }) {
  const base = 'absolute inset-0 h-full w-full transition-transform duration-500 ease-industrial rtl:-scale-x-100';
  return (
    <span className={`relative inline-block h-4 w-4 shrink-0 overflow-hidden ${className}`} aria-hidden="true">
      <ArrowRight className={`${base} group-hover:translate-x-full rtl:group-hover:-translate-x-full`} strokeWidth={1.75} />
      <ArrowRight className={`${base} -translate-x-full group-hover:translate-x-0 rtl:translate-x-full rtl:group-hover:translate-x-0`} strokeWidth={1.75} />
    </span>
  );
}

/** Pulls its child gently toward the cursor. Overdamped — no bounce. Off for touch & reduced motion. */
export function Magnetic({ children, strength = 0.22 }: { children: ReactNode; strength?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, MECHANICAL_SPRING);
  const sy = useSpring(y, MECHANICAL_SPRING);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== 'mouse' || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * strength);
    y.set((e.clientY - (r.top + r.height / 2)) * strength);
  };
  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div ref={ref} onPointerMove={onMove} onPointerLeave={reset} style={{ x: sx, y: sy }} className="inline-flex">
      {children}
    </motion.div>
  );
}

export function SectionHeader({ index, label, title, intro, tone = 'light', titleWidth = 'max-w-[20ch]' }: {
  index: string;
  label: string;
  title: string;
  /** One paragraph, or several. */
  intro?: string | string[];
  tone?: 'light' | 'dark';
  /** Measure of the heading; uppercase titles need a wider one. */
  titleWidth?: string;
}) {
  const muted = tone === 'dark' ? 'text-muted-dark' : 'text-muted';
  const rule = tone === 'dark' ? 'border-white/10' : 'border-hairline';
  return (
    <motion.div
      variants={stagger(0.08)}
      initial="hidden"
      whileInView="show"
      viewport={VIEWPORT}
      className={`grid gap-6 border-t pt-6 lg:grid-cols-12 ${rule}`}
    >
      <motion.p variants={fadeUp} className={`flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.18em] lg:col-span-3 ${muted}`}>
        <span className={tone === 'dark' ? 'text-signal' : 'text-signal-ink'}>{index}</span>
        <span aria-hidden="true" className="h-px w-6 bg-current opacity-40" />
        <span>{label}</span>
      </motion.p>
      <div className="lg:col-span-9">
        <motion.h2 variants={fadeUp} className={`${titleWidth} font-display text-[clamp(2rem,4.6vw,3.75rem)] font-medium leading-[1.02] tracking-[-0.025em] text-balance`}>
          {title}
        </motion.h2>
        {(Array.isArray(intro) ? intro : intro ? [intro] : []).map((p, i) => (
          <motion.p key={i} variants={fadeUp} className={`${i ? 'mt-4' : 'mt-5'} max-w-2xl text-lg leading-relaxed ${muted}`}>
            {p}
          </motion.p>
        ))}
      </div>
    </motion.div>
  );
}

export function LangSwitch({ id, tone }: { id: string; tone: 'dark' | 'light' }) {
  const { lang, setLang, t } = useLang();
  const onDark = tone === 'dark';
  const options: { value: Lang; label: string }[] = [
    { value: 'en', label: 'EN' },
    { value: 'ar', label: 'العربية' },
  ];
  return (
    <div
      role="group"
      aria-label={t.nav.langLabel}
      dir="ltr"
      className={`relative flex items-center rounded-[3px] border p-0.5 transition-colors duration-500 ${
        onDark ? 'border-white/15' : 'border-hairline'
      }`}
    >
      {options.map((o) => {
        const active = lang === o.value;
        return (
          <button
            key={o.value}
            type="button"
            lang={o.value}
            aria-pressed={active}
            onClick={() => setLang(o.value)}
            className={`relative z-0 h-7 px-2.5 text-[12px] transition-colors duration-300 ${
              o.value === 'en' ? 'font-mono tracking-[0.08em]' : 'font-sans'
            } ${
              active
                ? onDark ? 'text-obsidian' : 'text-white'
                : onDark ? 'text-white/60 hover:text-white' : 'text-muted hover:text-ink'
            }`}
          >
            {active && (
              <motion.span
                layoutId={`lang-pill-${id}`}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className={`absolute inset-0 -z-10 rounded-[2px] ${onDark ? 'bg-white' : 'bg-obsidian'}`}
              />
            )}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
