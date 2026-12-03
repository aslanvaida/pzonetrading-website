import { useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { OEM_BRANDS } from '../lib/content';
import { useLang } from '../lib/i18n';
import { EASE, VIEWPORT, fadeUp, stagger } from '../lib/motion';
import { cn } from '@/lib/utils';
import { CONTAINER } from './ui';

type Brand = (typeof OEM_BRANDS)[number];
type View = 'marquee' | 'grid';

const ROW_A = OEM_BRANDS.slice(0, 20);
const ROW_B = OEM_BRANDS.slice(20);
const EDGE_FADE = 'linear-gradient(to right, transparent, black 8%, black 92%, transparent)';

/** Full brand colour at all times; a slight lift on hover. */
const LOGO =
  'max-h-9 max-w-[130px] object-contain transition-transform duration-300 ease-out group-hover:scale-[1.04] motion-reduce:transition-none';

function Logo({ brand, decorative = false }: { brand: Brand; decorative?: boolean }) {
  return (
    <img
      src={brand.src}
      alt={decorative ? '' : brand.name}
      title={decorative ? undefined : brand.name}
      loading="lazy"
      decoding="async"
      draggable={false}
      className={LOGO}
    />
  );
}

/** One seamless row: the set is rendered twice and the track slides by exactly half. */
function MarqueeRow({ brands, reverse, seconds }: { brands: Brand[]; reverse?: boolean; seconds: number }) {
  return (
    <div className="pz-marquee overflow-hidden" style={{ maskImage: EDGE_FADE, WebkitMaskImage: EDGE_FADE }}>
      <ul
        className={cn('pz-marquee-track flex w-max', reverse && 'pz-marquee-track--reverse')}
        style={{ animationDuration: `${seconds}s` }}
      >
        {[...brands, ...brands].map((brand, i) => {
          const copy = i >= brands.length;
          return (
            <li
              key={`${brand.slug}-${i}`}
              aria-hidden={copy || undefined}
              className="group flex h-20 w-44 shrink-0 items-center justify-center border-r border-hairline p-5"
            >
              <Logo brand={brand} decorative={copy} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Animates its height to fit whichever view is mounted, so switching expands smoothly. */
function useMeasuredHeight() {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | 'auto'>('auto');
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setHeight(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, height };
}

export function BrandMarquee() {
  const { t } = useLang();
  const reduce = useReducedMotion();
  // Reduced motion: start on the static grid; the marquee, if chosen, stays still (CSS).
  const [view, setView] = useState<View>(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'grid' : 'marquee',
  );
  const { ref, height } = useMeasuredHeight();

  const tabs: { id: View; label: string }[] = [
    { id: 'marquee', label: t.partners.viewMarquee },
    { id: 'grid', label: t.partners.viewAll },
  ];

  return (
    <section
      id="brands"
      aria-labelledby="partners-title"
      className="relative z-10 scroll-mt-[68px] border-y border-hairline bg-white"
    >
      <motion.div
        variants={stagger(0.08)}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className={`${CONTAINER} flex flex-col gap-6 py-12 md:flex-row md:items-end md:justify-between md:py-14`}
      >
        <div className="max-w-2xl">
          <motion.p variants={fadeUp} className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-ink">
            <span className="h-1.5 w-1.5 bg-signal" aria-hidden="true" />
            {t.partners.label}
          </motion.p>
          <motion.h2
            id="partners-title"
            variants={fadeUp}
            className="mt-4 font-display text-[clamp(1.75rem,3.4vw,2.75rem)] font-medium leading-[1.05] tracking-[-0.02em] text-balance"
          >
            {t.partners.title}
          </motion.h2>
          <motion.p variants={fadeUp} className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">
            {t.partners.note}
          </motion.p>
        </div>

        <motion.div
          variants={fadeUp}
          role="group"
          aria-label={t.partners.label}
          dir="ltr"
          className="flex shrink-0 self-start rounded-[3px] border border-hairline p-0.5 font-mono text-[11px] uppercase tracking-[0.14em] md:self-auto"
        >
          {tabs.map((tab) => {
            const on = view === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={on}
                aria-controls="partners-logos"
                onClick={() => setView(tab.id)}
                className={cn(
                  'relative z-0 h-8 px-3 transition-colors duration-300',
                  on ? 'text-white' : 'text-muted hover:text-ink',
                )}
              >
                {on && (
                  <motion.span
                    layoutId="partners-view-pill"
                    transition={{ duration: 0.45, ease: EASE }}
                    className="absolute inset-0 -z-10 rounded-[2px] bg-obsidian"
                  />
                )}
                [ {tab.label} ]
              </button>
            );
          })}
        </motion.div>
      </motion.div>

      <motion.div
        id="partners-logos"
        animate={{ height }}
        transition={{ duration: reduce ? 0 : 0.6, ease: EASE }}
        className="overflow-hidden border-t border-hairline"
      >
        <div ref={ref}>
          <AnimatePresence mode="wait" initial={false}>
            {view === 'marquee' ? (
              <motion.div
                key="marquee"
                dir="ltr"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="divide-y divide-hairline bg-canvas"
              >
                <MarqueeRow brands={ROW_A} seconds={70} />
                <MarqueeRow brands={ROW_B} seconds={70} reverse />
              </motion.div>
            ) : (
              <motion.div
                key="grid"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className={`${CONTAINER} py-10 md:py-12`}
              >
                <ul className="grid grid-cols-2 gap-px border border-hairline bg-hairline sm:grid-cols-3 lg:grid-cols-5">
                  {OEM_BRANDS.map((brand) => (
                    <li key={brand.slug} className="group flex h-24 items-center justify-center bg-white p-5">
                      <Logo brand={brand} />
                    </li>
                  ))}
                </ul>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </section>
  );
}
