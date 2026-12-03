"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Jubail at night. Sky → far skyline → back canvas (distant steam and flares) →
 * near skyline and water → front canvas (stacks, main flares, beacons) → scrim.
 *
 * The skyline uses viewBox 1440×900 with `xMidYMax slice`; the canvas repeats
 * that mapping, so plumes and flames start exactly at their nozzles. SVG layers
 * are only ever animated as whole layers (opacity), so they are never repainted.
 */

const VB_W = 1440;
const VB_H = 900;
const VIEW_BOX = `0 0 ${VB_W} ${VB_H}`;
/** Foundation line; the Gulf lies below it. */
const GROUND = 796;

/** Sections that let the backdrop show; drawing stops when none is on screen. */
const DARK_SECTIONS = ["#home", "#products", "#solutions", "footer"];

/** Deterministic PRNG, so the scene is identical on every load. */
function mulberry(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── Skyline data (viewBox units) ───────────────────────────────────────────

type Box = readonly [x: number, w: number, top: number];

const FORE_COLUMNS: readonly Box[] = [
  [48, 22, 706], [112, 18, 664], [560, 26, 600], [612, 18, 552], [712, 42, 498],
  [776, 22, 556], [838, 30, 466], [985, 34, 452], [1036, 50, 382], [1130, 24, 486],
  [1168, 28, 540], [1292, 56, 342], [1352, 24, 452], [1404, 36, 416],
];
const MID_COLUMNS: readonly Box[] = [
  [186, 24, 640], [232, 16, 596], [404, 28, 618], [452, 18, 574], [532, 22, 560],
  [676, 26, 540], [742, 18, 520], [806, 26, 534], [946, 24, 520], [1076, 30, 470],
  [1250, 30, 440], [1326, 22, 500], [1378, 26, 486],
];
/** Smokestacks: centre x, width, opening y. */
const STACKS: readonly Box[] = [
  [500, 11, 556], [660, 13, 438], [1094, 13, 326],
];
/** Cooling towers: centre x, mouth width, mouth y. */
const COOLING: readonly Box[] = [
  [326, 46, 690], [960, 54, 612],
];
/** Hortonspheres: centre x, centre y, radius. */
const SPHERES: readonly (readonly [x: number, y: number, r: number])[] = [
  [268, 750, 27], [330, 748, 30], [394, 751, 26], [858, 748, 29], [1206, 750, 27], [1268, 747, 31], [1334, 751, 27],
];
/** Storage tanks: left x, width, top y. */
const TANKS: readonly Box[] = [
  [16, 70, 752], [134, 92, 760], [440, 84, 756], [536, 66, 764], [606, 96, 750], [716, 78, 762], [912, 90, 754], [1014, 72, 764], [1380, 70, 756],
];
const BRIDGES: readonly (readonly [x1: number, x2: number, y: number])[] = [
  [0, 1440, 722], [520, 1440, 668], [800, 1400, 606],
];
/** Flare derricks. */
interface Derrick {
  x: number;
  /** Half-width at the base. */
  base: number;
  /** Nozzle y. */
  tip: number;
  /** Flame height. */
  size: number;
  primary: boolean;
}
const HERO_FLARE: Derrick = { x: 1218, base: 26, tip: 268, size: 70, primary: true };
const MID_FLARE: Derrick = { x: 890, base: 19, tip: 386, size: 50, primary: true };
const FAR_FLARES: readonly Derrick[] = [
  { x: 152, base: 8, tip: 598, size: 18, primary: false },
  { x: 720, base: 8, tip: 470, size: 20, primary: false },
];
const NEAR_FLARES: readonly Derrick[] = [MID_FLARE, HERO_FLARE];
const FLARES: readonly Derrick[] = [...FAR_FLARES, ...NEAR_FLARES];
/** Aviation beacons on the highest peaks. */
const BEACONS = [
  [1292, 338], [1036, 378], [1094, 320], [1404, 412], [838, 462],
] as const;

const rect = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}z`;
const smooth = (x: number) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};
const domed = (x: number, w: number, top: number) =>
  `M${x - w / 2} ${GROUND}V${top + w * 0.4}a${w / 2} ${w * 0.4} 0 0 1 ${w} 0V${GROUND}z`;

/** Open lattice tower, tapering to a point. */
function lattice({ x, base, tip }: Derrick) {
  const half = (k: number) => base + (2.5 - base) * k;
  const y = (k: number) => GROUND + (tip - GROUND) * k;
  let d = `M${x - base} ${GROUND}L${x - 2.5} ${tip}M${x + base} ${GROUND}L${x + 2.5} ${tip}`;
  const n = Math.round((GROUND - tip) / 24);
  for (let i = 0; i < n; i++) {
    const a = i / n;
    const b = (i + 1) / n;
    d += `M${x - half(a)} ${y(a)}L${x + half(b)} ${y(b)}M${x + half(a)} ${y(a)}L${x - half(b)} ${y(b)}`;
    d += `M${x - half(b)} ${y(b)}H${x + half(b)}`;
  }
  return d;
}

function coolingTower([x, w, top]: Box) {
  const foot = w * 0.85;
  const waist = top + (GROUND - top) * 0.55;
  return (
    `M${x - foot} ${GROUND}C${x - w * 0.35} ${waist} ${x - w * 0.38} ${top + 22} ${x - w / 2} ${top}` +
    `H${x + w / 2}C${x + w * 0.38} ${top + 22} ${x + w * 0.35} ${waist} ${x + foot} ${GROUND}z`
  );
}

function farPath() {
  const r = mulberry(7);
  let d = rect(0, 752, VB_W, GROUND - 752);
  for (let x = -10; x < VB_W; x += 11 + r() * 18) {
    const top = 742 - 150 * smooth((x - 200) / 850) - r() * 64;
    const w = 7 + r() * 20;
    d += rect(x, top, w, GROUND - top);
    if (r() > 0.7) d += rect(x + w / 2 - 2, top - 30 - r() * 60, 4, 110);
    if (r() > 0.75) d += `M${x} ${top}a${w / 2} ${w / 2} 0 0 1 ${w} 0z`;
  }
  return d + COOLING.map(coolingTower).join("");
}

function midPath() {
  let d = "";
  for (const [x, w, top] of MID_COLUMNS) {
    d += domed(x, w, top);
    for (let y = top + 28; y < GROUND - 40; y += 40) d += rect(x - w / 2 - 5, y, w + 10, 2.5);
  }
  for (const [x, w, top] of TANKS) d += rect(x, top, w, GROUND - top) + `M${x} ${top}q${w / 2} -11 ${w} 0z`;
  for (const [x, y, r] of SPHERES) d += `M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0z`;
  return d;
}

function midLines() {
  let d = "";
  for (const [x, y, r] of SPHERES) {
    // Braced legs, equatorial walkway and crown platform
    for (const k of [-0.92, -0.46, 0, 0.46, 0.92]) d += `M${x + r * k} ${y}V${GROUND}`;
    d += `M${x - r * 0.92} ${y + 12}L${x + r * 0.92} ${GROUND}M${x + r * 0.92} ${y + 12}L${x - r * 0.92} ${GROUND}`;
    d += `M${x - r - 3} ${y}H${x + r + 3}M${x - 8} ${y - r - 4}H${x + 8}M${x} ${y - r - 4}v5`;
  }
  return d;
}

function forePath() {
  let d = rect(0, 776, VB_W, GROUND - 776);
  for (const [x, w, top] of FORE_COLUMNS) {
    d += domed(x, w, top);
    for (let y = top + 34; y < GROUND - 24; y += 46) d += rect(x - w / 2 - 7, y, w + 14, 3);
  }
  for (const [x, w, top] of STACKS) {
    d += `M${x - w / 2} ${top}h${w}l3 ${GROUND - top}h${-w - 6}z`;
    d += rect(x - w / 2 - 2, top + 7, w + 4, 4) + rect(x - w / 2 - 3, top + 66, w + 6, 3);
  }
  return d;
}

function foreLines() {
  let d = "";
  for (const [x, w, top] of FORE_COLUMNS) {
    for (let y = top + 34; y < GROUND - 24; y += 46) {
      d += `M${x - w / 2 - 7} ${y - 8}h${w + 14}`;
      for (let p = 0; p <= 4; p++) d += `M${x - w / 2 - 7 + (p * (w + 14)) / 4} ${y}v-8`;
    }
    // Caged ladder
    const lx = x + w / 2 + 3;
    d += `M${lx} ${top + 20}V780M${lx + 5} ${top + 20}V780M${lx + 9} ${top + 30}V770`;
    for (let y = top + 24; y < 780; y += 7) d += `M${lx} ${y}h5`;
    for (let y = top + 34; y < 770; y += 21) d += `M${lx + 5} ${y}h4`;
  }
  for (const [x1, x2, y] of BRIDGES) {
    for (const o of [0, 5, 10, 20]) d += `M${x1} ${y + o}H${x2}`;
    for (let x = x1; x < x2; x += 36) d += `M${x} ${y}V${GROUND - 14}M${x} ${y + 20}l36 -20`;
  }
  return d;
}

// ── Lights ─────────────────────────────────────────────────────────────────

const LIGHT_COLORS = ["#E0F2FE", "#7DD3FC", "#FDE68A", "#F59E0B"] as const;
interface Light {
  x: number;
  y: number;
  r: number;
  color: string;
}
const LIGHT_LAYERS = 4;

function buildLights() {
  const r = mulberry(41);
  const layers: Light[][] = Array.from({ length: LIGHT_LAYERS }, () => []);
  const add = (x: number, y: number, size = 1) => {
    const roll = r();
    const color = LIGHT_COLORS[roll < 0.34 ? 0 : roll < 0.62 ? 1 : roll < 0.84 ? 2 : 3];
    layers[Math.floor(r() * LIGHT_LAYERS)].push({ x, y, r: (1.2 + r() * 1.3) * size, color });
  };
  const tiers = (columns: readonly Box[], step: number, pad: number, size: number) => {
    for (const [x, w, top] of columns) {
      for (let y = top + step * 0.7; y < GROUND - 24; y += step) {
        const n = 2 + Math.round(w / 22);
        for (let i = 0; i < n; i++)
          if (r() > 0.22) add(x - w / 2 - pad + ((i + r() * 0.5) * (w + pad * 2)) / n, y, size);
      }
    }
  };
  tiers(FORE_COLUMNS, 46, 6, 1);
  tiers(MID_COLUMNS, 40, 4, 0.85);
  for (const [x1, x2, y] of BRIDGES)
    for (let x = x1 + 8; x < x2; x += 9 + r() * 15) add(x, y + (r() > 0.5 ? -2 : 14));
  for (const [x, w, top] of TANKS) for (let i = 0; i <= 5; i++) add(x + (w * i) / 5, top, 0.8);
  for (const [x, y, s] of SPHERES) {
    for (let i = -2; i <= 2; i++) add(x + (s * i) / 2.2, y - 1, 0.8);
    add(x, y - s - 5, 0.9);
  }
  for (const f of FLARES)
    for (let y = f.tip + 60; y < GROUND; y += 52) add(f.x + (r() - 0.5) * 6, y, f.primary ? 0.9 : 0.6);
  for (let i = 0; i < 130; i++) add(r() * VB_W, 758 + r() * 34, 0.9);
  for (let i = 0; i < 90; i++) add(r() * VB_W, 660 + r() * 90, 0.6); // far plants
  return layers;
}

const FAR = farPath();
const FAR_LINES = FAR_FLARES.map(lattice).join("");
const MID = midPath();
const MID_LINES = midLines();
const FORE = forePath();
const FORE_LINES = foreLines();
const DERRICKS = lattice(MID_FLARE) + lattice(HERO_FLARE);
const LIGHTS = buildLights();

/** Vertical reflections on the water under the brighter plant. */
const STREAKS = (() => {
  const r = mulberry(77);
  const out = Array.from({ length: 120 }, () => ({
    x: r() * VB_W,
    w: 1.2 + r() * 2.4,
    h: 18 + r() * 62,
    color: r() > 0.6 ? "#F59E0B" : "#00AEEF",
    o: 0.1 + r() * 0.22,
  }));
  for (const f of [MID_FLARE, HERO_FLARE])
    for (let i = -3; i <= 3; i++)
      out.push({ x: f.x + i * 6, w: 4, h: 96 - Math.abs(i) * 16, color: "#FB923C", o: 0.3 - Math.abs(i) * 0.05 });
  return out;
})();

// ── Canvas: plumes, flares, embers, beacons ────────────────────────────────

type Plume = "steam" | "smoke";
interface Emitter {
  x: number;
  y: number;
  w: number;
  kind: Plume;
  puffs: { phase: number; sprite: number; spin: number; jitter: number; peak: number; grow: number }[];
}
const LIFE = 11; // seconds
const SPRITES = 5;
const SPRITE_PX = 160;

function makeEmitter(x: number, y: number, w: number, kind: Plume, seed: number): Emitter {
  const r = mulberry(seed);
  const count = kind === "steam" ? 40 : 38;
  return {
    x,
    y,
    w,
    kind,
    puffs: Array.from({ length: count }, (_, i) => ({
      phase: (i + r() * 0.5) / count,
      sprite: Math.floor(r() * SPRITES),
      spin: (r() - 0.5) * 0.28,
      jitter: (r() - 0.5) * 2,
      peak: kind === "steam" ? 0.14 + r() * 0.14 : 0.38 + r() * 0.2,
      grow: 3.5 + r(),
    })),
  };
}

/** Distant steam, drawn behind the near skyline. */
export const BACK_EMITTERS: readonly Emitter[] = COOLING.map(([x, w, top], i) =>
  makeEmitter(x, top, w * 0.8, "steam", 180 + i),
);
export const FRONT_EMITTERS: readonly Emitter[] = [
  ...STACKS.map(([x, w, top], i) => makeEmitter(x, top, w, "steam", 200 + i)),
  makeEmitter(MID_FLARE.x, MID_FLARE.tip, 12, "smoke", 300),
  makeEmitter(HERO_FLARE.x, HERO_FLARE.tip, 15, "smoke", 301),
];

/** Organic cloud textures: irregular clusters of soft lobes, rendered once. */
function cloudSprites(rgb: string): HTMLCanvasElement[] {
  return Array.from({ length: SPRITES }, (_, s) => {
    const r = mulberry(90 + s);
    const c = document.createElement("canvas");
    c.width = c.height = SPRITE_PX;
    const ctx = c.getContext("2d");
    if (!ctx) return c;
    for (let i = 0; i < 15; i++) {
      const a = r() * Math.PI * 2;
      const dist = Math.sqrt(r()) * SPRITE_PX * 0.27;
      const rad = SPRITE_PX * (0.09 + r() * 0.13);
      const x = SPRITE_PX / 2 + Math.cos(a) * dist;
      const y = SPRITE_PX / 2 + Math.sin(a) * dist * 0.8;
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, `rgba(${rgb},0.5)`);
      g.addColorStop(0.55, `rgba(${rgb},0.22)`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, SPRITE_PX, SPRITE_PX);
    }
    return c;
  });
}

function glowSprite(rgb: string, peak: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = SPRITE_PX;
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  const h = SPRITE_PX / 2;
  const g = ctx.createRadialGradient(h, h, 0, h, h, h);
  g.addColorStop(0, `rgba(${rgb},${peak})`);
  g.addColorStop(0.35, `rgba(${rgb},${peak * 0.35})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SPRITE_PX, SPRITE_PX);
  return c;
}

interface Textures {
  steamCore: HTMLCanvasElement[];
  steamLight: HTMLCanvasElement[];
  smoke: HTMLCanvasElement[];
  smokeRim: HTMLCanvasElement[];
  ember: HTMLCanvasElement[];
  flareGlow: HTMLCanvasElement;
  beacon: HTMLCanvasElement;
}
const makeTextures = (): Textures => ({
  steamCore: cloudSprites("30,58,95"),
  steamLight: cloudSprites("155,205,240"),
  smoke: cloudSprites("10,16,28"),
  smokeRim: cloudSprites("84,98,124"),
  ember: cloudSprites("251,146,60"),
  flareGlow: glowSprite("234,88,12", 0.45),
  beacon: glowSprite("239,68,68", 0.9),
});

let textures: Textures | undefined;
/** Both canvases draw from one set. */
const sharedTextures = () => (textures ??= makeTextures());

/** Same mapping as SVG `preserveAspectRatio="xMidYMax slice"`. */
export function sliceTransform(w: number, h: number) {
  const scale = Math.max(w / VB_W, h / VB_H);
  return { scale, dx: (w - VB_W * scale) / 2, dy: h - VB_H * scale };
}

/** Smooth layered noise in −1…1. */
const noise = (t: number, seed: number) =>
  (Math.sin(t * 7.3 + seed) + Math.sin(t * 11.9 + seed * 2.3) + Math.sin(t * 3.1 + seed * 0.7)) / 3;

/** Flame layers, outer to core: colour, opacity, width, height. */
const FLAME = [
  ["#EA580C", 0.42, 1.25, 1],
  ["#F97316", 0.85, 1, 0.86],
  ["#FB923C", 0.95, 0.72, 0.66],
  ["#FEFCE8", 1, 0.42, 0.42],
] as const;

/**
 * Draws one frame. Every particle is a pure function of `t`, so the sky is
 * already full of smoke at any starting time: there is nothing to pre-warm.
 */
type Depth = "back" | "front";

function drawScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  dpr: number,
  t: number,
  tex: Textures,
  depth: Depth,
) {
  const flares = depth === "back" ? FAR_FLARES : NEAR_FLARES;
  const emitters = depth === "back" ? BACK_EMITTERS : FRONT_EMITTERS;
  const { scale, dx, dy } = sliceTransform(w, h);
  const toView = () => ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dx * dpr, dy * dpr);
  const sprite = (img: HTMLCanvasElement, x: number, y: number, size: number, alpha: number) => {
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(img, x - size / 2, y - size / 2, size, size);
  };

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  toView();

  // Flare light on the sky and the upper lattice, pulsing with the flame
  flares.forEach((f, i) => {
    const flicker = 0.82 + 0.18 * noise(t, i * 5);
    sprite(tex.flareGlow, f.x + f.size * 0.2, f.tip - f.size * 0.4, f.size * 7.5, flicker);
    if (f.primary) sprite(tex.flareGlow, f.x, f.tip + f.size * 0.9, f.size * 4, flicker * 0.5);
  });

  // Plumes
  for (const e of emitters) {
    const steam = e.kind === "steam";
    for (const p of e.puffs) {
      const k = (t / LIFE + p.phase) % 1;
      const age = k * LIFE;
      const lift = (steam ? 34 : 24) * 1.7 * (1 - Math.exp(-age / 1.7)) + age * (steam ? 5 : 4);
      const wind = (steam ? 16.5 : 22) * (age - 1.3 * (1 - Math.exp(-age / 1.3)));
      const sway = Math.sin(age * 0.7 + p.jitter * 3) * 7 * k + p.jitter * e.w * 0.5 * (0.3 + k);
      const start = steam ? e.w * 1.7 + 12 : 30;
      const size = start * (1 + (p.grow - 1) * Math.pow(k, 0.75)) * (steam ? 1.25 : 1.5);
      const fade = Math.min(1, k / 0.012) * Math.pow(1 - k, 1.15);
      if (fade < 0.01) continue;
      // Flare smoke forms above the flame rather than inside the nozzle
      const form = steam ? 0 : Math.min(1, k * 8);
      const x = e.x + wind + sway * 0.4 + 10 * form;
      const y = e.y - lift + sway - 34 * form;
      const a = p.spin * age + p.jitter;
      const cos = Math.cos(a) * dpr * scale;
      const sin = Math.sin(a) * dpr * scale;
      ctx.setTransform(cos, sin, -sin, cos, (x * scale + dx) * dpr, (y * scale + dy) * dpr);
      if (steam) {
        sprite(tex.steamCore[p.sprite], 0, 0, size * 1.12, 0.42 * fade);
        sprite(tex.steamLight[(p.sprite + 1) % SPRITES], 0, 0, size * 0.92, p.peak * fade);
      } else {
        sprite(tex.smoke[p.sprite], 0, 0, size, p.peak * fade);
        sprite(tex.smokeRim[(p.sprite + 2) % SPRITES], 0, 0, size * 0.85, 0.11 * fade);
        // Fresh puffs are lit from below by the flame, then cool into dark vapour
        const warm = Math.max(0, 1 - k / 0.26);
        if (warm > 0) sprite(tex.ember[p.sprite], 0, size * 0.12, size * 0.8, 0.34 * warm * warm);
      }
    }
  }
  toView();

  // Flames: wind-bent tongues, outer bloom to white-gold core
  flares.forEach((f, fi) => {
    for (const [color, alpha, wide, tall] of FLAME) {
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha;
      for (let i = 0; i < 3; i++) {
        const n = noise(t * 0.9, fi * 9 + i * 4 + tall * 2);
        const hgt = f.size * tall * (0.82 + 0.24 * n - i * 0.16);
        const half = f.size * 0.2 * wide * (1 - i * 0.14);
        const bend = f.size * tall * (0.42 + 0.2 * noise(t * 0.7, fi * 7 + i * 3));
        const x = f.x + (i - 1) * f.size * 0.06 * wide;
        const wob = half * 0.5 * noise(t * 1.3, fi + i * 6);
        ctx.beginPath();
        ctx.moveTo(x - half * 0.4, f.tip + 2);
        ctx.bezierCurveTo(
          x - half * 1.1 + wob, f.tip - hgt * 0.35,
          x + bend * 0.25 - half * 0.5, f.tip - hgt * 0.62,
          x + bend, f.tip - hgt,
        );
        ctx.bezierCurveTo(
          x + bend * 0.62 + half * 0.5, f.tip - hgt * 0.6,
          x + half * 1.35 + wob, f.tip - hgt * 0.3,
          x + half * 0.4, f.tip + 2,
        );
        ctx.fill();
      }
    }
  });

  if (depth === "back") return;

  // Embers off the hero flame
  ctx.fillStyle = "#FDE68A";
  for (let i = 0; i < 9; i++) {
    const k = (t / 2.6 + i / 9 + ((i * 37) % 11) / 23) % 1;
    const seed = (i * 53) % 17;
    ctx.globalAlpha = 0.9 * Math.pow(1 - k, 1.6) * Math.min(1, k / 0.08);
    ctx.beginPath();
    ctx.arc(
      HERO_FLARE.x + 22 + k * (40 + seed * 2) + Math.sin(k * 9 + seed) * 5,
      HERO_FLARE.tip - 46 - k * (34 + seed * 3),
      1.5 * (1 - k * 0.5), 0, Math.PI * 2,
    );
    ctx.fill();
  }

  // Staggered aviation beacons
  BEACONS.forEach(([x, y], i) => {
    const pulse = Math.pow(Math.max(0, Math.sin(t * 1.5 + i * 1.3)), 2);
    sprite(tex.beacon, x, y, 26, 0.15 + 0.85 * pulse);
  });
  ctx.globalAlpha = 1;
}

const STILL_MS = 20_000;

function SceneCanvas({ active, depth }: { active: boolean; depth: Depth }) {
  const ref = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const tex = sharedTextures();
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let w = 0;
    let h = 0;
    let dpr = 1;
    let frame = 0;
    const draw = (ms: number) => drawScene(ctx, w, h, dpr, ms / 1000, tex, depth);

    const tick = (now: number) => {
      draw(now);
      frame = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      if (active && !document.hidden && !calm.matches) frame = requestAnimationFrame(tick);
      else if (calm.matches) draw(STILL_MS);
    };
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      draw(calm.matches ? STILL_MS : performance.now());
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();
    sync();
    document.addEventListener("visibilitychange", sync);
    calm.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      document.removeEventListener("visibilitychange", sync);
      calm.removeEventListener("change", sync);
    };
  }, [active, depth]);

  return <canvas ref={ref} data-slot={`plumes-${depth}`} className="absolute inset-0 h-full w-full" />;
}

function Layer({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <svg viewBox={VIEW_BOX} preserveAspectRatio="xMidYMax slice" className={cn("absolute inset-0 h-full w-full", className)}>
      {children}
    </svg>
  );
}

const FarSkyline = React.memo(function FarSkyline() {
  return (
    <Layer>
      <path d={FAR} fill="#0C1A2E" opacity={0.7} />
      <path d={FAR_LINES} fill="none" stroke="#0C1A2E" strokeWidth={1.4} />
    </Layer>
  );
});

const NearSkyline = React.memo(function NearSkyline() {
  return (
    <>
      <Layer>
        <defs>
          <radialGradient id="pz-bloom-cool">
            <stop offset="0" stopColor="#00AEEF" stopOpacity={0.18} />
            <stop offset="1" stopColor="#00AEEF" stopOpacity={0} />
          </radialGradient>
          <radialGradient id="pz-bloom-warm">
            <stop offset="0" stopColor="#F59E0B" stopOpacity={0.12} />
            <stop offset="1" stopColor="#F59E0B" stopOpacity={0} />
          </radialGradient>
          <linearGradient id="pz-water" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0B2140" />
            <stop offset="1" stopColor="#050A12" />
          </linearGradient>
        </defs>

        {/* Light pollution behind the busiest clusters */}
        <ellipse cx={1060} cy={640} rx={330} ry={230} fill="url(#pz-bloom-cool)" />
        <ellipse cx={1300} cy={620} rx={260} ry={230} fill="url(#pz-bloom-warm)" />
        <ellipse cx={700} cy={680} rx={300} ry={180} fill="url(#pz-bloom-cool)" />
        <ellipse cx={880} cy={690} rx={230} ry={150} fill="url(#pz-bloom-warm)" />
        <ellipse cx={300} cy={730} rx={300} ry={130} fill="url(#pz-bloom-cool)" />
        {/* Midground */}
        <g opacity={0.88}>
          <path d={MID} fill="#081220" />
          <path d={MID_LINES} fill="none" stroke="#081220" strokeWidth={1.6} />
        </g>
        {/* Foreground */}
        <g opacity={0.96}>
          <path data-slot="stacks" d={FORE} fill="#050911" />
          <path d={FORE_LINES} fill="none" stroke="#050911" strokeWidth={1.5} />
          <path d={DERRICKS} fill="none" stroke="#050911" strokeWidth={1.9} />
        </g>
        {/* Gulf */}
        <rect x="0" y={GROUND} width={VB_W} height={VB_H - GROUND} fill="url(#pz-water)" />
      </Layer>
      <Layer className="pz-twinkle pz-twinkle-1">
        {STREAKS.map((s, i) => (
          <rect key={i} x={s.x} y={GROUND + 2} width={s.w} height={s.h} fill={s.color} opacity={s.o} />
        ))}
      </Layer>
      {LIGHTS.map((lights, i) => (
        <Layer key={i} className={`pz-twinkle pz-twinkle-${i}`}>
          {lights.map((l, j) => (
            <circle key={j} cx={l.x} cy={l.y} r={l.r} fill={l.color} />
          ))}
        </Layer>
      ))}
    </>
  );
});

export function RefineryBackdrop({ show, className }: { show: boolean; className?: string }) {
  const [inView, setInView] = React.useState(true);

  // Re-observe when `show` flips: replaying the intro remounts the hero.
  React.useEffect(() => {
    if (!show) return;
    const visible = new Set<Element>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target);
        else visible.delete(e.target);
      }
      setInView(visible.size > 0);
    });
    for (const selector of DARK_SECTIONS) {
      const el = document.querySelector(selector);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [show]);

  const active = show && inView;

  return (
    // -z-10 inside the page's isolated stack: behind all content, above the base.
    <div
      aria-hidden="true"
      className={cn("pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-obsidian", className)}
    >
      <div
        data-slot="refinery"
        data-paused={!active || undefined}
        className="absolute inset-0 transition-opacity duration-[1200ms] ease-industrial"
        style={{ opacity: show ? 1 : 0 }}
      >
        {/* Sky, horizon glow and drifting haze */}
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,#060A12_0%,#0B1B33_52%,#0F2947_100%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(80%_38%_at_70%_68%,rgb(0_174_239/0.16),transparent_75%),radial-gradient(70%_48%_at_30%_66%,rgb(46_49_146/0.3),transparent_75%)]" />
        <div className="pz-haze absolute inset-x-[-20%] top-[46%] h-[18%] bg-[radial-gradient(50%_50%_at_50%_50%,rgb(148_197_232/0.07),transparent)]" />
        <div className="pz-haze pz-haze-slow absolute inset-x-[-20%] top-[60%] h-[14%] bg-[radial-gradient(45%_50%_at_40%_50%,rgb(148_197_232/0.06),transparent)]" />

        {/* Skyline, flames and smoke share one soft lens blur; mirrored in Arabic so the open sky stays behind the text */}
        <div className="absolute inset-0 scale-[1.03] rtl:scale-[-1.03_1.03] blur-[2px] sm:blur-[2.5px]">
          <FarSkyline />
          <SceneCanvas active={active} depth="back" />
          <NearSkyline />
          <SceneCanvas active={active} depth="front" />
        </div>

        {/* Feathered atmosphere behind the hero copy; mirrored in Arabic */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_65%_60%_at_22%_38%,rgba(6,10,18,0.72)_0%,rgba(6,10,18,0.32)_52%,transparent_100%)] rtl:-scale-x-100" />
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(11_13_16/0.55),transparent_16%,transparent_84%,rgb(11_13_16/0.6))]" />
      </div>
    </div>
  );
}

export default RefineryBackdrop;
