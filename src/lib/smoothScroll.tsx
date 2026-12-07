import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ReactLenis, useLenis } from 'lenis/react';
import 'lenis/dist/lenis.css';

const prefersReduced = () => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};

type LenisInstance = NonNullable<ReturnType<typeof useLenis>>;

/**
 * Glide to an element through Lenis. Lenis measures element targets from its own
 * internal position, which can lag the real one after a native jump (scrollbar
 * drag, keyboard paging) and land the glide short. So: resync it to the real
 * scroll position first, then aim at an absolute pixel target.
 */
function glideTo(lenis: LenisInstance, el: HTMLElement) {
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  const y = el.getBoundingClientRect().top + window.scrollY - margin;
  lenis.scrollTo(window.scrollY, { immediate: true, force: true });
  lenis.scrollTo(Math.max(0, y), { duration: 1.2, force: true });
}

/** Routes same-page `#id` links through Lenis so anchor jumps glide like the wheel does. */
function AnchorLinks() {
  const lenis = useLenis();
  useEffect(() => {
    if (!lenis) return;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a[href^="#"]');
      const id = a?.getAttribute('href')?.slice(1);
      // The skip link keeps its native jump so focus moves into <main>.
      if (!id || id === 'main') return;
      const target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      // A link in an overlay that paused scrolling (the mobile menu) closes it: resume
      // now, since resuming later resets Lenis and would cancel the glide mid-flight.
      if (lenis.isStopped && a?.closest('[data-resume-scroll]')) lenis.start();
      glideTo(lenis, target);
      if (window.location.hash !== `#${id}`) window.history.pushState(null, '', `#${id}`);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [lenis]);
  return null;
}

/**
 * Smooth wheel scrolling for the whole page. Left out entirely for reduced motion,
 * where the browser's own scrolling is used.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const [enabled] = useState(() => !prefersReduced());
  if (!enabled) return <>{children}</>;
  return (
    <ReactLenis root options={{ lerp: 0.09, smoothWheel: true, allowNestedScroll: true }}>
      <AnchorLinks />
      {children}
    </ReactLenis>
  );
}

/** Scrolls to a section by id: through Lenis when it is running, natively otherwise. */
export function useScrollToId() {
  const lenis = useLenis();
  return useCallback(
    (id: string) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (lenis) glideTo(lenis, el);
      else el.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'start' });
    },
    [lenis],
  );
}

/** Pauses smooth scrolling while `paused` (intro lock, open menus). */
export function usePauseScroll(paused: boolean) {
  const lenis = useLenis();
  useEffect(() => {
    if (!lenis) return;
    if (paused) lenis.stop();
    else lenis.start();
  }, [lenis, paused]);
}

export { useLenis };
