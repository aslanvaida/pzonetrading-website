import { useEffect, useMemo, useRef, useState } from 'react';

type Part = { text: string; accent?: boolean };

const LINE_CLASS = [
  // Line 1 sets up the punchline: smaller, lighter.
  'text-[min(2.15rem,9vw)] font-medium leading-[1.1] tracking-[-0.02em] text-[#CBD5E1] sm:text-[2.75rem] lg:text-[3.25rem]',
  // Phones: line 2 tracks the viewport so it and its cursor always fit on one line.
  'text-[min(2.75rem,10vw)] font-semibold leading-[1.14] tracking-[-0.025em] text-[#F8FAFC] pb-2 sm:text-[3.65rem] lg:text-[4.35rem] xl:text-[4.65rem]',
];
/** ms per character, per line, and the beat between the lines. */
const SPEED = [58, 68];
const BEAT = 280;
const START_DELAY = 180;

/** User-perceived characters, so a combining mark never shows on its own. */
function graphemes(s: string): string[] {
  const Seg = (Intl as unknown as { Segmenter?: new (l?: string, o?: { granularity: 'grapheme' }) => { segment: (s: string) => Iterable<{ segment: string }> } }).Segmenter;
  if (Seg) return [...new Seg(undefined, { granularity: 'grapheme' }).segment(s)].map((g) => g.segment);
  return Array.from(s);
}

/**
 * Two-line hero headline that types itself out once `start` turns true. A hidden
 * ghost of the finished headline holds the layout, so nothing below ever moves.
 * Each segment is sliced inside one span, so Arabic letters keep joining as they appear.
 */
export function TypewriterHeadline({ lines, start, instant, onStart, className = '' }: {
  lines: Part[][];
  start: boolean;
  /** Show the finished headline at once (reduced motion). */
  instant: boolean;
  onStart?: () => void;
  className?: string;
}) {
  const chars = useMemo(() => lines.map((line) => line.map((p) => graphemes(p.text))), [lines]);
  const lengths = chars.map((line) => line.reduce((n, p) => n + p.length, 0));
  const total = lengths[0] + lengths[1];
  const [typed, setTyped] = useState(instant ? total : 0);
  const onStartRef = useRef(onStart);
  onStartRef.current = onStart;

  useEffect(() => {
    if (instant) {
      setTyped(total);
      return;
    }
    if (!start) {
      setTyped(0);
      return;
    }
    let n = 0;
    let timer = window.setTimeout(function step() {
      if (n === 0) onStartRef.current?.();
      n += 1;
      setTyped(n);
      if (n >= total) return;
      const nextLine = n < lengths[0] ? 0 : 1;
      timer = window.setTimeout(step, n === lengths[0] ? BEAT : SPEED[nextLine]);
    }, START_DELAY);
    return () => window.clearTimeout(timer);
  }, [start, instant, total, lengths[0]]);

  const done = typed >= total;
  const full = lines.map((line) => line.map((p) => p.text).join('')).join(' ');

  const cursor = (ghost: boolean) => (
    <span
      aria-hidden="true"
      className={`ms-1.5 inline-block h-[0.78em] w-[3px] align-baseline ${
        ghost ? '' : `bg-[#00AEEF] shadow-[0_0_12px_rgba(0,174,239,0.85)] ${done ? 'pz-caret' : ''}`
      }`}
    />
  );

  // Ghost and live copy share this renderer, so their line boxes are always
  // identical and nothing below the headline can shift.
  const render = (ghost: boolean) => {
    let budget = ghost ? total : typed;
    return lines.map((line, li) => {
      // On line 1 until line 2 gets its first character; hidden before typing starts.
      // The ghost always reserves the cursor's width at the end of each line.
      const cursorHere = ghost || (typed > 0 && (li === 0 ? typed <= lengths[0] : typed > lengths[0]));
      const shownParts = line.map((p, pi) => {
        const g = chars[li][pi];
        const shown = Math.max(0, Math.min(g.length, budget));
        budget -= shown;
        return shown ? (shown === g.length ? p.text : g.slice(0, shown).join('')) : '';
      });
      const last = shownParts.reduce((k, text, i) => (text ? i : k), -1);
      const parts = line.map((p, pi) => {
        const text = shownParts[pi];
        if (!text) return null;
        // The cursor shares a no-wrap box with the text it follows, so it can never drop a line.
        const tail = pi === last && cursorHere ? cursor(ghost) : null;
        // Solid colour and text-shadow only: text masks (bg-clip-text) and filters are
        // clipped to the font's descent metric on macOS, which cut off the g.
        return p.accent ? (
          <span key={pi} className="whitespace-nowrap text-[#00AEEF] [text-shadow:0_0_26px_rgba(0,174,239,0.28)]">
            <span className="whitespace-pre">{text}</span>
            {tail}
          </span>
        ) : (
          <span key={pi} className="whitespace-pre">{text}{tail}</span>
        );
      });
      return (
        <span key={li} className={`block ${LINE_CLASS[li]}`}>
          {parts}
          {/* Holds the line's height before its first character arrives */}
          {last < 0 && <span className="inline-block w-0">&#8203;</span>}
        </span>
      );
    });
  };

  return (
    <h1 className={`font-hook ${className}`}>
      <span className="sr-only">{full}</span>
      <span aria-hidden="true" className="relative block">
        <span className="pointer-events-none invisible block select-none">{render(true)}</span>
        <span className="absolute inset-0">{render(false)}</span>
      </span>
    </h1>
  );
}
