import { A, Arc, B, Box, CBox, DARK, EDGE, Flow, Guard, Leds, Line, Louvers, Motor, Pad, Pipe, Ring, Rotor, Tube, U, Volute, faceX } from '../primitives';
import { range, run, type V2, type V3 } from '../iso';

const N2G: V2 = [1050, 556];
const AD: V2 = [1100, 527];
const GPS: V2 = [1148, 499];
const BLR: V2 = [1216, 466];
const CT: V2 = [1312, 428];
const CWP: V2 = [1332, 506];
export const CHIMNEY: V3 = [0, 34, 118];
export const BOILER_AT = BLR;
export const TOWER_AT = CT;
const STEAM: V3[] = run([1216, 466], [1160, 380], 52, 'x');
const COOL: V3[] = run([1332, 500], [1312, 440], 10, 'y');

export function UtilitiesGasGenZone() {
  return (
    <>
      <U id="CT-001" at={CT} hit={[-26, -52, 0, 26, 52, 58]}>
        <Pad x={30} y={56} /><CBox x={24} y={50} z={[0, 44]} t={{ ...A, line: A.hi }} />
        {range(3).map((i) => {
          const y = -33 + i * 33;
          return (
            <g key={i}>
              <Louvers x={24} y0={y - 14} y1={y + 14} z0={5} n={9} step={3} t={A} /><Line p={[[24, y + 16.5, 0], [24, y + 16.5, 44]]} t={A.hi} />
              <Tube from={[0, y, 44]} to={[0, y, 54]} axis="z" r={15} r2={13} t={{ ...A, line: EDGE }} /><Ring c={[0, y, 54]} axis="z" r={12} t={A} fill={DARK} />
            </g>
          );
        })}
      </U>
      <U id="BLR-001" at={BLR} hit={[-20, -32, 0, 20, 40, 64]}>
        <Pad x={24} y={42} /><Tube from={[0, 34, 0]} to={[0, 34, 118]} axis="z" r={7} r2={5} t={{ ...A, line: A.hi }} />{[40, 70, 100].map((z) => <Arc key={z} c={[0, 34, z]} axis="z" r={7} t={EDGE} />)}
        <Box a={[-15, -26, 0]} b={[15, 22, 10]} t={A} /><Tube from={[0, -30, 28]} to={[0, 24, 28]} axis="y" r={20} t={{ ...A, line: A.hi }} w={1} />{[-18, -4, 10].map((y) => <Arc key={y} c={[0, y, 28]} axis="y" r={20} t={EDGE} />)}
        <Ring c={[0, -30, 28]} axis="y" r={12} t={{ ...A, line: A.hi }} fill="#3B1D0B" /><Tube from={[0, 0, 46]} to={[0, 0, 54]} axis="z" r={5} t={A} />
      </U>
      <Pipe p={STEAM} t="#5B7C99" w={4} />
      <U id="GPS-001" at={GPS} hit={[-14, -18, 0, 14, 18, 46]}>
        <CBox x={14} y={18} z={[0, 4]} t={B} />{[9, -9].map((y) => <g key={y}><Tube from={[0, y, 4]} to={[0, y, 38]} axis="z" r={7.5} t={A} /><Arc c={[0, y, 28]} axis="z" r={7.5} t={EDGE} /><Tube from={[0, y, 38]} to={[0, y, 43]} axis="z" r={4} t={A} /></g>)}<Pipe p={[[10, 16, 14], [10, -16, 14]]} t={B} w={3} />
      </U>
      <U id="AD-001" at={AD} hit={[-12, -16, 0, 12, 16, 38]}>
        <CBox x={12} y={16} z={[0, 32]} t={B} /><Louvers x={12} y0={-13} y1={0} z0={6} n={7} t={B} /><Line p={faceX(12, 3, 13, 16, 27)} close t={B.hi} fill="#0E6A97" /><Tube from={[0, 6, 32]} to={[0, 6, 38]} axis="z" r={4} t={B} />
      </U>
      <U id="N2G-001" at={N2G} hit={[-14, -20, 0, 14, 20, 58]}>
        <Pad x={17} y={23} /><CBox x={13} y={19} z={[0, 4]} t={B} />{[11, -3].map((y) => <g key={y}><Tube from={[-2, y, 4]} to={[-2, y, 50]} axis="z" r={6.5} t={B} />{[18, 34].map((z) => <Arc key={z} c={[-2, y, z]} axis="z" r={6.5} t={B} />)}<Tube from={[-2, y, 50]} to={[-2, y, 55]} axis="z" r={4} t={B} /></g>)}<Box a={[4, -18, 4]} b={[12, -8, 26]} t={B} /><Line p={faceX(12, -16, -10, 14, 23)} close t={B.hi} fill="#0E6A97" />
      </U>
      <Pipe p={COOL} t={A.hi} w={4} />
      <U id="CWP-01" at={CWP} hit={[-11, -28, 0, 11, 24, 28]}><Pad x={13} y={28} /><Volute y0={10} y1={20} z={11} r={10} /><Guard y0={3} y1={7} z={11} r={5} /><Motor y0={-24} y1={0} z={11} r={9} /></U>
    </>
  );
}

export function UtilitiesGasGenMotion() {
  return (
    <>
      <Flow p={STEAM} color="#E0F2FE" stage={3.8} w={1.6} slow /><Flow p={COOL} stage={3.8} />
      {range(3).map((i) => <Rotor key={i} at={CT} c={[0, -33 + i * 33, 54]} axis="z" r={11} n={5} s={2.4 + i * 0.3} o={0.7} />)}
      <Rotor at={CWP} c={[0, -24, 11]} r={6.4} n={5} s={1.2} /><Rotor at={AD} c={[0, -4, 32]} axis="z" r={6} n={4} s={2} o={0.6} />
      <Leds at={N2G} pts={[[12, -15, 10], [12, -11, 10]]} /><Leds at={AD} pts={[[12, 5, 12], [12, 10, 12]]} seed={2} />
    </>
  );
}
