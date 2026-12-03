import { useRef } from 'react';
import { A, B, Box, CBox, DARK, EDGE, Flow, Leds, Line, Pad, Pipe, Ring, Tube, U, ValveBody, faceX, faceY } from '../primitives';
import { ground, path2, path3, pt, r1, range, run, type V2, type V3 } from '../iso';
import { usePlantClock } from '../usePlantClock';

const HOUSE: V2 = [764, 602];
const RAIL: V2 = [676, 742];
const RAIL_HALF = 58;
/** Process headers that carry the field instruments. */
export const HEADER_A: V3[] = run([846, 668], [1010, 573.5], 14, 'y');
export const HEADER_B: V3[] = run([858, 626], [1010, 538.4], 14, 'y');
const FESTOON: V3[] = run([594, 700], [712, 632], 74, 'y');
const CONTROL: V3[] = [...run([730, 640], [724, 714], 5, 'x')];

const VALVES: { id: 'CV-101' | 'GV-102' | 'GLV-103' | 'BV-104' | 'BFV-105'; at: V2; op: 'actuator' | 'stem' | 'wheel' | 'lever' | 'gear' }[] = [
  { id: 'BFV-105', at: [994, 582.8], op: 'gear' }, { id: 'BV-104', at: [962, 601.2], op: 'lever' }, { id: 'GLV-103', at: [930, 619.7], op: 'wheel' },
  { id: 'GV-102', at: [898, 638.2], op: 'stem' }, { id: 'CV-101', at: [866, 656.7], op: 'actuator' },
];
const FIELD: { id: 'PT-101' | 'TT-310' | 'FT-204' | 'LT-401' | 'PG-102'; at: V2 }[] = [
  { id: 'LT-401', at: [996, 546.7] }, { id: 'PG-102', at: [966, 564] }, { id: 'TT-310', at: [936, 581.3] }, { id: 'PT-101', at: [906, 598.6] }, { id: 'FT-204', at: [876, 616] },
];

export function RoboticAutomationZone() {
  return (
    <>
      <Pipe p={HEADER_B} t={A.hi} w={6} />
      {FIELD.map(({ id, at }) => (
        <U key={id} id={id} at={at} hit={[-7, -8, 4, 7, 8, 38]}>
          <Line p={[[0, 0, 14], [0, 0, 26]]} t={B} w={1.6} />
          {id === 'FT-204' ? (
            <><Tube from={[0, -7, 14]} to={[0, 7, 14]} axis="y" r={7} t={B} /><Box a={[-4, -4, 24]} b={[4, 4, 34]} t={B} /></>
          ) : id === 'PG-102' ? (
            <><Ring c={[0, 0, 32]} axis="x" r={7} t={B} fill={DARK} w={1.3} /><Line p={[[0, 0, 32], [0, 3, 36]]} t="#FBBF24" w={1.3} /></>
          ) : (
            <><Tube from={[0, -4, 31]} to={[0, 4, 31]} axis="y" r={5.5} t={B} cap={DARK} /><Line p={[[-3, 0, 37], [3, 0, 37]]} t={B.hi} w={1.6} />{id === 'LT-401' && <Line p={[[0, 0, 37], [0, 0, 43]]} t={B.hi} w={1.6} />}</>
          )}
        </U>
      ))}
      <Pipe p={HEADER_A} t={A.hi} w={6} />
      {VALVES.map(({ id, at, op }) => (
        <U key={id} id={id} at={at} hit={[-7, -10, 6, 7, 10, 36]}><ValveBody z={14} op={op} /></U>
      ))}

      {/* Control shelter: floor, rear walls, equipment, then the glass */}
      <g transform={`translate(${HOUSE[0]} ${HOUSE[1]})`}>
        <CBox x={50} y={42} z={[-5, 0]} t={PADDED} />
        <Line p={[[-48, 40, 0], [48, 40, 0], [48, 40, 52], [-48, 40, 52]]} close t={A.hi} fill="#0C1634" />
        <Line p={[[-48, -40, 0], [-48, 40, 0], [-48, 40, 52], [-48, -40, 52]]} close t={A.hi} fill="#0A122B" />
      </g>
      <U id="PLC-001" at={HOUSE} hit={[-46, -32, 0, -34, 4, 42]}>
        <Box a={[-46, -32, 0]} b={[-34, 4, 42]} t={B} />
        {[-32, -20, -8].map((y) => <g key={y}><Line p={faceX(-34, y + 1, y + 11, 4, 39)} close t={B} o={0.8} />{[12, 20, 28].map((z) => <Line key={z} p={[[-34, y + 3, z], [-34, y + 9, z]]} t={B.hi} />)}</g>)}
      </U>
      <U id="DCS-001" at={HOUSE} hit={[-46, 8, 0, -34, 36, 42]}>
        <Box a={[-46, 8, 0]} b={[-34, 36, 42]} t={B} />
        {[8, 22].map((y) => <g key={y}><Line p={faceX(-34, y + 2, y + 12, 4, 39)} close t={B} o={0.8} /><Line p={faceX(-34, y + 3, y + 11, 24, 36)} close t={B.hi} fill="#0E6A97" /></g>)}
      </U>
      <U id="SCADA-01" at={HOUSE} hit={[-18, -30, 0, 8, 34, 34]}>
        <Box a={[-12, -30, 0]} b={[2, 34, 14]} t={B} />
        {[-28, -7, 14].map((y) => <Line key={y} p={faceX(-8, y, y + 18, 18, 33)} close t={B.hi} fill="#0A2E4C" w={1.1} />)}
      </U>
      {[[-24], [0], [22]].map(([y]) => {
        const [x, py] = pt([14, y, 0]);
        return <g key={y} transform={`translate(${r1(HOUSE[0] + x)} ${r1(HOUSE[1] + py)})`} stroke="#BAE6FD" strokeWidth={0.8} fill={DARK}><path d="M-3 0V-7H3V0M-3 -7L-2.4 -12H2.4L3 -7Z" /><circle cy={-14.5} r={2} /></g>;
      })}
      <g transform={`translate(${HOUSE[0]} ${HOUSE[1]})`}>
        <Line p={faceX(48, -40, 40, 0, 52)} close t={EDGE} fill="rgba(125,211,252,0.06)" /><Line p={faceY(-40, -48, 48, 0, 52)} close t={EDGE} fill="rgba(125,211,252,0.05)" />
        {[-20, 0, 20].map((y) => <Line key={y} p={[[48, y, 0], [48, y, 52]]} t={EDGE} o={0.6} />)}{[-16, 16].map((x) => <Line key={x} p={[[x, -40, 0], [x, -40, 52]]} t={EDGE} o={0.6} />)}
        <Line p={[[-48, -40, 52], [48, -40, 52], [48, 40, 52], [-48, 40, 52]]} close t={EDGE} fill="rgba(18,99,143,0.12)" />
      </g>

      {/* Shuttle rail and guided conduits */}
      <Pipe p={CONTROL} t={B} w={3} />
      <g transform={`translate(${RAIL[0]} ${RAIL[1]})`}>
        <Pad x={20} y={RAIL_HALF + 10} />
        {[-7, 7].map((x) => <Box key={x} a={[x - 1.6, -RAIL_HALF - 6, 0]} b={[x + 1.6, RAIL_HALF + 6, 4]} t={B} w={0.6} />)}
        {range(9).map((i) => <Line key={i} p={[[-10, -RAIL_HALF + i * 14.5, 0], [10, -RAIL_HALF + i * 14.5, 0]]} t={A.hi} o={0.7} />)}
        <Box a={[14, -RAIL_HALF, 0]} b={[20, RAIL_HALF, 2]} t={A} />
      </g>
      <U id="CMT-001">
        {[[594, 700], [653, 666], [712, 632]].map(([x, y]) => <Line key={x} p={[ground(x, y), ground(x, y, 74)]} t={A.hi} w={1.6} />)}
        <Pipe p={FESTOON} t={B} w={3.6} />
        {range(6).map((i) => {
          const a = pt(ground(594 + i * 19.6, 700 - i * 11.3, 72));
          const b = pt(ground(594 + (i + 1) * 19.6, 700 - (i + 1) * 11.3, 72));
          return <path key={i} d={`M${r1(a[0])} ${r1(a[1])}Q${r1((a[0] + b[0]) / 2)} ${r1((a[1] + b[1]) / 2 + 20)} ${r1(b[0])} ${r1(b[1])}`} fill="none" stroke={B.hi} strokeWidth={1.2} />;
        })}
      </U>
    </>
  );
}
const PADDED = { ...A, top: '#0B1530', front: '#080E1F', side: '#0A1126' };

// ── Robot, shuttle and drag chain ──────────────────────────────────────────

const L1 = 25;
const L2 = 25;
const SHOULDER: V3 = [0, 0, 20];
const CHAIN_X = 17;
/** Chain length either side of the bend; constant, so links stay attached to the material. */
const CHAIN_RUN = 92;
const smooth = (k: number) => k * k * (3 - 2 * k);

/** Shuttle position along the rail: dwell, travel, dwell, travel back. */
function shuttleAt(t: number) {
  const k = (t % 12) / 12;
  const span = RAIL_HALF - 16;
  if (k < 0.2) return -span;
  if (k < 0.5) return -span + 2 * span * smooth((k - 0.2) / 0.3);
  if (k < 0.7) return span;
  return span - 2 * span * smooth((k - 0.7) / 0.3);
}

export function RoboticAutomationMotion({ running }: { running: boolean }) {
  const shuttle = useRef<SVGGElement>(null);
  const arm = useRef<SVGPathElement>(null);
  const armCore = useRef<SVGPathElement>(null);
  const grip = useRef<SVGPathElement>(null);
  const elbow = useRef<SVGCircleElement>(null);
  const wrist = useRef<SVGCircleElement>(null);
  const chains = useRef<(SVGPathElement | null)[]>([]);

  usePlantClock(running, (t) => {
    const p = shuttleAt(t);
    const [sx, sy] = pt([0, p, 0]);
    shuttle.current?.setAttribute('transform', `translate(${r1(sx)} ${r1(sy)})`);

    // Two-link reach over the conveyor: down to pick, up to inspect.
    const k = 0.5 + 0.5 * Math.sin(t * 2.1);
    const x = -20 - 18 * smooth(k);
    const z = 50 - 28 * smooth(k);
    const dx = x - SHOULDER[0];
    const dz = z - SHOULDER[2];
    const dist = Math.min(L1 + L2 - 0.5, Math.hypot(dx, dz));
    const base = Math.atan2(dz, dx);
    const bend = Math.acos((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist));
    const a = base - bend;
    const e: V3 = [L1 * Math.cos(a), 0, SHOULDER[2] + L1 * Math.sin(a)];
    const w: V3 = [x, 0, z];
    const d = path3([SHOULDER, e, w]);
    arm.current?.setAttribute('d', d);
    armCore.current?.setAttribute('d', d);
    const open = 2 + 2 * (1 - k);
    grip.current?.setAttribute('d', `${path3([[x, -open, z - 8], [x, -open, z - 3], [x, open, z - 3], [x, open, z - 8]])}`);
    const pe = pt(e);
    const pw = pt(w);
    elbow.current?.setAttribute('cx', String(r1(pe[0])));
    elbow.current?.setAttribute('cy', String(r1(pe[1])));
    wrist.current?.setAttribute('cx', String(r1(pw[0])));
    wrist.current?.setAttribute('cy', String(r1(pw[1])));

    // Drag chain: fixed at the rail's centre below, carried by the shuttle above;
    // the rolling bend travels at half the shuttle's speed.
    const bendY = (0 + p + CHAIN_RUN) / 2;
    const R = 7;
    const pts: V3[] = [
      [CHAIN_X, 0, 3],
      ...range(9).map((i): V3 => {
        const th = -Math.PI / 2 + (i / 8) * Math.PI;
        return [CHAIN_X, bendY + R * Math.cos(th) - R, 3 + R + R * Math.sin(th)];
      }),
      [CHAIN_X, p, 3 + 2 * R],
    ];
    const cd = path3(pts);
    for (const c of chains.current) c?.setAttribute('d', cd);
  });

  const wave = (y: number, seed: number): V3[] => range(10).map((j) => [-8, y + 1.5 + j * 1.65, 26 + Math.sin(j * 1.3 + seed) * 3.6]);
  const abs = (p: V3[]) => path2(p.map(pt).map(([x, y]): V2 => [HOUSE[0] + x, HOUSE[1] + y]));
  return (
    <>
      <Flow p={HEADER_A} stage={2.2} /><Flow p={HEADER_B} stage={2.2} /><Flow p={CONTROL} stage={2} />
      {[-28, -7, 14].map((y, i) => <path key={y} className="pz-wave" style={{ animationDelay: `${-i}s` }} d={abs(wave(y, i * 2))} fill="none" stroke={i === 1 ? '#34D399' : '#7DD3FC'} strokeWidth={1} />)}
      {[-28, 14].flatMap((y) => range(4).map((j) => (
        <path key={`${y}${j}`} className="pz-bar" style={{ animationDelay: `${-j * 0.6}s` }} d={abs([[-8, y + 4 + j * 3, 19], [-8, y + 4 + j * 3, 23]])} stroke="#BAE6FD" strokeWidth={1.4} />
      )))}
      <Leds at={HOUSE} pts={range(9).map((i): V3 => [-34, -28 + (i % 3) * 12, 15 + Math.floor(i / 3) * 8])} />
      {VALVES.map(({ id, at }, i) => <circle key={id} className="pz-valve" style={{ animationDelay: `${-i * 1.7}s` }} cx={at[0] + 7} cy={at[1] - 26} r={1.7} />)}
      <Leds at={[0, 0]} pts={FIELD.map(({ at }) => ground(at[0] - 4, at[1] + 1, 31))} seed={1} />

      <g transform={`translate(${RAIL[0]} ${RAIL[1]})`}>
        <U id="ECHN-001" moving hit={[12, -20, 0, 22, 62, 20]}>
          <path ref={(el) => { chains.current[0] = el; }} fill="none" stroke="#00AEEF" strokeWidth={5.4} strokeLinejoin="round" />
          <path ref={(el) => { chains.current[1] = el; }} fill="none" stroke="#0A1730" strokeWidth={3.8} strokeLinejoin="round" />
          <path ref={(el) => { chains.current[2] = el; }} fill="none" stroke="#7DD3FC" strokeWidth={4.6} strokeDasharray="1 3.4" strokeLinejoin="round" />
        </U>
        <g ref={shuttle}>
          <U id="ROB-001" moving hit={[-34, -12, 0, 14, 12, 56]}>
            <Box a={[-12, -13, 4]} b={[19, 13, 9]} t={B} w={1} />
            <Tube from={[0, 0, 9]} to={[0, 0, 18]} axis="z" r={8} t={B} w={1} />
            <path ref={arm} fill="none" stroke="#00AEEF" strokeWidth={7} strokeLinejoin="round" strokeLinecap="round" />
            <path ref={armCore} fill="none" stroke="#16356F" strokeWidth={4.6} strokeLinejoin="round" strokeLinecap="round" />
            <circle cx={pt(SHOULDER)[0]} cy={pt(SHOULDER)[1]} r={4.4} fill={DARK} stroke="#7DD3FC" />
            <circle ref={elbow} r={3.6} fill={DARK} stroke="#7DD3FC" /><circle ref={wrist} r={2.6} fill="#7DD3FC" />
            <path ref={grip} fill="none" stroke="#E0F2FE" strokeWidth={1.4} />
          </U>
        </g>
      </g>
    </>
  );
}
