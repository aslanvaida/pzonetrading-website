import { useId } from 'react';
import { motion, useTransform, type MotionValue } from 'framer-motion';
import { T, ease, easeDrop, easeSlow } from './hero/sequence';

/**
 * Power Zone Trading Est. isometric mark on a true 30° isometric grid.
 *
 * Geometry is authored around the hexagon centre (0, 0) with circumradius 100,
 * so the shape spans x ±86.6, y ±100. The bounding box is computed from the
 * path data below and the single geometry group is translated so its centre
 * lands on exactly (100, 100) of a square 0 0 200 200 viewBox. Wireframe and
 * fills render the *same* path strings inside that one group — zero offset.
 *
 *  outer-frame  hexagonal "P" shell — lit cyan faces, shaded indigo walls
 *  inner-cube   nested cube in the upper counter — cyan top, indigo sides
 *  wireframe    hairline cyan outline of both, for the trace-in
 */

const FRAME = {
  top: 'M-86.6 -50 L0 -100 L86.6 -50 L58.9 -34 L0 -68 L-58.9 -34 Z',
  stem: 'M-86.6 -50 L-58.9 -34 L-58.9 100 L-86.6 84 Z',
  right: 'M86.6 -50 L86.6 50 L58.9 34 L58.9 -34 Z',
  arm: 'M86.6 50 L14 91.9 L14 59.9 L58.9 34 Z',
  block: 'M-24 38 L14 59.9 L14 91.9 L-24 70 Z',
} as const;

const CUBE = {
  top: 'M-24 -22 L7.2 -40 L38.4 -22 L7.2 -4 Z',
  left: 'M-24 -22 L7.2 -4 L7.2 32 L-24 14 Z',
  right: 'M7.2 -4 L38.4 -22 L38.4 14 L7.2 32 Z',
} as const;

/** Exact bounding box of every path (absolute M/L commands only). */
function boundsOf(paths: readonly string[]) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const d of paths) {
    const n = (d.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    for (let i = 0; i + 1 < n.length; i += 2) {
      minX = Math.min(minX, n[i]);
      maxX = Math.max(maxX, n[i]);
      minY = Math.min(minY, n[i + 1]);
      maxY = Math.max(maxY, n[i + 1]);
    }
  }
  return { minX, minY, width: maxX - minX, height: maxY - minY };
}

export const LOGO_BOUNDS = boundsOf([...Object.values(FRAME), ...Object.values(CUBE)]);
const VIEW = 200;
const TX = VIEW / 2 - (LOGO_BOUNDS.minX + LOGO_BOUNDS.width / 2);
const TY = VIEW / 2 - (LOGO_BOUNDS.minY + LOGO_BOUNDS.height / 2);
const CENTRE = `translate(${TX} ${TY})`;
export const LOGO_VIEWBOX = `0 0 ${VIEW} ${VIEW}`;
/** Hexagon circumradius as a fraction of the rendered logo size. */
export const LOGO_HEX_RADIUS = 100 / VIEW;

const CYAN = '#00AEEF';
/** Animated SVG groups transform about their own centre, never the (0,0) corner. */
const CENTRED = { transformBox: 'fill-box', transformOrigin: 'center' } as const;

function useLogoIds() {
  const base = `pz${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return {
    lit: `${base}-lit`,
    arm: `${base}-arm`,
    wall: `${base}-wall`,
    deep: `${base}-deep`,
    cubeTop: `${base}-ct`,
    cubeLeft: `${base}-cl`,
    cubeRight: `${base}-cr`,
  };
}
type LogoIds = ReturnType<typeof useLogoIds>;

function Gradients({ ids }: { ids: LogoIds }) {
  const lin = (id: string, from: string, to: string, vertical = false) => (
    <linearGradient id={id} x1="0" y1="0" x2={vertical ? 0 : 1} y2="1">
      <stop offset="0" stopColor={from} />
      <stop offset="1" stopColor={to} />
    </linearGradient>
  );
  return (
    <>
      {lin(ids.lit, '#00AEEF', '#1F6BCF')}
      {lin(ids.arm, '#168FE0', '#2E4AB6')}
      {lin(ids.wall, '#2A63CC', '#2E3192', true)}
      {lin(ids.deep, '#2E3192', '#1F2270', true)}
      {lin(ids.cubeTop, '#4CCBF7', '#00AEEF')}
      {lin(ids.cubeLeft, '#3644B4', '#2E3192', true)}
      {lin(ids.cubeRight, '#2E3192', '#1D206A', true)}
    </>
  );
}

function FrameFaces({ ids }: { ids: LogoIds }) {
  return (
    <>
      <path d={FRAME.stem} fill={`url(#${ids.wall})`} />
      <path d={FRAME.right} fill={`url(#${ids.deep})`} />
      <path d={FRAME.block} fill={`url(#${ids.deep})`} />
      <path d={FRAME.arm} fill={`url(#${ids.arm})`} />
      <path d={FRAME.top} fill={`url(#${ids.lit})`} />
    </>
  );
}

function CubeFaces({ ids }: { ids: LogoIds }) {
  return (
    <>
      <path d={CUBE.left} fill={`url(#${ids.cubeLeft})`} />
      <path d={CUBE.right} fill={`url(#${ids.cubeRight})`} />
      <path d={CUBE.top} fill={`url(#${ids.cubeTop})`} />
    </>
  );
}

/** Static full-colour mark — navbar, footer. */
export function PowerZoneLogo({ className = '', title }: { className?: string; title?: string }) {
  const ids = useLogoIds();
  return (
    <svg
      viewBox={LOGO_VIEWBOX}
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      shapeRendering="geometricPrecision"
    >
      <defs>
        <Gradients ids={ids} />
      </defs>
      <g transform={CENTRE}>
        <g data-layer="outer-frame">
          <FrameFaces ids={ids} />
        </g>
        <g data-layer="inner-cube">
          <CubeFaces ids={ids} />
        </g>
      </g>
    </svg>
  );
}

function WirePath({ d, clock, from, to }: { d: string; clock: MotionValue<number>; from: number; to: number }) {
  const pathLength = useTransform(clock, [from, to], [0, 1], { ease: easeSlow });
  return <motion.path d={d} style={{ pathLength }} />;
}

/**
 * Animated mark, fully driven by the opening's master clock (seconds).
 * `hairline` is the stroke width in viewBox units that renders as 1 CSS px.
 */
export function PowerZoneLogoIntro({ clock, hairline, className = '' }: {
  clock: MotionValue<number>;
  hairline: number;
  className?: string;
}) {
  const ids = useLogoIds();
  const fill = useTransform(clock, [...T.FILL], [0, 1], { ease });
  const wireOpacity = useTransform(clock, [...T.WIRE_OUT], [1, 0], { ease });
  // Accelerates and stops dead in its socket — a decisive lock.
  const cubeY = useTransform(clock, [...T.CUBE], [-12, 0], { ease: easeDrop });
  const cubeOpacity = useTransform(clock, [...T.CUBE_FADE], [0, 1]);

  const [w0, w1] = T.WIRE;
  const frameKeys = ['top', 'stem', 'right', 'arm', 'block'] as const;
  const cubeKeys = ['top', 'left', 'right'] as const;
  const span = T.WIRE_SPAN; // each stroke draws over WIRE_SPAN, staggered across the WIRE window
  const step = T.WIRE_STAGGER;

  return (
    <svg viewBox={LOGO_VIEWBOX} className={`overflow-visible ${className}`} aria-hidden="true" shapeRendering="geometricPrecision">
      <defs>
        <Gradients ids={ids} />
      </defs>
      <g transform={CENTRE}>
        <motion.g data-layer="outer-frame" style={{ ...CENTRED, opacity: fill }}>
          <FrameFaces ids={ids} />
        </motion.g>

        {/* The cube drops along the pure vertical axis into its traced socket. */}
        <motion.g data-layer="inner-cube" style={{ ...CENTRED, y: cubeY, opacity: cubeOpacity }}>
          <CubeFaces ids={ids} />
        </motion.g>

        <motion.g
          data-layer="wireframe"
          fill="none"
          stroke={CYAN}
          strokeWidth={hairline}
          strokeLinejoin="round"
          style={{ ...CENTRED, opacity: wireOpacity }}
        >
          {frameKeys.map((k, i) => {
            const from = w0 + i * step;
            return <WirePath key={k} d={FRAME[k]} clock={clock} from={from} to={from + span} />;
          })}
          {cubeKeys.map((k, i) => {
            const from = w1 - span - (cubeKeys.length - 1 - i) * step;
            return <WirePath key={`c-${k}`} d={CUBE[k]} clock={clock} from={from} to={from + span} />;
          })}
        </motion.g>
      </g>
    </svg>
  );
}
