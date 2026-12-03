import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * Shared studio stage for the product cards' 3D scenes. Vanilla three.js in a
 * ref, so there are no React peer dependencies. It owns everything the scenes have
 * in common:
 * - the renderer (DPR capped at 1.5), studio lights, contact shadow and cool floor pool;
 * - the reveal, slow turntable and mouse drag-to-orbit;
 * - the render loop, which runs only while the stage is on screen and the tab is visible;
 * - disposal of every geometry, material and texture on unmount.
 * Reduced motion renders one still frame at the hero angle.
 */

export const EASE = [0.22, 1, 0.36, 1] as const;
export const REVEAL_MS = 1100;
const SPIN = 0.18; // rad/s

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

// ── HUD rings ──────────────────────────────────────────────────────────────

function Ring({ r, major, style }: { r: number; major: number; style?: CSSProperties }) {
  return (
    <g style={style}>
      <circle cx={200} cy={130} r={r} fill="none" stroke="rgba(0,174,239,0.18)" strokeWidth={0.6} />
      {Array.from({ length: 72 }, (_, i) => {
        const a = (i / 72) * Math.PI * 2;
        const len = i % major === 0 ? 6 : 2.5;
        const c = Math.cos(a), s = Math.sin(a);
        return <line key={i} x1={200 + c * r} y1={130 + s * r} x2={200 + c * (r - len)} y2={130 + s * (r - len)} stroke="rgba(0,174,239,0.18)" strokeWidth={0.6} />;
      })}
    </g>
  );
}

/** Two counter-rotating measurement rings and a datum cross behind the subject. */
function Hud({ still }: { still: boolean }) {
  const spin = (s: number, reverse?: boolean): CSSProperties | undefined =>
    still ? undefined : { transformOrigin: '200px 130px', animation: `pz-spin ${s}s linear infinite${reverse ? ' reverse' : ''}` };
  return (
    <svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid meet" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
      <Ring r={108} major={6} style={spin(110)} />
      <Ring r={92} major={9} style={spin(80, true)} />
      <g stroke="rgba(0,174,239,0.14)" strokeWidth={0.5} strokeDasharray="2 3">
        <line x1={60} y1={130} x2={340} y2={130} />
        <line x1={200} y1={14} x2={200} y2={240} />
      </g>
      <g stroke="rgba(0,174,239,0.45)" strokeWidth={0.7} fill="none">
        <path d="M194 130H206M200 124V136" />
        <circle cx={200} cy={130} r={2.5} />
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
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
    key.shadow.mapSize.set(1024, 1024);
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
    const sceneDef = buildRef.current({ renderer, still, invalidate });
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
    const frame = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      time += dt;
      if (revealAt >= 0 && progress < 1) progress = ease((now - revealAt) / REVEAL_MS);
      if (!dragging) {
        // Hand back to the slow turntable: drag momentum decays into the auto spin.
        dragVel *= Math.pow(0.04, dt);
        speed += (SPIN - speed) * Math.min(1, dt * 1.4);
        yaw += (speed + dragVel) * dt;
        pitch += (0 - pitch) * Math.min(1, dt * 2.5);
      }
      sceneDef.tick?.(dt, time);
      place();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (still || raf || !visible || document.hidden) return;
      last = 0;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && revealAt < 0) {
        revealAt = performance.now();
        setRevealed(true);
      }
      if (visible) start();
      else stop();
      if (still) invalidate();
    }, { threshold: 0.15 });
    io.observe(stage);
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
