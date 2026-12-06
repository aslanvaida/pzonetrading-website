import { lazy, Suspense } from 'react';
import type { QuoteCategory } from '../lib/content';
import { useLang } from '../lib/i18n';
import { asset } from '../lib/asset';
import { useIntroSettled } from '../lib/introGate';
import { ArrowSlide, CONTAINER } from './ui';
import { CornerMarks } from './ui/css-image-stacking';

// three.js loads in its own chunk, shared with the product stages.
const MotorReplacement3DShowcase = lazy(() => import('./MotorReplacement3DShowcase').then((m) => ({ default: m.MotorReplacement3DShowcase })));

const ABB_LOGO = asset('images/abb-logo.png');

/** Faint drafting grid inside the frame, fading toward the edges. */
function DraftingGrid() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgba(30,58,95,0.35)_1px,transparent_1px),linear-gradient(to_bottom,rgba(30,58,95,0.35)_1px,transparent_1px)] bg-[size:48px_48px]"
      style={{
        maskImage: 'radial-gradient(ellipse 80% 75% at 50% 50%, #000 25%, transparent 80%)',
        WebkitMaskImage: 'radial-gradient(ellipse 80% 75% at 50% 50%, #000 25%, transparent 80%)',
      }}
    />
  );
}

/** Isometric grid (30° lines) behind the section header, faded out from the centre; matches #products. */
function IsoGridBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 -top-16 bottom-0 -z-10"
      style={{
        maskImage: 'radial-gradient(ellipse 60% 70% at 50% 50%, #000 20%, transparent 75%)',
        WebkitMaskImage: 'radial-gradient(ellipse 60% 70% at 50% 50%, #000 20%, transparent 75%)',
      }}
    >
      <svg className="h-full w-full">
        <defs>
          <pattern id="pz-solutions-iso" width="55.4256" height="32" patternUnits="userSpaceOnUse">
            <path d="M0 0L55.4256 32M55.4256 0L0 32M27.7128 0V32" fill="none" stroke="#1E3A5F" strokeOpacity="0.55" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#pz-solutions-iso)" />
      </svg>
    </div>
  );
}

/**
 * Solutions: a top-level header, then Solution 01, cross-brand motor replacement. Engineering narrative and
 * manufacturer coverage on the left, the interactive replacement sequence on the right.
 */
export function SolutionsSection({ onRequestQuote }: { onRequestQuote: (id: QuoteCategory) => void }) {
  const { t } = useLang();
  const s = t.solution01;
  const settled = useIntroSettled();

  return (
    <section id="solutions" aria-labelledby="solutions-title" className="relative scroll-mt-20 border-t border-[#00AEEF]/20 bg-[#070A10]/70 pb-20 pt-24 text-[#E6EDF5] sm:pt-32 md:pb-28">
      <div className={CONTAINER}>
        {/* Section header: marks the move from the product portfolio into engineered solutions */}
        <header className="relative isolate flex flex-col items-center px-6 pb-14 text-center sm:pb-16">
          <IsoGridBackdrop />
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#00AEEF] sm:text-xs">{s.sectionEyebrow}</p>
          <h2 id="solutions-title" className="font-hook mt-5 text-3xl font-semibold leading-[1.1] tracking-[-0.02em] text-[#F8FAFC] sm:text-4xl lg:text-5xl">
            {s.sectionTitle}
          </h2>
          <p className="mt-5 max-w-[60ch] text-[15px] leading-relaxed text-[#94A8BF] md:text-base">{s.sectionSub}</p>
        </header>

        <div className="relative isolate rounded-[4px] border border-[#00AEEF]/20 bg-[#0B111E]/95 p-5 backdrop-blur-md sm:p-7 lg:p-10">
          <CornerMarks />
          <DraftingGrid />
          {/* Datum rules: a frame line inset from each edge, like a drawing border */}
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-10 h-px bg-[#00AEEF]/10 max-lg:hidden" />
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-10 h-px bg-[#00AEEF]/10 max-lg:hidden" />

          <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-12">
            <div className="flex min-w-0 flex-col items-start">
              <p className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#00AEEF] sm:text-xs">
                <span className="h-1.5 w-1.5 shrink-0 bg-[#00AEEF] shadow-[0_0_10px_rgba(0,174,239,0.6)]" aria-hidden="true" />
                {s.eyebrow}
              </p>
              <h3 id="solution01-title" className="font-hook mt-5 text-[clamp(1.6rem,3vw,2.4rem)] font-bold leading-[1.08] tracking-[-0.01em] text-[#F8FAFC]">
                {s.title}
              </h3>
              <p className="mt-5 max-w-[56ch] text-[15px] leading-relaxed text-[#9FB0C3] lg:text-base">{s.body}</p>

              <ul className="mt-7 flex w-full flex-wrap items-center gap-y-2 border-y border-white/[0.08] py-3.5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#C9D4E1]">
                {s.brands.map((b) => (
                  <li key={b} className="flex items-center not-last:after:mx-3.5 not-last:after:h-3 not-last:after:w-px not-last:after:bg-[#00AEEF]/35 not-last:after:content-['']">
                    <span dir="ltr">{b}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => onRequestQuote('replacement')}
                className="group mt-8 inline-flex h-11 items-center gap-3 rounded-[3px] bg-signal px-5 text-[14px] font-medium text-obsidian transition-colors duration-300 hover:bg-white"
              >
                {s.cta}
                <ArrowSlide />
              </button>
            </div>

            <figure className="relative min-w-0 rounded-[3px] border border-[#1E3A5F] bg-[#070A10]">
              <div className="aspect-[4/3] w-full sm:aspect-[8/5]">
                {settled && (
                  <Suspense fallback={null}>
                    <MotorReplacement3DShowcase logoUrl={ABB_LOGO} />
                  </Suspense>
                )}
              </div>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}
