import { useEffect, useRef } from 'react';
import type { MotionValue } from 'framer-motion';
import { LOGO_HEX_RADIUS } from '../PowerZoneLogo';
import { T, ease, easeSlow, lerp, progress, stageLogoSize, viewport } from './sequence';

const TAU = Math.PI * 2;
const CYAN = '0,174,239';
const INDIGO = '46,49,146';
const DEG = Math.PI / 180;

/** Pointy-top hexagon vertex directions — the logo's own isometric axes. */
const VERTEX_ANGLES = [-90, -30, 30, 90, 150, 210].map((a) => a * DEG);
/** Twelve spokes every 30°: even = hex vertices (primary), odd = edge midlines. */
const SPOKES = Array.from({ length: 12 }, (_, k) => ({ angle: (-90 + 30 * k) * DEG, primary: k % 2 === 0 }));

/**
 * Background geometry for the opening, drawn as a pure function of the master
 * clock. Everything is centred on the canvas centre, which is the viewport
 * centre while the intro plays and the hero frame centre afterwards — the same
 * point. Spokes travel along the logo's isometric axes and terminate exactly on
 * its hexagon vertices, then the field settles into a quiet ambient layer.
 */
export function StageCanvas({ clock }: { clock: MotionValue<number> }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    let w = 0;
    let h = 0;

    const draw = (t: number) => {
      const cx = w / 2;
      const cy = h / 2;
      const vp = viewport();
      const rH = stageLogoSize(vp.w, vp.h) * LOGO_HEX_RADIUS; // hexagon circumradius in px
      const far = Math.hypot(cx, cy) + 8;
      const settle = ease(progress(t, T.SETTLE[0], T.SETTLE[1]));

      // Transparent: the page's obsidian base (and refinery backdrop) shows through.
      ctx.clearRect(0, 0, w, h);

      // Glow: rises with the fills, relaxes during the hand-off.
      const glowIn = ease(progress(t, T.GLOW_IN[0], T.GLOW_IN[1]));
      const glowOut = ease(progress(t, T.HANDOFF, T.END));
      const glow = glowIn * (1 - 0.65 * glowOut);
      if (glow > 0.001) {
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rH * 3.2);
        g.addColorStop(0, `rgba(${CYAN},${0.26 * glow})`);
        g.addColorStop(0.45, `rgba(${INDIGO},${0.12 * glow})`);
        g.addColorStop(1, `rgba(${INDIGO},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }

      ctx.lineWidth = 1;

      // Ambient spokes (all 12) — appear as the field settles.
      if (settle > 0) {
        for (const s of SPOKES) {
          const a = (s.primary ? 0.06 : 0.035) * settle;
          ctx.strokeStyle = `rgba(${CYAN},${a})`;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(s.angle) * rH * 1.6, cy + Math.sin(s.angle) * rH * 1.6);
          ctx.lineTo(cx + Math.cos(s.angle) * far, cy + Math.sin(s.angle) * far);
          ctx.stroke();
        }
      }

      // Converging spokes: head races inward, tail follows; primaries land on the vertices.
      for (const s of SPOKES) {
        const stop = s.primary ? rH : rH * 1.6;
        const head = lerp(far, stop, easeSlow(progress(t, T.SPOKE_HEAD[0], T.SPOKE_HEAD[1])));
        const tail = lerp(far, stop, easeSlow(progress(t, T.SPOKE_TAIL[0], T.SPOKE_TAIL[1])));
        if (tail - head < 0.5) continue;
        const dx = Math.cos(s.angle);
        const dy = Math.sin(s.angle);
        const grad = ctx.createLinearGradient(cx + dx * tail, cy + dy * tail, cx + dx * head, cy + dy * head);
        grad.addColorStop(0, `rgba(${CYAN},0)`);
        grad.addColorStop(1, `rgba(${CYAN},${s.primary ? 0.95 : 0.4})`);
        ctx.strokeStyle = grad;
        ctx.beginPath();
        ctx.moveTo(cx + dx * tail, cy + dy * tail);
        ctx.lineTo(cx + dx * head, cy + dy * head);
        ctx.stroke();
        if (s.primary) {
          ctx.fillStyle = `rgba(${CYAN},0.95)`;
          ctx.beginPath();
          ctx.arc(cx + dx * head, cy + dy * head, 1.6, 0, TAU);
          ctx.fill();
        }
      }

      // Rings converge from the edges and settle as ambient frames.
      const ringK = easeSlow(progress(t, T.RINGS[0], T.RINGS[1]));
      const fadeIn = progress(t, 0, 0.25);
      // Inner: hexagon echo of the mark (shares its vertices' directions).
      const hexR = lerp(far, rH * 1.5, ringK);
      ctx.strokeStyle = `rgba(${CYAN},${lerp(0.45, 0.12, settle) * fadeIn})`;
      ctx.beginPath();
      VERTEX_ANGLES.forEach((a, i) => {
        const x = cx + Math.cos(a) * hexR;
        const y = cy + Math.sin(a) * hexR;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.stroke();
      // Outer: circle with a 72-tick dial that fades in as it settles.
      const ringR = lerp(far * 0.9, rH * 2.3, easeSlow(progress(t, T.RINGS[0] + 0.13, T.RINGS[1])));
      ctx.strokeStyle = `rgba(255,255,255,${lerp(0.22, 0.07, settle) * fadeIn})`;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, 0, TAU);
      ctx.stroke();
      if (settle > 0) {
        ctx.strokeStyle = `rgba(255,255,255,${0.12 * settle})`;
        for (let i = 0; i < 72; i++) {
          const a = (i / 72) * TAU - Math.PI / 2;
          const r2 = ringR + (i % 6 === 0 ? 10 : 4);
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * ringR, cy + Math.sin(a) * ringR);
          ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
          ctx.stroke();
        }
      }
    };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width;
      h = r.height;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(clock.get());
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();
    // Redraw only while the clock moves — idle once the timeline ends.
    const unsubscribe = clock.on('change', draw);
    return () => {
      unsubscribe();
      ro.disconnect();
    };
  }, [clock]);

  return <canvas ref={ref} aria-hidden="true" className="absolute inset-0 -z-20 h-full w-full" />;
}
