import { A, B, Arc, Box, CBox, DARK, Flange, Flow, Guard, Line, Louvers, Motor, Pad, Pipe, Ring, Rotor, Surge, Tube, U, Volute, faceX } from '../primitives';
import { boxPts, hull, onCircle, path2, pt, r1, range, run, type V2, type V3 } from '../iso';

const GT: V2 = [960, 742];
const C1: V2 = [1069, 679];
const AC: V2 = [1092, 762];
const GC: V2 = [1166, 720];
const BLW: V2 = [1238, 680];
const FAN: V2 = [1302, 644];
/** Suction / discharge header along the back of the lineup. */
const HEADER: V3[] = run([1086, 715], [1300, 591.5], 26, 'y');

export function RotatingCompressorsZone() {
  return (
    <>
      <Pipe p={HEADER} t={A.hi} w={6} />
      {[[1118, 696.5], [1180, 660.7], [1245, 623]].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}><Line p={[[0, 0, 0], [0, 0, 24]]} t={A.hi} w={1.6} /><Line p={[[0, -6, 22], [0, 6, 30], [0, 6, 22], [0, -6, 30]]} close t={A.hi} fill={DARK} /><Ring c={[0, 10, 38]} axis="x" r={4} t={A} fill={DARK} /><Line p={[[0, 10, 28], [0, 10, 34]]} t={A.hi} /></g>
      ))}

      {/* Turbine-driven compressor, far end first */}
      <g transform={`translate(${C1[0]} ${C1[1]})`}><Pad x={30} y={38} h={6} /></g>
      <U id="C-101" at={C1} hit={[-24, -30, 0, 24, 34, 60]}>
        <Box a={[-18, -24, 0]} b={[18, 28, 8]} t={B} />
        <Tube from={[0, -22, 34]} to={[0, 26, 34]} axis="y" r={22} t={B} w={1} />{[-12, -2, 8, 18].map((y) => <Arc key={y} c={[0, y, 34]} axis="y" r={22} t={B} />)}
        <Ring c={[0, -22, 34]} axis="y" r={10} t={B} fill={DARK} />
        {[-10, 14].map((y) => <g key={y}><Tube from={[0, y, 52]} to={[0, y, 66]} axis="z" r={6} t={B} /><Flange c={[0, y, 66]} axis="z" r={9} t={B} /></g>)}
      </U>
      <g transform={`translate(${GT[0]} ${GT[1]})`}><Pad x={40} y={88} h={6} /><g transform={`translate(${r1(pt([0, 84, 0])[0])} ${r1(pt([0, 84, 0])[1])})`}><Guard y0={2} y1={10} z={34} r={9} /></g></g>
      <U id="GT-001" at={GT} d={path2(hull([...boxPts([-28, -80, 0], [28, 80, 62]), ...boxPts([-30, -82, 60], [30, -44, 96]), ...boxPts([-14, 44, 60], [14, 72, 128])]), true)}>
        <Box a={[-28, -80, 0]} b={[28, 80, 10]} t={B} w={1} />{[-50, -20, 10, 40].map((y) => <Line key={y} p={[[28, y, 0], [28, y, 10]]} t={B} />)}
        <Box a={[-22, 40, 10]} b={[22, 76, 70]} t={B} w={1} /><Line p={[[22, 40, 40], [22, 76, 70]]} t={B} o={0.5} /><Line p={[[22, 40, 70], [22, 76, 40]]} t={B} o={0.5} />
        <Tube from={[0, 58, 70]} to={[0, 58, 84]} axis="z" r={18} r2={13} t={B} /><Tube from={[0, 58, 84]} to={[0, 58, 128]} axis="z" r={13} t={B} w={1} />{[96, 110].map((z) => <Arc key={z} c={[0, 58, z]} axis="z" r={13} t={B} />)}<Ring c={[0, 58, 128]} axis="z" r={9} t={B} fill={DARK} />
        {[-54, -14, 22].map((y) => <Box key={y} a={[-14, y, 10]} b={[14, y + 7, 18]} t={B} />)}
        <Tube from={[0, 18, 38]} to={[0, 42, 38]} axis="y" r={23} r2={28} t={B} w={1} />{[26, 34].map((y) => <Arc key={y} c={[0, y, 38]} axis="y" r={25} t={B} />)}
        <Tube from={[0, -4, 38]} to={[0, 18, 38]} axis="y" r={27} t={B} w={1} />{range(6).map((i) => <Ring key={i} c={onCircle([0, -5, 38], 'y', 22, (i / 6) * Math.PI * 2)} axis="y" r={3.4} t={B} />)}
        <Tube from={[0, -62, 38]} to={[0, -4, 38]} axis="y" r={26} r2={19} t={B} w={1} />{range(8).map((i) => <Arc key={i} c={[0, -56 + i * 6.5, 38]} axis="y" r={25.5 - i * 0.8} t={B} />)}
        <Ring c={[0, -62, 38]} axis="y" r={23} t={B} o={0.7} fill={DARK} />
        <path d={path2(hull([...boxPts([-16, -64, 60], [16, -46, 61]), ...boxPts([-24, -72, 74], [24, -48, 75])]), true)} fill={B.side} stroke={B.line} strokeWidth={0.8} />
        <Box a={[-27, -80, 74]} b={[27, -46, 102]} t={B} w={1} /><Louvers x={27} y0={-77} y1={-49} z0={79} n={5} step={4.6} t={B} />{range(5).map((i) => <Line key={i} p={[[-20 + i * 10, -80, 77], [-20 + i * 10, -80, 99]]} t={B} o={0.7} />)}
        <Pipe p={[[24, -60, 18], [24, 30, 18], [24, 30, 30]]} t={B} w={3.4} />
      </U>
      <U id="LUB-001" at={[888, 798]} hit={[-9, -18, 0, 9, 14, 22]}>
        <CBox x={8} y={14} z={[0, 8]} t={B} /><Tube from={[0, -10, 14]} to={[0, 8, 14]} axis="y" r={6} t={B} /><Line p={[[4, 10, 8], [4, 10, 22]]} t={B} w={1.6} /><Ring c={[4, 10, 22]} axis="x" r={3} t={B} fill={DARK} />
      </U>

      {/* Packaged machines, far to near */}
      <g transform={`translate(${FAN[0]} ${FAN[1]})`}><Pad x={20} y={22} /></g>
      <U id="FAN-001" at={FAN} hit={[-18, -16, 0, 18, 18, 46]}>
        <CBox x={14} y={12} z={[0, 8]} t={B} /><Tube from={[0, -12, 26]} to={[0, 12, 26]} axis="y" r={19} t={B} w={1} /><Ring c={[0, -12, 26]} axis="y" r={16.5} t={B} fill={DARK} />
      </U>
      <g transform={`translate(${BLW[0]} ${BLW[1]})`}><Pad x={18} y={32} /></g>
      <U id="BLW-001" at={BLW} hit={[-16, -30, 0, 16, 28, 44]}>
        <Volute y0={10} y1={24} z={20} r={17} /><Guard y0={2} y1={7} z={14} r={6} /><Motor y0={-28} y1={0} z={14} r={11} />
      </U>
      <g transform={`translate(${GC[0]} ${GC[1]})`}><Pad x={34} y={30} /></g>
      <U id="GC-101" at={GC} hit={[-32, -26, 0, 32, 26, 40]}>
        <CBox x={30} y={24} z={[0, 5]} t={B} /><Box a={[-11, -20, 5]} b={[11, 20, 28]} t={B} w={1} />
        {[-12, 8].map((y) => <g key={y}><Tube from={[11, y + 2, 18]} to={[28, y + 2, 18]} axis="x" r={8} t={B} />{[16, 21].map((x) => <Arc key={x} c={[x, y + 2, 18]} axis="x" r={8} t={B} />)}<Tube from={[20, y + 2, 25]} to={[20, y + 2, 36]} axis="z" r={4} t={B} /></g>)}
        <Tube from={[-20, -20, 34]} to={[-20, 20, 34]} axis="y" r={6} t={B} /><Ring c={[11, -2, 16]} axis="x" r={5} t={B} o={0.6} />
      </U>
      <g transform={`translate(${AC[0]} ${AC[1]})`}><Pad x={22} y={34} /></g>
      <U id="AC-001" at={AC} hit={[-18, -30, 0, 18, 30, 40]}>
        <CBox x={18} y={30} z={[0, 36]} t={B} w={1} /><Louvers x={18} y0={-26} y1={-6} z0={8} n={8} t={B} /><Line p={faceX(18, 0, 26, 6, 32)} close t={B} /><Line p={faceX(18, 6, 18, 18, 28)} close t={B.hi} fill="#0E6A97" />
        <Ring c={[0, -12, 36]} axis="z" r={10} t={B} /><Tube from={[0, 16, 36]} to={[0, 16, 44]} axis="z" r={4} t={B} />
      </U>
    </>
  );
}

export function RotatingCompressorsMotion() {
  const top = pt([0, 58, 130]);
  return (
    <>
      <Flow p={HEADER} stage={3.2} /><Surge p={HEADER} delay={4.2} />
      <Rotor at={GT} c={[0, -62, 38]} r={21} n={14} s={3.4} o={0.8} /><Rotor at={C1} c={[0, -22, 34]} r={9} n={5} s={2.2} /><Rotor at={GT} c={[0, 86, 34]} r={7} n={3} s={2.2} o={0.7} />
      <Rotor at={FAN} c={[0, -12, 26]} r={15.5} n={8} s={0.9} /><Rotor at={BLW} c={[0, -28, 14]} r={8} n={6} s={1.3} /><Rotor at={AC} c={[0, -12, 36]} axis="z" r={8.5} n={5} s={1.8} /><Rotor at={GC} c={[11, -2, 16]} axis="x" r={4.4} n={4} s={2.4} o={0.8} />
      {[-5, 0, 5].map((dx, i) => <path key={dx} className="pz-heat" style={{ animationDelay: `${-i * 1.3}s` }} d={`M${r1(GT[0] + top[0] + dx)} ${r1(GT[1] + top[1])}q4 -10 0 -20t0 -20t0 -20`} fill="none" stroke="#9FD8F5" strokeWidth={1} />)}
    </>
  );
}
