import { A, B, Box, Cabinets, CBox, DARK, Flow, Leds, Line, Louvers, Pad, Pipe, Ring, Surge, Tube, U, faceX } from '../primitives';
import { ground, range, run, type V2, type V3 } from '../iso';

const TR: { id: 'TR-001' | 'TR-002'; at: V2 }[] = [{ id: 'TR-002', at: [134, 574] }, { id: 'TR-001', at: [62, 615] }];
const MV: V2 = [122, 694];
const LV: V2 = [214, 748];
const MCC: V2 = [300, 698];

/** Conduits, shared by the drawing and the power flow. */
export const HV: V3[] = [ground(62, 615, 46), ...run([62, 615], [108, 690], 66, 'x')];
export const BUSBAR: V3[] = [...run(MV, LV, 78, 'x').slice(0, 3), ...run(LV, MCC, 78, 'y').slice(1)];

function Transformer() {
  return (
    <>
      <CBox x={17} y={15} z={[0, 32]} t={B} w={1} />
      <Tube from={[0, -10, 38]} to={[0, 10, 38]} axis="y" r={5} t={B} />
      {range(6).map((i) => <Box key={i} a={[17, -13 + i * 4.6, 5]} b={[25, -11 + i * 4.6, 28]} t={B} w={0.6} />)}
      {[-8, 0, 8].map((y) => (
        <g key={y}>
          <Tube from={[-8, y, 32]} to={[-8, y, 46]} axis="z" r={2.6} r2={1.6} t={B} />
          {[36, 39, 42].map((z) => <Ring key={z} c={[-8, y, z]} axis="z" r={3.4} t={B} o={0.8} />)}
        </g>
      ))}
    </>
  );
}

export function ElectricalSubstationZone() {
  return (
    <>
      {/* Bunded transformer pad */}
      <g transform="translate(98 595)">
        <Box a={[-32, -76, -4]} b={[34, 76, 0]} t={A} />
        <Line p={[[-28, -72, 3], [30, -72, 3], [30, 72, 3], [-28, 72, 3]]} close t={A.hi} o={0.7} />
        <Line p={[[30, -72, 0], [30, -72, 3]]} t={A.hi} /><Line p={[[30, 72, 0], [30, 72, 3]]} t={A.hi} />
      </g>
      {TR.map(({ id, at }) => <U key={id} id={id} at={at} hit={[-17, -15, 0, 25, 15, 46]}><Transformer /></U>)}
      {/* Firewall between the units */}
      <g transform="translate(98 595)"><Box a={[-22, -2, 0]} b={[24, 2, 46]} t={A} /></g>

      <g transform={`translate(${MV[0]} ${MV[1]})`}><Pad x={26} y={74} /></g>
      <U id="MV-SWG-01" at={MV} hit={[-16, -66, 0, 16, 66, 68]}>
        <Cabinets x={16} y={66} h={58} n={6}>
          {(a, b) => (
            <>
              <Line p={faceX(16, a, b, 42, 55)} close t={B} fill="#0B2A44" o={0.8} />
              <Line p={faceX(16, a, b, 4, 19)} close t={B} o={0.6} />
              <Louvers x={16} y0={a + 4} y1={b - 4} z0={7} n={3} t={B} />
              <Line p={faceX(16, a, b, 22, 39)} close t={B} o={0.7} />
            </>
          )}
        </Cabinets>
        <Box a={[-8, -64, 58]} b={[8, 64, 67]} t={B} />
      </U>
      <U id="CB-101" at={MV} hit={[15, -42, 22, 16, -24, 39]}>
        <Line p={faceX(16, -42, -24, 22, 39)} close t={B.hi} fill="#0E5A82" w={1} />
        <Line p={faceX(16, -37, -29, 26, 35)} close t={B.hi} /><Line p={[[16, -33, 28], [16, -33, 33]]} t="#E0F2FE" w={1.4} />
      </U>
      <U id="PR-101" at={MV} hit={[15, -42, 42, 16, -24, 55]}>
        <Line p={faceX(16, -42, -24, 42, 55)} close t={B.hi} fill="#123B63" w={1} />
        <Line p={faceX(16, -39, -32, 46, 52)} close t={B.hi} fill="#0EA5E9" />
      </U>

      <Pipe p={HV} t={B} w={3.4} />
      <U id="BUS-01">
        <Pipe p={BUSBAR} t={B} w={6} />
        {[MV, LV, MCC].map((a) => <g key={a[0]} transform={`translate(${a[0]} ${a[1]})`}><Box a={[-5, -5, 50]} b={[5, 5, 78]} t={B} /></g>)}
      </U>

      <g transform={`translate(${LV[0]} ${LV[1]})`}><Pad x={23} y={50} /></g>
      <g transform={`translate(${MCC[0]} ${MCC[1]})`}><Pad x={23} y={50} /></g>
      <U id="MCC-01" at={MCC} hit={[-14, -44, 0, 14, 44, 52]}>
        <Cabinets x={14} y={44} h={52} n={4}>
          {(a, b) => range(4).map((k) => (
            <g key={k}>
              <Line p={faceX(14, a, b, 3 + k * 12, 13 + k * 12)} close t={B} o={0.8} />
              <Line p={[[14, b - 4, 6 + k * 12], [14, b - 4, 10 + k * 12]]} t={B.hi} w={1.2} />
            </g>
          ))}
        </Cabinets>
      </U>
      <U id="LV-SWG-01" at={LV} hit={[-14, -44, 0, 14, 44, 52]}>
        <Cabinets x={14} y={44} h={52} n={4}>
          {(a, b) => (
            <>
              <Line p={faceX(14, a, b, 30, 49)} close t={B} o={0.8} />
              <Line p={faceX(14, a + 4, b - 4, 36, 45)} close t={B.hi} fill="#0E5A82" o={0.9} />
              <Line p={faceX(14, a, b, 4, 27)} close t={B} o={0.7} />
              <Louvers x={14} y0={a + 4} y1={b - 4} z0={8} n={5} t={B} />
            </>
          )}
        </Cabinets>
      </U>

      {/* Local panels */}
      <U id="EDP-01" at={[50, 738]} hit={[-7, -10, 0, 7, 10, 38]}>
        <CBox x={7} y={10} z={[0, 38]} t={B} /><Line p={faceX(7, -8, 8, 6, 34)} close t={B} o={0.7} /><Line p={faceX(7, -5, 5, 20, 30)} close t={B.hi} fill="#0E5A82" />
      </U>
      <U id="ICP-01" at={[92, 762]} hit={[-7, -10, 0, 7, 10, 34]}>
        <CBox x={7} y={10} z={[0, 34]} t={B} /><Line p={faceX(7, -7, 7, 18, 30)} close t={B.hi} fill="#0E6A97" />
        {[-5, 0, 5].map((y) => <Ring key={y} c={[7, y, 11]} axis="x" r={1.8} t={B} fill={DARK} />)}
      </U>
      <U id="JB-104" at={[138, 786]} hit={[-5, -7, 0, 5, 7, 24]}>
        <Line p={[[0, 0, 0], [0, 0, 10]]} t={B} w={2} /><CBox x={4} y={7} z={[10, 22]} t={B} />
      </U>
    </>
  );
}

export function ElectricalSubstationMotion() {
  return (
    <>
      <Flow p={HV} stage={0.6} /><Flow p={BUSBAR} stage={1} />
      <Surge p={HV} delay={0.6} /><Surge p={BUSBAR} delay={1.2} />
      <Leds at={MV} pts={range(6).flatMap((i): V3[] => [[16, -66 + i * 22 + 15, 49], [16, -66 + i * 22 + 18, 49]])} />
      <Leds at={LV} pts={range(4).map((i): V3 => [14, -44 + i * 22 + 18, 47])} seed={3} />
      <Leds at={MCC} pts={range(16).map((i): V3 => [14, -44 + (i % 4) * 22 + 6, 8 + Math.floor(i / 4) * 12])} seed={5} />
      <Leds at={[92, 762]} pts={[[7, -5, 24], [7, 4, 24]]} seed={1} />
    </>
  );
}
