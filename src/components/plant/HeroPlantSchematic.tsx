import { memo, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useLang } from '../../lib/i18n';
import { useParallax } from '../../lib/useParallax';
import { EquipmentHoverPopup } from './EquipmentHoverPopup';
import { PlantAtmosphere, type Emitter } from './PlantAtmosphere';
import { EQUIPMENT_REGISTRY, type Equipment, type EquipmentId } from './equipmentData';
import { BOX, VIEW, pt, path3, r1, run, type V2, type V3 } from './iso';
import { Defs, PlantContext, type PlantHandlers } from './primitives';
import { DrivesMotorsPumpsMotion, DrivesMotorsPumpsZone, FEED1 } from './zones/DrivesMotorsPumpsZone';
import { BUSBAR, ElectricalSubstationMotion, ElectricalSubstationZone, HV } from './zones/ElectricalSubstationZone';
import { PersonnelLayer, RoadLayer, VehicleLayer, WalkwayCrew } from './zones/PipingAndPersonnelLayer';
import { FLARE, PROCESS_TRACKS, ProcessPlantMotion, ProcessPlantZone } from './zones/ProcessPlantZone';
import { RoboticAutomationMotion, RoboticAutomationZone } from './zones/RoboticAutomationZone';
import { RotatingCompressorsMotion, RotatingCompressorsZone } from './zones/RotatingCompressorsZone';
import { BOILER_AT, CHIMNEY, TOWER_AT, UtilitiesGasGenMotion, UtilitiesGasGenZone } from './zones/UtilitiesGasGenZone';

const chimney = pt(CHIMNEY);
const EMITTERS: Emitter[] = [
  { kind: 'flare', x: FLARE.at[0], y: FLARE.at[1] - FLARE.top - 11 },
  { kind: 'steam', x: BOILER_AT[0] + chimney[0], y: BOILER_AT[1] + chimney[1] },
  { kind: 'steam', x: TOWER_AT[0], y: TOWER_AT[1] - 58 },
];

/** Units the idle tour spotlights, in order. */
const TOUR: EquipmentId[] = ['TR-001', 'VFD-001', 'EM-001', 'ROB-001', 'GT-001', 'DC-201'];
const TOUR_STEP = 3600;
/** Pointer quiet time before the tour resumes. */
const TOUR_RESUME = 5000;
const SURGE_RATE = 1.6;

/** TR-001 → MV-SWG-01 → VFD-001 → EM-001 → GT-001, for the surge wave. */
const SURGE_PATH: V3[] = [...HV, ...BUSBAR, ...run([300, 698], [380, 652], 66, 'y'), ...FEED1, ...run([366, 772], [930, 760], 30, 'x')];
const SURGE_NODES: { at: V2; delay: number }[] = [
  { at: [62, 585], delay: 0 }, { at: [122, 650], delay: 0.25 }, { at: [380, 612], delay: 0.7 }, { at: [372, 718], delay: 1.05 }, { at: [925, 665], delay: 1.7 },
];
/**
 * Desktop composition. The plant is sized from the hero frame, anchored to its bottom
 * and inline-end edge: wide enough to fill the space beside the headline (its far edge
 * stops LEFT_STOP of the way in), short enough that the flare tip stays TIP_CLEAR px
 * under the navbar. GUTTER keeps the flare tower whole and holds the elevation ruler.
 */
const LEFT_STOP = 0.08;
const TIP_CLEAR = 40;
const GUTTER = 56;
/** Drawing y (viewBox units) of the flare's flame tip and of the frame's floor line. */
const TIP_Y = FLARE.at[1] - FLARE.top - 18;
const FLOOR_Y = BOX.y + BOX.h;

/** Elevation datum (+00M at the flare tower's base) and drawing units per metre. */
const DATUM_Y = FLARE.at[1];
const PER_M = FLARE.top / 45;

/** Reticles over the four flagship units. */
const RETICLES: V2[] = [[62, 552], [380, 584], [368, 700], [912, 626]];

/** Isometric light pools under the energised areas (ellipses in a 1.73:1 ground ratio). */
function FloorLight() {
  const pool = (cx: number, cy: number, rx: number, fill: string) => (
    <ellipse className="pz-pool" cx={cx} cy={cy} rx={rx} ry={r1(rx / 1.732)} fill={fill} />
  );
  return (
    <g>
      <defs>
        <radialGradient id="pl-pool-cyan"><stop offset="0" stopColor="rgb(0,174,239)" stopOpacity={0.14} /><stop offset="1" stopColor="rgb(0,174,239)" stopOpacity={0} /></radialGradient>
        <radialGradient id="pl-pool-amber"><stop offset="0" stopColor="rgb(249,115,22)" stopOpacity={0.11} /><stop offset="1" stopColor="rgb(249,115,22)" stopOpacity={0} /></radialGradient>
      </defs>
      {pool(230, 690, 260, 'url(#pl-pool-cyan)')}
      {pool(470, 720, 200, 'url(#pl-pool-cyan)')}
      {pool(1010, 715, 330, 'url(#pl-pool-cyan)')}
      {pool(1320, 360, 140, 'url(#pl-pool-amber)')}
    </g>
  );
}

function Reticles() {
  return (
    <g fill="none" stroke="#7DD3FC" aria-hidden="true">
      {RETICLES.map(([x, y], i) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d="M-5 0H5M0 -5V5" strokeWidth={1.1} />
          <circle className="pz-reticle" style={{ animationDelay: `${-i * 0.7}s` }} r={10} strokeWidth={1} />
          <circle r={3} strokeOpacity={0.5} strokeWidth={0.8} />
        </g>
      ))}
    </g>
  );
}

/** One bright pass through the power chain, replayed on every switch to peak. */
function SurgeWave() {
  const d = path3(SURGE_PATH);
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} pathLength={1} className="pz-surge-wave" stroke="#00AEEF" strokeOpacity={0.35} strokeWidth={10} />
      <path d={d} pathLength={1} className="pz-surge-wave" stroke="#E0F2FE" strokeWidth={2.6} />
      {SURGE_NODES.map(({ at, delay }) => (
        <circle key={at[0]} className="pz-surge-node" style={{ animationDelay: `${delay}s` }} cx={at[0]} cy={at[1]} r={22} stroke="#7DD3FC" strokeWidth={1.4} />
      ))}
    </g>
  );
}

/**
 * Process and energy pulses: short cyan glints gliding along the pipe rack toward the
 * columns and flare, and along the substation bus. Stroke-dashoffset on paths with
 * pathLength 1, staggered so the right side always has one or two in flight.
 */
const PULSE_TRACKS: { p: readonly V3[]; dur: number; delay: number }[] = [
  { p: HV, dur: 3.4, delay: 0 },
  { p: BUSBAR, dur: 4.2, delay: -1.6 },
  { p: PROCESS_TRACKS[0], dur: 4.6, delay: -0.8 },
  { p: PROCESS_TRACKS[0], dur: 4.6, delay: -3.1 },
  { p: PROCESS_TRACKS[1], dur: 3.2, delay: -2.2 },
  { p: PROCESS_TRACKS[2], dur: 3.8, delay: -0.4 },
  { p: PROCESS_TRACKS[3], dur: 2.6, delay: -1.2 },
];
function Pulses() {
  return (
    <g fill="none" strokeLinecap="round" aria-hidden="true">
      {PULSE_TRACKS.map(({ p, dur, delay }, i) => {
        const d = path3(p);
        const style = { animationDuration: `${dur}s`, animationDelay: `${delay}s` };
        return (
          <g key={i}>
            <path d={d} pathLength={1} className="pz-pulse" style={style} stroke="#00AEEF" strokeOpacity={0.28} strokeWidth={6} />
            <path d={d} pathLength={1} className="pz-pulse" style={style} stroke="#BAE6FD" strokeWidth={1.6} />
          </g>
        );
      })}
    </g>
  );
}

/**
 * Elevation ruler in the inline-end gutter, on the flare tower's own heights: a 0.5px
 * hairline with 5 m ticks, labels every 15 m, and one cyan datum tick at +00M.
 * Outside the mirrored drawing, so its numerals never flip; it changes sides in Arabic.
 */
function ElevationRuler({ scale, rtl }: { scale: number; rtl: boolean }) {
  const u = 1 / scale; // drawing units per CSS px
  const x = rtl ? BOX.x - (GUTTER - 22) * u : BOX.x + BOX.w + (GUTTER - 22) * u;
  const side = rtl ? 1 : -1; // ticks and labels point into the plant
  const marks = Array.from({ length: 10 }, (_, i) => i * 5);
  const font = 8.5 * u;
  return (
    <svg viewBox={VIEW} preserveAspectRatio="xMidYMax meet" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden="true" shapeRendering="geometricPrecision">
      <line x1={x} x2={x} y1={DATUM_Y - 47 * PER_M} y2={DATUM_Y + 2 * PER_M} stroke="#334155" strokeWidth={0.5} vectorEffect="non-scaling-stroke" />
      {marks.map((m) => {
        const y = DATUM_Y - m * PER_M;
        const major = m % 15 === 0;
        const len = (major ? 9 : 4.5) * u;
        return (
          <g key={m}>
            <line x1={x} x2={x + side * len} y1={y} y2={y} stroke={m === 0 ? '#00AEEF' : '#334155'} strokeWidth={m === 0 ? 0.8 : 0.5} vectorEffect="non-scaling-stroke" />
            {major && (
              <text
                x={x + side * (len + 4 * u)}
                y={y}
                dy="0.34em"
                textAnchor={rtl ? 'start' : 'end'}
                direction="ltr" // numerals read +15M in Arabic too; also fixes what start/end mean
                fontSize={font}
                letterSpacing={font * 0.12}
                fill={m === 0 ? '#38BDF8' : '#475569'}
                className="font-mono tabular-nums"
              >
                {`+${String(m).padStart(2, '0')}M`}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** Fades in once the intro hands off, `on` seconds later. */
const Stage = ({ on, children }: { on: number; children: ReactNode }) => (
  <g className="pz-supplied" style={{ '--pz-on': `${on}s` } as CSSProperties}>{children}</g>
);

/** Behind the vehicles. */
const BackLayer = memo(function BackLayer() {
  return (
    <>
      <Defs />
      <g className="pz-infra"><FloorLight /><RoadLayer /><ProcessPlantZone /></g>
      <Stage on={3}><UtilitiesGasGenZone /></Stage>
      <Stage on={0.6}><ElectricalSubstationZone /></Stage>
      <Stage on={1.3}><DrivesMotorsPumpsZone /></Stage>
      <Stage on={2}><RoboticAutomationZone /></Stage>
      <g className="pz-infra"><PersonnelLayer /></g>
    </>
  );
});
/** In front of the vehicles. */
const FrontLayer = memo(function FrontLayer() {
  return <Stage on={2.6}><RotatingCompressorsZone /><WalkwayCrew /></Stage>;
});
const MotionLayer = memo(function MotionLayer({ running, surges }: { running: boolean; surges: number }) {
  return (
    <>
      <Stage on={3.4}><Reticles /></Stage>
      <Stage on={3.8}><Pulses /></Stage>
      {surges > 0 && <SurgeWave key={surges} />}
      <g className="pz-infra"><ProcessPlantMotion /></g>
      <Stage on={3}><UtilitiesGasGenMotion /></Stage>
      <Stage on={0.6}><ElectricalSubstationMotion /></Stage>
      <Stage on={1.3}><DrivesMotorsPumpsMotion /></Stage>
      <Stage on={2}><RoboticAutomationMotion running={running} /></Stage>
      <Stage on={2.6}><RotatingCompressorsMotion /></Stage>
    </>
  );
});

export function HeroPlantSchematic({ live, still, touring, surge, onSelect, onFirstInspect }: {
  /** True once the intro hands off. */
  live: boolean;
  /** Skip the power-up: the plant is already running. */
  still: boolean;
  /** The intro has finished: the idle tour may run. */
  touring: boolean;
  /** Peak load: everything runs faster and brighter. */
  surge: boolean;
  onSelect: (e: Equipment) => void;
  onFirstInspect: () => void;
}) {
  const { t, lang } = useLang();
  const [scale, setScale] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const clone = useRef<SVGUseElement>(null);
  const cursor = useRef({ x: 0, y: 0 });
  const touchArmed = useRef<EquipmentId | null>(null);
  const hovered = useRef<EquipmentId | null>(null);
  const [active, setActive] = useState<EquipmentId | null>(null);
  const rate = useRef(1);
  const [surges, setSurges] = useState(0);
  const lastUser = useRef(0);
  const lit = useRef<Element | null>(null);
  const anchor = useRef<Element | null>(null);
  const firstInspect = useRef(onFirstInspect);
  firstInspect.current = onFirstInspect;
  const [inView, setInView] = useState(true);
  const [hidden, setHidden] = useState(() => document.hidden);
  const reduce = useReducedMotion();
  const { x, y } = useParallax(6);
  const running = live && inView && !hidden && !reduce;

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting));
    io.observe(el);
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);
  // Desktop composition: the plant is sized and anchored from the hero frame (see
  // LEFT_STOP / TIP_CLEAR / GUTTER) rather than pushed down until it clears the copy;
  // a gradient behind the copy keeps the text readable over it. Phones keep the
  // stacked layout (the plant fills the bottom of the hero, below the copy), inset to the
  // copy's 20px margins so the flare tower never touches the screen edge.
  useEffect(() => {
    const el = root.current;
    const frame = el?.parentElement;
    if (!el || !frame) return;
    const fit = () => {
      const st = el.style;
      if (window.innerWidth < 768) {
        st.cssText = '';
        setScale(0);
        return;
      }
      const W = frame.clientWidth;
      const H = frame.clientHeight;
      const nav = document.querySelector('header nav')?.getBoundingClientRect();
      const navBottom = nav ? nav.bottom - frame.getBoundingClientRect().top : 72;
      const byWidth = (W - GUTTER - W * LEFT_STOP) / BOX.w;
      const byHeight = (H - navBottom - TIP_CLEAR) / (FLOOR_Y - TIP_Y);
      const k = Math.max(0.2, Math.min(byWidth, byHeight));
      const w = BOX.w * k;
      const h = BOX.h * k;
      st.inset = 'auto';
      st.bottom = '0px';
      st.insetInlineEnd = `${GUTTER}px`;
      st.width = `${Math.round(w)}px`;
      st.height = `${Math.round(h)}px`;
      setScale(k);
    };
    let raf = 0;
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(fit);
    };
    fit();
    const ro = new ResizeObserver(schedule);
    ro.observe(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  useEffect(() => {
    if (root.current) root.current.inert = !live;
  }, [live]);

  /** Lights one unit: a lifted copy for static units, in place for moving ones. */
  const light = useCallback((id: EquipmentId | null) => {
    lit.current?.removeAttribute('data-hot');
    lit.current = null;
    clone.current?.removeAttribute('href');
    if (!id) return;
    const el = document.getElementById(`eq-${id}`);
    if (el?.hasAttribute('data-moving')) {
      el.setAttribute('data-hot', '');
      lit.current = el;
    } else clone.current?.setAttribute('href', `#eq-${id}`);
  }, []);

  /** Writes the popup position straight to the element; flips at the viewport edges. */
  const place = useCallback(() => {
    const el = popup.current;
    if (!el) return;
    // Tour cards sit beside their unit instead of following the cursor.
    if (anchor.current) {
      const r = anchor.current.getBoundingClientRect();
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const left = r.right + 12 + w + 8 > window.innerWidth ? r.left - 12 - w : r.right + 12;
      const top = Math.min(window.innerHeight - h - 8, Math.max(8, r.top + r.height / 2 - h / 2));
      el.style.transform = `translate3d(${Math.round(Math.max(8, left))}px, ${Math.round(top)}px, 0)`;
      return;
    }
    const { x: cx, y: cy } = cursor.current;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const left = cx + 16 + w + 8 > window.innerWidth ? cx - 16 - w : cx + 16;
    const top = cy - 12 - h < 8 ? cy + 18 : cy - 12 - h;
    el.style.transform = `translate3d(${Math.max(8, left)}px, ${top}px, 0)`;
  }, []);
  useEffect(place, [active, place]);

  const clear = useCallback(() => {
    hovered.current = null;
    touchArmed.current = null;
    anchor.current = null;
    light(null);
    setActive(null);
  }, [light]);
  // A scroll moves the plant from under the cursor without a mouse event.
  useEffect(() => {
    if (!active) return;
    window.addEventListener('scroll', clear, { passive: true });
    return () => window.removeEventListener('scroll', clear);
  }, [active, clear]);

  const handlers = useMemo<PlantHandlers>(() => ({
    enter: (id, e: MouseEvent<SVGGElement>) => {
      cursor.current = { x: e.clientX, y: e.clientY };
      hovered.current = id;
      lastUser.current = performance.now();
      anchor.current = null;
      // The user takes over from the tour at once.
      light(id);
      setActive(id);
      firstInspect.current();
    },
    move: (e) => {
      cursor.current = { x: e.clientX, y: e.clientY };
      lastUser.current = performance.now();
      place();
    },
    leave: () => {
      lastUser.current = performance.now();
      clear();
    },
    click: (id) => {
      // Touch has no hover: the first tap identifies, the second one acts.
      if (window.matchMedia('(hover: none)').matches && touchArmed.current !== id) {
        touchArmed.current = id;
        return;
      }
      clear();
      onSelect(EQUIPMENT_REGISTRY[id]);
    },
    rate,
  }), [clear, place, light, onSelect]);

  // Idle tour: while nobody is pointing at the plant, spotlight one unit at a time.
  // Not on small screens: there a card beside a unit would cover the hero copy.
  const tour = touring && inView && !hidden && !reduce && window.matchMedia('(min-width: 768px)').matches;
  useEffect(() => {
    if (!tour) return;
    let i = 0;
    const id = window.setInterval(() => {
      if (hovered.current || performance.now() - lastUser.current < TOUR_RESUME) return;
      // Only while the plant is fully in view, so a card never floats over other sections.
      const box = root.current?.getBoundingClientRect();
      if (!box || box.top < -40 || box.bottom > window.innerHeight + 40) return;
      const unit = TOUR[i++ % TOUR.length];
      anchor.current = document.getElementById(`eq-${unit}`);
      light(unit);
      setActive(unit);
    }, TOUR_STEP);
    return () => {
      window.clearInterval(id);
      if (!hovered.current) clear();
    };
  }, [tour, light, clear]);

  // Load mode: every running animation changes speed in place, without a jump.
  useEffect(() => {
    rate.current = surge ? SURGE_RATE : 1;
    const el = root.current;
    if (!el) return;
    for (const a of el.getAnimations({ subtree: true })) a.updatePlaybackRate(rate.current);
    if (surge) setSurges((n) => n + 1);
  }, [surge]);

  const svg = 'absolute inset-0 h-full w-full pointer-events-none';
  const frame = { viewBox: VIEW, preserveAspectRatio: 'xMidYMax meet' } as const;

  return (
    <PlantContext.Provider value={handlers}>
      <div
        ref={root}
        className="pz-plant pointer-events-none absolute inset-0 z-10 max-md:inset-x-5"
        data-live={live || undefined}
        data-still={still || undefined}
        data-paused={!inView || hidden || undefined}
        data-surge={surge || undefined}
      >
        <motion.div className="absolute inset-0 rtl:-scale-x-100" style={reduce ? undefined : { x, y }}>
          {/* Behind the linework, so smoke never softens it */}
          <PlantAtmosphere emitters={EMITTERS} view={BOX} running={running} className="pz-infra" />
          <svg {...frame} className={svg} role="img" aria-label={t.plant.label} shapeRendering="geometricPrecision"><BackLayer /></svg>
          <svg {...frame} className={`${svg} will-change-transform`} aria-hidden="true"><g className="pz-infra"><VehicleLayer /></g></svg>
          <svg {...frame} className={svg} aria-hidden="true" shapeRendering="geometricPrecision"><FrontLayer /></svg>
          {/* Inert: the copy carries its unit's pointer events and would steal the hover */}
          <div ref={(el) => { if (el) el.inert = true; }} className="absolute inset-0">
            <svg {...frame} className={`${svg} pz-lift`} aria-hidden="true"><use ref={clone} /></svg>
          </div>
          <svg {...frame} className={`${svg} will-change-transform`} aria-hidden="true"><MotionLayer running={running} surges={surges} /></svg>
        </motion.div>
        {scale > 0 && (
          <div className="pz-supplied absolute inset-0" style={{ '--pz-on': '3.6s' } as CSSProperties}>
            <ElevationRuler scale={scale} rtl={lang === 'ar'} />
          </div>
        )}
      </div>
      <EquipmentHoverPopup ref={popup} id={active} />
    </PlantContext.Provider>
  );
}
