import type { Transition, Variants } from 'framer-motion';

/** Weighted, mechanical ease — fast out, long precise settle. No springs-with-bounce. */
export const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const tween = (duration = 0.7, delay = 0): Transition => ({ duration, ease: EASE, delay });

export const VIEWPORT = { once: true, margin: '-80px' } as const;

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: tween(0.8) },
};

export const fade: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: tween(0.8) },
};

export const stagger = (staggerChildren = 0.08, delayChildren = 0): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren, delayChildren } },
});

/** Overdamped spring: critically settles, never overshoots. */
export const MECHANICAL_SPRING = { stiffness: 260, damping: 30, mass: 0.6 } as const;
