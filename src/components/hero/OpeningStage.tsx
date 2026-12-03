import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useTransform, type MotionValue } from 'framer-motion';
import { useLang } from '../../lib/i18n';
import { PowerZoneLogoIntro } from '../PowerZoneLogo';
import { handoffK, lerp, stageLogoSize, viewport } from './sequence';

export type StageMode = 'playing' | 'handoff';

interface Slot {
  cx: number;
  cy: number;
  size: number;
}

function measureSlot(): Slot | null {
  const el = document.querySelector<HTMLElement>('[data-pz-logo-slot]');
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return r.width > 0 ? { cx: r.left + r.width / 2, cy: r.top + r.height / 2, size: r.width } : null;
}

/**
 * Fixed, click-through stage. The mark is centred by flexbox on the viewport's
 * exact centre — no offsets. During the hand-off it is moved by translate and
 * resized (not scaled) toward the navbar slot, both read from the master clock,
 * so the SVG stays crisp and lands pixel-identical to the navbar mark.
 */
export function OpeningStage({ clock, mode, onSkip }: { clock: MotionValue<number>; mode: StageMode; onSkip: () => void }) {
  const { t } = useLang();
  const [vp, setVp] = useState(viewport);
  const size0 = stageLogoSize(vp.w, vp.h);
  const live = useRef({ vp, size0, slot: null as Slot | null });
  live.current.vp = vp;
  live.current.size0 = size0;

  useEffect(() => {
    const onResize = () => setVp(viewport());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // The slot is laid out (visibility only) before the hand-off; measure as it begins.
  useEffect(() => {
    if (mode === 'handoff') live.current.slot = measureSlot();
  }, [mode]);

  const size = useTransform(clock, (v) => {
    const { slot, size0: s0 } = live.current;
    return slot ? lerp(s0, slot.size, handoffK(v)) : s0;
  });
  const x = useTransform(clock, (v) => {
    const { slot, vp: p } = live.current;
    return slot ? lerp(0, slot.cx - p.w / 2, handoffK(v)) : 0;
  });
  const y = useTransform(clock, (v) => {
    const { slot, vp: p } = live.current;
    return slot ? lerp(0, slot.cy - p.h / 2, handoffK(v)) : 0;
  });

  return (
    <div className="pointer-events-none fixed inset-0 z-[90] flex items-center justify-center">
      <motion.div aria-hidden="true" data-pz-stage-logo="" className="shrink-0" style={{ width: size, height: size, x, y }}>
        <PowerZoneLogoIntro clock={clock} hairline={200 / size0} className="block h-full w-full" />
      </motion.div>

      <AnimatePresence>
        {mode === 'playing' && (
          <motion.div
            key="controls"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="pointer-events-auto absolute end-5 top-5 font-mono text-[10px] uppercase tracking-[0.16em] md:end-10"
          >
            <button type="button" onClick={onSkip} className="text-white/60 underline underline-offset-4 transition-colors hover:text-white">
              {t.intro.skip}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
