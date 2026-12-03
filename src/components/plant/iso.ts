/**
 * True 30° isometric maths. x runs right-down, y runs right-up, z is up; one unit
 * on any axis is one view unit on screen. Solids are placed by the screen position
 * of their base (`at`) and drawn in local coordinates, so every asset shares one grid.
 */
/** Headroom above the flare keeps the plant clear of the hero copy on shorter screens. */
export const BOX = { x: 0, y: -24, w: 1400, h: 847 } as const;
export const VIEW = `${BOX.x} ${BOX.y} ${BOX.w} ${BOX.h}`;
export const C30 = Math.cos(Math.PI / 6);

export type V3 = readonly [x: number, y: number, z: number];
export type V2 = readonly [sx: number, sy: number];
export type Axis = 'x' | 'y' | 'z';

export const iso = (x: number, y: number, z: number) => ({ sx: C30 * (x + y), sy: 0.5 * (x - y) - z });
export const pt = ([x, y, z]: V3): V2 => [C30 * (x + y), 0.5 * (x - y) - z];
export const r1 = (n: number) => Math.round(n * 10) / 10;
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const path2 = (p: readonly V2[], close = false) => p.map(([x, y], i) => `${i ? 'L' : 'M'}${r1(x)} ${r1(y)}`).join('') + (close ? 'Z' : '');
export const path3 = (p: readonly V3[], close = false) => path2(p.map(pt), close);

/** Ground coordinates of a screen position, raised by z. */
export function ground(px: number, py: number, z = 0): V3 {
  const s = px / C30;
  const d = py * 2;
  return [(s + d) / 2, (s - d) / 2, z];
}

/** Axis-aligned run between two screen positions at one height. */
export function run(a: V2, b: V2, z: number, first: 'x' | 'y' = 'x'): V3[] {
  const p = ground(a[0], a[1], z);
  const q = ground(b[0], b[1], z);
  return [p, first === 'x' ? [q[0], p[1], z] : [p[0], q[1], z], q];
}

export function onCircle([x, y, z]: V3, axis: Axis, r: number, a: number): V3 {
  const c = r * Math.cos(a);
  const s = r * Math.sin(a);
  return axis === 'x' ? [x, y + c, z + s] : axis === 'y' ? [x + c, y, z + s] : [x + c, y + s, z];
}
export const ringPts = (c: V3, axis: Axis, r: number, n = 28) => range(n).map((i) => pt(onCircle(c, axis, r, (i / n) * Math.PI * 2)));

/** Convex hull (monotone chain): silhouette of any convex solid. */
export function hull(points: readonly V2[]): V2[] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (src: readonly V2[]) => {
    const out: V2[] = [];
    for (const q of src) {
      while (out.length >= 2) {
        const [o, a] = [out[out.length - 2], out[out.length - 1]];
        if ((a[0] - o[0]) * (q[1] - o[1]) - (a[1] - o[1]) * (q[0] - o[0]) > 0) break;
        out.pop();
      }
      out.push(q);
    }
    out.pop();
    return out;
  };
  return [...half(p), ...half([...p].reverse())];
}
export const boxPts = (a: V3, b: V3): V2[] =>
  [a[0], b[0]].flatMap((x) => [a[1], b[1]].flatMap((y) => [a[2], b[2]].map((z) => pt([x, y, z]))));
