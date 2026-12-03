import { A, B, Box, DARK, Line, Person, U } from '../primitives';
import { path2, type V2 } from '../iso';

/** Service road: substation → control house → utility bay. Keyframes in index.css follow the same corners. */
const ROAD: V2[] = [[214, 794], [600, 571.2], [852, 716.7], [1250, 487]];

/** Offsets the polyline by ±w along the vertical, mitred at corners: lane edges in screen space. */
const edge = (w: number) => ROAD.map(([x, y]): V2 => [x, y + w]);

export function RoadLayer() {
  return (
    <>
      <path d={path2([...edge(-15), ...edge(15).reverse()], true)} fill="#0B1226" stroke={A.line} strokeWidth={0.8} />
      <path d={path2(ROAD)} fill="none" stroke="#3570AC" strokeOpacity={0.7} strokeDasharray="9 8" />
    </>
  );
}

export function PersonnelLayer() {
  return (
    <>
      {/* Technicians at the MV and LV/MCC lineups */}
      <Person at={[168, 726]} flip /><Person at={[182, 718]} /><Person at={[330, 722]} flip />
      {/* Engineers at the motors, pumps and compressor skid */}
      <Person at={[436, 782]} flip /><Person at={[448, 776]} flip /><Person at={[574, 694]} flip /><Person at={[512, 590]} />
      {/* Field engineer at PT-101 / FT-204, and the utility bay round */}
      <Person at={[890, 628]} flip /><Person at={[1178, 528]} />
    </>
  );
}
/** People who stand in front of the rotating equipment. */
export function WalkwayCrew() {
  return (
    <>
      <Person at={[1036, 772]} /><Person at={[1132, 792]} flip />
      <Person at={[1216, 748]} flip /><Person at={[1228, 741]} flip /><Person at={[1284, 700]} />
    </>
  );
}

const Wheel = ({ x, y }: { x: number; y: number }) => <ellipse cx={x} cy={y} rx={2} ry={2.4} fill={DARK} stroke="#7DD3FC" strokeWidth={0.8} />;

/** Each vehicle has one sprite per heading; the keyframes swap them at the corners. */
function Forklift({ along }: { along: 'x' | 'y' }) {
  return along === 'y' ? (
    <g>
      <Wheel x={-6} y={5} /><Wheel x={8} y={-3} />
      <Box a={[-5, -10, 3]} b={[5, 8, 9]} t={B} /><Line p={[[-4, -4, 9], [-4, -4, 19], [-4, 5, 19], [-4, 5, 9]]} t={B.hi} /><Line p={[[4, -4, 9], [4, -4, 19], [4, 5, 19], [4, 5, 9]]} t={B.hi} /><Line p={[[-4, -4, 19], [4, -4, 19]]} t={B.hi} />
      <Line p={[[-3, 9, 2], [-3, 9, 22], [3, 9, 22], [3, 9, 2]]} t="#FBBF24" w={1.2} /><Line p={[[-3, 9, 4], [-3, 16, 4]]} t="#FBBF24" w={1.4} /><Line p={[[3, 9, 4], [3, 16, 4]]} t="#FBBF24" w={1.4} />
    </g>
  ) : (
    <g>
      <Wheel x={-8} y={-2} /><Wheel x={6} y={6} />
      <Box a={[-10, -5, 3]} b={[8, 5, 9]} t={B} /><Line p={[[-4, -4, 9], [-4, -4, 19], [5, -4, 19], [5, -4, 9]]} t={B.hi} /><Line p={[[-4, 4, 9], [-4, 4, 19], [5, 4, 19], [5, 4, 9]]} t={B.hi} />
      <Line p={[[9, -3, 2], [9, -3, 22], [9, 3, 22], [9, 3, 2]]} t="#FBBF24" w={1.2} /><Line p={[[9, -3, 4], [16, -3, 4]]} t="#FBBF24" w={1.4} /><Line p={[[9, 3, 4], [16, 3, 4]]} t="#FBBF24" w={1.4} />
    </g>
  );
}
function Truck({ along }: { along: 'x' | 'y' }) {
  return along === 'y' ? (
    <g><Wheel x={-9} y={7} /><Wheel x={9} y={-4} /><Box a={[-6, -14, 3]} b={[6, 4, 9]} t={B} /><Box a={[-6, 4, 3]} b={[6, 14, 17]} t={B} /><Line p={[[6, 6, 10], [6, 12, 10], [6, 12, 15], [6, 6, 15]]} close t="#BAE6FD" fill="#0E5A82" /><Line p={[[0, 5, 17], [0, 5, 20]]} t="#FBBF24" w={2.4} /></g>
  ) : (
    <g><Wheel x={-9} y={-4} /><Wheel x={9} y={7} /><Box a={[-14, -6, 3]} b={[4, 6, 9]} t={B} /><Box a={[4, -6, 3]} b={[14, 6, 17]} t={B} /><Line p={[[14, -4, 10], [14, 4, 10], [14, 4, 15], [14, -4, 15]]} close t="#BAE6FD" fill="#0E5A82" /><Line p={[[5, 0, 17], [5, 0, 20]]} t="#FBBF24" w={2.4} /></g>
  );
}

export function VehicleLayer() {
  return (
    <>
      {([['MV-V02', Truck, 'pz-route pz-route-b'], ['FLT-V01', Forklift, 'pz-route']] as const).map(([id, Sprite, route]) => (
        <g key={id} className={route}>
          <U id={id} moving hit={[-9, -14, 0, 9, 14, 20]}>
            <g className="pz-head-y"><Sprite along="y" /></g>
            <g className="pz-head-x"><Sprite along="x" /></g>
          </U>
        </g>
      ))}
    </>
  );
}
