import { lazy, Suspense, useEffect, useRef, useState, type ComponentType } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { PillarId, ProductDivision } from '../lib/content';
import { useLang } from '../lib/i18n';
import { ArrowSlide, CONTAINER } from './ui';
import { CornerMarks, StackingCard, StackingDeck } from './ui/css-image-stacking';
import { OemNameplate } from './products/OemNameplate';
import { asset } from '../lib/asset';
import { useIntroSettled } from '../lib/introGate';
// three.js is large: the 3D stages load in their own chunks, after the hero.
const Motor3DShowcase = lazy(() => import('./products/Motor3DShowcase').then((m) => ({ default: m.Motor3DShowcase })));
const Vfd3DShowcase = lazy(() => import('./products/Vfd3DShowcase').then((m) => ({ default: m.Vfd3DShowcase })));
const Sleevoil3DShowcase = lazy(() => import('./products/Sleevoil3DShowcase').then((m) => ({ default: m.Sleevoil3DShowcase })));

type StageProps = { caption: string; onReveal?: () => void };

/** Divisions with a 3D stage and an OEM badge. The badge's reference code is not translated. */
const SHOWCASES: Partial<Record<PillarId, {
  Stage: ComponentType<StageProps>;
  badge: { src: string; alt: string; width: number; height: number; code: string };
  /** Manufacturer site: the title links straight through to it. */
  site?: { href: string; label: string };
}>> = {
  motors: {
    Stage: Motor3DShowcase,
    badge: { src: asset('images/abb-baldor-reliance-logo-trimmed.png'), alt: 'ABB Baldor-Reliance', width: 1271, height: 347, code: 'ABB (IEC) & Baldor (NEMA)' },
  },
  vfd: {
    Stage: Vfd3DShowcase,
    badge: { src: asset('images/abb-logo.png'), alt: 'ABB', width: 342, height: 152, code: 'ABB (IEC) // LV DRIVES' },
  },
  mpt: {
    Stage: Sleevoil3DShowcase,
    badge: { src: asset('images/dodge-logo-trimmed.png'), alt: 'Dodge — an RBC company', width: 523, height: 206, code: 'DODGE // AN RBC COMPANY' },
    site: { href: 'https://dodgeindustrial.com/', label: 'dodgeindustrial.com' },
  },
};

/** Per-card sticky offset, stacking order and width: each one a step lower and a little wider. */
const DECK = [
  { position: 'stack:top-24 z-10', width: 'md:w-[92%] md:max-w-[920px]' },
  { position: 'stack:top-28 z-20', width: 'md:w-[93.5%] md:max-w-[970px]' },
  { position: 'stack:top-32 z-30', width: 'md:w-[96%] md:max-w-[1040px]' },
] as const;

const pad = (n: number) => String(n).padStart(2, '0');

/** Isometric grid (30° lines) behind the pinned header, faded out from the centre. */
function IsoGridBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10"
      style={{
        maskImage: 'radial-gradient(ellipse 60% 70% at 50% 50%, #000 20%, transparent 75%)',
        WebkitMaskImage: 'radial-gradient(ellipse 60% 70% at 50% 50%, #000 20%, transparent 75%)',
      }}
    >
      <svg className="h-full w-full">
        <defs>
          <pattern id="pz-products-iso" width="55.4256" height="32" patternUnits="userSpaceOnUse">
            <path d="M0 0L55.4256 32M55.4256 0L0 32M27.7128 0V32" fill="none" stroke="#1E3A5F" strokeOpacity="0.55" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#pz-products-iso)" />
      </svg>
    </div>
  );
}

const reducedMotion = () => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};

/** The shared primary CTA: scrolls to the RFQ form with this division selected. */
function QuoteButton({ id, label, onRequestQuote }: { id: PillarId; label: string; onRequestQuote: (id: PillarId) => void }) {
  return (
    <button
      type="button"
      onClick={() => onRequestQuote(id)}
      className="group inline-flex h-11 items-center gap-3 rounded-[3px] bg-signal px-5 text-[14px] font-medium text-obsidian transition-colors duration-300 hover:bg-white"
    >
      {label}
      <ArrowSlide />
    </button>
  );
}

/**
 * Showcase layout (DIV-01, DIV-02): the division tag and the OEM rating plate
 * share the top row, and the copy is centred on the whole card beside the 3D stage.
 */
function ShowcaseBody({ d, index, total, titleId, distributor, cta, onRequestQuote }: {
  d: ProductDivision;
  index: number;
  total: number;
  titleId: string;
  distributor: string;
  cta: string;
  onRequestQuote: (id: PillarId) => void;
}) {
  const [still] = useState(reducedMotion);
  const [shown, setShown] = useState(false);
  const settled = useIntroSettled();
  const showcase = SHOWCASES[d.id];
  if (!showcase) return null;
  const { Stage, badge, site } = showcase;
  return (
    // Desktop: the copy spans both rows and centres on the whole card, so it sits
    // midway between the card's top and bottom edges rather than beside the stage.
    // It shares column 1 with the tag, which stays pinned to the top row.
    <div data-card-body className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] md:grid-rows-[auto_auto] md:gap-x-8 md:gap-y-5 lg:gap-x-10">
      <div className="flex items-center justify-between gap-4 font-mono text-[11px] uppercase tracking-[0.16em] md:col-start-1 md:row-start-1 md:justify-start md:self-start md:pt-1">
        <span className="text-[#00AEEF]">{d.tag}</span>
        <span className="shrink-0 text-[#5B8CC2]" dir="ltr">{pad(index + 1)} / {pad(total)}</span>
      </div>
      <OemNameplate
        {...badge}
        label={distributor}
        shown={shown}
        still={still}
        className="justify-self-end md:col-start-2 md:row-start-1"
      />
      {/* Symmetric padding keeps the copy centred on the card yet always clear of the tag above it,
          even where the copy is the tallest thing in the card (tablet widths). */}
      <div className="flex min-w-0 flex-col items-start justify-center md:col-start-1 md:row-span-2 md:row-start-1 md:self-center md:py-12">
        <h3 id={titleId} className="font-hook text-[26px] font-semibold leading-[1.12] tracking-[-0.02em] text-[#F8FAFC] sm:text-[30px] lg:text-[34px]">
          {site ? (
            <a
              href={site.href}
              target="_blank"
              rel="noopener noreferrer"
              className="decoration-[#00AEEF]/0 decoration-1 underline-offset-[6px] transition-[color,text-decoration-color] duration-300 hover:text-[#7DD3FC] hover:underline hover:decoration-[#00AEEF]/70 focus-visible:underline"
            >
              {d.title}
            </a>
          ) : d.title}
        </h3>
        {d.subtitle && (
          <p className="font-hook mt-2 text-[15px] font-medium tracking-[0.01em] text-[#7DD3FC] sm:text-[17px]">{d.subtitle}</p>
        )}
        {site && (
          <a
            href={site.href}
            target="_blank"
            rel="noopener noreferrer"
            dir="ltr"
            className="group/site mt-2.5 inline-flex items-center gap-1 font-mono text-[11px] tracking-[0.12em] text-[#5B8CC2] transition-colors duration-300 hover:text-[#00AEEF]"
          >
            <span className="underline-offset-4 group-hover/site:underline">{site.label}</span>
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover/site:-translate-y-px group-hover/site:translate-x-px" strokeWidth={1.5} aria-hidden="true" />
          </a>
        )}
        <p className="mt-3 text-[14.5px] leading-relaxed text-[#9FB0C3] lg:text-[15px]">{d.body}</p>
        <div className="mt-6">
          <QuoteButton id={d.id} label={cta} onRequestQuote={onRequestQuote} />
        </div>
      </div>
      <div className="min-w-0 md:col-start-2 md:row-start-2">
        <figure className="relative rounded-[3px] border border-[#1E3A5F] bg-[#070A10]">
          <div className="aspect-[8/5] w-full">
            {settled && (
              <Suspense fallback={null}>
                <Stage caption={d.title} onReveal={() => setShown(true)} />
              </Suspense>
            )}
          </div>
        </figure>
        {d.note && (
          <p className="mt-2.5 border-t border-white/[0.07] pt-2.5 text-center font-sans text-xs tracking-[0.01em] text-[#8FA3B8]">{d.note}</p>
        )}
      </div>
    </div>
  );
}

function ProductCard({ d, index, total, cta, distributor, onRequestQuote }: {
  d: ProductDivision;
  index: number;
  total: number;
  cta: string;
  distributor: string;
  onRequestQuote: (id: PillarId) => void;
}) {
  const titleId = `div-${d.id}-title`;
  return (
    <article
      aria-labelledby={titleId}
      className="relative flex flex-col justify-center rounded-[4px] border border-[#00AEEF]/25 bg-[#0B111E]/95 p-5 text-[#E6EDF5] backdrop-blur-md sm:p-6 lg:p-8 stack:min-h-[var(--pz-card-h)]"
    >
      <CornerMarks />
      <ShowcaseBody d={d} index={index} total={total} titleId={titleId} distributor={distributor} cta={cta} onRequestQuote={onRequestQuote} />
    </article>
  );
}

/**
 * Products: the three supply divisions as a sticky deck. The header pins while the
 * cards slide over it, each stopping a step lower and a little wider than the last.
 * Nothing above this section may clip overflow, or sticky stops working.
 */
export function ProductsSection({ onRequestQuote }: { onRequestQuote: (id: PillarId) => void }) {
  const { t, lang } = useLang();
  const p = t.products;
  const ref = useRef<HTMLElement>(null);

  // One height for every card, so a stopped card never peeks out below the one that covers it.
  useEffect(() => {
    const section = ref.current;
    if (!section) return;
    const cards = [...section.querySelectorAll<HTMLElement>('article')];
    const measure = () => {
      const h = Math.max(...cards.map((card) => {
        const cs = getComputedStyle(card);
        const inner = card.querySelector<HTMLElement>('[data-card-body]');
        return (inner?.offsetHeight ?? 0) + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.borderTopWidth) * 2;
      }));
      section.style.setProperty('--pz-card-h', `${Math.ceil(h)}px`);
    };
    const ro = new ResizeObserver(measure);
    section.querySelectorAll('[data-card-body]').forEach((el) => ro.observe(el));
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [lang]);

  return (
    <section ref={ref} id="products" aria-labelledby="products-title" className="relative isolate scroll-mt-20 bg-[#070A10]/70 pb-24 pt-16 md:pb-32 md:pt-24">
      <div className={CONTAINER}>
        <header className="relative z-0 flex min-h-[30vh] flex-col items-center justify-center px-6 text-center stack:sticky stack:top-20 stack:min-h-[42vh]">
          <IsoGridBackdrop />
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#00AEEF] sm:text-xs">{p.eyebrow}</p>
          <h2 id="products-title" className="font-hook mt-5 max-w-[16ch] text-[clamp(2rem,4.4vw,3.6rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-[#F8FAFC]">
            {p.title}
          </h2>
          <p className="mt-5 max-w-[52ch] text-[15px] leading-relaxed text-[#8FA3B8] md:text-base">{p.sub}</p>
        </header>

        <StackingDeck label={p.title} className="mt-6 stack:mt-0">
          {p.divisions.map((d, i) => (
            <StackingCard key={d.id} position={DECK[i].position} width={DECK[i].width}>
              <ProductCard d={d} index={i} total={p.divisions.length} cta={p.cta} distributor={p.distributor} onRequestQuote={onRequestQuote} />
            </StackingCard>
          ))}
        </StackingDeck>
      </div>
    </section>
  );
}
