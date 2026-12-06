import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * Shared studio stage for the product cards' 3D scenes. Vanilla three.js in a
 * ref, so there are no React peer dependencies. It owns everything the scenes have
 * in common:
 * - the renderer (antialiased, ACES filmic, DPR up to 3 for 4K / Retina panels), the
 *   three-point studio rig, 2K soft shadows, contact shadow and cool floor pool;
 * - procedural micro-grain (brushed steel, cast iron) the scenes can apply to their materials;
 * - the reveal, slow turntable and mouse drag-to-orbit;
 * - the render loop, which runs only while the stage is on or near the screen and the
 *   tab is visible, with a frame-time guard that trims the pixel ratio on slow devices;
 * - disposal of every geometry, material and texture on unmount.
 * Reduced motion renders one still frame at the hero angle.
 */

export const EASE = [0.22, 1, 0.36, 1] as const;
export const REVEAL_MS = 1100;
const SPIN = 0.18; // rad/s
/** Pixel-ratio ceiling: native density on 4K and Retina panels. */
const MAX_DPR = 3;
/** Never trim below this, so edges stay clean even on a struggling GPU. */
const MIN_DPR = 1;
/** Rolling window (s) and the frame rate under which the guard steps the pixel ratio down. */
const GUARD_WINDOW = 1.2;
const GUARD_FPS = 50;
const GUARD_STEP = 0.25;
/** Seconds after each (re)start before the guard listens. */
const GUARD_WARMUP = 2;

/** CSS cubic-bezier(x1, y1, x2, y2) as a function of progress. */
function bezier([x1, y1, x2, y2]: readonly [number, number, number, number]) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sy = (t: number) => ((ay * t + by) * t + cy) * t;
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const d = dx(t);
      if (Math.abs(d) < 1e-6) break;
      t -= (sx(t) - x) / d;
    }
    return sy(Math.min(1, Math.max(0, t)));
  };
}
const ease = bezier(EASE);

export const prefersReduced = () => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};

/** Soft radial sprite used for the cool floor reflection and the contact shadow. */
export function radialTexture(stops: [number, string][]) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [o, col] of stops) grad.addColorStop(o, col);
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Loads an image for drawing into a canvas texture; resolves null if it fails. */
export function loadImage(src: string) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

// ── Procedural micro-grain ─────────────────────────────────────────────────

export type GrainKind = 'brushed' | 'cast';

/**
 * Greyscale micro-texture for roughness and bump: fine directional streaks for
 * machined / brushed steel, a soft speckle for cast iron. Values sit near white so
 * the material's own roughness stays the average; the texture only adds variance.
 */
function grainTexture(kind: GrainKind) {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  let seed = kind === 'brushed' ? 7 : 19;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.fillStyle = 'rgb(222,222,222)';
  g.fillRect(0, 0, S, S);
  if (kind === 'brushed') {
    // Long hairline streaks along u (the axis of turning on a lathe)
    for (let i = 0; i < 2600; i++) {
      const y = rand() * S;
      const v = 190 + rand() * 65;
      g.strokeStyle = `rgba(${v},${v},${v},${0.25 + rand() * 0.45})`;
      g.lineWidth = 0.5 + rand() * 0.8;
      const x = rand() * S;
      const len = 60 + rand() * 260;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + len, y + (rand() - 0.5) * 1.5);
      g.stroke();
      if (x + len > S) {
        g.beginPath();
        g.moveTo(x - S, y);
        g.lineTo(x + len - S, y);
        g.stroke();
      }
    }
  } else {
    // Sand-cast speckle: many tiny pits at two scales
    for (let i = 0; i < 9000; i++) {
      const v = 160 + rand() * 95;
      g.fillStyle = `rgba(${v},${v},${v},${0.35 + rand() * 0.4})`;
      const r = rand() < 0.85 ? 0.6 + rand() * 0.9 : 1.5 + rand() * 1.8;
      g.beginPath();
      g.arc(rand() * S, rand() * S, r, 0, Math.PI * 2);
      g.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

/** Applies micro-grain to materials: roughness variance plus a whisper of bump. */
function makeGrain(renderer: THREE.WebGLRenderer) {
  const cache = new Map<GrainKind, THREE.Texture>();
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return (kind: GrainKind, mats: THREE.MeshStandardMaterial[], { repeat = 2, bump = 0.6 }: { repeat?: number; bump?: number } = {}) => {
    let base = cache.get(kind);
    if (!base) {
      base = grainTexture(kind);
      base.anisotropy = aniso;
      cache.set(kind, base);
    }
    for (const m of mats) {
      const t = base.clone(); // own repeat, shared image
      t.repeat.set(repeat, kind === 'brushed' ? repeat * 0.5 : repeat);
      t.needsUpdate = true;
      m.roughnessMap = t;
      m.bumpMap = t;
      m.bumpScale = bump;
      // The map averages ~0.85: lift the base so the overall finish reads as designed.
      m.roughness = Math.min(1, m.roughness / 0.85);
      m.needsUpdate = true;
    }
  };
}

// ── HUD rings ──────────────────────────────────────────────────────────────

/** Hairline in CSS px at any stage size (non-scaling), so ticks stay razor thin on 4K. */
const HAIR = { vectorEffect: 'non-scaling-stroke' } as const;

function Ring({ r, major, style }: { r: number; major: number; style?: CSSProperties }) {
  // One path for all 72 ticks: one paint op instead of 72 elements.
  let d = '';
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const len = i % major === 0 ? 6 : 2.5;
    const c = Math.cos(a), s = Math.sin(a);
    d += `M${(200 + c * r).toFixed(2)} ${(130 + s * r).toFixed(2)}L${(200 + c * (r - len)).toFixed(2)} ${(130 + s * (r - len)).toFixed(2)}`;
  }
  return (
    <g style={style}>
      <circle cx={200} cy={130} r={r} fill="none" stroke="url(#pz-hud-metal)" strokeWidth={0.8} {...HAIR} />
      <path d={d} stroke="rgba(0,174,239,0.22)" strokeWidth={0.6} {...HAIR} />
    </g>
  );
}

/** Two counter-rotating measurement rings and a datum cross behind the subject. */
function Hud({ still }: { still: boolean }) {
  const spin = (s: number, reverse?: boolean): CSSProperties | undefined =>
    still ? undefined : { transformOrigin: '200px 130px', animation: `pz-spin ${s}s linear infinite${reverse ? ' reverse' : ''}` };
  return (
    <svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid meet" shapeRendering="geometricPrecision" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        {/* Brushed-metal sheen on the ring rims: a specular highlight sweeping across cyan */}
        <linearGradient id="pz-hud-metal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="rgba(0,174,239,0.10)" />
          <stop offset="0.38" stopColor="rgba(125,211,252,0.34)" />
          <stop offset="0.5" stopColor="rgba(230,246,255,0.42)" />
          <stop offset="0.62" stopColor="rgba(125,211,252,0.30)" />
          <stop offset="1" stopColor="rgba(0,174,239,0.08)" />
        </linearGradient>
      </defs>
      <Ring r={108} major={6} style={spin(110)} />
      <Ring r={92} major={9} style={spin(80, true)} />
      <g stroke="rgba(0,174,239,0.16)" strokeWidth={0.5} strokeDasharray="2 3" {...HAIR}>
        <line x1={60} y1={130} x2={340} y2={130} {...HAIR} />
        <line x1={200} y1={14} x2={200} y2={240} {...HAIR} />
      </g>
      <g stroke="rgba(0,174,239,0.55)" strokeWidth={0.8} fill="none">
        <path d="M194 130H206M200 124V136" {...HAIR} />
        <circle cx={200} cy={130} r={2.5} {...HAIR} />
      </g>
    </svg>
  );
}

// ── Stage ──────────────────────────────────────────────────────────────────

export interface StageContext {
  renderer: THREE.WebGLRenderer;
  still: boolean;
  /** Ask for one fresh frame (for async textures when the loop is idle). */
  invalidate: () => void;
  /** Adds procedural micro-grain (roughness + bump) to the given materials. */
  grain: ReturnType<typeof makeGrain>;
}

export interface StageScene {
  /** The subject; it sits on the turntable. */
  root: THREE.Object3D;
  /** Per-frame update while running; called once with dt = 0 for still frames. */
  tick?: (dt: number, time: number) => void;
  /** Extra resources the scene made outside the graph (canvases, textures). */
  dispose?: () => void;
}

export interface StageView {
  /** Camera look-at point. */
  target: [number, number, number];
  /** Camera distance once settled. */
  dist: number;
  /** Camera elevation in radians. */
  elev?: number;
  /** Hero yaw for the still frame and the start of the spin. */
  yaw: number;
  /** Floor pool and contact-shadow sizes [w, d]. */
  pool?: [number, number];
  shadow?: [number, number];
}

export function ThreeStage({ caption, view, build, onReveal, overlay }: {
  caption: string;
  view: StageView;
  build: (ctx: StageContext) => StageScene;
  onReveal?: () => void;
  /** Extra HUD drawn above the canvas, given whether motion is reduced. */
  overlay?: (still: boolean) => ReactNode;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [revealed, setRevealed] = useState(false);
  const [still] = useState(prefersReduced);
  const onRevealRef = useRef(onReveal);
  onRevealRef.current = onReveal;
  const buildRef = useRef(build);
  buildRef.current = build;
  const viewRef = useRef(view);
  viewRef.current = view;
  useEffect(() => {
    if (revealed) onRevealRef.current?.();
  }, [revealed]);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    const v = viewRef.current;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setRevealed(true); // no WebGL: the rings and the card's badge still show
      return;
    }
    // Native density up to 3× (4K, Retina); the frame-time guard below trims it if a device can't keep up.
    let dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    renderer.setPixelRatio(dpr);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.7;

    const camera = new THREE.PerspectiveCamera(28, 1.6, 0.1, 60);
    const target = new THREE.Vector3(...v.target);

    // Studio rig: cool-white key overhead, soft fill, restrained cyan rim from behind
    const key = new THREE.DirectionalLight('#EEF4FF', 2.4);
    key.position.set(3.5, 7, 4.5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = key.shadow.camera.bottom = -4;
    key.shadow.camera.right = key.shadow.camera.top = 4;
    key.shadow.bias = -0.0006;
    key.shadow.radius = 4;
    scene.add(key);
    scene.add(new THREE.HemisphereLight('#C8D6EA', '#05070B', 0.45));
    const fill = new THREE.DirectionalLight('#B9C8DD', 0.55);
    fill.position.set(-5, 2.5, 3);
    scene.add(fill);
    const rim = new THREE.DirectionalLight('#00AEEF', 1.6);
    rim.position.set(-3, 3.2, -5.5);
    scene.add(rim);
    const rim2 = new THREE.DirectionalLight('#00AEEF', 0.7);
    rim2.position.set(4.5, 1.2, -4);
    scene.add(rim2);

    // Floor: contact shadow plus a faint cool reflection pool under the subject
    const shadowFloor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.45 }));
    shadowFloor.rotation.x = -Math.PI / 2;
    shadowFloor.receiveShadow = true;
    scene.add(shadowFloor);
    const [pw, pd] = v.pool ?? [7.5, 4.6];
    const glowTex = radialTexture([[0, 'rgba(0,174,239,0.30)'], [0.45, 'rgba(0,120,190,0.10)'], [1, 'rgba(0,0,0,0)']]);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.002;
    scene.add(glow);
    const [sw, sd] = v.shadow ?? [5.4, 2.8];
    const aoTex = radialTexture([[0, 'rgba(0,0,0,0.75)'], [0.6, 'rgba(0,0,0,0.25)'], [1, 'rgba(0,0,0,0)']]);
    const ao = new THREE.Mesh(new THREE.PlaneGeometry(sw, sd), new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false }));
    ao.rotation.x = -Math.PI / 2;
    ao.position.y = 0.004;
    scene.add(ao);

    // ── State ──
    let yaw = v.yaw;
    let speed = still ? 0 : SPIN;
    let pitch = 0;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let dragVel = 0;
    let revealAt = -1;
    let progress = still ? 1 : 0;
    let time = 0;

    const turntable = new THREE.Group();
    scene.add(turntable);
    const place = () => {
      const p = still ? 1 : progress;
      const dist = v.dist * (1.07 - 0.07 * p);
      const elev = (v.elev ?? 0.36) + pitch;
      camera.position.set(0, target.y + Math.sin(elev) * dist, Math.cos(elev) * dist);
      camera.lookAt(target);
      turntable.scale.setScalar(0.93 + 0.07 * p);
      turntable.rotation.y = yaw;
    };

    let raf = 0;
    let pending = 0;
    const invalidate = () => {
      if (raf || pending) return; // the loop will draw it anyway
      pending = requestAnimationFrame(() => {
        pending = 0;
        sceneDef.tick?.(0, time);
        place();
        renderer.render(scene, camera);
      });
    };
    const sceneDef = buildRef.current({ renderer, still, invalidate, grain: makeGrain(renderer) });
    turntable.add(sceneDef.root);

    const resize = () => {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Keep the whole subject in frame on narrow stages
      camera.fov = w / h < 1.45 ? 33 : 28;
      camera.updateProjectionMatrix();
      sceneDef.tick?.(0, time);
      place();
      renderer.render(scene, camera);
    };

    // ── Loop ──
    let last = 0;
    let visible = false;
    // Frame-time guard: rolling average over GUARD_WINDOW seconds of real (unclamped) frame times.
    let guardSum = 0;
    let guardFrames = 0;
    let guardWarm = 0; // seconds since the loop (re)started
    const guard = (raw: number) => {
      // The first seconds include shader compiles and texture uploads: not steady load.
      guardWarm += raw;
      if (guardWarm < GUARD_WARMUP) return;
      if (raw > 0.25) return; // a stall (tab switch, GC) says nothing about steady load
      guardSum += raw;
      guardFrames += 1;
      if (guardSum < GUARD_WINDOW) return;
      const fps = guardFrames / guardSum;
      guardSum = 0;
      guardFrames = 0;
      if (fps < GUARD_FPS && dpr > MIN_DPR) {
        dpr = Math.max(MIN_DPR, Math.round((dpr - GUARD_STEP) * 100) / 100);
        renderer.setPixelRatio(dpr);
        resize();
      }
    };
    const frame = (now: number) => {
      const raw = last ? (now - last) / 1000 : 0;
      const dt = Math.min(0.05, raw);
      last = now;
      time += dt;
      if (raw) guard(raw);
      if (revealAt >= 0 && progress < 1) progress = ease((now - revealAt) / REVEAL_MS);
      if (!dragging) {
        // Hand back to the slow turntable: drag momentum decays into the auto spin.
        // Exponential damping, so the feel is identical at 30, 60 or 120 Hz.
        dragVel *= Math.pow(0.04, dt);
        speed += (SPIN - speed) * (1 - Math.exp(-dt * 1.4));
        yaw += (speed + dragVel) * dt;
        pitch *= Math.exp(-dt * 2.5);
      }
      sceneDef.tick?.(dt, time);
      place();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (still || raf || !visible || document.hidden) return;
      last = 0;
      guardSum = 0;
      guardFrames = 0;
      guardWarm = 0;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    // Two observers: the loop runs while the stage is on or near the screen (so it is
    // already turning as it scrolls in), and the reveal waits until it is really seen.
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
      else stop();
      if (still) invalidate();
    }, { rootMargin: '160px 0px' });
    io.observe(stage);
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || revealAt >= 0) return;
      revealAt = performance.now();
      setRevealed(true);
      seen.disconnect();
    }, { threshold: 0.15 });
    seen.observe(stage);
    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener('visibilitychange', onVis);
    const ro = new ResizeObserver(resize);
    ro.observe(stage);
    resize();

    // ── Drag to orbit (mouse only, so touch keeps scrolling the page) ──
    const down = (e: PointerEvent) => {
      if (still || e.pointerType !== 'mouse' || e.button !== 0) return;
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      dragVel = 0;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        /* pointer already gone: the drag still works while over the canvas */
      }
      canvas.style.cursor = 'grabbing';
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      yaw += dx * 0.009;
      dragVel = dx * 0.5;
      pitch = Math.max(-0.22, Math.min(0.3, pitch + dy * 0.004));
      speed = 0;
    };
    const up = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
      canvas.style.cursor = '';
    };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);

    return () => {
      stop();
      cancelAnimationFrame(pending);
      io.disconnect();
      seen.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      const mats = new Set<THREE.Material>();
      const texs = new Set<THREE.Texture>();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material;
        if (mat) (Array.isArray(mat) ? mat : [mat]).forEach((x) => mats.add(x));
      });
      mats.forEach((m) => {
        for (const val of Object.values(m)) if (val instanceof THREE.Texture) texs.add(val);
        m.dispose();
      });
      texs.forEach((t) => t.dispose());
      sceneDef.dispose?.();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [still]);

  const curve = EASE.join(', ');
  return (
    <div ref={stageRef} className="relative h-full w-full overflow-hidden" role="img" aria-label={caption}>
      <Hud still={still} />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full touch-pan-y md:cursor-grab"
        style={{ opacity: revealed ? 1 : 0, transition: still ? undefined : `opacity ${REVEAL_MS}ms cubic-bezier(${curve})` }}
      />
      {overlay?.(still)}
    </div>
  );
}
