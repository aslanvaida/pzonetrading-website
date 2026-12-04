import { lazy, Suspense } from 'react';
import type { QuoteCategory } from '../lib/content';
import { useLang } from '../lib/i18n';
import { asset } from '../lib/asset';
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

/**
 * Solutions: Solution 01, cross-brand motor replacement. Engineering narrative and
 * manufacturer coverage on the left, the interactive replacement sequence on the right.
 */
export function SolutionsSection({ onRequestQuote }: { onRequestQuote: (id: QuoteCategory) => void }) {
  const { t } = useLang();
  const s = t.solution01;

  return (
    <section id="solutions" aria-labelledby="solution01-title" className="relative scroll-mt-20 bg-[#070A10]/70 py-20 text-[#E6EDF5] md:py-28">
      <div className={CONTAINER}>
        <div className="relative isolate rounded-[4px] border border-[#1E3A5F]/80 bg-[#0B111E]/80 p-5 backdrop-blur-md sm:p-7 lg:p-10">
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
              <h2 id="solution01-title" className="font-hook mt-5 text-[clamp(1.75rem,3.4vw,2.75rem)] font-bold leading-[1.08] tracking-[-0.01em] text-[#F8FAFC]">
                {s.title}
              </h2>
              <p className="mt-5 max-w-[56ch] text-[15px] leading-relaxed text-[#9FB0C3] lg:text-base">{s.body}</p>

              <ul className="mt-7 flex w-full flex-wrap items-center gap-y-2 border-y border-white/[0.08] py-3.5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#C9D4E1]">
                {s.brands.map((b) => (
                  <li key={b} className="flex items-center after:mx-3 after:h-3 after:w-px after:bg-[#00AEEF]/35 after:content-['']">
                    <span dir="ltr">{b}</span>
                  </li>
                ))}
                <li className="text-[#7D8FA5]">{s.brandsMore}</li>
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
                <Suspense fallback={null}>
                  <MotorReplacement3DShowcase logoUrl={ABB_LOGO} />
                </Suspense>
              </div>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}
