import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Pure-CSS stacking deck: every card is `position: sticky` with its own top offset,
 * so each one slides over the last and leaves a stepped edge showing above it.
 *
 * Sticky needs every ancestor to scroll with the page: no `overflow: hidden | clip`
 * anywhere above the deck. Stacking only switches on for the `stack` variant (wide
 * and tall enough for a whole card to fit under its offset); below that the cards
 * sit in a plain column. The trailing spacer is real content, not padding: sticky
 * only travels inside its parent's content box, and the last card needs room to
 * settle before the deck releases.
 */
export function StackingDeck({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <ol aria-label={label} className={cn("relative flex list-none flex-col gap-6 stack:gap-[18vh] stack:after:block stack:after:h-[22vh] stack:after:content-['']", className)}>
      {children}
    </ol>
  );
}

export interface StackingCardProps {
  children: ReactNode;
  /** Sticky offset and stacking order, e.g. `stack:top-28 z-20`. Literal classes so Tailwind sees them. */
  position: string;
  /** Card width, e.g. `md:w-[93.5%] md:max-w-[970px]`; wider cards cover the edges of the ones below. */
  width: string;
  className?: string;
}

export function StackingCard({ children, position, width, className }: StackingCardProps) {
  return (
    <li className={cn('relative stack:sticky', position)}>
      <div className={cn('relative mx-auto w-full shadow-[0_-14px_34px_rgba(3,6,14,0.9)]', width, className)}>{children}</div>
    </li>
  );
}

/** Small CAD registration crosses for the four corners of a card or frame. */
export function CornerMarks({ className }: { className?: string }) {
  const base = 'pointer-events-none absolute h-3 w-3';
  const cross = (
    <svg viewBox="0 0 12 12" className="h-full w-full" aria-hidden="true">
      <path d="M6 0V12M0 6H12" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
  return (
    <span aria-hidden="true" className={cn('text-[#00AEEF]/70', className)}>
      <span className={cn(base, '-left-1.5 -top-1.5')}>{cross}</span>
      <span className={cn(base, '-right-1.5 -top-1.5')}>{cross}</span>
      <span className={cn(base, '-bottom-1.5 -left-1.5')}>{cross}</span>
      <span className={cn(base, '-bottom-1.5 -right-1.5')}>{cross}</span>
    </span>
  );
}
