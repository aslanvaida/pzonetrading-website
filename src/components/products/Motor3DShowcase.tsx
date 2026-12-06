import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { ThreeStage, loadImage, type StageContext, type StageScene } from './ThreeStage';
import { asset } from '../../lib/asset';

/**
 * DIV-01 stage: a procedural TEFC severe-duty motor in the ABB Baldor-Reliance
 * style, lit like a studio product shot, with a stamped OEM nameplate on the
 * frame. Rendering, motion and clean-up live in the shared ThreeStage.
 */

// ── Procedural motor ───────────────────────────────────────────────────────

function buildMotor({ renderer, invalidate, grain }: StageContext): StageScene {
  const motor = new THREE.Group();

  const iron = new THREE.MeshStandardMaterial({ color: '#2B323C', roughness: 0.42, metalness: 0.82 });
  const ironDark = new THREE.MeshStandardMaterial({ color: '#1A1F27', roughness: 0.55, metalness: 0.7 });
  const steel = new THREE.MeshPhysicalMaterial({ color: '#C9D2DC', roughness: 0.2, metalness: 0.92, anisotropy: 0.7, clearcoat: 0.15 });
  const bolt = new THREE.MeshStandardMaterial({ color: '#8C96A3', roughness: 0.3, metalness: 0.9 });
  const base = new THREE.MeshStandardMaterial({ color: '#161B23', roughness: 0.5, metalness: 0.75 });
  const slot = new THREE.MeshStandardMaterial({ color: '#06080C', roughness: 0.9, metalness: 0.2 });
  // Sand-cast frame and base, machined shaft and fasteners
  grain('cast', [iron, ironDark, base], { repeat: 3, bump: 0.5 });
  grain('brushed', [steel, bolt], { repeat: 2, bump: 0.25 });

  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, p: [number, number, number], r?: [number, number, number]) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...p);
    if (r) m.rotation.set(...r);
    m.castShadow = true;
    m.receiveShadow = true;
    motor.add(m);
    return m;
  };
  const alongX: [number, number, number] = [0, 0, Math.PI / 2];

  const R = 0.82; // stator radius
  const CY = 1.12; // shaft centre height
  const L = 2.1; // stator length

  // Baseplate and slotted cast feet
  add(new RoundedBoxGeometry(4.4, 0.14, 2.0, 4, 0.03), base, [-0.1, 0.07, 0]);
  for (const x of [-0.72, 0.72]) {
    for (const z of [-0.6, 0.6]) {
      add(new RoundedBoxGeometry(0.46, 0.4, 0.34, 4, 0.04), iron, [x, 0.34, z * 0.92]);
      add(new RoundedBoxGeometry(0.62, 0.07, 0.5, 4, 0.02), iron, [x, 0.175, z]);
      add(new THREE.BoxGeometry(0.3, 0.075, 0.08), slot, [x, 0.18, z + Math.sign(z) * 0.13]);
      add(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 6), bolt, [x, 0.235, z + Math.sign(z) * 0.13]);
    }
  }

  // Stator barrel with longitudinal cooling fins all round, clear of the feet
  add(new THREE.CylinderGeometry(R, R, L, 96), iron, [0, CY, 0], alongX);
  const fins: number[] = [];
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * Math.PI * 2;
    if (Math.abs(Math.sin(a) + 1) < 0.12) continue; // underside
    fins.push(a);
  }
  const fin = new THREE.InstancedMesh(new THREE.BoxGeometry(L - 0.12, 0.15, 0.034), iron, fins.length);
  const tmp = new THREE.Object3D();
  fins.forEach((a, i) => {
    tmp.position.set(0, CY + (R + 0.07) * Math.sin(a), (R + 0.07) * Math.cos(a));
    tmp.rotation.set(Math.PI / 2 - a, 0, 0);
    tmp.updateMatrix();
    fin.setMatrixAt(i, tmp.matrix);
  });
  fin.castShadow = fin.receiveShadow = true;
  motor.add(fin);

  // End shields (bolted bells) at both ends
  const bell = (x: number, dir: 1 | -1) => {
    add(new THREE.CylinderGeometry(R + 0.12, R + 0.12, 0.1, 96), iron, [x, CY, 0], alongX);
    add(new THREE.CylinderGeometry(R * 0.58, R + 0.06, 0.26, 96), iron, [x + dir * 0.18, CY, 0], [0, 0, -dir * Math.PI / 2]);
    add(new THREE.CylinderGeometry(0.26, 0.3, 0.12, 96), ironDark, [x + dir * 0.36, CY, 0], [0, 0, -dir * Math.PI / 2]);
    const n = 8;
    const ring = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 6), bolt, n);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.PI / n;
      tmp.position.set(x + dir * 0.07, CY + (R + 0.05) * Math.sin(a), (R + 0.05) * Math.cos(a));
      tmp.rotation.set(0, 0, Math.PI / 2);
      tmp.updateMatrix();
      ring.setMatrixAt(i, tmp.matrix);
    }
    ring.castShadow = true;
    motor.add(ring);
  };
  bell(L / 2 + 0.05, 1);
  bell(-L / 2 - 0.05, -1);

  // Non-drive-end fan cowl with a louvred grille
  const cowlX = -L / 2 - 0.5;
  const cowl = new THREE.MeshStandardMaterial({ color: '#2B323C', roughness: 0.42, metalness: 0.82, side: THREE.DoubleSide });
  add(new THREE.CylinderGeometry(R + 0.1, R + 0.06, 0.62, 96, 1, true), cowl, [cowlX, CY, 0], alongX);
  const face = cowlX - 0.31;
  add(new THREE.CircleGeometry(R + 0.06, 96), slot, [face, CY, 0], [0, -Math.PI / 2, 0]);
  for (const r of [0.22, 0.42, 0.62, 0.82]) {
    add(new THREE.TorusGeometry(r, 0.028, 24, 128), iron, [face - 0.005, CY, 0], [0, Math.PI / 2, 0]);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI;
    add(new THREE.BoxGeometry(0.04, (R + 0.05) * 2, 0.04), iron, [face - 0.01, CY, 0], [a, 0, 0]);
  }
  add(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 96), ironDark, [face - 0.03, CY, 0], alongX);

  // Drive shaft with keyway
  const shaftX0 = L / 2 + 0.47;
  add(new THREE.CylinderGeometry(0.15, 0.15, 0.78, 96), steel, [shaftX0 + 0.39, CY, 0], alongX);
  add(new THREE.CylinderGeometry(0.15, 0.13, 0.03, 96), steel, [shaftX0 + 0.79, CY, 0], alongX);
  add(new THREE.BoxGeometry(0.46, 0.035, 0.07), slot, [shaftX0 + 0.5, CY + 0.14, 0]);

  // Oversized terminal box: plinth, body, bevelled cover, corner bolts, cable gland
  const tb = new THREE.Group();
  tb.position.set(0.25, CY + R + 0.08, 0.12);
  tb.rotation.x = -0.12; // angled towards the side entry
  motor.add(tb);
  const tAdd = (geo: THREE.BufferGeometry, mat: THREE.Material, p: [number, number, number], r?: [number, number, number]) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...p);
    if (r) m.rotation.set(...r);
    m.castShadow = m.receiveShadow = true;
    tb.add(m);
  };
  tAdd(new RoundedBoxGeometry(0.5, 0.16, 0.46, 4, 0.03), iron, [0, 0.08, 0]);
  tAdd(new RoundedBoxGeometry(0.7, 0.38, 0.62, 4, 0.05), iron, [0, 0.33, 0]);
  tAdd(new RoundedBoxGeometry(0.76, 0.08, 0.68, 4, 0.035), iron, [0, 0.55, 0]);
  tAdd(new RoundedBoxGeometry(0.6, 0.03, 0.52, 4, 0.012), ironDark, [0, 0.6, 0]);
  for (const x of [-0.31, 0.31]) for (const z of [-0.27, 0.27]) tAdd(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 6), bolt, [x, 0.6, z]);
  tAdd(new THREE.CylinderGeometry(0.085, 0.085, 0.2, 96), bolt, [0, 0.3, 0.39], [Math.PI / 2, 0, 0]);
  tAdd(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 6), steel, [0, 0.3, 0.43], [Math.PI / 2, 0, 0]);
  tAdd(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 96), ironDark, [0, 0.3, 0.52], [Math.PI / 2, 0, 0]);

  // Forged lifting eyebolt
  const eyeX = -0.62;
  add(new THREE.CylinderGeometry(0.07, 0.09, 0.12, 96), iron, [eyeX, CY + R + 0.17, 0]);
  add(new THREE.CylinderGeometry(0.035, 0.035, 0.14, 96), steel, [eyeX, CY + R + 0.28, 0]);
  add(new THREE.TorusGeometry(0.12, 0.034, 24, 128), steel, [eyeX, CY + R + 0.47, 0]);

  // Stamped OEM nameplate on the upper side of the frame, just below the terminal box
  const plate = buildNameplate(renderer, invalidate, R + 0.165, CY);
  motor.add(plate.mesh);

  // Centre the assembly on its turntable axis
  // Cowl face sits at x ≈ −1.86 and the shaft end at ≈ +2.38, so the middle is +0.26.
  motor.position.x = -0.26;
  return { root: motor, dispose: plate.dispose };
}

// ── Nameplate ──────────────────────────────────────────────────────────────

const ABB_EMBLEM = asset('images/abb-logo.png');

/**
 * Brushed-metal rating plate bent to the frame's curvature, with corner rivets.
 * The ABB emblem is the supplied PNG drawn at its own proportions; the rating
 * fields carry labels only, so no specification is invented.
 */
function buildNameplate(renderer: THREE.WebGLRenderer, invalidate: () => void, r: number, cy: number) {
  const W = 1024, H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();

  // Fixed seed, so the brushed grain is identical on every draw.
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const draw = (emblem: HTMLImageElement | null) => {
    seed = 7;
    const base = g.createLinearGradient(0, 0, 0, H);
    base.addColorStop(0, '#D3D9E0');
    base.addColorStop(0.5, '#BCC4CE');
    base.addColorStop(1, '#AEB7C2');
    g.fillStyle = base;
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) {
      g.strokeStyle = `rgba(${rand() > 0.5 ? '255,255,255' : '40,48,58'},${0.03 + rand() * 0.05})`;
      g.lineWidth = 1;
      const y = rand() * H;
      const x = rand() * W;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 80 + rand() * 260, y);
      g.stroke();
    }
    g.strokeStyle = '#4A5360';
    g.lineWidth = 6;
    g.strokeRect(14, 14, W - 28, H - 28);
    g.lineWidth = 2;
    g.strokeRect(30, 30, W - 60, H - 60);

    // Emblem top-left, scaled uniformly from its own aspect ratio
    const eh = 112;
    if (emblem) g.drawImage(emblem, 56, 54, (emblem.naturalWidth / emblem.naturalHeight) * eh, eh);
    g.fillStyle = '#26303B';
    g.font = "700 64px 'Bai Jamjuree', 'Arial', sans-serif";
    g.textBaseline = 'alphabetic';
    g.fillText('3~ MOTOR', 380, 118);
    g.font = "500 38px 'JetBrains Mono', ui-monospace, monospace";
    g.fillStyle = '#3A4551';
    g.fillText('IEC / NEMA', 382, 164);

    // Stamped rating fields: labels and empty value boxes only
    const fields = [['TYPE', 'kW', 'V'], ['A', 'Hz', 'rpm'], ['IP', 'INS. CL.', 'S.F.']];
    g.font = "500 26px 'JetBrains Mono', ui-monospace, monospace";
    fields.forEach((row, ri) => {
      row.forEach((label, ci) => {
        const x = 56 + ci * 310;
        const y = 220 + ri * 88;
        g.fillStyle = '#3A4551';
        g.fillText(label, x, y + 26);
        g.strokeStyle = 'rgba(38,48,59,0.55)';
        g.lineWidth = 2;
        g.strokeRect(x + 118, y, 170, 40);
      });
    });
    tex.needsUpdate = true;
    invalidate();
  };
  draw(null);
  let disposed = false;
  loadImage(ABB_EMBLEM).then((img) => {
    if (disposed) return;
    draw(img);
    document.fonts?.ready.then(() => !disposed && draw(img));
  });

  // A plane bent around the frame: u runs along the shaft, v around the barrel.
  const L = 0.82, A = 0.42, a0 = 0.62, cx = -0.12;
  const bend = (geo: THREE.PlaneGeometry, rad: number) => {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const a = a0 + pos.getY(i) / rad;
      pos.setXYZ(i, pos.getX(i) + cx, cy + rad * Math.sin(a), rad * Math.cos(a));
    }
    geo.computeVertexNormals();
    return geo;
  };
  const group = new THREE.Group();
  const face = new THREE.Mesh(bend(new THREE.PlaneGeometry(L, A, 1, 16), r), new THREE.MeshStandardMaterial({ map: tex, metalness: 0.55, roughness: 0.36 }));
  const backing = new THREE.Mesh(bend(new THREE.PlaneGeometry(L + 0.03, A + 0.03, 1, 16), r - 0.008), new THREE.MeshStandardMaterial({ color: '#39414C', metalness: 0.7, roughness: 0.45 }));
  face.castShadow = backing.castShadow = true;
  group.add(backing, face);
  const rivet = new THREE.MeshStandardMaterial({ color: '#9AA4B0', metalness: 0.9, roughness: 0.28 });
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const a = a0 + (sy * (A / 2 - 0.035)) / r;
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.016, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), rivet);
      m.position.set(cx + sx * (L / 2 - 0.035), cy + (r + 0.002) * Math.sin(a), (r + 0.002) * Math.cos(a));
      m.rotation.x = Math.PI / 2 - a; // dome faces outward along the barrel normal
      group.add(m);
    }
  }
  return {
    mesh: group,
    dispose: () => {
      disposed = true;
      tex.dispose();
    },
  };
}



// ── Component ──────────────────────────────────────────────────────────────

const VIEW = { target: [0, 1.2, 0] as [number, number, number], dist: 10.4, yaw: -0.62 };

/** `onReveal` fires once as the motor starts to emerge, so the card can time its OEM badge to it. */
export function Motor3DShowcase({ caption, onReveal }: { caption: string; onReveal?: () => void }) {
  return <ThreeStage caption={caption} view={VIEW} build={buildMotor} onReveal={onReveal} />;
}
