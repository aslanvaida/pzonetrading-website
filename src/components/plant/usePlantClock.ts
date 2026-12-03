import { useContext, useEffect, useRef } from 'react';
import { PlantContext } from './primitives';

/**
 * Calls `frame` with plant time (s) on every animation frame while running; draws one
 * still frame otherwise. Plant time runs at the shared load rate, so a surge speeds
 * the machines up without making them jump.
 */
export function usePlantClock(running: boolean, frame: (t: number) => void) {
  const { rate } = useContext(PlantContext);
  const ref = useRef(frame);
  ref.current = frame;
  const clock = useRef({ t: performance.now() / 1000, at: performance.now() });
  useEffect(() => {
    ref.current(clock.current.t);
    if (!running) return;
    clock.current.at = performance.now();
    let raf = requestAnimationFrame(function tick(now) {
      const c = clock.current;
      c.t += ((now - c.at) / 1000) * rate.current;
      c.at = now;
      ref.current(c.t);
      raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
  }, [running, rate]);
}
