import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useTransform, type MotionValue } from 'framer-motion';
import { useLang } from '../../lib/i18n';
import { PowerZoneLogoIntro } from '../PowerZoneLogo';
import { handoffK, lerp, stageLogoSize, viewport } from './sequence';

export type StageMode = 'playing' | 'handoff';

interface Slot {
  /** Offset from the stage's own centre to the navbar slot's centre. */
  dx: number;
  dy: number;
  size: number;
}

/**
 * Measures the live navbar slot against the stage's live centre. Both come from
 * getBoundingClientRect, so mobile toolbars (dvh vs. svh) and the header's own
 * padding are accounted for rather than assumed from the viewport size.
 */
function measureSlot(stage: HTMLElement | null): Slot | null {
  const el = document.querySelector<HTMLElement>('[data-pz-logo-slot]');
  if (!el || !stage) return null;
  const r = el.getBoundingClientRect();
  const o = stage.getBoundingClientRect();
  if (r.width <= 0 || o.width <= 0) return null;
  return { dx: r.left + r.width / 2 - (o.left + o.width / 2), dy: r.top + r.height / 2 - (o.top + o.height / 2), size: r.width };
}

/**
 * Fixed, click-through stage. The mark is centred by flexbox on the viewport's
 * exact centre — no offsets. During the hand-off it moves toward the navbar slot
 * by translate3d + scale only, both read from the master clock: compositor-only
 * properties, so the glide never triggers layout or paint. It lands exactly on
 * the slot's box, where the navbar's own mark takes over.
 */
export function OpeningStage({ clock, mode, onSkip }: { clock: MotionValue<number>; mode: StageMode; onSkip: () => void }) {
  const { t } = useLang();
  const [vp, setVp] = useState(viewport);
  const size0 = stageLogoSize(vp.w, vp.h);
  const stageRef = useRef<HTMLDivElement>(null);
  const live = useRef({ size0, slot: null as Slot | null });
  live.current.size0 = size0;

  useEffect(() => {
    const onResize = () => setVp(viewport());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // The slot is laid out (visibility only) before the hand-off; measure as it begins.
  useEffect(() => {
    if (mode === 'handoff') live.current.slot = measureSlot(stageRef.current);
  }, [mode]);

  const scale = useTransform(clock, (v) => {
    const { slot, size0: s0 } = live.current;
    return slot ? lerp(1, slot.size / s0, handoffK(v)) : 1;
  });
  const x = useTransform(clock, (v) => {
    const { slot } = live.current;
    return slot ? lerp(0, slot.dx, handoffK(v)) : 0;
  });
  const y = useTransform(clock, (v) => {
    const { slot } = live.current;
    return slot ? lerp(0, slot.dy, handoffK(v)) : 0;
  });

  return (
    // Dynamic viewport height: on phones the mark sits on the centre of what is
    // actually visible, not of a box that runs under the browser's toolbars.
    <div ref={stageRef} className="pointer-events-none fixed inset-0 z-[90] flex h-dvh min-h-[100dvh] w-full flex-col items-center justify-center px-6">
      <motion.div
        aria-hidden="true"
        data-pz-stage-logo=""
        className="shrink-0"
        style={{ width: size0, height: size0, x, y, scale, willChange: 'transform, opacity' }}
      >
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
