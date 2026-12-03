import { createContext, useContext, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import type { EquipmentId } from './equipmentData';
import { C30, boxPts, hull, onCircle, path2, path3, pt, r1, range, ringPts, type Axis, type V2, type V3 } from './iso';

// ── Tones ──────────────────────────────────────────────────────────────────

export interface Tone { line: string; hi: string; top: string; front: string; side: string; body: string }
/** Surrounding infrastructure. */
export const A: Tone = { line: '#1E3A5F', hi: '#2F659E', top: '#142150', front: '#0C1432', side: '#101A43', body: 'url(#pl-a-body)' };
export const PAD: Tone = { ...A, top: '#0B1329', front: '#080E1F', side: '#0A1126' };
/** Supplied equipment. */
export const B: Tone = { line: '#00AEEF', hi: '#7DD3FC', top: 'url(#pl-b-top)', front: 'url(#pl-b-front)', side: 'url(#pl-b-side)', body: 'url(#pl-b-body)' };
export const EDGE = '#1287BD';
export const DARK = '#070A10';

export function Defs() {
  const g = (id: string, a: string, b: string, horizontal = false) => (
    <linearGradient id={id} x1="0" y1="0" x2={horizontal ? 1 : 0} y2={horizontal ? 0 : 1}>
      <stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} />
    </linearGradient>
  );
  return (
    <defs>
      {g('pl-b-top', '#12638F', '#163C7A', true)}
      {g('pl-b-front', '#1A2468', '#0D1238')}
      {g('pl-b-side', '#1B3A86', '#141A55')}
      {g('pl-b-body', '#17508C', '#171C5C')}
      {g('pl-a-body', '#1A295F', '#0A1129', true)}
      <radialGradient id="pl-a-sphere" cx="0.36" cy="0.3" r="0.75">
        <stop offset="0" stopColor="#24428E" /><stop offset="0.55" stopColor="#152358" /><stop offset="1" stopColor="#0C1430" />
      </radialGradient>
    </defs>
  );
}

// ── Interactive unit ───────────────────────────────────────────────────────

export interface PlantHandlers {
  enter: (id: EquipmentId, e: MouseEvent<SVGGElement>) => void;
  move: (e: MouseEvent<SVGGElement>) => void;
  leave: () => void;
  click: (id: EquipmentId) => void;
  /** Animation speed multiplier, read every frame by rAF-driven parts. */
  rate: { current: number };
}
export const PlantContext = createContext<PlantHandlers>({ enter: () => {}, move: () => {}, leave: () => {}, click: () => {}, rate: { current: 1 } });

type Solid = readonly [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number];

/** One identifiable machine: placed on the grid, hoverable over its own silhouette. */
export function U({ id, at = [0, 0], hit, d, moving, children }: {
  id: EquipmentId; at?: V2; hit?: Solid; /** Custom hit outline. */ d?: string; moving?: boolean; children: ReactNode;
}) {
  const h = useContext(PlantContext);
  const outline = d ?? (hit && path2(hull(boxPts([hit[0], hit[1], hit[2]], [hit[3], hit[4], hit[5]])), true));
  return (
    <g
      id={`eq-${id}`}
      data-eq={id}
      data-moving={moving || undefined}
      transform={`translate(${at[0]} ${at[1]})`}
      className="pointer-events-auto cursor-crosshair"
      onMouseEnter={(e) => h.enter(id, e)}
      onMouseMove={h.move}
      onMouseLeave={h.leave}
      onClick={() => h.click(id)}
    >
      {outline && <path d={outline} fill="#000" fillOpacity={0} stroke="none" />}
      {children}
    </g>
  );
}

// ── Solids ─────────────────────────────────────────────────────────────────

export function Box({ a, b, t, w = 0.8 }: { a: V3; b: V3; t: Tone; w?: number }) {
  const [x0, y0, z0] = a;
  const [x1, y1, z1] = b;
  return (
    <g stroke={t.line} strokeWidth={w} strokeLinejoin="round">
      <path d={path3([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], true)} fill={t.front} />
      <path d={path3([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], true)} fill={t.side} />
      <path d={path3([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], true)} fill={t.top} />
    </g>
  );
}
/** Box centred on the unit's base: half-extents and height range. */
export const CBox = ({ x, y, z = [0, 1], t, w }: { x: number; y: number; z?: readonly [number, number]; t: Tone; w?: number }) =>
  <Box a={[-x, -y, z[0]]} b={[x, y, z[1]]} t={t} w={w} />;

export function Line({ p, t, w = 0.8, o = 1, close, fill = 'none' }: {
  p: readonly V3[]; t: Tone | string; w?: number; o?: number; close?: boolean; fill?: string;
}) {
  return <path d={path3(p, close)} fill={fill} stroke={typeof t === 'string' ? t : t.line} strokeWidth={w} strokeOpacity={o} strokeLinejoin="round" />;
}
/** Rectangle on a +x face (seen on the right) or −y face (seen on the left). */
export const faceX = (x: number, y0: number, y1: number, z0: number, z1: number): V3[] => [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]];
export const faceY = (y: number, x0: number, x1: number, z0: number, z1: number): V3[] => [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]];

export function Ring({ c, axis, r, t, o = 1, fill = 'none', w = 0.8 }: { c: V3; axis: Axis; r: number; t: Tone; o?: number; fill?: string; w?: number }) {
  return <path d={path2(ringPts(c, axis, r), true)} fill={fill} stroke={t.line} strokeOpacity={o} strokeWidth={w} />;
}
/** Viewer-facing half of a ring around a cylinder. */
export function Arc({ c, axis, r, t, o = 0.65 }: { c: V3; axis: Axis; r: number; t: Tone | string; o?: number }) {
  const start = (axis === 'y' ? -0.25 : axis === 'z' ? -0.75 : 0.25) * Math.PI;
  const p = range(13).map((i) => onCircle(c, axis, r, start + (i / 12) * Math.PI));
  return <Line p={p} t={t} o={o} />;
}
/** Cylinder or cone frustum, with the cap that faces the viewer. */
export function Tube({ from, to, axis, r, r2 = r, t, w = 0.8, cap }: {
  from: V3; to: V3; axis: Axis; r: number; r2?: number; t: Tone; w?: number; cap?: string;
}) {
  const nearFrom = axis === 'y' ? from[1] < to[1] : axis === 'x' ? from[0] > to[0] : from[2] > to[2];
  return (
    <g>
      <path d={path2(hull([...ringPts(from, axis, r), ...ringPts(to, axis, r2)]), true)} fill={t.body} stroke={t.line} strokeWidth={w} />
      <Ring c={nearFrom ? from : to} axis={axis} r={nearFrom ? r : r2} t={t} fill={cap ?? t.top} w={w} />
    </g>
  );
}
export function Pipe({ p, t, w = 4 }: { p: readonly V3[]; t: Tone | string; w?: number }) {
  const d = path3(p);
  return (
    <g fill="none" strokeLinejoin="round">
      <path d={d} stroke={typeof t === 'string' ? t : t.line} strokeWidth={w} />
      <path d={d} stroke="#0B1226" strokeWidth={w - 1.6} />
    </g>
  );
}
export const Flange = ({ c, axis, r, t }: { c: V3; axis: Axis; r: number; t: Tone }) => <Ring c={c} axis={axis} r={r} t={t} fill={t.side} w={1} />;
/** Concrete foundation. */
export const Pad = ({ x, y, h = 4 }: { x: number; y: number; h?: number }) => <CBox x={x} y={y} z={[-h, 0]} t={PAD} />;
export const Louvers = ({ x, y0, y1, z0, n, step = 3, t }: { x: number; y0: number; y1: number; z0: number; n: number; step?: number; t: Tone }) => (
  <>{range(n).map((i) => <Line key={i} p={[[x, y0, z0 + i * step], [x, y1, z0 + i * step]]} t={t} o={0.6} />)}</>
);

/** Horizontal motor along y: fan end at y0 (faces the viewer), feet, fins, terminal box. */
export function Motor({ y0, y1, z, r, t = B }: { y0: number; y1: number; z: number; r: number; t?: Tone }) {
  const n = Math.max(4, Math.round((y1 - y0 - 8) / 3.4));
  return (
    <g>
      <Box a={[-r * 0.8, y0 + 6, 0]} b={[r * 0.8, y1 - 4, z - r * 0.7]} t={t} />
      <Tube from={[0, y0 + 3, z]} to={[0, y1, z]} axis="y" r={r} t={t} w={1} />
      {range(n).map((i) => <Arc key={i} c={[0, y0 + 7 + i * 3.4, z]} axis="y" r={r} t={t} />)}
      <Tube from={[0, y0, z]} to={[0, y0 + 5, z]} axis="y" r={r * 0.9} t={t} w={1} cap={DARK} />
      <Box a={[-r * 0.42, (y0 + y1) / 2 - 4, z + r * 0.85]} b={[r * 0.42, (y0 + y1) / 2 + 5, z + r * 1.3]} t={t} />
    </g>
  );
}
/** Coupling guard: faceted cover over a shaft joint. */
export function Guard({ y0, y1, z, r, t = B }: { y0: number; y1: number; z: number; r: number; t?: Tone }) {
  return (
    <g>
      <Tube from={[0, y0 - 3, z]} to={[0, y1 + 3, z]} axis="y" r={r * 0.35} t={t} />
      <Tube from={[0, y0, z]} to={[0, y1, z]} axis="y" r={r} t={t} />
      {range(3).map((i) => <Arc key={i} c={[0, y0 + ((i + 1) * (y1 - y0)) / 4, z]} axis="y" r={r} t={t} o={0.5} />)}
    </g>
  );
}
/** Volute casing with a discharge nozzle. */
export function Volute({ y0, y1, z, r, t = B }: { y0: number; y1: number; z: number; r: number; t?: Tone }) {
  const m = (y0 + y1) / 2;
  return (
    <g>
      <Tube from={[0, y0, z]} to={[0, y1, z]} axis="y" r={r} t={t} w={1} />
      <Ring c={[0, y0, z]} axis="y" r={r * 0.45} t={t} fill={DARK} />
      <Tube from={[0, m, z + r * 0.7]} to={[0, m, z + r * 1.6]} axis="z" r={r * 0.36} t={t} />
      <Flange c={[0, m, z + r * 1.6]} axis="z" r={r * 0.55} t={t} />
    </g>
  );
}
/** Cabinet lineup along y with n doors on the +x face. */
export function Cabinets({ x, y, h, n, t = B, children }: { x: number; y: number; h: number; n: number; t?: Tone; children?: (y0: number, y1: number, i: number) => ReactNode }) {
  const step = (2 * y) / n;
  return (
    <g>
      <CBox x={x} y={y} z={[0, h]} t={t} w={1} />
      {range(n).map((i) => {
        const y0 = -y + i * step;
        return (
          <g key={i}>
            <Line p={[[-x, y0, h], [x, y0, h], [x, y0, 0]]} t={t} o={0.6} />
            {children?.(y0 + 2, y0 + step - 2, i)}
          </g>
        );
      })}
    </g>
  );
}
export function Column({ r, h, n }: { r: number; h: number; n: number }) {
  const levels = range(n).map((i) => ({ z: 24 + (i * (h - 34)) / n, deck: i % 3 === 2 }));
  return (
    <g>
      <Tube from={[0, 0, 0]} to={[0, 0, 12]} axis="z" r={r + 3} t={A} />
      {levels.filter((l) => l.deck).map((l) => <Ring key={l.z} c={[0, 0, l.z]} axis="z" r={r + 6} t={A} />)}
      <Tube from={[0, 0, 12]} to={[0, 0, h]} axis="z" r={r} t={A} />
      {levels.map((l) => (l.deck ? (
        <g key={l.z}>
          <Arc c={[0, 0, l.z]} axis="z" r={r + 6} t={EDGE} o={0.95} /><Arc c={[0, 0, l.z + 6]} axis="z" r={r + 6} t={EDGE} o={0.5} />
          {range(6).map((i) => {
            const a = (-0.7 + i * 0.18) * Math.PI;
            return <Line key={i} p={[onCircle([0, 0, l.z], 'z', r + 6, a), onCircle([0, 0, l.z + 6], 'z', r + 6, a)]} t={EDGE} o={0.5} />;
          })}
        </g>
      ) : <Arc key={l.z} c={[0, 0, l.z]} axis="z" r={r} t={A} o={0.9} />))}
      <Tube from={[0, 0, h]} to={[0, 0, h + 7]} axis="z" r={r * 0.6} t={{ ...A, line: A.hi }} />
      {[-0.5, -0.4].map((a) => <Line key={a} p={[onCircle([0, 0, 14], 'z', r + 1.5, a * Math.PI), onCircle([0, 0, h], 'z', r + 1.5, a * Math.PI)]} t={A.hi} o={0.75} />)}
      {range(Math.floor((h - 20) / 8)).map((i) => (
        <Line key={i} p={[onCircle([0, 0, 18 + i * 8], 'z', r + 1.5, -0.5 * Math.PI), onCircle([0, 0, 18 + i * 8], 'z', r + 1.5, -0.4 * Math.PI)]} t={A.hi} o={0.45} />
      ))}
    </g>
  );
}
/** Storage tank with a shallow dome and spiral stair. */
export function Tank({ r, h }: { r: number; h: number }) {
  return (
    <g>
      <Ring c={[0, 0, 0]} axis="z" r={r + 7} t={A} fill="#080E1F" />
      <Tube from={[0, 0, 0]} to={[0, 0, h]} axis="z" r={r} t={A} />
      {[0.33, 0.66].map((k) => <Arc key={k} c={[0, 0, h * k]} axis="z" r={r} t={A} />)}
      <Ring c={[0, 0, h]} axis="z" r={r} t={{ ...A, line: EDGE }} fill={A.top} />
      {range(10).map((i) => <Line key={i} p={[[0, 0, h + 6], onCircle([0, 0, h], 'z', r, (i / 10) * Math.PI * 2)]} t={A.hi} o={0.45} />)}
      <Line p={range(11).map((i) => onCircle([0, 0, (h * i) / 10], 'z', r + 1.5, (-0.72 + (i / 10) * 0.75) * Math.PI))} t={A.hi} w={1.3} />
    </g>
  );
}
/** Spherical vessel on braced legs with a crown walkway. */
export function Sphere({ r, z }: { r: number; z: number }) {
  const [cx, cy] = pt([0, 0, z]);
  const ang = (i: number) => ((i - 0.25) / 8) * Math.PI * 2;
  const leg = (i: number, at: number): V3 => onCircle([0, 0, at], 'z', r, ang(i));
  const front = (i: number) => Math.cos(ang(i)) - Math.sin(ang(i)) > 0.1;
  return (
    <g>
      <Ring c={[0, 0, 0]} axis="z" r={r + 6} t={A} fill="#0A1126" />
      {range(8).filter((i) => !front(i)).map((i) => <Line key={i} p={[leg(i, 0), leg(i, z)]} t={A} w={1.6} />)}
      <circle cx={r1(cx)} cy={r1(cy)} r={r1(r * 1.2247)} fill="url(#pl-a-sphere)" stroke={A.hi} strokeWidth={0.8} />
      {[-0.55, 0, 0.55].map((k) => <Arc key={k} c={[0, 0, z + r * k]} axis="z" r={r * Math.sqrt(1 - k * k)} t={A.hi} o={k ? 0.45 : 0.9} />)}
      {range(8).filter(front).map((i) => <Line key={i} p={[leg(i, 0), leg(i, z)]} t={A.hi} w={1.6} />)}
      {range(8).filter((i) => front(i) && front((i + 1) % 8)).map((i) => (
        <g key={i}><Line p={[leg(i, 3), leg(i + 1, z * 0.6)]} t={A.hi} o={0.6} /><Line p={[leg(i, z * 0.6), leg(i + 1, 3)]} t={A.hi} o={0.6} /></g>
      ))}
      <Ring c={[0, 0, z + r]} axis="z" r={9} t={{ ...A, line: EDGE }} fill="#12205A" />
      <Line p={[[r + 8, 0, 0], [r + 3, 0, z], [9, 0, z + r]]} t={EDGE} o={0.7} />
    </g>
  );
}
/** Inline valve along y: bow-tie body plus an operator. */
export function ValveBody({ z, size = 8, op, t = B }: { z: number; size?: number; op: 'actuator' | 'wheel' | 'lever' | 'gear' | 'stem'; t?: Tone }) {
  return (
    <g>
      <Line p={[[0, -size, z - size * 0.6], [0, size, z + size * 0.6], [0, size, z - size * 0.6], [0, -size, z + size * 0.6]]} close t={t} fill={DARK} w={1.2} />
      <Line p={[[0, 0, z], [0, 0, z + 12]]} t={t.hi} w={1.2} />
      {op === 'actuator' && <><Tube from={[0, 0, z + 11]} to={[0, 0, z + 19]} axis="z" r={5} t={t} /><Box a={[3, -2, z + 5]} b={[7, 2, z + 11]} t={t} /></>}
      {op === 'wheel' && <Ring c={[0, 0, z + 13]} axis="z" r={5} t={t} fill={DARK} w={1.2} />}
      {op === 'stem' && <><Ring c={[0, 0, z + 11]} axis="z" r={5} t={t} fill={DARK} w={1.2} /><Line p={[[0, 0, z + 11], [0, 0, z + 20]]} t={t.hi} w={1.4} /></>}
      {op === 'lever' && <Line p={[[0, 0, z + 9], [0, 11, z + 11]]} t={t.hi} w={2} />}
      {op === 'gear' && <><Box a={[-3, -3, z + 9]} b={[3, 3, z + 14]} t={t} /><Ring c={[5, 0, z + 11]} axis="x" r={4} t={t} fill={DARK} /></>}
    </g>
  );
}
/** Standing figure: crisp outline with a helmet accent. */
export function Person({ at, flip }: { at: V2; flip?: boolean }) {
  return (
    <g transform={`translate(${at[0]} ${at[1]})${flip ? ' scale(-1 1)' : ''}`} stroke="#BAE6FD" strokeWidth={0.9} strokeLinecap="round" strokeLinejoin="round" fill={DARK}>
      <path d="M-1.8 0L-1.2 -7L1.2 -7L1.8 0M-2.6 -7.4L-2.2 -12.4H2.2L2.6 -7.4Z" />
      <path d="M2.2 -12L5.2 -9.4L6.8 -11" fill="none" />
      <circle cy={-15} r={2} />
      <path d="M-2.4 -15.4A2.4 2.4 0 0 1 2.4 -15.4Z" fill="#FBBF24" stroke="none" />
    </g>
  );
}

// ── Moving parts ───────────────────────────────────────────────────────────

/** Spokes turning in the plane perpendicular to `axis`. */
export function Rotor({ at, c, axis = 'y', r, n, s, o = 0.9, color = '#7DD3FC' }: { at: V2; c: V3; axis?: Axis; r: number; n: number; s: number; o?: number; color?: string }) {
  const [x, y] = pt(c);
  const basis = axis === 'y' ? `${C30} 0.5 0 -1` : axis === 'x' ? `${C30} -0.5 0 -1` : `${C30} 0.5 ${C30} -0.5`;
  return (
    <g transform={`matrix(${basis} ${r1(at[0] + x)} ${r1(at[1] + y)})`}>
      <g className="pz-spin" style={{ animationDuration: `${s}s` }} stroke={color} strokeOpacity={o} strokeWidth={1.1}>
        {range(n).map((i) => {
          const a = (i / n) * Math.PI * 2;
          return <path key={i} d={`M${r1(Math.cos(a) * r * 0.25)} ${r1(Math.sin(a) * r * 0.25)}L${r1(Math.cos(a + 0.35) * r)} ${r1(Math.sin(a + 0.35) * r)}`} />;
        })}
      </g>
    </g>
  );
}
const LED = ['#00AEEF', '#34D399', '#34D399', '#FBBF24'];
export function Leds({ at, pts, seed = 0 }: { at: V2; pts: V3[]; seed?: number }) {
  return (
    <>
      {pts.map((p, i) => {
        const [x, y] = pt(p);
        return <circle key={i} className="pz-led" style={{ animationDelay: `${-((i + seed) * 0.73) % 4}s` }} cx={r1(at[0] + x)} cy={r1(at[1] + y)} r={1.2} fill={LED[(i + seed) % 4]} />;
      })}
    </>
  );
}
export function Flow({ p, color = '#00AEEF', stage = 0, w = 1.3, slow }: { p: readonly V3[]; color?: string; stage?: number; w?: number; slow?: boolean }) {
  return <path d={path3(p)} className="pz-flow" fill="none" stroke={color} strokeWidth={w} style={{ '--pz-on': `${stage}s`, animationDuration: slow ? '1.9s' : undefined } as CSSProperties} />;
}
/** Bright pulse that runs once per cycle, in plant order. */
export function Surge({ p, delay, color = '#BAE6FD' }: { p: readonly V3[]; delay: number; color?: string }) {
  const style = { animationDelay: `${delay}s` };
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={path3(p)} pathLength={100} className="pz-surge" style={style} stroke="#00AEEF" strokeOpacity={0.3} strokeWidth={7} />
      <path d={path3(p)} pathLength={100} className="pz-surge" style={style} stroke={color} strokeWidth={2} />
    </g>
  );
}
