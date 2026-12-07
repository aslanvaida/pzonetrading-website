import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { useLang } from '../lib/i18n';
import { usePauseScroll } from '../lib/smoothScroll';
import { EASE, tween } from '../lib/motion';
import { ArrowSlide, CONTAINER, LangSwitch, Logo } from './ui';

const SECTIONS = ['home', 'about', 'products', 'solutions', 'brands', 'contact'] as const;
type SectionId = (typeof SECTIONS)[number];
type BarMode = 'top' | 'dark' | 'light';

function computeMode(y: number): BarMode {
  if (y < 24) return 'top';
  const heroH = document.getElementById('home')?.offsetHeight ?? window.innerHeight;
  return y < heroH - 72 ? 'dark' : 'light';
}

/** `key` re-observes when it changes: replaying the intro remounts the hero element. */
function useActiveSection(key: unknown): SectionId {
  const [active, setActive] = useState<SectionId>('home');
  useEffect(() => {
    const els = SECTIONS.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => !!el);
    // The footer closes the Contact section, so it keeps Contact lit at the bottom of the page.
    const footer = document.querySelector('footer');
    if (footer) els.push(footer);
    // Track everything inside the band, not just what entered it last: a tall section
    // (the sticky products deck) can stay in the band while a neighbour flickers in and out.
    const inBand = new Set<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) inBand.add(e.target);
          else inBand.delete(e.target);
        }
        const ids = new Set([...inBand].map((el) => (el === footer ? 'contact' : el.id)));
        const current = SECTIONS.filter((id) => ids.has(id)).pop();
        if (current) setActive(current);
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [key]);
  return active;
}

export function Navbar({ hidden = false, markHidden = false }: { hidden?: boolean; markHidden?: boolean }) {
  const { t } = useLang();
  const { scrollY } = useScroll();
  const [mode, setMode] = useState<BarMode>('top');
  const [open, setOpen] = useState(false);
  const active = useActiveSection(hidden);
  usePauseScroll(open);

  useEffect(() => setMode(computeMode(window.scrollY)), []);
  useMotionValueEvent(scrollY, 'change', (y) => setMode(computeMode(y)));

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const onDark = mode !== 'light' || open;
  const links = SECTIONS.map((id) => ({ id, label: t.nav[id] }));

  const bar =
    open || mode === 'top'
      ? 'border-transparent bg-transparent'
      : mode === 'dark'
        ? 'border-white/10 bg-obsidian/70 backdrop-blur-md backdrop-saturate-150'
        : 'border-hairline bg-canvas/80 backdrop-blur-md backdrop-saturate-150';

  return (
    <header
      aria-hidden={hidden || undefined}
      className={`fixed inset-x-0 top-0 z-50 border-b ${bar} ${onDark ? 'text-white' : 'text-ink'}`}
      style={{
        // Arrives during the hand-off while the logo glides into its slot.
        opacity: hidden ? 0 : 1,
        visibility: hidden ? 'hidden' : 'visible',
        transition: [
          `opacity 0.8s cubic-bezier(0.215,0.61,0.355,1) ${hidden ? '0s' : '0.2s'}`,
          `visibility 0s linear ${hidden ? '1s' : '0s'}`,
          'background-color 500ms var(--ease-industrial)',
          'border-color 500ms var(--ease-industrial)',
          'color 500ms var(--ease-industrial)',
        ].join(', '),
      }}
    >
      <nav aria-label="Main" className={`${CONTAINER} flex h-[68px] items-center justify-between gap-6`}>
        <Logo slot markHidden={markHidden} />

        <ul className="hidden items-center gap-6 whitespace-nowrap xl:flex xl:gap-8">
          {links.map((l) => {
            const isActive = active === l.id;
            return (
              <li key={l.id}>
                <a
                  href={`#${l.id}`}
                  aria-current={isActive ? 'true' : undefined}
                  className={`relative block py-2 text-[14px] transition-colors duration-300 ${
                    isActive
                      ? onDark ? 'text-white' : 'text-ink'
                      : onDark ? 'text-white/60 hover:text-white' : 'text-muted hover:text-ink'
                  }`}
                >
                  {l.label}
                  {isActive && (
                    <motion.span
                      layoutId="nav-indicator"
                      transition={{ duration: 0.5, ease: EASE }}
                      className="absolute inset-x-0 -bottom-px h-px bg-signal"
                    />
                  )}
                </a>
              </li>
            );
          })}
        </ul>

        <div className="hidden shrink-0 items-center gap-3 whitespace-nowrap xl:flex">
          <LangSwitch id="desktop" tone={onDark ? 'dark' : 'light'} />
          <a
            href="#contact"
            className={`group inline-flex h-10 items-center gap-2.5 rounded-[3px] px-4 text-[14px] font-medium transition-colors duration-300 ${
              onDark ? 'bg-signal text-obsidian hover:bg-white' : 'bg-signal-deep text-white hover:bg-obsidian'
            }`}
          >
            {t.nav.cta}
            <ArrowSlide />
          </a>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? t.nav.close : t.nav.menu}
          className={`-me-2 inline-flex h-10 w-10 items-center justify-center rounded-[3px] xl:hidden ${onDark ? 'text-white' : 'text-ink'}`}
        >
          {open ? <X className="h-5 w-5" strokeWidth={1.5} /> : <Menu className="h-5 w-5" strokeWidth={1.5} />}
        </button>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            data-resume-scroll
            key="mobile-menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={tween(0.35)}
            className="fixed inset-x-0 bottom-0 top-[68px] -z-10 overflow-y-auto bg-obsidian text-white xl:hidden"
          >
            <div className={`${CONTAINER} flex min-h-full flex-col justify-between gap-10 pb-10 pt-6`}>
              <motion.ul
                initial="hidden"
                animate="show"
                variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.05 } } }}
                className="border-t border-white/10"
              >
                {links.map((l, i) => (
                  <motion.li
                    key={l.id}
                    variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: tween(0.6) } }}
                    className="border-b border-white/10"
                  >
                    <a
                      href={`#${l.id}`}
                      onClick={() => setOpen(false)}
                      className="flex items-baseline gap-4 whitespace-nowrap py-4 font-display text-2xl font-medium tracking-[-0.02em]"
                    >
                      <span className="font-mono text-[11px] tracking-[0.18em] text-signal">0{i + 1}</span>
                      {l.label}
                    </a>
                  </motion.li>
                ))}
              </motion.ul>
              <div className="flex flex-col gap-4">
                <div className="flex">
                  <LangSwitch id="mobile" tone="dark" />
                </div>
                <a
                  href="#contact"
                  onClick={() => setOpen(false)}
                  className="group inline-flex h-12 items-center justify-between rounded-[3px] bg-signal px-5 font-medium text-obsidian"
                >
                  {t.nav.cta}
                  <ArrowSlide />
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
