import { cubicBezier } from 'framer-motion';

/**
 * One master timeline (seconds) for the opening. A single MotionValue runs
 * 0 → END; every layer derives its state from it.
 *
 *  Phase 1  0.00–1.45  slow, deliberate convergence; spokes feed the wireframe
 *  Phase 2  1.20–2.10  fills materialise at ~80% trace; cube drops and locks
 *                      into its socket at 1.35s;
 *                      wireframe dissolves, background settles to ambient
 *  Phase 3  2.00–2.90  mark glides into the navbar slot while the hero reveals
 */

export const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];
/** Unhurried curve for the Phase 1 build-up. */
export const SLOW_CURVE: [number, number, number, number] = [0.16, 1, 0.3, 1];
/** Accelerating drop that stops dead on the lock — the impact is the last frame. */
export const DROP_CURVE: [number, number, number, number] = [0.55, 0, 0.85, 0.35];

export const ease = cubicBezier(...EASE_CURVE);
export const easeSlow = cubicBezier(...SLOW_CURVE);
export const easeDrop = cubicBezier(...DROP_CURVE);

export const T = {
  END: 2.9,
  // Phase 1
  SPOKE_HEAD: [0, 0.85],
  SPOKE_TAIL: [0.2, 1.05],
  RINGS: [0, 1.3],
  WIRE: [0.3, 1.45],
  WIRE_SPAN: 0.7,
  WIRE_STAGGER: 0.08,
  // Phase 2
  FILL: [1.2, 1.75],
  CUBE: [1.2, 1.35],
  CUBE_FADE: [1.2, 1.28],
  WIRE_OUT: [1.45, 2.0],
  SETTLE: [1.3, 2.1],
  GLOW_IN: [1.2, 1.8],
  // Phase 3
  HANDOFF: 2.0,
} as const;

export const FRAME_MS = 700;
export const INTRO_STORAGE_KEY = 'pz.intro';

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const progress = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** Eased 0→1 for the hand-off window (Phase 3). */
export const handoffK = (t: number) => ease(progress(t, T.HANDOFF, T.END));

/** Layout viewport (excludes classic scrollbars), the frame every layer centres on. */
export function viewport() {
  const el = document.documentElement;
  return { w: el.clientWidth, h: el.clientHeight };
}

/** On-stage logo size (px). Shared by the overlay and the canvas so their geometry agrees. */
export function stageLogoSize(w: number, h: number) {
  return Math.round(Math.min(184, Math.max(112, Math.min(w, h) * 0.24)));
}
