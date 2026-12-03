import { useEffect, useRef } from 'react';

/**
 * Flare, smoke and steam for the hero plant, on one canvas behind the linework.
 * Every puff is a pure function of time (no simulation state), so the plumes are
 * already fully developed on the first frame and a still frame needs no warm-up.
 */

export interface Emitter {
  kind: 'flare' | 'steam';
  /** Outlet, in drawing coordinates. */
  x: number;
  y: number;
}

interface View { x: number; y: number; w: number; h: number }
const DPR_CAP = 1.5;
/** Left edge of the canvas in drawing units: nothing is ever drawn near the hero copy. */
const LEFT = 960;
const BOTTOM = 560;
const TAU = Math.PI * 2;

/** Soft lumpy puff: overlapping radial blobs, so plumes read as volume rather than discs. */
function makePuff(rgb: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const d = i === 0 ? 0 : 12 + (i % 3) * 8;
    const r = i === 0 ? 44 : 20 + ((i * 7) % 12);
    const x = 64 + Math.cos(a) * d;
    const y = 64 + Math.sin(a) * d;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},0.34)`);
    g.addColorStop(0.5, `rgba(${rgb},0.14)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  return c;
}

const hash = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

export function PlantAtmosphere({ emitters, view, running, className }: {
  emitters: readonly Emitter[];
  view: View;
  /** False draws one still frame. */
  running: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !host || !ctx) return;

    const steam = makePuff('125,211,252');
    const smoke = makePuff('92,104,128');
    const ember = makePuff('249,115,22');
    let s = 1;
    let w = 0;
    let h = 0;

    const puffs = (e: Emitter, t: number) => {
      const flare = e.kind === 'flare';
      const n = flare ? 30 : 22;
      const life = flare ? 15 : 12;
      const seed = flare ? 1 : 50 + e.x;
      for (let i = 0; i < n; i++) {
        const k = (((t / life + i / n) % 1) + 1) % 1;
        const r0 = hash(seed + i);
        const r1 = hash(seed + i + 99);
        const sway = Math.sin(t * 0.35 + r0 * TAU + k * 4) * 9 * k;
        // Rises, then leans on the wind; travel is capped well short of the hero copy.
        const x = e.x - (flare ? 225 : 70) * k ** 1.3 + sway + (r1 - 0.5) * 16 * k;
        const y = e.y - (flare ? 46 : 112) * k ** 0.75 + (r0 - 0.5) * 14 * k;
        const size = (flare ? 16 + 118 * k : 14 + 78 * k) * (0.8 + r1 * 0.4);
        const fade = Math.min(1, k / 0.12) * (1 - k) ** 1.4;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(r0 * TAU + t * 0.05 * (r1 - 0.5));
        ctx.globalAlpha = (flare ? 0.9 : 0.46) * fade;
        ctx.drawImage(flare ? smoke : steam, -size / 2, -size / 2, size, size);
        // Underglow: smoke close to the flame catches its light.
        if (flare && k < 0.35) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.34 * (1 - k / 0.35) * fade;
          ctx.drawImage(ember, -size / 2, -size / 2 + size * 0.12, size, size);
        }
        ctx.restore();
      }
    };

    const tongue = (x: number, y: number, len: number, wide: number, lean: number, fill: string | CanvasGradient) => {
      ctx.beginPath();
      ctx.moveTo(x - wide * 0.35, y);
      ctx.bezierCurveTo(x - wide, y - len * 0.3, x - wide * 0.45 + lean * 0.4, y - len * 0.65, x + lean, y - len);
      ctx.bezierCurveTo(x + wide * 0.5 + lean * 0.6, y - len * 0.6, x + wide * 1.05, y - len * 0.25, x + wide * 0.35, y);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };

    const flame = (e: Emitter, t: number) => {
      const f = 0.5 + 0.22 * Math.sin(t * 7.3) + 0.16 * Math.sin(t * 12.7 + 1.3) + 0.12 * Math.sin(t * 19.1 + 4);
      const len = 40 + 9 * f;
      const lean = -13 - 5 * Math.sin(t * 2.1) - 3 * Math.sin(t * 5.7);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const halo = ctx.createRadialGradient(e.x - 5, e.y - 18, 0, e.x - 5, e.y - 18, 96);
      halo.addColorStop(0, `rgba(251,146,60,${0.3 + 0.08 * f})`);
      halo.addColorStop(0.35, 'rgba(249,115,22,0.1)');
      halo.addColorStop(1, 'rgba(249,115,22,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(e.x - 100, e.y - 120, 210, 210);
      ctx.restore();
      ctx.save();
      const outer = ctx.createLinearGradient(0, e.y, 0, e.y - len);
      outer.addColorStop(0, 'rgba(249,115,22,0.95)');
      outer.addColorStop(0.55, 'rgba(249,115,22,0.8)');
      outer.addColorStop(1, 'rgba(234,88,12,0)');
      tongue(e.x, e.y + 1, len, 10, lean, outer);
      const mid = ctx.createLinearGradient(0, e.y, 0, e.y - len * 0.75);
      mid.addColorStop(0, '#FBBF24');
      mid.addColorStop(1, 'rgba(251,191,36,0)');
      tongue(e.x, e.y + 1, len * 0.75, 7, lean * 0.7, mid);
      const core = ctx.createLinearGradient(0, e.y, 0, e.y - len * 0.5);
      core.addColorStop(0, '#FEF9C3');
      core.addColorStop(1, 'rgba(254,249,195,0)');
      tongue(e.x, e.y + 1, len * 0.5, 4.5, lean * 0.45, core);
      ctx.restore();
    };

    const draw = (t: number) => {
      const dpr = canvas.width / Math.max(1, w);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr * s, 0, 0, dpr * s, -LEFT * s * dpr, 0);
      ctx.translate(0, offsetY / s);
      for (const e of emitters) puffs(e, t);
      for (const e of emitters) if (e.kind === 'flare') flame(e, t);
    };

    // Same mapping as the SVGs: `xMidYMax meet`.
    let offsetY = 0;
    const resize = () => {
      const W = host.clientWidth;
      const H = host.clientHeight;
      s = Math.min(W / view.w, H / view.h);
      const left = (W - view.w * s) / 2 + (LEFT - view.x) * s;
      offsetY = H - view.h * s - view.y * s;
      w = W - left;
      h = offsetY + BOTTOM * s;
      const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
      canvas.style.left = `${left}px`;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      draw(now());
    };

    const now = () => 100 + performance.now() / 1000;
    let raf = 0;
    const loop = () => {
      draw(now());
      raf = requestAnimationFrame(loop);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();
    if (running) raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [emitters, view, running]);

  return <canvas ref={ref} aria-hidden="true" className={`absolute top-0 ${className ?? ''}`} />;
}
