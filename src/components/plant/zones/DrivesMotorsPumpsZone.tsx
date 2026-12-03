import { A, B, Box, Cabinets, CBox, DARK, Flange, Flow, Guard, Leds, Line, Louvers, Motor, Pad, Pipe, Ring, Rotor, Surge, Tube, U, Volute, faceX } from '../primitives';
import { ground, onCircle, path2, pt, r1, range, ringPts, run, type V2, type V3 } from '../iso';

const VFD1: V2 = [380, 652];
const VFD2: V2 = [424, 626.6];
const SS: V2 = [464, 603.5];
const EM1: V2 = [402, 752];
const EM2: V2 = [540, 672];
const EM3: V2 = [506, 776];
const CNV: V2 = [626, 712];

/** Feeders from the drives to the motor terminal boxes. */
const FEED_IN: V3[] = run([300, 698], [380, 652], 66, 'y');
export const FEED1: V3[] = [ground(380, 652, 52), ...run([380, 652], [366, 772], 64, 'x'), ground(366, 772, 48)];
const FEED2: V3[] = [ground(424, 626.6, 52), ...run([424, 626.6], [518, 684], 64, 'x'), ground(518, 684, 42)];
const FEED3: V3[] = [ground(464, 603.5, 50), ...run([464, 603.5], [501, 779], 70, 'x'), ground(501, 779, 28)];

function Drive({ at, id }: { at: V2; id: 'VFD-001' | 'VFD-002' }) {
  return (
    <U id={id} at={at} hit={[-13, -20, 0, 13, 20, 52]}>
      <Cabinets x={13} y={20} h={52} n={2}>
        {(a, b) => (
          <>
            <Line p={faceX(13, a, b, 26, 49)} close t={B} o={0.7} />
            <Line p={faceX(13, a + 2, b - 2, 33, 46)} close t={B.hi} fill="#0E6A97" />
            <Louvers x={13} y0={a + 2} y1={b - 2} z0={5} n={7} step={2.8} t={B} />
          </>
        )}
      </Cabinets>
      <Ring c={[0, -10, 52]} axis="z" r={6} t={B} o={0.8} /><Ring c={[0, 10, 52]} axis="z" r={6} t={B} o={0.8} />
    </U>
  );
}

export function DrivesMotorsPumpsZone() {
  return (
    <>
      <g transform="translate(422 628)"><Pad x={20} y={74} /></g>
      <U id="SS-001" at={SS} hit={[-12, -16, 0, 12, 16, 50]}>
        <Cabinets x={12} y={16} h={50} n={2}>
          {(a, b) => range(3).map((k) => (
            <g key={k}><Line p={faceX(12, a, b, 4 + k * 15, 16 + k * 15)} close t={B} o={0.8} /><Ring c={[12, (a + b) / 2, 10 + k * 15]} axis="x" r={2.6} t={B} fill={DARK} /></g>
          ))}
        </Cabinets>
      </U>
      <Drive id="VFD-002" at={VFD2} />
      <Drive id="VFD-001" at={VFD1} />

      {/* Small pump bay, above the service road */}
      <U id="P-107" at={[530, 528]} hit={[-14, -14, 0, 14, 14, 14]}>
        <Box a={[-15, -15, 0]} b={[15, 15, 3]} t={A} />
        <Line p={[[-10, -10, 3], [10, -10, 3], [10, 10, 3], [-10, 10, 3]]} close t={B} fill="#050B18" w={1} />
        <Line p={[[-10, 10, 3], [-10, 10, -8], [10, 10, -8], [10, 10, 3]]} t={B} o={0.5} />
        <Tube from={[0, 0, -6]} to={[0, 0, 4]} axis="z" r={5} t={B} /><Line p={[[0, 0, 4], [0, 0, 16], [0, -14, 16]]} t={B} w={2} />
      </U>
      <U id="P-106" at={[600, 494]} hit={[-14, -18, 0, 14, 18, 28]}>
        <Pad x={15} y={20} /><Tube from={[-3, 8, 0]} to={[-3, 8, 24]} axis="z" r={8} t={B} /><Ring c={[-3, 8, 24]} axis="z" r={4} t={B} fill={DARK} />
        {[-12, -4].map((y) => <g key={y}><Box a={[2, y - 3, 0]} b={[9, y + 3, 9]} t={B} /><Tube from={[9, y, 5]} to={[12, y, 5]} axis="x" r={2.6} t={B} /></g>)}
      </U>
      <U id="P-105" at={[628, 520]} hit={[-9, -22, 0, 9, 22, 22]}>
        <Pad x={11} y={24} /><Box a={[-7, 4, 2]} b={[7, 18, 18]} t={B} /><Motor y0={-20} y1={2} z={9} r={6} />
      </U>
      <U id="P-104" at={[592, 541]} hit={[-9, -9, 0, 9, 9, 42]}>
        <Box a={[-13, -13, 0]} b={[13, 13, 4]} t={A} /><Tube from={[0, 0, 4]} to={[0, 0, 14]} axis="z" r={7} r2={4} t={B} />
        <Tube from={[0, 0, 14]} to={[0, 0, 36]} axis="z" r={7} t={B} />{[18, 23, 28].map((z) => <Arcs key={z} z={z} r={7} />)}<Tube from={[0, 0, 36]} to={[0, 0, 40]} axis="z" r={5} t={B} />
        <Line p={[[0, -4, 9], [0, -16, 9]]} t={B} w={3} />
      </U>
      <U id="P-103" at={[532, 576]} hit={[-8, -12, 0, 8, 12, 38]}>
        <Pad x={12} y={16} /><Line p={[[0, -16, 8], [0, 16, 8]]} t={B} w={4} /><Flange c={[0, -12, 8]} axis="y" r={4.5} t={B} /><Tube from={[0, 0, 4]} to={[0, 0, 14]} axis="z" r={7} t={B} />
        <Tube from={[0, 0, 16]} to={[0, 0, 34]} axis="z" r={6} t={B} />{[20, 25, 30].map((z) => <Arcs key={z} z={z} r={6} />)}
      </U>
      <U id="P-108" at={[626, 566]} hit={[-8, -22, 0, 8, 22, 20]}>
        <Pad x={10} y={24} /><Volute y0={8} y1={16} z={9} r={8} /><Guard y0={2} y1={6} z={9} r={4} /><Motor y0={-20} y1={0} z={9} r={6.5} />
      </U>

      {/* EM-002 train: motor → bearing → seal → process pump */}
      <g transform={`translate(${EM2[0]} ${EM2[1]})`}><Pad x={20} y={66} h={5} /><Box a={[-15, -60, 0]} b={[15, 60, 4]} t={B} /></g>
      <U id="P-101" at={EM2} hit={[-18, 38, 0, 18, 58, 44]}><Volute y0={40} y1={54} z={22} r={16} /><Pipe p={[[0, 47, 47], [0, 47, 56], [0, 74, 56]]} t={B} w={5} /></U>
      <U id="MS-101" at={EM2} hit={[-7, 32, 14, 7, 40, 30]}><Tube from={[0, 33, 22]} to={[0, 40, 22]} axis="y" r={7} t={{ ...B, line: B.hi }} /></U>
      <U id="BRG-101" at={EM2} hit={[-8, 20, 4, 8, 32, 32]}><Box a={[-7, 21, 4]} b={[7, 31, 18]} t={B} /><Tube from={[0, 20, 22]} to={[0, 32, 22]} axis="y" r={9} t={B} /></U>
      <g transform={`translate(${EM2[0]} ${EM2[1]})`}><Guard y0={8} y1={18} z={22} r={7} /></g>
      <U id="EM-002" at={EM2} hit={[-17, -58, 0, 17, 5, 42]}><Motor y0={-56} y1={5} z={22} r={16} /></U>

      {/* EM-001 train: motor → coupling → gearbox → multistage pump */}
      <g transform={`translate(${EM1[0]} ${EM1[1]})`}><Pad x={24} y={88} h={5} /><Box a={[-18, -82, 0]} b={[18, 82, 4]} t={B} /></g>
      <U id="P-102" at={EM1} hit={[-16, 38, 0, 16, 80, 44]}>
        <Box a={[-9, 42, 4]} b={[9, 76, 12]} t={B} /><Tube from={[0, 40, 24]} to={[0, 78, 24]} axis="y" r={14} t={B} w={1} />
        {range(6).map((i) => <Ring key={i} c={[0, 45 + i * 6, 24]} axis="y" r={15} t={B} o={0.35} />)}
        {[46, 72].map((y) => <g key={y}><Tube from={[0, y, 34]} to={[0, y, 46]} axis="z" r={5} t={B} /><Flange c={[0, y, 46]} axis="z" r={7} t={B} /></g>)}
      </U>
      <U id="GB-001" at={EM1} hit={[-19, 10, 0, 19, 36, 46]}>
        <Box a={[-18, 11, 4]} b={[18, 35, 42]} t={B} w={1} /><Line p={[[-18, 11, 24], [18, 11, 24], [18, 35, 24]]} t={B.hi} />
        {[16, 23, 30].map((y) => <Ring key={y} c={[18, y, 14]} axis="x" r={2.4} t={B} />)}<Tube from={[0, 23, 42]} to={[0, 23, 46]} axis="z" r={3} t={B} />
      </U>
      <U id="CPL-001" at={EM1} hit={[-10, -4, 12, 10, 10, 36]}><Guard y0={-2} y1={8} z={24} r={9} /></U>
      <U id="EM-001" at={EM1} hit={[-21, -80, 0, 21, -5, 48]}><Motor y0={-78} y1={-5} z={24} r={19} /></U>

      {/* EM-003 → belt → chain → conveyor */}
      <g transform={`translate(${EM3[0]} ${EM3[1]})`}><Pad x={17} y={26} /></g>
      <U id="EM-003" at={EM3} hit={[-13, -24, 0, 13, 14, 30]}>
        <Motor y0={-22} y1={10} z={13} r={11} />{[-12, -2, 6].map((y) => <Ring key={y} c={[0, y, 13]} axis="y" r={12.5} t={B} o={0.4} />)}
      </U>
      <g transform="translate(553 750)"><Pad x={17} y={24} /></g>
      <U id="BPD-001" at={[539, 757]} hit={[-14, -4, 0, 14, 6, 30]}>
        <Box a={[-11, 0, 0]} b={[-5, 4, 9]} t={B} /><Box a={[5, 0, 0]} b={[11, 4, 11]} t={B} />
        <Tube from={[-8, 0, 13]} to={[-8, 4, 13]} axis="y" r={5} t={B} /><Tube from={[8, 0, 18]} to={[8, 4, 18]} axis="y" r={9} t={B} />
        <path d={path2(belt, true)} fill="none" stroke={B.hi} strokeWidth={1.4} />
      </U>
      <U id="CHD-001" at={[566, 742]} hit={[-14, -5, 0, 14, 6, 30]}>
        <CBox x={12} y={5} z={[0, 6]} t={B} /><Tube from={[-7, 0, 14]} to={[-7, 3, 14]} axis="y" r={6} t={B} /><Tube from={[8, 0, 14]} to={[8, 3, 14]} axis="y" r={6} t={B} />
        <path d={path2(chain, true)} fill="none" stroke={B.hi} strokeWidth={1.6} strokeDasharray="2 1.4" />
      </U>
      <U id="CNV-001" at={CNV} hit={[-13, -54, 0, 13, 54, 22]}>
        {[-46, -15, 15, 46].map((y) => <g key={y}><Line p={[[11, y, 0], [11, y, 14]]} t={B} w={1.4} /><Line p={[[-11, y, 0], [-11, y, 14]]} t={B} w={1.4} /></g>)}
        <Box a={[-12, -54, 13]} b={[12, 54, 18]} t={B} /><Line p={[[-9, -54, 18], [9, -54, 18], [9, 54, 18], [-9, 54, 18]]} close t={B} fill="#0A1730" />
      </U>

      {/* Cable tray from the switchgear, and the motor feeders */}
      <U id="CTR-01">
        <Pipe p={FEED_IN} t={B} w={5} />
        <Pipe p={FEED1} t={B} w={3.4} /><Pipe p={FEED2} t={B} w={3.4} /><Pipe p={FEED3} t={B} w={3.4} />
      </U>
      <U id="CMS-001" at={EM1} d={path2(ringPts([0, -12, 46], 'z', 9), true)}>
        <Box a={[-4, -16, 42]} b={[4, -8, 50]} t={{ ...B, line: '#BAE6FD' }} w={1.1} /><Ring c={[0, -12, 50]} axis="z" r={2} t={{ ...B, line: '#BAE6FD' }} fill="#00AEEF" />
      </U>
    </>
  );
}
function Arcs({ z, r }: { z: number; r: number }) {
  return <Line p={range(9).map((i) => onCircle([0, 0, z], 'z', r, (-0.75 + i / 8) * Math.PI))} t={B} o={0.7} />;
}
const loop = (x0: number, z0: number, r0: number, x1: number, z1: number, r1_: number): V2[] => [
  ...range(9).map((i) => pt(onCircle([x0, -0.5, z0], 'y', r0, (0.5 + i / 8) * Math.PI))),
  ...range(9).map((i) => pt(onCircle([x1, -0.5, z1], 'y', r1_, (1.5 + i / 8) * Math.PI))),
];
const belt = loop(-8, 13, 5, 8, 18, 9);
const chain = loop(-7, 14, 6, 8, 14, 6);

/** Screen offset of a local path, for overlay parts. */
const off = (at: V2, p: readonly V2[]): V2[] => p.map(([x, y]) => [at[0] + x, at[1] + y]);

export function DrivesMotorsPumpsMotion() {
  const sensor = pt([0, -12, 50]);
  const slat = [pt([0, -54, 18]), pt([0, 54, 18])];
  return (
    <>
      {[FEED_IN, FEED1, FEED2, FEED3].map((p, i) => <Flow key={i} p={p} stage={1.4 + i * 0.1} />)}
      <Surge p={FEED_IN} delay={1.9} /><Surge p={FEED1} delay={2.6} /><Surge p={FEED2} delay={2.6} /><Surge p={FEED3} delay={2.8} />
      {[VFD1, VFD2].flatMap((at, k) => [-18, 2].map((y, i) => {
        const wave = range(9).map((j): V3 => [13, y + 2 + j * 1.5, 39 + Math.sin(j * 1.5 + i) * 3.4]);
        return <path key={`${k}${i}`} className="pz-wave" d={path2(off(at, wave.map(pt)))} fill="none" stroke="#E0F2FE" strokeWidth={1} />;
      }))}
      <Leds at={VFD1} pts={[[13, -14, 29], [13, 6, 29], [13, -10, 29]]} /><Leds at={VFD2} pts={[[13, -14, 29], [13, 6, 29]]} seed={2} />
      <Leds at={SS} pts={range(6).map((i): V3 => [12, i % 2 ? 12 : -4, 13 + Math.floor(i / 2) * 15])} seed={1} />
      <Rotor at={EM1} c={[0, -78, 24]} r={14} n={7} s={1.6} /><Rotor at={EM2} c={[0, -56, 22]} r={12} n={6} s={1.2} /><Rotor at={EM3} c={[0, -22, 13]} r={8} n={5} s={1.4} />
      <Rotor at={EM1} c={[0, -2, 24]} r={7} n={3} s={1.6} o={0.6} /><Rotor at={EM2} c={[0, 8, 22]} r={5} n={3} s={1.2} o={0.6} />
      <Rotor at={EM1} c={[18, 23, 32]} axis="x" r={5} n={4} s={4} o={0.7} />
      <Rotor at={[628, 520]} c={[0, -20, 9]} r={4.6} n={5} s={1.3} /><Rotor at={[626, 566]} c={[0, -20, 9]} r={5} n={5} s={1.5} />
      <path className="pz-belt" d={path2(off([539, 757], belt), true)} fill="none" stroke="#E0F2FE" strokeWidth={1.1} />
      <path className="pz-belt" d={path2(off([566, 742], chain), true)} fill="none" stroke="#E0F2FE" strokeWidth={1.3} />
      <path className="pz-slats" d={path2(off(CNV, slat))} fill="none" stroke="#4CCBF7" strokeOpacity={0.55} strokeWidth={13} />
      {range(3).map((i) => (
        <circle key={i} className="pz-signal" style={{ animationDelay: `${-i}s` }} cx={r1(EM1[0] + sensor[0])} cy={r1(EM1[1] + sensor[1])} r={20} fill="none" stroke="#7DD3FC" />
      ))}
    </>
  );
}
