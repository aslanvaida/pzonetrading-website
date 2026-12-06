import { useCallback, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { ThreeStage, loadImage, type StageContext, type StageScene } from './ThreeStage';
import { asset } from '../../lib/asset';

/**
 * DIV-02 stage: a family of ABB-style low-voltage wall drives on a machined plinth.
 * The hero drive feeds a coupled motor through a cable. One modulation curve
 * (30 → 50 → 42.5 → 60 Hz, held, → 30) drives the panel display, the pulse cadence
 * along the cable and the motor's shaft and fan speed, so all three move together.
 * No model numbers or datasheet figures appear anywhere.
 */

const ABB_EMBLEM = asset('images/abb-logo.png');
const EMBLEM_ASPECT = 342 / 152;

// ── Operating curve ────────────────────────────────────────────────────────

/**
 * [time s, Hz] keyframes, eased between and repeating every PERIOD. The 60 Hz
 * plateau (3,600 rpm) holds dead steady for HOLD_60 seconds so it can be read.
 */
const HOLD_60 = 3.5;
const CURVE: [number, number][] = [
  [0, 30], [4.5, 50], [7, 50], [10, 42.5], [12, 42.5], [15.5, 60], [15.5 + HOLD_60, 60], [23.5, 30], [25, 30],
];
const PERIOD = CURVE[CURVE.length - 1][0];
const STILL_HZ = 60;
/** Full scale of the panel bar and the HUD flow meter. */
const FULL_HZ = 60;
/** easeInOutSine: zero speed at both ends, so every change of frequency starts and lands softly. */
const easeInOutSine = (k: number) => 0.5 - 0.5 * Math.cos(Math.PI * k);

function frequencyAt(t: number) {
  const x = ((t % PERIOD) + PERIOD) % PERIOD;
  for (let i = 1; i < CURVE.length; i++) {
    const [t1, f1] = CURVE[i];
    const [t0, f0] = CURVE[i - 1];
    if (x <= t1) {
      if (f0 === f1 || t1 === t0) return f1; // a hold is exact, not approximately steady
      return f0 + (f1 - f0) * easeInOutSine((x - t0) / (t1 - t0));
    }
  }
  return CURVE[0][1];
}
/** Synchronous speed of a 2-pole motor: 120·f / 2, so 60 Hz reads 3,600 rpm. Physics, not a datasheet value. */
const rpmAt = (hz: number) => 60 * hz;

// ── Materials ──────────────────────────────────────────────────────────────

function materials() {
  return {
    housing: new THREE.MeshStandardMaterial({ color: '#C9CFD6', roughness: 0.42, metalness: 0.28 }),
    housingDark: new THREE.MeshStandardMaterial({ color: '#3A424C', roughness: 0.5, metalness: 0.45 }),
    sink: new THREE.MeshStandardMaterial({ color: '#2A3039', roughness: 0.38, metalness: 0.85 }),
    slot: new THREE.MeshStandardMaterial({ color: '#0A0D12', roughness: 0.9, metalness: 0.1 }),
    bezel: new THREE.MeshStandardMaterial({ color: '#1B2129', roughness: 0.55, metalness: 0.2 }),
    key: new THREE.MeshStandardMaterial({ color: '#4A535E', roughness: 0.5, metalness: 0.2 }),
    start: new THREE.MeshStandardMaterial({ color: '#1F9D55', roughness: 0.4, metalness: 0.1, emissive: '#0E5A2F', emissiveIntensity: 0.6 }),
    stop: new THREE.MeshStandardMaterial({ color: '#C8282E', roughness: 0.4, metalness: 0.1, emissive: '#5A0E10', emissiveIntensity: 0.5 }),
    plinth: new THREE.MeshStandardMaterial({ color: '#161B23', roughness: 0.5, metalness: 0.75 }),
    iron: new THREE.MeshStandardMaterial({ color: '#2B323C', roughness: 0.42, metalness: 0.82 }),
    steel: new THREE.MeshPhysicalMaterial({ color: '#C9D2DC', roughness: 0.2, metalness: 0.92, anisotropy: 0.6 }),
    blade: new THREE.MeshStandardMaterial({ color: '#AEB7C2', roughness: 0.4, metalness: 0.6 }),
    gland: new THREE.MeshStandardMaterial({ color: '#8C96A3', roughness: 0.3, metalness: 0.9 }),
    cable: new THREE.MeshStandardMaterial({ color: '#10151C', roughness: 0.65, metalness: 0.2 }),
  };
}
type Mats = ReturnType<typeof materials>;

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, p: [number, number, number], r?: [number, number, number]) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...p);
  if (r) m.rotation.set(...r);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// ── Drive ──────────────────────────────────────────────────────────────────

/**
 * Wall-mount LV drive: light front cover over a dark finned heatsink, top and
 * bottom vent slots, a recessed control panel and a bottom cable-gland bay.
 * Built front-facing +z with its base at y = 0.
 */
function buildDrive(m: Mats, w: number, h: number, d: number, screen: THREE.Material, emblem: THREE.Material | null) {
  const g = new THREE.Group();
  const bay = h * 0.13; // cable bay height at the bottom
  const sinkD = d * 0.3;
  const coverD = d - sinkD;
  const zSink = -d / 2 + sinkD / 2;
  const zCover = d / 2 - coverD / 2;
  const front = d / 2;

  // Mounting stand, cable bay, heatsink and cover
  g.add(mesh(new RoundedBoxGeometry(w * 0.8, bay * 0.6, d * 0.7, 4, 0.01), m.housingDark, [0, bay * 0.3, -d * 0.1]));
  g.add(mesh(new RoundedBoxGeometry(w * 0.96, h - bay * 0.6, sinkD, 4, 0.015), m.sink, [0, bay * 0.6 + (h - bay * 0.6) / 2, zSink]));
  const fins = Math.max(6, Math.round(w / 0.065));
  const fin = new THREE.InstancedMesh(new THREE.BoxGeometry(0.014, h * 0.82, sinkD * 0.9), m.sink, fins);
  const tmp = new THREE.Object3D();
  for (let i = 0; i < fins; i++) {
    tmp.position.set(-w * 0.44 + (i / (fins - 1)) * w * 0.88, bay * 0.6 + h * 0.47, -d / 2 - sinkD * 0.35);
    tmp.updateMatrix();
    fin.setMatrixAt(i, tmp.matrix);
  }
  fin.castShadow = true;
  g.add(fin);
  const coverH = h - bay;
  g.add(mesh(new RoundedBoxGeometry(w, coverH, coverD, 4, Math.min(0.035, w * 0.05)), m.housing, [0, bay + coverH / 2, zCover]));
  g.add(mesh(new RoundedBoxGeometry(w * 0.98, bay * 0.92, coverD * 0.94, 4, 0.015), m.housingDark, [0, bay * 0.5 + bay * 0.04, zCover - 0.01]));

  // Vent slots, top and bottom of the cover
  const slots = (y: number, n: number) => {
    for (let i = 0; i < n; i++) g.add(mesh(new THREE.BoxGeometry(w * 0.6, 0.012, 0.01), m.slot, [0, y + i * 0.03, front + 0.002]));
  };
  slots(bay + coverH - 0.04 - 5 * 0.03, 5);
  slots(bay + 0.05, 4);

  // Recessed control panel: graphic display, soft keys, navigation pad, start / stop
  const pw = w * 0.5, ph = coverH * 0.34;
  const py = bay + coverH * 0.6;
  g.add(mesh(new RoundedBoxGeometry(pw, ph, 0.03, 4, 0.01), m.bezel, [0, py, front + 0.008]));
  const lw = pw * 0.8, lh = lw * 0.5;
  const ly = py + ph / 2 - lh / 2 - ph * 0.08;
  const lcd = new THREE.Mesh(new THREE.PlaneGeometry(lw, lh), screen);
  lcd.position.set(0, ly, front + 0.025);
  g.add(lcd);
  const k = pw * 0.12;
  const keysY = ly - lh / 2 - k * 0.7;
  for (const sx of [-1, 1]) g.add(mesh(new RoundedBoxGeometry(k * 1.6, k * 0.5, 0.012, 4, 0.004), m.key, [sx * pw * 0.28, keysY, front + 0.026]));
  const navY = keysY - k * 1.4;
  g.add(mesh(new THREE.CylinderGeometry(k * 0.75, k * 0.75, 0.014, 96), m.key, [0, navY, front + 0.026], [Math.PI / 2, 0, 0]));
  g.add(mesh(new THREE.CylinderGeometry(k * 0.32, k * 0.32, 0.018, 96), m.bezel, [0, navY, front + 0.028], [Math.PI / 2, 0, 0]));
  g.add(mesh(new THREE.CylinderGeometry(k * 0.42, k * 0.42, 0.016, 96), m.start, [pw * 0.3, navY, front + 0.027], [Math.PI / 2, 0, 0]));
  g.add(mesh(new THREE.CylinderGeometry(k * 0.42, k * 0.42, 0.016, 96), m.stop, [-pw * 0.3, navY, front + 0.027], [Math.PI / 2, 0, 0]));

  // ABB emblem decal, top-left of the cover, at the PNG's own proportions
  if (emblem) {
    const ew = w * 0.26;
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(ew, ew / EMBLEM_ASPECT), emblem);
    decal.position.set(-w / 2 + ew / 2 + w * 0.08, bay + coverH - 0.04 - 5 * 0.03 - ew / EMBLEM_ASPECT / 2 - 0.035, front + 0.003);
    g.add(decal);
  }

  // Shielded cable glands under the bay
  for (const x of [-w * 0.25, 0, w * 0.25]) {
    g.add(mesh(new THREE.CylinderGeometry(w * 0.045, w * 0.045, bay * 0.35, 6), m.gland, [x, bay * 0.18, zCover + coverD * 0.15]));
  }
  return g;
}

// ── Coupled motor ──────────────────────────────────────────────────────────

/** Compact foot-mounted motor along x: fan behind the cowl at −x, coupling at +x. */
function buildMotor(m: Mats) {
  const g = new THREE.Group();
  const R = 0.26, L = 0.66, cy = 0.4;
  g.add(mesh(new RoundedBoxGeometry(0.95, 0.06, 0.5, 4, 0.01), m.plinth, [0.05, 0.03, 0]));
  for (const x of [-0.2, 0.2]) for (const z of [-0.16, 0.16]) g.add(mesh(new RoundedBoxGeometry(0.16, 0.16, 0.1, 4, 0.015), m.iron, [x, 0.14, z]));
  g.add(mesh(new THREE.CylinderGeometry(R, R, L, 96), m.iron, [0, cy, 0], [0, 0, Math.PI / 2]));
  const n = 28;
  const fin = new THREE.InstancedMesh(new THREE.BoxGeometry(L - 0.06, 0.05, 0.014), m.iron, n);
  const tmp = new THREE.Object3D();
  let k = 0;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    if (Math.sin(a) < -0.85) continue;
    tmp.position.set(0, cy + (R + 0.022) * Math.sin(a), (R + 0.022) * Math.cos(a));
    tmp.rotation.set(Math.PI / 2 - a, 0, 0);
    tmp.updateMatrix();
    fin.setMatrixAt(k++, tmp.matrix);
  }
  fin.count = k;
  fin.castShadow = true;
  g.add(fin);
  for (const s of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(R + 0.03, R + 0.03, 0.05, 96), m.iron, [s * (L / 2 + 0.02), cy, 0], [0, 0, Math.PI / 2]));
  g.add(mesh(new RoundedBoxGeometry(0.2, 0.13, 0.2, 4, 0.02), m.iron, [0.05, cy + R + 0.08, 0]));

  // Fan cowl: open grille rings in front of a turning fan
  const cowlX = -L / 2 - 0.13;
  const cowl = mesh(new THREE.CylinderGeometry(R + 0.04, R + 0.03, 0.2, 96, 1, true), new THREE.MeshStandardMaterial({ color: '#2B323C', roughness: 0.42, metalness: 0.82, side: THREE.DoubleSide }), [cowlX, cy, 0], [0, 0, Math.PI / 2]);
  g.add(cowl);
  for (const r of [0.1, 0.19, 0.27]) g.add(mesh(new THREE.TorusGeometry(r, 0.008, 24, 128), m.iron, [cowlX - 0.1, cy, 0], [0, Math.PI / 2, 0]));
  for (let i = 0; i < 4; i++) g.add(mesh(new THREE.BoxGeometry(0.012, (R + 0.03) * 2, 0.012), m.iron, [cowlX - 0.1, cy, 0], [(i / 4) * Math.PI, 0, 0]));
  const fan = new THREE.Group();
  fan.position.set(cowlX - 0.04, cy, 0);
  for (let i = 0; i < 7; i++) {
    const blade = mesh(new THREE.BoxGeometry(0.012, R * 0.85, 0.06), m.blade, [0, 0, 0], [(i / 7) * Math.PI * 2, 0.35, 0]);
    blade.geometry.translate(0, R * 0.45, 0);
    fan.add(blade);
  }
  fan.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 96), m.iron, [0, 0, 0], [0, 0, Math.PI / 2]));
  g.add(fan);

  // Shaft and coupling hub with an index stripe so the speed reads at a glance
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.2, 96), m.steel, [L / 2 + 0.14, cy, 0], [0, 0, Math.PI / 2]));
  const hub = new THREE.Group();
  hub.position.set(L / 2 + 0.25, cy, 0);
  hub.add(mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 96), m.steel, [0, 0, 0], [0, 0, Math.PI / 2]));
  hub.add(new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.03, 0.012), new THREE.MeshBasicMaterial({ color: '#00AEEF', toneMapped: false })).translateZ(0.106));
  g.add(hub);
  return { group: g, fan, hub };
}

// ── Display ────────────────────────────────────────────────────────────────

/** Graphic panel display: output frequency, a bar against full scale, and the waveform. */
function makeDisplay(renderer: THREE.WebGLRenderer) {
  // Drawn in 512×256 units on a 2× backing canvas, so digits stay sharp at 4K density.
  const W = 512, H = 256, SS = 2;
  const c = document.createElement('canvas');
  c.width = W * SS;
  c.height = H * SS;
  const g = c.getContext('2d')!;
  g.scale(SS, SS);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const draw = (hz: number, phase: number) => {
    g.fillStyle = '#071523';
    g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(0,174,239,0.08)';
    g.fillRect(0, 0, W, 46);
    g.fillStyle = '#7DD3FC';
    g.font = "500 22px 'JetBrains Mono', ui-monospace, monospace";
    g.fillText('OUTPUT FREQ', 22, 31);
    g.fillStyle = '#E6F6FF';
    g.font = "700 64px 'JetBrains Mono', ui-monospace, monospace";
    g.fillText(`${hz.toFixed(1)}`, 22, 116);
    g.font = "500 30px 'JetBrains Mono', ui-monospace, monospace";
    g.fillStyle = '#7DD3FC';
    g.fillText('Hz', 22 + g.measureText(`${hz.toFixed(1)}`).width * (64 / 30) + 14, 116);
    // Bar against full scale
    g.strokeStyle = 'rgba(125,211,252,0.5)';
    g.lineWidth = 2;
    g.strokeRect(22, 138, 300, 20);
    g.fillStyle = '#00AEEF';
    g.fillRect(25, 141, 294 * Math.min(1, hz / FULL_HZ), 14);
    // Waveform: cycles across the panel scale with frequency
    g.strokeStyle = '#38BDF8';
    g.lineWidth = 3;
    g.beginPath();
    for (let x = 0; x <= 150; x++) {
      const y = 196 + Math.sin((x / 150) * Math.PI * 2 * (hz / 12.5) + phase) * 26;
      if (x === 0) g.moveTo(350 + x, y);
      else g.lineTo(350 + x, y);
    }
    g.stroke();
    g.fillStyle = 'rgba(125,211,252,0.55)';
    g.font = "500 18px 'JetBrains Mono', ui-monospace, monospace";
    g.fillText('Options', 22, 238);
    g.fillText('Menu', W - 80, 238);
    tex.needsUpdate = true;
  };
  return { tex, draw };
}

/** Idle panel for the flanking drives: dark backlit glass with a faint header bar. */
function makeIdleDisplay() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#071523';
  g.fillRect(0, 0, 128, 64);
  g.fillStyle = 'rgba(0,174,239,0.18)';
  g.fillRect(0, 0, 128, 12);
  g.fillStyle = 'rgba(56,189,248,0.5)';
  g.fillRect(8, 30, 70, 6);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ── Scene ──────────────────────────────────────────────────────────────────

interface Readout {
  hz: HTMLSpanElement | null;
  rpm: HTMLSpanElement | null;
  flow: HTMLSpanElement | null;
}

function buildScene({ renderer, still, invalidate, grain }: StageContext, readout: Readout): StageScene {
  const m = materials();
  // Powder-coated cover (fine, low relief), cast motor frame, machined heatsink, plinth and shaft
  grain('cast', [m.housing, m.housingDark], { repeat: 4, bump: 0.12 });
  grain('cast', [m.iron], { repeat: 3, bump: 0.5 });
  grain('brushed', [m.sink, m.plinth, m.steel, m.gland, m.blade], { repeat: 2, bump: 0.25 });
  const root = new THREE.Group();

  // Machined plinth
  root.add(mesh(new RoundedBoxGeometry(4.3, 0.16, 2.1, 4, 0.03), m.plinth, [0, 0.08, 0]));
  const top = 0.16;

  // Displays and emblem texture
  const display = makeDisplay(renderer);
  const screen = new THREE.MeshBasicMaterial({ map: display.tex, toneMapped: false });
  const idleTex = makeIdleDisplay();
  const idle = new THREE.MeshBasicMaterial({ map: idleTex, toneMapped: false });
  const emblemTex = new THREE.Texture();
  emblemTex.colorSpace = THREE.SRGBColorSpace;
  emblemTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const emblem = new THREE.MeshBasicMaterial({ map: emblemTex, transparent: true, toneMapped: false, opacity: 0 });
  let disposed = false;
  loadImage(ABB_EMBLEM).then((img) => {
    if (disposed || !img) return;
    emblemTex.image = img;
    emblemTex.needsUpdate = true;
    emblem.opacity = 1;
    invalidate();
  });

  // Hero drive plus two compact drives behind it
  const hero = buildDrive(m, 0.8, 1.8, 0.62, screen, emblem);
  hero.position.set(-0.55, top, 0.2);
  root.add(hero);
  const left = buildDrive(m, 0.52, 1.1, 0.44, idle, emblem);
  left.position.set(-1.5, top, -0.5);
  left.rotation.y = 0.38;
  root.add(left);
  const right = buildDrive(m, 0.48, 1.0, 0.42, idle, emblem);
  right.position.set(0.32, top, -0.68);
  right.rotation.y = -0.28;
  root.add(right);

  // Coupled motor on the right of the plinth
  const motor = buildMotor(m);
  motor.group.position.set(1.32, top, 0.34);
  root.add(motor.group);

  // Cable from the hero's glands along the plinth into the motor's terminal box
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.55, top + 0.05, 0.28),
    new THREE.Vector3(-0.55, top + 0.025, 0.62),
    new THREE.Vector3(-0.25, top + 0.025, 0.82),
    new THREE.Vector3(0.9, top + 0.025, 0.82),
    new THREE.Vector3(1.32, top + 0.025, 0.74),
    new THREE.Vector3(1.38, top + 0.4, 0.56),
    new THREE.Vector3(1.37, top + 0.74, 0.42),
  ], false, 'centripetal');
  root.add(mesh(new THREE.TubeGeometry(path, 320, 0.024, 24), m.cable, [0, 0, 0]));
  const sheath = new THREE.Mesh(
    new THREE.TubeGeometry(path, 320, 0.031, 24),
    new THREE.MeshBasicMaterial({ color: '#00AEEF', transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
  );
  root.add(sheath);
  const PULSES = 8;
  const pulseMat = new THREE.MeshBasicMaterial({ color: '#7DD3FC', transparent: true, toneMapped: false });
  const pulseGeo = new THREE.SphereGeometry(0.034, 32, 16);
  const pulses = Array.from({ length: PULSES }, () => {
    const p = new THREE.Mesh(pulseGeo, pulseMat.clone());
    root.add(p);
    return p;
  });

  // ── Synchronised state ──
  let flow = 0; // pulse travel, in path lengths
  let phase = 0; // display waveform phase
  let shaft = 0; // motor shaft angle
  let lastDraw = -1;
  let lastHz = '';
  let lastRpm = '';
  const tick = (dt: number, time: number) => {
    const hz = still ? STILL_HZ : frequencyAt(time);
    // Pulse cadence ∝ frequency: the same spacing, travelling faster
    flow = (flow + hz * 0.011 * dt) % 1;
    phase += hz * 0.25 * dt;
    // Shaft and fan turn in proportion to frequency (scaled down to stay readable)
    shaft += hz * 0.3 * dt;
    motor.fan.rotation.x = shaft;
    motor.hub.rotation.x = shaft;
    pulses.forEach((p, i) => {
      const u = (flow + i / PULSES) % 1;
      p.position.copy(path.getPointAt(u));
      (p.material as THREE.MeshBasicMaterial).opacity = Math.min(1, u * 8, (1 - u) * 8) * (0.45 + 0.55 * (hz / FULL_HZ));
    });
    // The panel texture redraws at ~30 fps (the waveform scrolls smoothly); the HUD
    // writes straight to the DOM, and only when the shown value actually changes.
    if (dt === 0 || time - lastDraw > 1 / 30) {
      lastDraw = time;
      display.draw(hz, phase);
    }
    const hzText = `${hz.toFixed(1)} Hz`;
    const rpmText = `${(Math.round(rpmAt(hz) / 10) * 10).toLocaleString('en-US')} rpm`;
    if (readout.hz && hzText !== lastHz) readout.hz.textContent = lastHz = hzText;
    if (readout.rpm && rpmText !== lastRpm) readout.rpm.textContent = lastRpm = rpmText;
    if (readout.flow) readout.flow.style.transform = `scaleX(${(hz / FULL_HZ).toFixed(4)})`;
  };
  document.fonts?.ready.then(() => !disposed && invalidate());

  return {
    root,
    tick,
    dispose: () => {
      disposed = true;
      pulseGeo.dispose();
      pulseMat.dispose();
    },
  };
}

// ── Component ──────────────────────────────────────────────────────────────

const VIEW = { target: [0.1, 0.78, 0] as [number, number, number], dist: 9.6, elev: 0.34, yaw: -0.42, pool: [6.4, 3.6] as [number, number], shadow: [5.6, 3] as [number, number] };

const HUD_ROW = 'flex items-baseline gap-2 whitespace-nowrap';
// Keys are uppercase; values keep their unit case (Hz, rpm).
const HUD_KEY = 'uppercase text-[#5B8CC2]';

export function Vfd3DShowcase({ caption, onReveal }: { caption: string; onReveal?: () => void }) {
  const readout = useRef<Readout>({ hz: null, rpm: null, flow: null });
  const build = useCallback((ctx: StageContext) => buildScene(ctx, readout.current), []);
  return (
    <ThreeStage
      caption={caption}
      view={VIEW}
      build={build}
      onReveal={onReveal}
      overlay={() => (
        <div className="pointer-events-none absolute start-3 top-3 flex flex-col gap-1 font-mono text-[8.5px] tabular-nums tracking-[0.14em] text-[#BAE6FD] antialiased [font-feature-settings:'tnum'_1,'zero'_1] sm:text-[9.5px]" dir="ltr">
          <span className={HUD_ROW}>
            <span className={HUD_KEY}>Output freq</span>
            <span ref={(el) => (readout.current.hz = el)}>{STILL_HZ.toFixed(1)} Hz</span>
          </span>
          <span className={HUD_ROW}>
            <span className={HUD_KEY}>Motor speed</span>
            <span ref={(el) => (readout.current.rpm = el)}>{rpmAt(STILL_HZ).toLocaleString('en-US')} rpm</span>
          </span>
          <span className={HUD_ROW}>
            <span className={HUD_KEY}>PWM power flow</span>
            <span className="relative inline-block h-[3px] w-12 overflow-hidden bg-[#1E3A5F]">
              <span
                ref={(el) => (readout.current.flow = el)}
                className="absolute inset-0 origin-left bg-[#00AEEF]"
                style={{ transform: `scaleX(${STILL_HZ / FULL_HZ})` }}
              />
            </span>
          </span>
        </div>
      )}
    />
  );
}
