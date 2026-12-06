import { useCallback, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { ThreeStage, loadImage, type StageContext, type StageScene } from './ThreeStage';
import { asset } from '../../lib/asset';

/**
 * DIV-03 stage: a split cast-iron pillow block housing around a self-aligning split
 * sleeve-bearing liner, in the style of Dodge Sleevoil units. A slow exploded-view
 * cycle lifts the cap, the upper liner half and its oil ring, then the lower liner
 * half, and sets them back down. The DODGE mark is the supplied logo file; there
 * are no part numbers or model codes.
 */

const DODGE_LOGO = asset('images/dodge-logo-trimmed.png');

export type ExplodeMode = 'auto' | 'exploded' | 'assembled';
const STILL_EXPLODE = 0.55; // reduced motion: partly open so liner and housing both read

// ── Exploded-view cycle ────────────────────────────────────────────────────

const CYCLE = 12; // s
/** easeInOutSine: the cap lifts off and settles with no jolt at either end. */
const smooth = (k: number) => 0.5 - 0.5 * Math.cos(Math.PI * k);
/** Natural frequency of the mode-switch spring (rad/s); critically damped, so it never overshoots. */
const OMEGA = 6;
/** 0 = assembled, 1 = fully exploded: hold, open, hold, close. */
function explodeAt(t: number) {
  const x = ((t % CYCLE) + CYCLE) % CYCLE;
  if (x < 2) return 0;
  if (x < 4.5) return smooth((x - 2) / 2.5);
  if (x < 8) return 1;
  if (x < 10.5) return 1 - smooth((x - 8) / 2.5);
  return 0;
}

// ── Helpers ────────────────────────────────────────────────────────────────

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, p: [number, number, number] = [0, 0, 0], r?: [number, number, number]) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...p);
  if (r) m.rotation.set(...r);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** Extrude a side profile (u = across the block, v = height) along the shaft axis (x). */
function extrudeAlongShaft(shape: THREE.Shape, depth: number) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    curveSegments: 128,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 5,
  });
  geo.translate(0, 0, -depth / 2);
  geo.rotateY(Math.PI / 2);
  return geo;
}

function hexBolt(mat: THREE.Material, washer: THREE.Material, p: [number, number, number]) {
  const g = new THREE.Group();
  g.position.set(...p);
  g.add(mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.012, 96), washer, [0, 0.006, 0]));
  g.add(mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.055, 6), mat, [0, 0.04, 0]));
  return g;
}

// ── Materials ──────────────────────────────────────────────────────────────

function materials() {
  return {
    iron: new THREE.MeshStandardMaterial({ color: '#3A4049', roughness: 0.44, metalness: 0.78 }),
    ironDark: new THREE.MeshStandardMaterial({ color: '#22272E', roughness: 0.55, metalness: 0.6 }),
    shell: new THREE.MeshStandardMaterial({ color: '#8F99A5', roughness: 0.3, metalness: 0.86, side: THREE.DoubleSide }),
    babbitt: new THREE.MeshStandardMaterial({ color: '#DCE1E6', roughness: 0.16, metalness: 0.9, side: THREE.DoubleSide }),
    brass: new THREE.MeshStandardMaterial({ color: '#B98B3E', roughness: 0.24, metalness: 0.88 }),
    groove: new THREE.MeshStandardMaterial({ color: '#0B0E13', roughness: 0.8, metalness: 0.3 }),
    bolt: new THREE.MeshStandardMaterial({ color: '#7E8895', roughness: 0.3, metalness: 0.9 }),
    washer: new THREE.MeshStandardMaterial({ color: '#A3ADB8', roughness: 0.28, metalness: 0.9 }),
    seal: new THREE.MeshStandardMaterial({ color: '#6E7884', roughness: 0.34, metalness: 0.85 }),
    glass: new THREE.MeshStandardMaterial({ color: '#0E1A24', roughness: 0.06, metalness: 0.2 }),
    oil: new THREE.MeshStandardMaterial({ color: '#A8741C', roughness: 0.2, metalness: 0.1, emissive: '#3A2508', emissiveIntensity: 0.5 }),
  };
}
type Mats = ReturnType<typeof materials>;

// ── Housing ────────────────────────────────────────────────────────────────

const AXIS_Y = 1.0; // shaft centre height
const BORE = 0.42; // housing bore radius (the liner's spherical seat)
const WIDTH = 0.85; // housing length along the shaft

/** Foot-mounted lower housing: feet with hold-down bolts and the lower bore seat. */
function buildBase(m: Mats) {
  const s = new THREE.Shape();
  s.moveTo(-1.15, 0);
  s.lineTo(1.15, 0);
  s.lineTo(1.15, 0.2);
  s.lineTo(0.75, 0.3);
  s.lineTo(0.75, AXIS_Y);
  s.lineTo(BORE, AXIS_Y);
  s.absarc(0, AXIS_Y, BORE, 0, Math.PI, true); // under the shaft
  s.lineTo(-0.75, AXIS_Y);
  s.lineTo(-0.75, 0.3);
  s.lineTo(-1.15, 0.2);
  s.closePath();
  const g = new THREE.Group();
  g.add(mesh(extrudeAlongShaft(s, WIDTH), m.iron));
  for (const z of [-0.97, 0.97]) for (const x of [-0.2, 0.2]) g.add(hexBolt(m.bolt, m.washer, [x, 0.245, z]));
  return g;
}

/** Bolted upper cap with flat bolting lugs, oil-fill cap and the upper bore. */
function buildCap(m: Mats) {
  const lug = AXIS_Y + 0.16;
  const R = 0.6;
  const a0 = Math.asin(0.16 / R);
  const s = new THREE.Shape();
  s.moveTo(0.75, AXIS_Y);
  s.lineTo(0.75, lug);
  s.lineTo(R * Math.cos(a0), lug);
  s.absarc(0, AXIS_Y, R, a0, Math.PI - a0, false); // dome over the shaft
  s.lineTo(-0.75, lug);
  s.lineTo(-0.75, AXIS_Y);
  s.lineTo(-BORE, AXIS_Y);
  s.absarc(0, AXIS_Y, BORE, Math.PI, 0, true); // upper bore
  s.closePath();
  const g = new THREE.Group();
  g.add(mesh(extrudeAlongShaft(s, WIDTH), m.iron));
  for (const z of [-0.665, 0.665]) for (const x of [-0.22, 0.22]) g.add(hexBolt(m.bolt, m.washer, [x, lug + 0.014, z]));
  // Oil-fill cap on the crown
  g.add(mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.06, 96), m.iron, [0, AXIS_Y + R + 0.02, 0]));
  g.add(mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 96), m.bolt, [0, AXIS_Y + R + 0.07, 0]));
  return g;
}

/** Labyrinth seal rings at both shaft openings, split with the housing. */
function addSeals(m: Mats, base: THREE.Group, cap: THREE.Group) {
  for (const side of [-1, 1]) {
    const x = side * (WIDTH / 2 + 0.018);
    for (const [r, t, dx] of [[0.31, 0.03, 0], [0.26, 0.022, 0.014], [0.225, 0.016, 0.026]] as const) {
      const top = new THREE.TorusGeometry(r, t, 24, 128, Math.PI).rotateY(Math.PI / 2);
      const bottom = new THREE.TorusGeometry(r, t, 24, 128, Math.PI).rotateX(Math.PI).rotateY(Math.PI / 2);
      cap.add(mesh(top, m.seal, [x + side * dx, AXIS_Y, 0]));
      base.add(mesh(bottom, m.seal, [x + side * dx, AXIS_Y, 0]));
    }
  }
}

/** Oil level sight glass on the long side of the base. */
function addSightGlass(m: Mats, base: THREE.Group) {
  const z = 0.75 + 0.016;
  base.add(mesh(new THREE.TorusGeometry(0.072, 0.016, 24, 128), m.bolt, [0, 0.7, z]));
  base.add(mesh(new THREE.CircleGeometry(0.064, 96), m.glass, [0, 0.7, z + 0.002]));
  base.add(mesh(new THREE.CircleGeometry(0.064, 96, Math.PI, Math.PI), m.oil, [0, 0.7, z + 0.003]));
}

// ── Liner ──────────────────────────────────────────────────────────────────

/*
 * Each liner half is modelled with its axis along local y and its body on the
 * local z > 0 side, then turned so local y → world x (the shaft) and local z →
 * world up. The lower half is the same half turned 180° about the axis.
 */
const TO_WORLD = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0));
const RS = 0.43; // spherical seat radius
const BAND = 0.26; // half-length of the spherical band
const COLLAR_R = Math.sqrt(RS * RS - BAND * BAND);
const HALF_LEN = 0.38;
const BORE_R = 0.2;

function linerHalf(m: Mats, upper: boolean, stamp: THREE.Material | null) {
  const g = new THREE.Group();
  const w = Math.asin(BAND / RS);
  // Machined spherical outer seat (self-aligning), end collars, babbitt bore
  g.add(mesh(new THREE.SphereGeometry(RS, 128, 32, 0, Math.PI, Math.PI / 2 - w, 2 * w), m.shell));
  for (const s of [-1, 1]) {
    g.add(mesh(new THREE.CylinderGeometry(COLLAR_R, COLLAR_R, HALF_LEN - BAND, 96, 1, true, -Math.PI / 2, Math.PI), m.shell, [0, s * (BAND + (HALF_LEN - BAND) / 2), 0]));
    g.add(mesh(new THREE.RingGeometry(BORE_R, COLLAR_R, 96, 1, Math.PI, Math.PI).rotateX(-Math.PI / 2), m.shell, [0, s * HALF_LEN, 0]));
  }
  g.add(mesh(new THREE.CylinderGeometry(BORE_R, BORE_R, HALF_LEN * 2, 96, 1, true, -Math.PI / 2, Math.PI), m.babbitt));
  // Split faces and bolted split-joint flanges
  for (const s of [-1, 1]) {
    g.add(mesh(new THREE.BoxGeometry(RS - BORE_R, HALF_LEN * 2, 0.012), m.shell, [s * (BORE_R + (RS - BORE_R) / 2), 0, 0.006]));
    g.add(mesh(new RoundedBoxGeometry(0.09, 0.2, 0.1, 4, 0.012), m.shell, [s * (RS + 0.04), 0, 0.05]));
    if (upper) g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 6), m.bolt, [s * (RS + 0.04), 0, 0.125], [Math.PI / 2, 0, 0]));
  }
  // Two axial oil-feed grooves along the split line, in the lower half's bore
  if (!upper) for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.05, HALF_LEN * 1.8, 0.026), m.groove, [s * (BORE_R + 0.004), 0, 0.012]));
  // Oil-ring slot across the crown
  g.add(mesh(new THREE.BoxGeometry(0.22, 0.075, 0.012), m.groove, [0, 0, RS - 0.002]));
  // DODGE stamped on the end collar
  if (upper && stamp) {
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.15 / (523 / 206)).rotateX(-Math.PI / 2), stamp);
    plate.position.set(0, HALF_LEN + 0.002, (BORE_R + COLLAR_R) / 2);
    g.add(plate);
  }
  return g;
}

function buildLiner(m: Mats, stamp: THREE.Material | null) {
  const orient = (child: THREE.Object3D) => {
    const o = new THREE.Group();
    o.setRotationFromMatrix(TO_WORLD);
    o.add(child);
    return o;
  };
  const upper = new THREE.Group();
  const upperHalf = linerHalf(m, true, stamp);
  // Brass oil ring hanging through the crown slot, riding where the journal would be
  const ring = mesh(new THREE.TorusGeometry(0.3, 0.018, 24, 128).rotateX(Math.PI / 2), m.brass, [0, 0, BORE_R - 0.3 + 0.018]);
  upperHalf.add(ring);
  upper.add(orient(upperHalf));
  const lower = new THREE.Group();
  const lowerHalf = linerHalf(m, false, null);
  lowerHalf.rotation.y = Math.PI;
  lower.add(orient(lowerHalf));
  upper.position.y = lower.position.y = AXIS_Y;
  return { upper, lower };
}

// ── Nameplate ──────────────────────────────────────────────────────────────

/** Brushed plate on the front face of the base carrying the DODGE logo only. */
function buildNameplate(renderer: THREE.WebGLRenderer, m: Mats, logo: Promise<HTMLImageElement | null>, invalidate: () => void) {
  const W = 1024, H = 400;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  let seed = 11;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const draw = (img: HTMLImageElement | null) => {
    seed = 11;
    const base = g.createLinearGradient(0, 0, 0, H);
    base.addColorStop(0, '#D6DCE3');
    base.addColorStop(1, '#B3BCC7');
    g.fillStyle = base;
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 700; i++) {
      g.strokeStyle = `rgba(${rand() > 0.5 ? '255,255,255' : '40,48,58'},${0.03 + rand() * 0.05})`;
      const y = rand() * H, x = rand() * W;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 80 + rand() * 260, y);
      g.stroke();
    }
    g.strokeStyle = '#4A5360';
    g.lineWidth = 6;
    g.strokeRect(12, 12, W - 24, H - 24);
    if (img) {
      // Uniform scale from the logo's own aspect, centred
      const h = H * 0.62;
      const w = (img.naturalWidth / img.naturalHeight) * h;
      g.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
    }
    tex.needsUpdate = true;
    invalidate();
  };
  draw(null);
  logo.then(draw);
  const pw = 0.6, ph = pw * (H / W);
  const x = WIDTH / 2 + 0.016;
  const group = new THREE.Group();
  group.add(mesh(new RoundedBoxGeometry(0.018, ph + 0.03, pw + 0.03, 4, 0.006), m.ironDark, [x, 0.47, 0]));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, metalness: 0.5, roughness: 0.36 }));
  face.position.set(x + 0.01, 0.47, 0);
  group.add(face);
  for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    group.add(mesh(new THREE.SphereGeometry(0.012, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), m.washer, [x + 0.01, 0.47 + sy * (ph / 2 - 0.022), sz * (pw / 2 - 0.022)], [0, 0, -Math.PI / 2]));
  }
  return { group, dispose: () => tex.dispose() };
}

// ── Scene ──────────────────────────────────────────────────────────────────

function buildScene({ renderer, still, invalidate, grain }: StageContext, mode: { current: ExplodeMode }): StageScene {
  const m = materials();
  // Cast housing; machined liner shell, babbitt bore and hardware
  grain('cast', [m.iron, m.ironDark], { repeat: 3, bump: 0.5 });
  grain('brushed', [m.shell, m.babbitt, m.bolt, m.washer, m.seal, m.brass], { repeat: 2, bump: 0.2 });
  const root = new THREE.Group();
  const logo = loadImage(DODGE_LOGO);

  // Stamp material: the logo itself, lit like the steel it's struck into
  const stampTex = new THREE.Texture();
  stampTex.colorSpace = THREE.SRGBColorSpace;
  stampTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const stamp = new THREE.MeshStandardMaterial({ map: stampTex, transparent: true, alphaTest: 0.02, metalness: 0.4, roughness: 0.4, opacity: 0, polygonOffset: true, polygonOffsetFactor: -2 });
  let disposed = false;
  logo.then((img) => {
    if (disposed || !img) return;
    stampTex.image = img;
    stampTex.needsUpdate = true;
    stamp.opacity = 0.9;
    invalidate();
  });

  const base = buildBase(m);
  const cap = buildCap(m);
  addSeals(m, base, cap);
  addSightGlass(m, base);
  const plate = buildNameplate(renderer, m, logo, invalidate);
  base.add(plate.group);
  const liner = buildLiner(m, stamp);
  root.add(base, cap, liner.upper, liner.lower);

  let e = still ? STILL_EXPLODE : 0;
  let v = 0;
  const tick = (dt: number, time: number) => {
    const target = mode.current === 'exploded' ? 1 : mode.current === 'assembled' ? 0 : still ? STILL_EXPLODE : explodeAt(time);
    if (dt === 0) {
      e = target; // still frames snap
      v = 0;
    } else {
      // Critically damped spring (exact step), so a mode switch accelerates in and
      // settles without a velocity jump, at any frame rate.
      const x = e - target;
      const k = Math.exp(-OMEGA * dt);
      const tmp = (v + OMEGA * x) * dt;
      v = (v - OMEGA * tmp) * k;
      e = target + (x + tmp) * k;
    }
    cap.position.y = 1.4 * e;
    liner.upper.position.y = AXIS_Y + 0.7 * e;
    liner.lower.position.y = AXIS_Y + 0.24 * e;
  };

  return {
    root,
    tick,
    dispose: () => {
      disposed = true;
      plate.dispose();
    },
  };
}

// ── Component ──────────────────────────────────────────────────────────────

// Hero yaw: three-quarter view with the DODGE nameplate end towards the camera (set by eye in the browser).
const VIEW = { target: [0, 1.5, 0] as [number, number, number], dist: 9.3, elev: 0.3, yaw: 2.52, pool: [6, 4.4] as [number, number], shadow: [3.4, 3] as [number, number] };
const MODES: ExplodeMode[] = ['auto', 'exploded', 'assembled'];

export function Sleevoil3DShowcase({ caption, onReveal }: { caption: string; onReveal?: () => void }) {
  const mode = useRef<ExplodeMode>('auto');
  const [current, setCurrent] = useState<ExplodeMode>('auto');
  const invalidateRef = useRef<() => void>(() => {});
  const build = useCallback((ctx: StageContext) => {
    invalidateRef.current = ctx.invalidate;
    return buildScene(ctx, mode);
  }, []);
  const pick = (next: ExplodeMode) => {
    mode.current = next;
    setCurrent(next);
    invalidateRef.current(); // redraw now when the loop is idle (reduced motion)
  };
  return (
    <ThreeStage
      caption={caption}
      view={VIEW}
      build={build}
      onReveal={onReveal}
      overlay={() => (
        <div
          role="group"
          aria-label="View"
          className="absolute start-3 top-3 flex items-center gap-1.5 font-mono text-[8.5px] uppercase tracking-[0.14em] sm:text-[9.5px]"
          dir="ltr"
        >
          <span className="text-[#5B8CC2]">View:</span>
          <span className="flex overflow-hidden rounded-[2px] border border-[#00AEEF]/30">
            {MODES.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={current === id}
                onClick={() => pick(id)}
                className={`px-1.5 py-0.5 uppercase transition-colors sm:px-2 ${
                  current === id ? 'bg-[#00AEEF]/20 text-[#E6F6FF]' : 'text-[#7DD3FC]/70 hover:text-[#E6F6FF]'
                }`}
              >
                {id}
              </button>
            ))}
          </span>
        </div>
      )}
    />
  );
}
