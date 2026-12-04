import { useRef, useState } from 'react';
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring } from 'framer-motion';
import { useLang } from '../lib/i18n';
import { VIEWPORT, fadeUp, stagger } from '../lib/motion';
import { CONTAINER, SectionHeader } from './ui';

export function LifecycleTimeline() {
  const { t } = useLang();
  const reduce = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const steps = t.lifecycle.steps;

  const { scrollYProgress } = useScroll({ target: trackRef, offset: ['start 80%', 'end 55%'] });
  const smooth = useSpring(scrollYProgress, { stiffness: 140, damping: 32, restDelta: 0.001 });
  const progress = reduce ? scrollYProgress : smooth;

  const [reached, setReached] = useState(-1);
  useMotionValueEvent(progress, 'change', (v) => {
    // Node i sits at i / steps.length along the track.
    let r = -1;
    for (let i = 0; i < steps.length; i++) if (v >= i / steps.length + 0.02) r = i;
    setReached(r);
  });

  return (
    <section id="lifecycle" className="scroll-mt-[68px] border-t border-white/10 bg-obsidian/60 py-24 text-[#F7F7F5] md:py-32">
      <div className={CONTAINER}>
        <SectionHeader index="02" label={t.lifecycle.label} title={t.lifecycle.title} tone="dark" />

        <div ref={trackRef} className="relative mt-16 md:mt-20">
          {/* Desktop: horizontal rail */}
          <div aria-hidden="true" className="absolute inset-x-0 top-[11px] hidden h-px bg-white/15 lg:block">
            <motion.div style={{ scaleX: progress }} className="h-full origin-left bg-signal rtl:origin-right" />
          </div>
          {/* Mobile: vertical rail */}
          <div aria-hidden="true" className="absolute bottom-0 start-[11px] top-0 w-px bg-white/15 lg:hidden">
            <motion.div style={{ scaleY: progress }} className="h-full w-full origin-top bg-signal" />
          </div>

          <motion.ol
            variants={stagger(0.1)}
            initial="hidden"
            whileInView="show"
            viewport={VIEWPORT}
            className="relative grid gap-14 lg:grid-cols-4 lg:gap-10"
          >
            {steps.map((s, i) => {
              const on = reached >= i;
              return (
                <motion.li key={s.title} variants={fadeUp} className="relative ps-12 lg:ps-0">
                  <span
                    aria-hidden="true"
                    className={`absolute start-0 top-0 flex h-[23px] w-[23px] items-center justify-center rounded-[2px] border transition-colors duration-500 ease-industrial lg:static ${
                      on ? 'border-signal bg-signal' : 'border-white/25 bg-obsidian'
                    }`}
                  >
                    <span className={`h-[5px] w-[5px] transition-colors duration-500 ${on ? 'bg-obsidian' : 'bg-white/40'}`} />
                  </span>

                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-dark lg:mt-8">
                    <span className={`transition-colors duration-500 ${on ? 'text-signal' : ''}`}>{String(i + 1).padStart(2, '0')}.</span>{' '}
                    {t.lifecycle.phase} {i + 1}/{steps.length}
                  </p>
                  <h3 className="mt-3 font-display text-[22px] font-medium leading-tight tracking-[-0.015em] md:text-2xl">{s.title}</h3>
                  <p className="mt-3 max-w-[36ch] text-[15px] leading-relaxed text-muted-dark">{s.body}</p>
                </motion.li>
              );
            })}
          </motion.ol>
        </div>
      </div>
    </section>
  );
}
