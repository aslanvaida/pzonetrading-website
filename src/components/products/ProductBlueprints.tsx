import { useEffect, useState, type ReactNode } from 'react';
import type { PillarId } from '../../lib/content';
import { path2, pt, r1, range, type V2, type V3 } from '../plant/iso';
import {
  A, Arc, B, Box, Cabinets, DARK, Defs, Flange, Flow, Guard, Leds, Line, Louvers, Motor, Ring, Rotor, Tube, faceX, faceY,
} from '../plant/primitives';

/**
 * Isometric CAD sheets for the five supply divisions. They are drawn with the hero
 * plant's own solids, so a motor here is the same motor the visitor hovered above.
 */

const W = 480;
const H = 300;
const MONO = '"JetBrains Mono", ui-monospace, monospace';

/** World point → sheet point for a drawing placed at `o` and scaled by `k`. */
const place = (o: V2, k: number) => (p: V3): V2 => {
  const [x, y] = pt(p);
  return [o[0] + x * k, o[1] + y * k];
};

/** Drops a sheet point below the drawing, for dimension lines. */
const nudge = ([x, y]: V2, d = 16): V2 => [x, y + d];

/** Leader line from a point on the drawing to a boxed label. */
function Callout({ from, to, label, align = 'start' }: { from: V2; to: V2; label: string; align?: 'start' | 'end' }) {
  const w = label.length * 6.2 + 14;
  const x = align === 'start' ? to[0] : to[0] - w;
  const elbow: V2 = [to[0], from[1] + (to[1] - from[1]) * 0.15];
  return (
    <g>
      <path d={path2([from, elbow, to])} fill="none" stroke="#7DD3FC" strokeOpacity={0.55} strokeWidth={0.75} strokeDasharray="2 2" />
      <circle cx={r1(from[0])} cy={r1(from[1])} r={2.2} fill={DARK} stroke="#00AEEF" strokeWidth={1} />
      <circle className="pz-signal" cx={r1(from[0])} cy={r1(from[1])} r={7} fill="none" stroke="#00AEEF" strokeWidth={0.8} />
      <rect x={r1(x)} y={r1(to[1] - 9)} width={r1(w)} height={18} rx={2} fill="#070A10" fillOpacity={0.9} stroke="#00AEEF" strokeOpacity={0.45} strokeWidth={0.75} />
      <text x={r1(x + 7)} y={r1(to[1] + 3.6)} fontFamily={MONO} fontSize={10} letterSpacing={0.6} fill="#BAE6FD">{label}</text>
    </g>
  );
}

/** Dimension line with end ticks and a centred value. */
function Dim({ a, b, label, off = 0 }: { a: V2; b: V2; label: string; off?: number }) {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2 + off;
  return (
    <g stroke="#3B6EA8" strokeWidth={0.7} fill="none">
      <path d={path2([a, b])} />
      <path d={`M${r1(a[0])} ${r1(a[1] - 4)}V${r1(a[1] + 4)}M${r1(b[0])} ${r1(b[1] - 4)}V${r1(b[1] + 4)}`} />
      <text x={r1(mx)} y={r1(my - 4)} textAnchor="middle" fontFamily={MONO} fontSize={8.5} fill="#5B8CC2" stroke="none">{label}</text>
    </g>
  );
}

/** Live-looking readout that drifts around its nominal values while on screen. */
function Telemetry({ items, active }: { items: { k: string; v: number; unit: string; d?: number; j: number; text?: string }[]; active: boolean }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 1400);
    return () => window.clearInterval(id);
  }, [active]);
  return (
    <g fontFamily={MONO} fontSize={9} letterSpacing={0.5}>
      <circle className="pz-beacon" cx={20} cy={22} r={2.6} fill="#34D399" />
      <text x={28} y={25} fill="#34D399">LIVE</text>
      {items.map((it, i) => {
        const wobble = Math.sin(tick * 1.7 + i * 2.3) * it.j;
        return (
          <text key={it.k} x={20} y={42 + i * 13} fill="#7DD3FC" fillOpacity={0.85}>
            <tspan fill="#5B8CC2">{it.k.padEnd(5, ' ')}</tspan> {it.text ?? `${(it.v + wobble).toFixed(it.d ?? 0)} ${it.unit}`}
          </text>
        );
      })}
    </g>
  );
}

function Sheet({ n, children, active }: { n: number; children: ReactNode; active: boolean }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="pz-bp block h-full w-full" data-paused={active ? undefined : ''} direction="ltr" aria-hidden="true">
      <Defs />
      <defs>
        <pattern id={`bp-grid-${n}`} width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M24 0H0V24" fill="none" stroke="#1E3A5F" strokeOpacity={0.35} strokeWidth={0.5} />
        </pattern>
        <radialGradient id={`bp-glow-${n}`} cx="0.55" cy="0.6" r="0.55">
          <stop offset="0" stopColor="#00AEEF" stopOpacity={0.14} />
          <stop offset="1" stopColor="#00AEEF" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#bp-grid-${n})`} />
      <rect width={W} height={H} fill={`url(#bp-glow-${n})`} />
      {children}
      {/* Title block */}
      <g fontFamily={MONO} fontSize={8.5} letterSpacing={0.8} fill="#5B8CC2">
        <path d={`M${W - 200} ${H - 30}H${W - 12}M${W - 200} ${H - 30}V${H - 12}`} stroke="#1E3A5F" fill="none" />
        <text x={W - 192} y={H - 17}>{`FIG. 0${n} · ISO 1:20 · PZ-DIV-0${n}`}</text>
      </g>
    </svg>
  );
}

// ── Division drawings ──────────────────────────────────────────────────────

function MotorsSheet({ callouts, active }: { callouts: readonly string[]; active: boolean }) {
  const o: V2 = [262, 196];
  const k = 2.05;
  const at = place(o, k);
  return (
    <Sheet n={1} active={active}>
      <Telemetry active={active} items={[{ k: 'SPD', v: 1487, unit: 'rpm', j: 3 }, { k: 'TEMP', v: 64.2, unit: '°C', d: 1, j: 0.6 }, { k: 'LOAD', v: 82, unit: '%', j: 2 }]} />
      <g transform={`translate(${o[0]} ${o[1]}) scale(${k})`}>
        <Box a={[-22, -64, -4]} b={[22, 56, 0]} t={A} />
        <Box a={[-17, -58, 0]} b={[17, 50, 3]} t={B} />
        <g transform="translate(0 -3)">
          <Motor y0={-56} y1={14} z={24} r={19} />
          <Guard y0={18} y1={30} z={24} r={8} />
          <Tube from={[0, 32, 24]} to={[0, 46, 24]} axis="y" r={4} t={B} />
          <Flange c={[0, 46, 24]} axis="y" r={9} t={B} />
          <Rotor at={[0, 0]} c={[0, -56, 24]} r={15} n={7} s={0.9} />
          <Leds at={[0, 0]} pts={[[6.5, -18, 45], [6.5, -14, 45]]} />
          <Flow p={[[0, -19, 44], [0, -19, 64], [0, 40, 64]]} stage={0} />
        </g>
      </g>
      <Dim a={nudge(at([22, -64, -4]))} b={nudge(at([22, 56, -4]))} label="L 1,080" off={4} />
      <Callout from={at([0, -56, 24])} to={[44, 152]} label={callouts[0]} />
      <Callout from={at([0, -19, 46])} to={[250, 40]} label={callouts[1]} />
      <Callout from={at([0, 46, 24])} to={[452, 110]} label={callouts[2]} align="end" />
    </Sheet>
  );
}

function VfdSheet({ callouts, active }: { callouts: readonly string[]; active: boolean }) {
  const o: V2 = [210, 236];
  const k = 1.62;
  const at = place(o, k);
  // Sine reference with its PWM carrier, drawn flat on the sheet.
  const sine = range(61).map((i): V2 => [300 + i * 2.6, 70 - Math.sin((i / 60) * Math.PI * 2) * 22]);
  return (
    <Sheet n={2} active={active}>
      <Telemetry active={active} items={[{ k: 'FREQ', v: 49.8, unit: 'Hz', d: 1, j: 0.2 }, { k: 'IOUT', v: 412, unit: 'A', j: 4 }, { k: 'DC', v: 648, unit: 'V', j: 2 }]} />
      <g>
        <rect x={292} y={36} width={172} height={70} fill="#070A10" fillOpacity={0.7} stroke="#1E3A5F" />
        {range(30).map((i) => {
          const s = Math.sin(((i + 0.5) / 30) * Math.PI * 2);
          const h = Math.abs(s) * 22;
          return <rect key={i} x={r1(300 + i * 5.2)} y={r1(s > 0 ? 70 - h : 70)} width={2.6} height={r1(h)} fill="#2E3192" fillOpacity={0.85} />;
        })}
        <path d={path2(sine)} fill="none" stroke="#00AEEF" strokeWidth={1.4} className="pz-wave" />
        <path d="M296 70H460" stroke="#1E3A5F" strokeWidth={0.6} />
        <text x={300} y={100} fontFamily={MONO} fontSize={8} fill="#5B8CC2" letterSpacing={0.8}>PWM · 4 kHz CARRIER</text>
      </g>
      <g transform={`translate(${o[0]} ${o[1]}) scale(${k})`}>
        <Box a={[-20, -58, -4]} b={[20, 58, 0]} t={A} />
        <Cabinets x={14} y={48} h={84} n={3}>
          {(y0, y1, i) => (
            <g>
              <Line p={faceX(14, y0 + 3, y1 - 3, 52, 74)} close t={B} fill={DARK} />
              <Line p={faceX(14, y0 + 6, y0 + 16, 58, 68)} close t={B} fill="#0B2A4A" />
              <Louvers x={14} y0={y0 + 4} y1={y1 - 4} z0={8} n={6} step={4} t={B} />
              <Leds at={[0, 0]} pts={[[14, y1 - 6, 66], [14, y1 - 6, 62]]} seed={i} />
            </g>
          )}
        </Cabinets>
        <Flow p={[[14, 40, 4], [40, 40, 4], [40, 90, 4]]} stage={0} />
      </g>
      <Callout from={at([14, -32, 63])} to={[40, 130]} label={callouts[0]} />
      <Callout from={at([0, 0, 84])} to={[172, 40]} label={callouts[1]} />
      <Callout from={at([14, 32, 14])} to={[456, 200]} label={callouts[2]} align="end" />
    </Sheet>
  );
}

function LvSheet({ callouts, active }: { callouts: readonly string[]; active: boolean }) {
  const o: V2 = [214, 232];
  const k = 1.5;
  const at = place(o, k);
  return (
    <Sheet n={3} active={active}>
      <Telemetry active={active} items={[{ k: 'BUS', v: 415, unit: 'V', j: 1 }, { k: 'IL1', v: 2140, unit: 'A', j: 18 }, { k: 'PF', v: 0.93, unit: '', d: 2, j: 0.01 }]} />
      <g transform={`translate(${o[0]} ${o[1]}) scale(${k})`}>
        <Box a={[-20, -74, -4]} b={[20, 74, 0]} t={A} />
        <Cabinets x={14} y={64} h={92} n={4}>
          {(y0, y1, i) => (
            <g>
              {range(i === 0 ? 1 : 3).map((r) => {
                const z0 = i === 0 ? 36 : 10 + r * 26;
                const z1 = i === 0 ? 74 : z0 + 20;
                return (
                  <g key={r}>
                    <Line p={faceX(14, y0 + 3, y1 - 3, z0, z1)} close t={B} fill={DARK} />
                    <Line p={faceX(14, y0 + 9, y1 - 9, z0 + 5, z1 - 5)} close t={{ ...B, line: B.hi }} o={0.7} />
                    <Line p={[[14, (y0 + y1) / 2, z0 + 8], [14, (y0 + y1) / 2, z1 - 8]]} t={B.hi} w={1.6} />
                  </g>
                );
              })}
            </g>
          )}
        </Cabinets>
        {/* Top-entry busbar, three phases */}
        {[-6, 0, 6].map((x, i) => (
          <g key={x}>
            <Line p={[[x, -64, 100], [x, 64, 100]]} t={B} w={2.2} />
            <Flow p={[[x, -64, 100], [x, 64, 100]]} stage={i * 0.2} />
          </g>
        ))}
        {[-60, 60].map((y) => <Line key={y} p={[[-8, y, 92], [-8, y, 100], [8, y, 100], [8, y, 92]]} t={A.hi} />)}
      </g>
      <Callout from={at([14, -48, 55])} to={[40, 130]} label={callouts[0]} />
      <Callout from={at([0, 10, 100])} to={[300, 40]} label={callouts[1]} />
      <Callout from={at([14, 40, 33])} to={[456, 196]} label={callouts[2]} align="end" />
    </Sheet>
  );
}

function MptSheet({ callouts, active }: { callouts: readonly string[]; active: boolean }) {
  const o: V2 = [246, 206];
  const k = 1.75;
  const at = place(o, k);
  return (
    <Sheet n={4} active={active}>
      <Telemetry active={active} items={[{ k: 'TQ', v: 18.6, unit: 'kNm', d: 1, j: 0.3 }, { k: 'OUT', v: 74, unit: 'rpm', j: 1 }, { k: 'OIL', v: 58.4, unit: '°C', d: 1, j: 0.4 }]} />
      <g transform={`translate(${o[0]} ${o[1]}) scale(${k})`}>
        <Box a={[-26, -70, -4]} b={[26, 66, 0]} t={A} />
        {/* Motor → coupling → gearbox */}
        <Box a={[-12, -66, 0]} b={[12, -26, 4]} t={B} />
        <Motor y0={-66} y1={-30} z={18} r={11} />
        <Guard y0={-26} y1={-16} z={18} r={6} />
        <Box a={[-22, -12, 0]} b={[22, 30, 44]} t={B} w={1} />
        <Line p={faceY(-12, -18, 18, 6, 40)} close t={B} o={0.5} />
        <Ring c={[0, -12, 18]} axis="y" r={9} t={B} fill={DARK} w={1} />
        <Rotor at={[0, 0]} c={[0, -12.5, 18]} r={8} n={10} s={1.6} />
        <Ring c={[22, 9, 30]} axis="x" r={12} t={B} fill={DARK} w={1} />
        <Rotor at={[0, 0]} c={[22.5, 9, 30]} axis="x" r={11} n={14} s={4.2} />
        {range(4).map((i) => <Arc key={i} c={[0, -6 + i * 8, 44]} axis="y" r={3} t={B} />)}
        {/* Output shaft with a belt drive to a driven pulley */}
        <Tube from={[22, 9, 30]} to={[44, 9, 30]} axis="x" r={4} t={B} />
        <Tube from={[44, 9, 30]} to={[50, 9, 30]} axis="x" r={10} t={B} />
        <Tube from={[44, 54, 16]} to={[50, 54, 16]} axis="x" r={7} t={B} />
        <Line p={[[47, 9, 40], [47, 54, 23]]} t="#7DD3FC" w={1.2} />
        <Line p={[[47, 9, 20], [47, 54, 9]]} t="#7DD3FC" w={1.2} />
        <path d={path2([pt([47, 9, 40]), pt([47, 54, 23])])} className="pz-belt" fill="none" stroke="#00AEEF" strokeWidth={1.6} />
      </g>
      <Callout from={at([22, 9, 30])} to={[300, 36]} label={callouts[0]} />
      <Callout from={at([0, -21, 18])} to={[40, 150]} label={callouts[1]} />
      <Callout from={at([50, 54, 16])} to={[456, 210]} label={callouts[2]} align="end" />
    </Sheet>
  );
}

function CmSheet({ callouts, active }: { callouts: readonly string[]; active: boolean }) {
  const o: V2 = [196, 224];
  const k = 2.2;
  const at = place(o, k);
  const bars = [0.25, 0.3, 0.9, 0.35, 0.55, 0.3, 0.2, 0.75, 0.3, 0.25, 0.4, 0.2, 0.32, 0.18, 0.5, 0.22];
  return (
    <Sheet n={5} active={active}>
      <Telemetry active={active} items={[{ k: 'VEL', v: 2.4, unit: 'mm/s', d: 1, j: 0.2 }, { k: 'BRG', v: 71.8, unit: '°C', d: 1, j: 0.5 }, { k: 'ISO', v: 0, unit: '', j: 0, text: 'ZONE A · OK' }]} />
      {/* FFT spectrum panel */}
      <g>
        <rect x={300} y={36} width={164} height={84} fill="#070A10" fillOpacity={0.7} stroke="#1E3A5F" />
        {bars.map((h, i) => (
          <rect key={i} className="pz-bar" style={{ animationDelay: `${-i * 0.37}s` }} x={308 + i * 9.6} y={r1(108 - h * 52)} width={5.6} height={r1(h * 52)} fill={h > 0.7 ? '#00AEEF' : '#2E3192'} />
        ))}
        <path d="M304 108H460" stroke="#1E3A5F" strokeWidth={0.6} />
        <path d="M304 64H460" stroke="#FBBF24" strokeOpacity={0.6} strokeWidth={0.7} strokeDasharray="3 3" />
        <text x={308} y={132} fontFamily={MONO} fontSize={8} fill="#5B8CC2" letterSpacing={0.8}>FFT · 1×  2×  BPFO</text>
      </g>
      <g transform={`translate(${o[0]} ${o[1]}) scale(${k})`}>
        <Box a={[-18, -58, -4]} b={[18, 50, 0]} t={A} />
        <Box a={[-14, -54, 0]} b={[14, 46, 3]} t={B} />
        <Motor y0={-52} y1={0} z={20} r={13} />
        <Box a={[-7, 4, 3]} b={[7, 16, 16]} t={B} />
        <Tube from={[0, 3, 20]} to={[0, 17, 20]} axis="y" r={10} t={B} />
        <Tube from={[0, 17, 20]} to={[0, 44, 20]} axis="y" r={3.4} t={B} />
        {/* Sensors: vibration on the bearing housing, RTD on the motor DE */}
        <Tube from={[0, 10, 30]} to={[0, 10, 38]} axis="z" r={2.6} t={{ ...B, line: '#7DD3FC' }} />
        <Tube from={[7, -6, 22]} to={[12, -6, 22]} axis="x" r={2.2} t={{ ...B, line: '#7DD3FC' }} />
        <Flow p={[[0, 10, 38], [0, 10, 52], [0, 60, 52]]} stage={0} />
        <Ring c={[0, 10, 38]} axis="z" r={6} t={{ ...B, line: '#00AEEF' }} o={0.6} />
      </g>
      <Callout from={at([0, 10, 38])} to={[170, 40]} label={callouts[0]} />
      <Callout from={at([12, -6, 22])} to={[40, 160]} label={callouts[1]} />
      <Callout from={at([0, 44, 20])} to={[456, 222]} label={callouts[2]} align="end" />
    </Sheet>
  );
}

const SHEETS: Record<PillarId, (p: { callouts: readonly string[]; active: boolean }) => JSX.Element> = {
  motors: MotorsSheet,
  vfd: VfdSheet,
  lv: LvSheet,
  mpt: MptSheet,
  cm: CmSheet,
};

export function ProductBlueprint({ id, callouts, active }: { id: PillarId; callouts: readonly string[]; active: boolean }) {
  const Sheet = SHEETS[id];
  return <Sheet callouts={callouts} active={active} />;
}
