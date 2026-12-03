import { A, Arc, Box, CBox, Column, EDGE, Flange, Flow, Line, Pad, Pipe, Sphere, Surge, Tank, Tube, U } from '../primitives';
import { ground, path2, pt, r1, range, run, type V2, type V3 } from '../iso';

export const FLARE: { at: V2; top: number } = { at: [1346, 334], top: 226 };
const RACK_A: V2 = [862, 566];
const RACK_B: V2 = [1262, 335];
const DC: V2 = [884, 432];
const FR: V2 = [962, 392];

export const RACK_TOP: V3[] = run(RACK_A, RACK_B, 74, 'y');
const TO_DC: V3[] = run([918, 533.7], [DC[0] - 21.6, DC[1] + 12.5], 74, 'x');
const TO_SPHERES: V3[] = [ground(876, 558, 74), ...run([876, 558], [694, 462], 96, 'x'), ground(694, 462, 76)];
const TO_FLARE: V3[] = [...run([1240, 347.7], FLARE.at, 74, 'x')];
export const PROCESS_TRACKS = [RACK_TOP, TO_DC, TO_SPHERES, TO_FLARE];

function Derrick() {
  const { top } = FLARE;
  const n = 9;
  const c = (dx: number, dy: number, z: number): V3 => { const h = 24 - 20 * (z / top); return [dx * h, dy * h, z]; };
  const faces: [number, number, number, number, boolean][] = [[-1, -1, -1, 1, false], [-1, 1, 1, 1, false], [-1, -1, 1, -1, true], [1, -1, 1, 1, true]];
  return (
    <>
      <Pad x={30} y={30} h={6} />
      {faces.map(([a, b, d, e, near], f) => range(n).map((i) => {
        const z0 = (top * i) / n;
        const z1 = (top * (i + 1)) / n;
        return (
          <g key={`${f}${i}`}>
            <Line p={[c(a, b, z0), c(d, e, z1)]} t={near ? A.hi : A} /><Line p={[c(d, e, z0), c(a, b, z1)]} t={near ? A.hi : A} /><Line p={[c(a, b, z1), c(d, e, z1)]} t={near ? EDGE : A} o={0.8} />
          </g>
        );
      }))}
      <Line p={[[0, 0, 0], [0, 0, top + 8]]} t={A.hi} w={3} />
      {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => <Line key={`${a}${b}`} p={[c(a, b, 0), c(a, b, top)]} t={b < 0 || a > 0 ? EDGE : A} w={1.2} />)}
      <Tube from={[0, 0, top]} to={[0, 0, top + 11]} axis="z" r={3.4} r2={4.6} t={{ ...A, line: EDGE }} />
    </>
  );
}

export function ProcessPlantZone() {
  const [sx, sy] = pt([0, 0, 50]);
  return (
    <>
      <U id="FLR-001" at={FLARE.at} d={path2([[-24, 24], [24, 24], [6, -240], [-6, -240]], true)}><Derrick /></U>
      {/* Process pad */}
      <path d={path2([[640, 512], [1010, 298], [1250, 348], [872, 566]], true)} fill="#0A1126" stroke={A.line} />

      <U id="TK-402" at={[1120, 322]} hit={[-34, -34, 0, 34, 34, 44]}><Tank r={34} h={40} /></U>
      <U id="WTP-01" at={[1196, 338]} hit={[-18, -26, 0, 18, 26, 34]}>
        <CBox x={18} y={26} z={[0, 4]} t={A} />{[14, -2, -18].map((y) => <g key={y}><Tube from={[0, y, 4]} to={[0, y, 28]} axis="z" r={7.5} t={A} /><Tube from={[0, y, 28]} to={[0, y, 32]} axis="z" r={4} t={{ ...A, line: EDGE }} /></g>)}<Pipe p={[[12, 22, 10], [12, -24, 10]]} t={A.hi} w={3} />
      </U>
      <U id="TK-403" at={[756, 424]} d={path2([...range(20).map((i): V2 => [sx + 33 * Math.cos((i / 20) * 6.283), sy + 33 * Math.sin((i / 20) * 6.283)])], true)}><Sphere r={26} z={50} /></U>
      <U id="FR-202" at={FR} hit={[-20, -20, 0, 20, 20, 262]}><Column r={19} h={255} n={10} /></U>
      <U id="TK-401" at={[694, 462]} d={path2([...range(20).map((i): V2 => [sx + 33 * Math.cos((i / 20) * 6.283), sy + 33 * Math.sin((i / 20) * 6.283)])], true)}><Sphere r={26} z={50} /></U>
      <Pipe p={[...run(FR, DC, 190, 'x')]} t={A} w={4} />
      <U id="DC-201" at={DC} hit={[-25, -25, 0, 25, 25, 322]}><Column r={25} h={312} n={12} /></U>
      <U id="FLT-001" at={[1080, 392]} hit={[-16, -22, 0, 16, 22, 36]}>
        <CBox x={16} y={22} z={[0, 4]} t={A} />{[10, -10].map((y) => <g key={y}><Tube from={[0, y, 4]} to={[0, y, 30]} axis="z" r={9} t={A} /><Arc c={[0, y, 18]} axis="z" r={9} t={EDGE} /><Tube from={[0, y, 30]} to={[0, y, 35]} axis="z" r={5} t={A} /></g>)}
      </U>
      <U id="GPU-01" at={[1148, 392]} hit={[-20, -30, 0, 20, 30, 40]}>
        <CBox x={20} y={30} z={[0, 4]} t={A} /><Tube from={[-6, -24, 18]} to={[-6, 24, 18]} axis="y" r={10} t={A} /><Tube from={[10, 12, 4]} to={[10, 12, 36]} axis="z" r={7} t={A} /><Arc c={[10, 12, 24]} axis="z" r={7} t={EDGE} /><Pipe p={[[10, -24, 10], [10, 4, 10]]} t={A.hi} w={3} />
        {range(5).map((i) => <Line key={i} p={[[20, -28 + i * 14, 4], [20, -28 + i * 14, 14]]} t={EDGE} o={0.7} />)}<Line p={[[20, -30, 14], [20, 30, 14]]} t={EDGE} />
      </U>
      <U id="RX-301" at={[814, 482]} hit={[-17, -17, 0, 17, 17, 128]}>
        <Tube from={[0, 0, 0]} to={[0, 0, 16]} axis="z" r={14} r2={17} t={A} /><Tube from={[0, 0, 16]} to={[0, 0, 108]} axis="z" r={17} t={A} />{[36, 62, 88].map((z) => <Arc key={z} c={[0, 0, z]} axis="z" r={z === 62 ? 22 : 17} t={z === 62 ? EDGE : A} />)}<Tube from={[0, 0, 108]} to={[0, 0, 122]} axis="z" r={13} r2={5} t={A} />
      </U>
      <U id="PV-301" at={[944, 478]} hit={[-14, -14, 0, 14, 14, 86]}>
        <Tube from={[0, 0, 0]} to={[0, 0, 8]} axis="z" r={16} t={A} /><Tube from={[0, 0, 8]} to={[0, 0, 74]} axis="z" r={14} t={A} />{[26, 46, 62].map((z) => <Arc key={z} c={[0, 0, z]} axis="z" r={14} t={z === 62 ? EDGE : A} />)}<Tube from={[0, 0, 74]} to={[0, 0, 82]} axis="z" r={8} t={A} />
      </U>
      <U id="HX-001" at={[1022, 440]} hit={[-14, -38, 0, 14, 38, 38]}>
        <Pad x={14} y={36} />{[-22, 20].map((y) => <Box key={y} a={[-9, y, 0]} b={[9, y + 4, 12]} t={A} />)}<Tube from={[0, -36, 22]} to={[0, 36, 22]} axis="y" r={12} t={{ ...A, line: A.hi }} />{[-28, -6, 14, 30].map((y) => <Arc key={y} c={[0, y, 22]} axis="y" r={12} t={EDGE} />)}<Flange c={[0, -10, 34]} axis="z" r={6} t={A} />
      </U>

      {/* Two-tier rack carrying everything above to the utilities and compressors */}
      <U id="PRK-01">
        {range(9).map((i) => {
          const at: V2 = [RACK_A[0] + i * 50, RACK_A[1] - i * 28.87];
          return (
            <g key={i} transform={`translate(${at[0]} ${r1(at[1])})`}>
              {[-12, 12].map((x) => <Line key={x} p={[[x, 0, 0], [x, 0, 74]]} t={A.hi} w={1.2} />)}
              <Line p={[[-12, 0, 70], [12, 0, 70]]} t={EDGE} /><Line p={[[-12, 0, 42], [12, 0, 42]]} t={A.hi} />
              {i < 8 && <><Line p={[[12, 0, 0], [12, 57.7, 42]]} t={A} o={0.9} /><Line p={[[12, 57.7, 0], [12, 0, 42]]} t={A} o={0.9} /></>}
            </g>
          );
        })}
        {([[-12, 70, EDGE], [12, 70, EDGE], [-12, 42, A.hi], [12, 42, EDGE]] as const).map(([x, z, t]) => (
          <g key={`${x}${z}`} transform={`translate(${RACK_A[0]} ${RACK_A[1]})`}><Line p={[[x, -8, z], [x, 470, z]]} t={t} /></g>
        ))}
        {[-6, 0, 6].map((x) => <g key={x} transform={`translate(${RACK_A[0]} ${RACK_A[1]})`}><Line p={[[x, 0, 45], [x, 462, 45]]} t={A.hi} w={1.6} o={0.8} /></g>)}
        <Pipe p={RACK_TOP} t={A.hi} w={4} />
      </U>
      <Pipe p={TO_DC} t={A.hi} w={4} /><Pipe p={TO_SPHERES} t={A.hi} w={3.4} /><Pipe p={TO_FLARE} t={A.hi} w={3.4} />
      <U id="TK-404" at={[1348, 606]} hit={[-28, -28, 0, 28, 28, 40]}><Tank r={26} h={36} /></U>
    </>
  );
}

const LIGHTS: V2[] = [
  ...[96, 170, 244].flatMap((z): V2[] => [[DC[0] - 30, DC[1] - z + 6], [DC[0] + 4, DC[1] - z + 18], [DC[0] + 34, DC[1] - z + 4]]),
  ...[80, 150, 220].flatMap((z): V2[] => [[FR[0] - 22, FR[1] - z + 6], [FR[0] + 18, FR[1] - z + 10]]),
  [694, 386], [756, 348], [684, 412], [746, 374], ...range(9).map((i): V2 => [RACK_A[0] + 10 + i * 50, RACK_A[1] - i * 28.9 - 70]),
  [1120, 280], [1090, 300], [1150, 300], [1348, 566], [1326, 580], [FLARE.at[0], 270], [FLARE.at[0], 200],
];

export function ProcessPlantMotion() {
  return (
    <>
      <Flow p={RACK_TOP} stage={3.4} /><Flow p={TO_DC} stage={3.6} /><Flow p={TO_SPHERES} stage={3.8} /><Flow p={TO_FLARE} stage={4} />
      <Surge p={RACK_TOP} delay={4.8} /><Surge p={TO_SPHERES} delay={5} /><Surge p={TO_FLARE} delay={5.4} />
      {range(4).map((g) => (
        <g key={g} className="pz-shimmer" style={{ animationDelay: `${-g * 1.7}s`, animationDuration: `${4.2 + g * 0.9}s` }}>
          {LIGHTS.map(([x, y], i) => i % 4 === g && (
            <g key={i} fill={i % 5 === 1 ? '#FBBF24' : '#BAE6FD'}><circle cx={x} cy={r1(y)} r={3} fillOpacity={0.16} /><circle cx={x} cy={r1(y)} r={1.1} /></g>
          ))}
        </g>
      ))}
      {([[DC[0], DC[1] - 322], [FR[0], FR[1] - 264], [FLARE.at[0], FLARE.at[1] - FLARE.top + 8]] as V2[]).map(([x, y], i) => (
        <g key={x} className="pz-beacon" style={{ animationDelay: `${-i * 0.9}s` }} fill="#EF4444"><circle cx={x} cy={y} r={6} fillOpacity={0.22} /><circle cx={x} cy={y} r={1.9} /></g>
      ))}
    </>
  );
}
