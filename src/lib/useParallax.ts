import { useEffect } from 'react';
import { useReducedMotion, useSpring } from 'framer-motion';

/** Damped pointer offset, ±`max` px per axis. Off for touch and reduced motion. */
export function useParallax(max: number) {
  const reduce = useReducedMotion();
  const spring = { stiffness: 60, damping: 20, mass: 0.8 };
  const x = useSpring(0, spring);
  const y = useSpring(0, spring);

  useEffect(() => {
    if (reduce || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const onMove = (e: PointerEvent) => {
      x.set((e.clientX / window.innerWidth - 0.5) * 2 * max);
      y.set((e.clientY / window.innerHeight - 0.5) * 2 * max);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [reduce, max, x, y]);

  return { x, y };
}
