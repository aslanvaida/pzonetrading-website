import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Pause, Play } from 'lucide-react';
import { useLang } from '../lib/i18n';
import { prefersReduced, radialTexture, EASE, REVEAL_MS } from './products/ThreeStage';

/**
 * Solution 01 stage: a cross-brand motor replacement on one machine skid.
 *
 * A generic legacy motor is uncoupled, unbolted and lifted off its four pads.
 * CAD datums then show the shaft centreline and pad positions. An ABB motor is
 * lowered onto the same pads at the same shaft height, coupled, bolted down and run.
 * Both motors share the foot footprint, shaft height and shaft-end position, so the
 * replacement fits the existing base unchanged.
 *
 * Vanilla three.js in a ref. The loop runs only while the stage is on screen, the
 * tab is visible and the sequence is playing; DPR is capped at 1.5; everything is
 * disposed on unmount. Reduced motion shows a still frame of stage 06.
 */

// ── Timeline (seconds) ─────────────────────────────────────────────────────

const LOOP = 19;
/** Start of each stage. */
const STAGE_AT = [0, 3, 7, 9.5, 12, 15.5] as const;
/** A representative moment in each stage, for seeking and still frames. */
const KEY_AT = [1.5, 5.75, 8.6, 11.7, 13.95, 17.6] as const;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const smooth = (x: number) => x * x * (3 - 2 * x);
const inOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const stageOf = (t: number) => {
  let i = 0;
  for (let k = 0; k < STAGE_AT.length; k++) if (t >= STAGE_AT[k]) i = k;
  return i;
};

/** Pose of every moving part at time t. Pure, so any moment can be shown directly. */
function poseAt(t: number) {
  const LIFT = 6.5;
  // Legacy motor: seated, then lifted straight up and out of frame.
  const legacyY = LIFT * inOut(seg(t, 5.4, 7.0));
  // ABB motor: flown in, held above the pads, then lowered to seat.
  const abbY = t < 11.5 ? lerp(LIFT, 0.9, inOut(seg(t, 9.5, 11.5))) : lerp(0.9, 0, inOut(seg(t, 12, 13.2)));
  // Spacer sleeve: slides toward the driven hub to clear the motor shaft, then back.
  const spacer = 0.3 * (t < 13.2 ? smooth(seg(t, 3.8, 4.4)) : 1 - smooth(seg(t, 13.2, 13.9)));
  // Foot nuts: run up the anchor studs and off, then back down and tight.
  const nuts = t < 13.6 ? smooth(seg(t, 4.2, 4.8)) : 1 - smooth(seg(t, 13.6, 14.4));
  // Spreader rig: comes down to the legacy lugs, leaves with that motor;
  // arrives with the ABB motor and is lifted clear once it is bolted down.
  let rigY = Infinity;
  if (t >= 4.4 && t < 7.0) rigY = t < 5.4 ? lerp(5.5, 0, inOut(seg(t, 4.4, 5.4))) : legacyY;
  else if (t >= 9.5 && t < 15.5) rigY = t < 14.4 ? abbY : lerp(0, 5.5, inOut(seg(t, 14.4, 15.5)));
  const guides = smooth(seg(t, 7.0, 7.6)) * (1 - smooth(seg(t, 15.5, 16.2)));
  const spin = t < 3.8 ? 1 - smooth(seg(t, 3.0, 3.8)) : smooth(seg(t, 15.8, 16.6));
  return { legacyY, legacyOn: t < 7.0, abbY, abbOn: t >= 9.5, spacer, nuts, rigY, guides, spin };
}

/** Camera per stage: yaw (rad, from +z toward +x), elevation, distance, target height. */
const CAM: [number, number, number, number][] = [
  [-0.42, 0.26, 8.6, 1.0],
  [-0.3, 0.28, 9.6, 1.5],
  [-0.62, 0.42, 8.4, 0.8],
  [-0.34, 0.28, 9.4, 1.5],
  [-0.5, 0.28, 9.0, 1.05],
  [-0.46, 0.22, 8.9, 1.0],
];
function cameraAt(t: number) {
  const i = stageOf(t);
  const from = CAM[(i + CAM.length - 1) % CAM.length];
  const to = CAM[i];
  const k = inOut(seg(t, STAGE_AT[i], STAGE_AT[i] + 1.8));
  return from.map((v, j) => lerp(v, to[j], k)) as [number, number, number, number];
}

// ── Shared dimensions (world units) ────────────────────────────────────────

const CY = 1.15; // shaft centreline height, identical for both motors
const XM = -1.35; // motor centre along the shaft axis
const BED_TOP = 0.22;
const PAD_TOP = 0.3;
const FOOT_T = 0.12; // foot plate thickness
const FEET: [number, number][] = [[-0.55, -0.5], [-0.55, 0.5], [0.55, -0.5], [0.55, 0.5]]; // relative to XM
const LUG_X = 0.5;
const LUG_EYE = 1.97; // lifting-eye centre height on both motors
const HUB_X = 0.25; // motor half-coupling hub centre (world)
const SPACER_X = 0.47;
const DRIVEN_HUB_X = 0.69;
const SPIN = 7; // rad/s at full speed

type V3 = [number, number, number];

function makeAdder(parent: THREE.Object3D) {
  return (geo: THREE.BufferGeometry, mat: THREE.Material, p: V3, r?: V3, shadow = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...p);
    if (r) m.rotation.set(...r);
    m.castShadow = shadow;
    m.receiveShadow = shadow;
    parent.add(m);
    return m;
  };
}
const ALONG_X: V3 = [0, 0, Math.PI / 2];

/** A plane wrapped onto a cylinder around the x axis: w along x, h along the arc. */
function bentPlane(w: number, h: number, r: number, angle: number, x: number, cy: number) {
  const geo = new THREE.PlaneGeometry(w, h, 1, 16);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const a = angle + pos.getY(i) / r;
    pos.setXYZ(i, x + px, cy + r * Math.sin(a), r * Math.cos(a));
  }
  geo.computeVertexNormals();
  return geo;
}

interface Materials {
  [k: string]: THREE.Material;
}

function materials(): Materials {
  return {
    bed: new THREE.MeshStandardMaterial({ color: '#1A2029', roughness: 0.58, metalness: 0.7 }),
    pad: new THREE.MeshStandardMaterial({ color: '#58626E', roughness: 0.28, metalness: 0.92 }),
    hole: new THREE.MeshStandardMaterial({ color: '#05070A', roughness: 0.9, metalness: 0.2 }),
    stud: new THREE.MeshStandardMaterial({ color: '#8A949F', roughness: 0.35, metalness: 0.9 }),
    nut: new THREE.MeshStandardMaterial({ color: '#9AA4AF', roughness: 0.3, metalness: 0.92, transparent: true }),
    legacy: new THREE.MeshStandardMaterial({ color: '#454C55', roughness: 0.88, metalness: 0.4 }),
    legacyDark: new THREE.MeshStandardMaterial({ color: '#30363D', roughness: 0.9, metalness: 0.4 }),
    abb: new THREE.MeshStandardMaterial({ color: '#283446', roughness: 0.38, metalness: 0.78 }),
    abbDark: new THREE.MeshStandardMaterial({ color: '#1A2230', roughness: 0.5, metalness: 0.7 }),
    abbCowl: new THREE.MeshStandardMaterial({ color: '#283446', roughness: 0.38, metalness: 0.78, side: THREE.DoubleSide }),
    machined: new THREE.MeshPhysicalMaterial({ color: '#8C97A4', roughness: 0.22, metalness: 0.95, clearcoat: 0.2 }),
    steel: new THREE.MeshPhysicalMaterial({ color: '#C9D2DC', roughness: 0.18, metalness: 0.94, anisotropy: 0.7, clearcoat: 0.15 }),
    slot: new THREE.MeshStandardMaterial({ color: '#06080C', roughness: 0.9, metalness: 0.2 }),
    driven: new THREE.MeshStandardMaterial({ color: '#25303C', roughness: 0.55, metalness: 0.55 }),
    drivenDark: new THREE.MeshStandardMaterial({ color: '#171E27', roughness: 0.6, metalness: 0.5 }),
    coupling: new THREE.MeshStandardMaterial({ color: '#3B4552', roughness: 0.35, metalness: 0.88 }),
    rig: new THREE.MeshStandardMaterial({ color: '#A88A3A', roughness: 0.5, metalness: 0.45 }),
    wire: new THREE.MeshStandardMaterial({ color: '#9BA5B0', roughness: 0.4, metalness: 0.85 }),
    hook: new THREE.MeshStandardMaterial({ color: '#20262E', roughness: 0.5, metalness: 0.7 }),
  };
}

// ── Machine skid: bedplate, pads, anchor studs, driven equipment ───────────

function buildSkid(scene: THREE.Object3D, M: Materials) {
  const skid = new THREE.Group();
  scene.add(skid);
  const add = makeAdder(skid);

  // Fabricated bedplate: deck plate on two longitudinal beams and cross members
  add(new RoundedBoxGeometry(5.9, 0.1, 2.0, 2, 0.025), M.bed, [-0.1, BED_TOP - 0.05, 0]);
  for (const z of [-0.88, 0.88]) {
    add(new THREE.BoxGeometry(5.9, 0.12, 0.14), M.bed, [-0.1, 0.06, z]);
    add(new THREE.BoxGeometry(5.9, 0.02, 0.24), M.bed, [-0.1, 0.01, z]);
  }
  for (const x of [-2.9, -1.35, 0.4, 2.7]) add(new THREE.BoxGeometry(0.12, 0.12, 1.62), M.bed, [x, 0.06, 0]);

  // Four machined mounting pads with tapped holes and anchor studs
  const nuts: THREE.Object3D[] = [];
  for (const [fx, fz] of FEET) {
    const x = XM + fx;
    add(new RoundedBoxGeometry(0.52, PAD_TOP - BED_TOP, 0.42, 2, 0.012), M.pad, [x, (PAD_TOP + BED_TOP) / 2, fz]);
    add(new THREE.CylinderGeometry(0.05, 0.05, 0.004, 24), M.hole, [x, PAD_TOP + 0.002, fz], undefined, false);
    add(new THREE.CylinderGeometry(0.028, 0.028, 0.24, 12), M.stud, [x, PAD_TOP + 0.12, fz]);
    const nut = new THREE.Group();
    nut.position.set(x, PAD_TOP + FOOT_T, fz);
    const nAdd = makeAdder(nut);
    nAdd(new THREE.CylinderGeometry(0.075, 0.075, 0.012, 24), M.nut, [0, 0.006, 0]);
    nAdd(new THREE.CylinderGeometry(0.058, 0.058, 0.055, 6), M.nut, [0, 0.04, 0]);
    skid.add(nut);
    nuts.push(nut);
  }

  // Driven equipment: bearing pedestal and a gearbox input housing
  const PX = 1.5;
  add(new RoundedBoxGeometry(0.62, CY - 0.22 - BED_TOP, 0.76, 2, 0.03), M.driven, [PX, BED_TOP + (CY - 0.22 - BED_TOP) / 2, 0]);
  add(new RoundedBoxGeometry(0.9, 0.06, 0.96, 2, 0.02), M.driven, [PX, BED_TOP + 0.03, 0]);
  for (const z of [-0.3, 0.3]) add(new THREE.BoxGeometry(0.06, 0.5, 0.12), M.driven, [PX - 0.34, BED_TOP + 0.3, z], [0, 0, 0.35]);
  add(new THREE.CylinderGeometry(0.34, 0.34, 0.66, 48), M.driven, [PX, CY, 0], ALONG_X);
  add(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 48), M.drivenDark, [PX - 0.3, CY, 0], ALONG_X);
  add(new THREE.CylinderGeometry(0.2, 0.26, 0.1, 40), M.machined, [PX - 0.37, CY, 0], ALONG_X);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    add(new THREE.CylinderGeometry(0.025, 0.025, 0.05, 6), M.stud, [PX - 0.34, CY + 0.3 * Math.sin(a), 0.3 * Math.cos(a)], ALONG_X);
  }
  const GX = 2.3;
  add(new RoundedBoxGeometry(0.95, 1.55, 1.2, 3, 0.06), M.driven, [GX, BED_TOP + 0.775, 0]);
  add(new RoundedBoxGeometry(1.05, 0.08, 1.3, 2, 0.03), M.drivenDark, [GX, BED_TOP + 0.04, 0]);
  add(new RoundedBoxGeometry(1.0, 0.07, 1.25, 2, 0.03), M.drivenDark, [GX, BED_TOP + 1.0, 0]);
  add(new RoundedBoxGeometry(0.5, 0.04, 0.6, 2, 0.015), M.drivenDark, [GX, BED_TOP + 1.57, 0]);
  for (const z of [-0.4, 0, 0.4]) add(new THREE.BoxGeometry(0.06, 0.8, 0.05), M.driven, [GX + 0.48, BED_TOP + 0.5, z]);
  for (const z of [-0.45, 0.45]) for (const y of [0.35, 0.85]) add(new THREE.BoxGeometry(0.85, 0.04, 0.05), M.driven, [GX, BED_TOP + y, z + Math.sign(z) * 0.13]);
  add(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 40), M.drivenDark, [GX - 0.5, CY, 0], ALONG_X);
  add(new THREE.CylinderGeometry(0.04, 0.05, 0.14, 12), M.machined, [GX + 0.25, BED_TOP + 1.66, 0.3]);

  // Driven shaft and its half-coupling hub (rotating)
  const driven = new THREE.Group();
  driven.position.set(0, CY, 0);
  skid.add(driven);
  const dAdd = makeAdder(driven);
  dAdd(new THREE.CylinderGeometry(0.1, 0.1, 1.2, 32), M.steel, [DRIVEN_HUB_X + 0.55, 0, 0], ALONG_X);
  dAdd(new THREE.CylinderGeometry(0.19, 0.19, 0.14, 40), M.coupling, [DRIVEN_HUB_X, 0, 0], ALONG_X);
  dAdd(new THREE.BoxGeometry(0.4, 0.03, 0.05), M.slot, [DRIVEN_HUB_X + 0.4, 0.095, 0]);
  dAdd(new THREE.BoxGeometry(0.1, 0.05, 0.05), M.slot, [DRIVEN_HUB_X, 0.19, 0]);

  // Spacer sleeve: slides on its own carrier (no spin) with the rotating sleeve inside
  const spacerSlide = new THREE.Group();
  spacerSlide.position.set(SPACER_X, CY, 0);
  skid.add(spacerSlide);
  const spacer = new THREE.Group();
  spacerSlide.add(spacer);
  const sAdd = makeAdder(spacer);
  sAdd(new THREE.CylinderGeometry(0.22, 0.22, 0.3, 48), M.coupling, [0, 0, 0], ALONG_X);
  for (const dx of [-0.13, 0.13]) {
    sAdd(new THREE.CylinderGeometry(0.27, 0.27, 0.04, 48), M.machined, [dx, 0, 0], ALONG_X);
    const ring = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.06, 6), M.stud, 6);
    const tmp = new THREE.Object3D();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      tmp.position.set(dx, 0.235 * Math.sin(a), 0.235 * Math.cos(a));
      tmp.rotation.set(0, 0, Math.PI / 2);
      tmp.updateMatrix();
      ring.setMatrixAt(i, tmp.matrix);
    }
    ring.castShadow = true;
    spacer.add(ring);
  }
  const couplingAnchor = new THREE.Object3D();
  couplingAnchor.position.set(0, 0.28, 0.12);
  spacerSlide.add(couplingAnchor);

  return { nuts, driven, spacerSlide, spacer, couplingAnchor };
}

// ── Motors ─────────────────────────────────────────────────────────────────

interface Motor {
  group: THREE.Group;
  rotor: THREE.Group;
  anchors: { housing: THREE.Object3D; feet: THREE.Object3D; shaft: THREE.Object3D; terminal: THREE.Object3D };
}

/** Feet, lifting lugs, drive shaft with keyway and the motor half-coupling: common to both motors. */
function motorCommon(group: THREE.Group, M: Materials, body: THREE.Material, shaftFrom: number, slotted: boolean, R: number) {
  const add = makeAdder(group);
  for (const [fx, fz] of FEET) {
    add(new RoundedBoxGeometry(0.46, FOOT_T, 0.36, 2, 0.02), body, [fx, PAD_TOP + FOOT_T / 2, fz]);
    add(new RoundedBoxGeometry(0.3, 0.36, 0.2, 2, 0.02), body, [fx, PAD_TOP + FOOT_T + 0.16, fz * 0.82]);
    if (slotted) add(new THREE.BoxGeometry(0.24, FOOT_T + 0.004, 0.072), M.slot, [fx, PAD_TOP + FOOT_T / 2, fz], undefined, false);
    else add(new THREE.CylinderGeometry(0.04, 0.04, FOOT_T + 0.004, 16), M.slot, [fx, PAD_TOP + FOOT_T / 2, fz], undefined, false);
  }
  const top = CY + R;
  for (const x of [-LUG_X, LUG_X]) {
    add(new THREE.CylinderGeometry(0.075, 0.095, LUG_EYE - 0.09 - top + 0.04, 20), body, [x, (top - 0.04 + LUG_EYE - 0.09) / 2, 0]);
    add(new THREE.TorusGeometry(0.085, 0.03, 12, 32), M.steel, [x, LUG_EYE, 0]);
  }
  const rotor = new THREE.Group();
  rotor.position.set(0, CY, 0);
  group.add(rotor);
  const rAdd = makeAdder(rotor);
  const shaftTo = HUB_X - XM + 0.07;
  rAdd(new THREE.CylinderGeometry(0.11, 0.11, shaftTo - shaftFrom, 32), M.steel, [(shaftFrom + shaftTo) / 2, 0, 0], ALONG_X);
  rAdd(new THREE.BoxGeometry(0.34, 0.03, 0.045), M.slot, [HUB_X - XM - 0.3, 0.1, 0]);
  rAdd(new THREE.CylinderGeometry(0.19, 0.19, 0.14, 40), M.coupling, [HUB_X - XM, 0, 0], ALONG_X);
  rAdd(new THREE.BoxGeometry(0.1, 0.05, 0.05), M.slot, [HUB_X - XM, 0.19, 0]);
  return rotor;
}

function anchor(group: THREE.Object3D, p: V3) {
  const o = new THREE.Object3D();
  o.position.set(...p);
  group.add(o);
  return o;
}

/** Older generic motor: weathered slate-grey cast frame, domed end bells, boxy top terminal box, no branding. */
function buildLegacy(M: Materials): Motor {
  const group = new THREE.Group();
  const add = makeAdder(group);
  const R = 0.6;
  const L = 1.55;
  add(new THREE.CylinderGeometry(R, R, L, 56), M.legacy, [0, CY, 0], ALONG_X);
  for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(R + 0.025, R + 0.025, 0.06, 56), M.legacy, [-L / 2 + 0.18 + i * ((L - 0.36) / 5), CY, 0], ALONG_X);
  for (const dir of [1, -1] as const) {
    const x = dir * L / 2;
    add(new THREE.CylinderGeometry(R + 0.05, R + 0.05, 0.07, 56), M.legacyDark, [x, CY, 0], ALONG_X);
    const dome = add(new THREE.SphereGeometry(R * 0.97, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2), M.legacy, [x + dir * 0.03, CY, 0], [0, 0, -dir * Math.PI / 2]);
    dome.scale.set(1, 0.42, 1);
    add(new THREE.CylinderGeometry(0.17, 0.2, 0.08, 32), M.legacyDark, [x + dir * 0.28, CY, 0], [0, 0, -dir * Math.PI / 2]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.5;
      add(new THREE.CylinderGeometry(0.026, 0.026, 0.05, 6), M.stud, [x + dir * 0.04, CY + (R + 0.03) * Math.sin(a), (R + 0.03) * Math.cos(a)], ALONG_X);
    }
  }
  // NDE ventilation slots on the dome
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    add(new THREE.BoxGeometry(0.03, 0.05, 0.16), M.slot, [-L / 2 - 0.2, CY + 0.36 * Math.sin(a), 0.36 * Math.cos(a)], [a, 0, 0], false);
  }
  // Boxy top-mounted terminal box with a conduit hub
  add(new RoundedBoxGeometry(0.5, 0.3, 0.44, 1, 0.01), M.legacyDark, [0, CY + R + 0.1, 0]);
  add(new RoundedBoxGeometry(0.54, 0.04, 0.48, 1, 0.008), M.legacy, [0, CY + R + 0.27, 0]);
  for (const x of [-0.22, 0.22]) for (const z of [-0.19, 0.19]) add(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 6), M.stud, [x, CY + R + 0.295, z]);
  add(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 16), M.legacyDark, [0, CY + R + 0.1, 0.27], [Math.PI / 2, 0, 0]);
  const rotor = motorCommon(group, M, M.legacy, L / 2 + 0.2, false, R);
  group.position.x = XM;
  return {
    group,
    rotor,
    anchors: {
      housing: anchor(group, [-0.3, CY + R * 0.55, R * 0.84]),
      feet: anchor(group, [0.55, PAD_TOP + FOOT_T, 0.62]),
      shaft: anchor(group, [L / 2 + 0.55, CY + 0.11, 0]),
      terminal: anchor(group, [0, CY + R + 0.29, 0.1]),
    },
  };
}

/** Chamfered rectangle in the XZ plane, extruded upward. */
function chamferedBox(w: number, d: number, h: number, c: number) {
  const s = new THREE.Shape();
  const x = w / 2, z = d / 2;
  s.moveTo(-x + c, -z);
  s.lineTo(x - c, -z);
  s.lineTo(x, -z + c);
  s.lineTo(x, z - c);
  s.lineTo(x - c, z);
  s.lineTo(-x + c, z);
  s.lineTo(-x, z - c);
  s.lineTo(-x, -z + c);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 });
  geo.rotateX(-Math.PI / 2); // extrude along +y; shape y becomes -z
  return geo;
}

const PLATE = { w: 0.62, h: 0.34, angle: 0.62, x: -0.18 };

/** ABB replacement: ribbed graphite-blue frame, chamfered terminal box, machined DE shield, fan cowl. */
function buildAbb(M: Materials): Motor {
  const group = new THREE.Group();
  const add = makeAdder(group);
  const R = 0.58;
  const L = 1.5;
  add(new THREE.CylinderGeometry(R, R, L, 64), M.abb, [0, CY, 0], ALONG_X);

  // Longitudinal cooling fins, clear of the feet and the nameplate window
  const fins: number[] = [];
  const n = 40;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const s = Math.sin(a);
    const c = Math.cos(a);
    if (s < -0.78) continue; // underside, above the feet
    if (c > 0 && a > PLATE.angle - 0.34 && a < PLATE.angle + 0.34) continue; // nameplate pad
    fins.push(a);
  }
  const fin = new THREE.InstancedMesh(new THREE.BoxGeometry(L - 0.1, 0.13, 0.03), M.abb, fins.length);
  const tmp = new THREE.Object3D();
  fins.forEach((a, i) => {
    tmp.position.set(0, CY + (R + 0.06) * Math.sin(a), (R + 0.06) * Math.cos(a));
    tmp.rotation.set(Math.PI / 2 - a, 0, 0);
    tmp.updateMatrix();
    fin.setMatrixAt(i, tmp.matrix);
  });
  fin.castShadow = fin.receiveShadow = true;
  group.add(fin);
  // Raised flat pad under the nameplate
  add(bentPlane(PLATE.w + 0.1, PLATE.h + 0.08, R + 0.03, PLATE.angle, PLATE.x, CY), M.abbDark, [0, 0, 0]);

  // Machined drive-end shield and non-drive-end shield
  for (const dir of [1, -1] as const) {
    const x = dir * L / 2;
    add(new THREE.CylinderGeometry(R + 0.1, R + 0.1, 0.09, 64), dir > 0 ? M.machined : M.abb, [x + dir * 0.04, CY, 0], ALONG_X);
    add(new THREE.CylinderGeometry(R * 0.5, R + 0.05, 0.22, 64), M.abb, [x + dir * 0.19, CY, 0], [0, 0, -dir * Math.PI / 2]);
    const ring = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 6), M.stud, 8);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      tmp.position.set(x + dir * 0.09, CY + (R + 0.06) * Math.sin(a), (R + 0.06) * Math.cos(a));
      tmp.rotation.set(0, 0, Math.PI / 2);
      tmp.updateMatrix();
      ring.setMatrixAt(i, tmp.matrix);
    }
    ring.castShadow = true;
    group.add(ring);
  }
  add(new THREE.CylinderGeometry(0.2, 0.24, 0.1, 40), M.machined, [L / 2 + 0.35, CY, 0], [0, 0, -Math.PI / 2]);

  // NDE fan cowl with a grille face
  const cowlX = -L / 2 - 0.5;
  add(new THREE.CylinderGeometry(R + 0.1, R + 0.07, 0.5, 64, 1, true), M.abbCowl, [cowlX, CY, 0], ALONG_X);
  const face = cowlX - 0.25;
  add(new THREE.CircleGeometry(R + 0.07, 64), M.slot, [face, CY, 0], [0, -Math.PI / 2, 0]);
  for (const r of [0.2, 0.38, 0.56]) add(new THREE.TorusGeometry(r, 0.024, 8, 64), M.abb, [face - 0.004, CY, 0], [0, Math.PI / 2, 0]);
  for (let i = 0; i < 10; i++) add(new THREE.BoxGeometry(0.035, (R + 0.05) * 2, 0.035), M.abb, [face - 0.008, CY, 0], [(i / 10) * Math.PI, 0, 0]);

  // Angular chamfered terminal box with cable glands on the camera side
  const tb = new THREE.Group();
  tb.position.set(0.05, CY + R + 0.02, 0.04);
  group.add(tb);
  const tAdd = makeAdder(tb);
  tAdd(chamferedBox(0.42, 0.38, 0.1, 0.05), M.abbDark, [0, 0, 0]);
  tAdd(chamferedBox(0.56, 0.52, 0.24, 0.09), M.abb, [0, 0.1, 0]);
  tAdd(chamferedBox(0.6, 0.56, 0.04, 0.1), M.abb, [0, 0.36, 0]);
  tAdd(chamferedBox(0.46, 0.42, 0.015, 0.07), M.abbDark, [0, 0.415, 0]);
  for (const x of [-0.23, 0.23]) for (const z of [-0.21, 0.21]) tAdd(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 6), M.stud, [x, 0.42, z]);
  for (const x of [-0.12, 0.12]) {
    tAdd(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 6), M.machined, [x, 0.22, 0.3], [Math.PI / 2, 0, 0]);
    tAdd(new THREE.CylinderGeometry(0.045, 0.05, 0.09, 20), M.abbDark, [x, 0.22, 0.37], [Math.PI / 2, 0, 0]);
  }

  const rotor = motorCommon(group, M, M.abb, L / 2 + 0.3, true, R + 0.06);
  group.position.x = XM;
  return {
    group,
    rotor,
    anchors: {
      housing: anchor(group, [0.45, CY + (R + 0.12) * Math.sin(0.15), (R + 0.12) * Math.cos(0.15)]),
      feet: anchor(group, [0.55, PAD_TOP + FOOT_T, 0.62]),
      shaft: anchor(group, [L / 2 + 0.6, CY + 0.11, 0]),
      terminal: anchor(group, [0.05, CY + R + 0.46, 0.2]),
    },
  };
}

/**
 * Manufacturer nameplate: a brushed-metal plate bent to the frame, with the ABB
 * logo applied exactly as supplied (TextureLoader, sRGB, no tone mapping, so its
 * red is not shifted). The etched lines are blank micro-detail, never text.
 */
function buildNameplate(motor: THREE.Group, renderer: THREE.WebGLRenderer, logoUrl: string, onLoad: () => void) {
  const r = 0.58 + 0.035;
  const W = 768, H = 420;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d')!;
  let seed = 11;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const base = g.createLinearGradient(0, 0, 0, H);
  base.addColorStop(0, '#D6DCE3');
  base.addColorStop(1, '#AEB7C2');
  g.fillStyle = base;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 700; i++) {
    g.strokeStyle = `rgba(${rand() > 0.5 ? '255,255,255' : '40,48,58'},${0.03 + rand() * 0.05})`;
    const y = rand() * H;
    const x = rand() * W;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 60 + rand() * 200, y);
    g.stroke();
  }
  g.strokeStyle = '#4A5360';
  g.lineWidth = 5;
  g.strokeRect(12, 12, W - 24, H - 24);
  g.lineWidth = 2;
  g.strokeRect(26, 26, W - 52, H - 52);
  // Blank etched rule lines: generic micro-detail, unreadable by design
  g.fillStyle = 'rgba(58,66,78,0.55)';
  for (let row = 0; row < 5; row++) {
    const y = 190 + row * 38;
    let x = 52;
    while (x < W - 70) {
      const w = 30 + rand() * 90;
      g.fillRect(x, y, Math.min(w, W - 70 - x), 6);
      x += w + 18 + rand() * 20;
    }
  }
  const plateTex = new THREE.CanvasTexture(canvas);
  plateTex.colorSpace = THREE.SRGBColorSpace;
  plateTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const plate = new THREE.Mesh(
    bentPlane(PLATE.w, PLATE.h, r, PLATE.angle, PLATE.x, CY),
    new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.32, metalness: 0.75 }),
  );
  plate.receiveShadow = true;
  motor.add(plate);
  // Rivets at the corners
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const a = PLATE.angle + (sy * (PLATE.h / 2 - 0.022)) / r;
    const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 6), new THREE.MeshStandardMaterial({ color: '#C3CBD4', roughness: 0.3, metalness: 0.9 }));
    rivet.position.set(PLATE.x + sx * (PLATE.w / 2 - 0.022), CY + (r + 0.002) * Math.sin(a), (r + 0.002) * Math.cos(a));
    motor.add(rivet);
  }

  // Logo: 342 × 152 px, so 2.25 : 1, placed top-left on the plate
  const lw = 0.2;
  const lh = lw / (342 / 152);
  const logoTex = new THREE.TextureLoader().load(logoUrl, () => onLoad());
  logoTex.colorSpace = THREE.SRGBColorSpace;
  logoTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const logo = new THREE.Mesh(
    bentPlane(lw, lh, r + 0.0025, PLATE.angle + (PLATE.h / 2 - 0.035 - lh / 2) / r, PLATE.x - PLATE.w / 2 + 0.045 + lw / 2, CY),
    new THREE.MeshBasicMaterial({ map: logoTex, transparent: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }),
  );
  motor.add(logo);
}

// ── Lifting rig ────────────────────────────────────────────────────────────

function buildRig(M: Materials) {
  const rig = new THREE.Group();
  const add = makeAdder(rig);
  const BAR = 2.78;
  add(new THREE.BoxGeometry(1.36, 0.09, 0.09), M.rig, [0, BAR, 0]);
  for (const x of [-0.68, 0.68]) add(new THREE.BoxGeometry(0.02, 0.1, 0.1), M.hook, [x, BAR, 0]);
  for (const x of [-LUG_X, LUG_X]) {
    // Shackle bow through the lug eye, pin, and a vertical sling up to the bar
    add(new THREE.TorusGeometry(0.07, 0.016, 8, 20, Math.PI), M.rig, [x, LUG_EYE + 0.02, 0], [0, Math.PI / 2, 0]);
    add(new THREE.CylinderGeometry(0.014, 0.014, 0.2, 8), M.hook, [x, LUG_EYE + 0.02, 0], [Math.PI / 2, 0, 0]);
    add(new THREE.CylinderGeometry(0.016, 0.016, BAR - LUG_EYE - 0.12, 8), M.wire, [x, (BAR + LUG_EYE + 0.09) / 2, 0]);
  }
  // Top slings to the master link and the crane rope out of frame
  const top = BAR + 0.62;
  for (const x of [-0.62, 0.62]) {
    const len = Math.hypot(x, top - BAR);
    add(new THREE.CylinderGeometry(0.016, 0.016, len, 8), M.wire, [x / 2, (BAR + top) / 2, 0], [0, 0, Math.atan2(x, top - BAR)]);
  }
  add(new THREE.TorusGeometry(0.07, 0.02, 8, 20), M.rig, [0, top + 0.04, 0]);
  add(new RoundedBoxGeometry(0.2, 0.28, 0.14, 2, 0.03), M.hook, [0, top + 0.26, 0]);
  add(new THREE.CylinderGeometry(0.02, 0.02, 12, 8), M.wire, [0, top + 6.4, 0]);
  rig.position.x = XM;
  return rig;
}

// ── CAD alignment guides ───────────────────────────────────────────────────

function buildGuides() {
  const group = new THREE.Group();
  const solid = new THREE.LineBasicMaterial({ color: '#00AEEF', transparent: true, depthWrite: false });
  const dashed = new THREE.LineDashedMaterial({ color: '#00AEEF', transparent: true, depthWrite: false, dashSize: 0.1, gapSize: 0.06 });
  const line = (pts: V3[], mat: THREE.LineBasicMaterial | THREE.LineDashedMaterial) => {
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(...p))), mat);
    if (mat instanceof THREE.LineDashedMaterial) l.computeLineDistances();
    l.renderOrder = 5;
    group.add(l);
  };
  const LEFT = -3.05;
  // Coaxial shaft datum from the driven hub across the bedplate
  line([[DRIVEN_HUB_X - 0.07, CY, 0], [LEFT, CY, 0]], dashed);
  const circle = (x: number, r: number) => {
    const pts: V3[] = [];
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      pts.push([x, CY + r * Math.sin(a), r * Math.cos(a)]);
    }
    line(pts, solid);
  };
  circle(DRIVEN_HUB_X - 0.07, 0.24);
  circle(HUB_X + 0.07, 0.24);
  circle(HUB_X + 0.07, 0.12);
  // Pad datums: crosshair and target ring on each anchor position
  for (const [fx, fz] of FEET) {
    const x = XM + fx;
    const y = PAD_TOP + 0.003;
    line([[x - 0.2, y, fz], [x + 0.2, y, fz]], solid);
    line([[x, y, fz - 0.17], [x, y, fz + 0.17]], solid);
    const pts: V3[] = [];
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      pts.push([x + 0.09 * Math.cos(a), y, fz + 0.09 * Math.sin(a)]);
    }
    line(pts, solid);
  }
  // Shaft-height reference at the bedplate end: base line, riser, and end ticks
  line([[LEFT, BED_TOP, 0], [LEFT, CY, 0]], solid);
  line([[LEFT - 0.1, BED_TOP, 0], [LEFT + 0.1, BED_TOP, 0]], solid);
  line([[LEFT - 0.1, CY, 0], [LEFT + 0.1, CY, 0]], solid);
  for (let i = 1; i < 6; i++) {
    const y = BED_TOP + ((CY - BED_TOP) * i) / 6;
    line([[LEFT - 0.04, y, 0], [LEFT, y, 0]], solid);
  }
  return { group, mats: [solid, dashed] };
}

// ── Component ──────────────────────────────────────────────────────────────

type HotspotId = 'housing' | 'feet' | 'shaft' | 'coupling' | 'terminal';
const HOTSPOTS: HotspotId[] = ['housing', 'feet', 'shaft', 'coupling', 'terminal'];

interface Controls {
  seek: (i: number) => void;
  setPlaying: (p: boolean) => void;
}

export function MotorReplacement3DShowcase({ logoUrl }: { logoUrl: string }) {
  const { t } = useLang();
  const s = t.solution01;
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const seamRef = useRef<HTMLDivElement>(null);
  const spotRefs = useRef<Partial<Record<HotspotId, HTMLDivElement | null>>>({});
  const controls = useRef<Controls | null>(null);
  const [still] = useState(prefersReduced);
  const [stage, setStage] = useState(still ? 5 : 0);
  const [playing, setPlaying] = useState(!still);
  const [revealed, setRevealed] = useState(false);
  const [active, setActive] = useState<HotspotId | null>(null);

  useEffect(() => {
    const host = stageRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setRevealed(true);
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
    const camera = new THREE.PerspectiveCamera(30, 1.6, 0.1, 80);

    // Studio rig, matching the product stages
    const key = new THREE.DirectionalLight('#EEF4FF', 2.4);
    key.position.set(2.5, 8, 5.5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = key.shadow.camera.bottom = -4.6;
    key.shadow.camera.right = key.shadow.camera.top = 4.6;
    key.shadow.camera.far = 30;
    key.shadow.bias = -0.0005;
    key.shadow.radius = 4;
    scene.add(key);
    scene.add(new THREE.HemisphereLight('#C8D6EA', '#05070B', 0.45));
    const fill = new THREE.DirectionalLight('#B9C8DD', 0.55);
    fill.position.set(-6, 2.5, 3);
    scene.add(fill);
    const rim = new THREE.DirectionalLight('#00AEEF', 1.5);
    rim.position.set(-3, 3.5, -6);
    scene.add(rim);
    const rim2 = new THREE.DirectionalLight('#00AEEF', 0.6);
    rim2.position.set(5, 1.5, -4);
    scene.add(rim2);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.ShadowMaterial({ opacity: 0.45 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    const pool = new THREE.Mesh(
      new THREE.PlaneGeometry(9.5, 5),
      new THREE.MeshBasicMaterial({ map: radialTexture([[0, 'rgba(0,174,239,0.26)'], [0.45, 'rgba(0,120,190,0.08)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(-0.1, 0.002, 0);
    scene.add(pool);
    const ao = new THREE.Mesh(
      new THREE.PlaneGeometry(7.6, 3.4),
      new THREE.MeshBasicMaterial({ map: radialTexture([[0, 'rgba(0,0,0,0.7)'], [0.6, 'rgba(0,0,0,0.25)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false }),
    );
    ao.rotation.x = -Math.PI / 2;
    ao.position.set(-0.1, 0.004, 0);
    scene.add(ao);

    const M = materials();
    const skid = buildSkid(scene, M);
    const legacy = buildLegacy(M);
    const abb = buildAbb(M);
    scene.add(legacy.group, abb.group);
    let raf = 0;
    let pending = 0;
    const invalidate = () => {
      if (raf || pending) return;
      pending = requestAnimationFrame(() => {
        pending = 0;
        draw();
      });
    };
    buildNameplate(abb.group, renderer, logoUrl, invalidate);
    const rig = buildRig(M);
    scene.add(rig);
    const guides = buildGuides();
    scene.add(guides.group);

    // ── State ──
    let time: number = still ? KEY_AT[5] : KEY_AT[0];
    let angle = 0;
    let userPlaying = !still;
    let lastStage = -1;
    let w = 1;
    let h = 1;
    const v = new THREE.Vector3();
    const target = new THREE.Vector3();

    const anchorsFor = (id: HotspotId, legacyOn: boolean, abbOn: boolean) => {
      if (id === 'coupling') return skid.couplingAnchor;
      const m = legacyOn ? legacy : abbOn ? abb : null;
      return m ? m.anchors[id] : null;
    };

    const apply = () => {
      const p = poseAt(time);
      legacy.group.visible = p.legacyOn;
      legacy.group.position.y = p.legacyY;
      abb.group.visible = p.abbOn;
      abb.group.position.y = p.abbY;
      skid.spacerSlide.position.x = SPACER_X + p.spacer;
      for (const nut of skid.nuts) {
        nut.position.y = PAD_TOP + FOOT_T + p.nuts * 0.1;
        nut.rotation.y = p.nuts * 9;
        nut.visible = p.nuts < 0.999;
      }
      (M.nut as THREE.MeshStandardMaterial).opacity = 1 - smooth(seg(p.nuts, 0.55, 1));
      rig.visible = Number.isFinite(p.rigY);
      if (rig.visible) rig.position.y = p.rigY;
      guides.group.visible = p.guides > 0.001;
      for (const m of guides.mats) m.opacity = 0.85 * p.guides;
      legacy.rotor.rotation.x = angle;
      abb.rotor.rotation.x = angle;
      skid.spacer.rotation.x = angle;
      skid.driven.rotation.x = angle;

      const [yaw, elev, dist0, ty] = cameraAt(time);
      const drift = still ? 0 : 0.035 * Math.sin(time * 0.33);
      const narrow = w / h < 1.25;
      const dist = dist0 * (narrow ? 1.32 : 1);
      target.set(-0.4, ty + (narrow ? 0.25 : 0), 0);
      camera.position.set(
        target.x + Math.sin(yaw + drift) * Math.cos(elev) * dist,
        target.y + Math.sin(elev) * dist,
        Math.cos(yaw + drift) * Math.cos(elev) * dist,
      );
      camera.lookAt(target);

      // Fade through the loop seam so the swap back to the legacy motor never pops
      const seam = still || !userPlaying ? 1 : Math.min(smooth(seg(time, 0, 0.45)), 1 - smooth(seg(time, LOOP - 0.45, LOOP)));
      if (seamRef.current) seamRef.current.style.opacity = String(seam);
      return p;
    };

    const placeHotspots = (legacyOn: boolean, abbOn: boolean) => {
      for (const id of HOTSPOTS) {
        const el = spotRefs.current[id];
        if (!el) continue;
        const a = anchorsFor(id, legacyOn, abbOn);
        let show = false;
        if (a) {
          v.setFromMatrixPosition(a.matrixWorld).project(camera);
          const x = (v.x + 1) * 0.5 * w;
          const y = (1 - v.y) * 0.5 * h;
          show = v.z < 1 && x > 12 && x < w - 12 && y > 12 && y < h - 52;
          if (show) {
            el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
            // Labels open toward the open side of the stage, so they never clip at an edge
            el.dataset.side = x > w * 0.58 ? 'left' : 'right';
          }
        }
        el.style.opacity = show ? '1' : '0';
        el.style.pointerEvents = show ? 'auto' : 'none';
      }
    };

    const draw = () => {
      const p = apply();
      renderer.render(scene, camera);
      placeHotspots(p.legacyOn, p.abbOn);
      const i = stageOf(time);
      if (i !== lastStage) {
        lastStage = i;
        setStage(i);
      }
    };

    const resize = () => {
      w = host.clientWidth;
      h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = w / h < 1.25 ? 34 : 30;
      camera.updateProjectionMatrix();
      draw();
    };

    // ── Loop ──
    let last = 0;
    let visible = false;
    const frame = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      time += dt;
      if (time >= LOOP) time -= LOOP;
      angle += SPIN * poseAt(time).spin * dt;
      draw();
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (still || raf || !visible || document.hidden || !userPlaying) return;
      last = 0;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    controls.current = {
      seek: (i) => {
        time = still || !userPlaying ? KEY_AT[i] : i === 0 ? 0.5 : STAGE_AT[i];
        if (!raf) invalidate();
      },
      setPlaying: (p) => {
        userPlaying = p;
        if (p) start();
        else {
          stop();
          invalidate();
        }
      },
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) {
        setRevealed(true);
        start();
      } else stop();
    }, { threshold: 0.1 });
    io.observe(host);
    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener('visibilitychange', onVis);
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    return () => {
      stop();
      cancelAnimationFrame(pending);
      controls.current = null;
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      const mats = new Set<THREE.Material>();
      const texs = new Set<THREE.Texture>();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material;
        if (mat) (Array.isArray(mat) ? mat : [mat]).forEach((x) => mats.add(x));
      });
      Object.values(M).forEach((m) => mats.add(m));
      mats.forEach((m) => {
        for (const val of Object.values(m)) if (val instanceof THREE.Texture) texs.add(val);
        m.dispose();
      });
      texs.forEach((tx) => tx.dispose());
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [still, logoUrl]);

  const seek = (i: number) => {
    setStage(i);
    controls.current?.seek(i);
  };
  const toggle = () => {
    const next = !playing;
    setPlaying(next);
    controls.current?.setPlaying(next);
  };

  const curve = EASE.join(', ');
  return (
    <div className="relative h-full w-full">
      <div ref={stageRef} className="relative h-full w-full overflow-hidden" role="group" aria-label={s.caption}>
        <div ref={seamRef} className="absolute inset-0">
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 h-full w-full"
          style={{ opacity: revealed ? 1 : 0, transition: still ? undefined : `opacity ${REVEAL_MS}ms cubic-bezier(${curve})` }}
        />

        {/* Current stage, top-left */}
        <p className="pointer-events-none absolute start-3 top-3 font-mono text-[10px] uppercase tracking-[0.16em] text-[#00AEEF] sm:start-4 sm:top-4 sm:text-[11px]" aria-live="polite">
          {s.stages[stage]}
        </p>

        {/* Projected hotspots: a 6px ring that opens into a label on hover, focus or tap */}
        <div dir="ltr" className="pointer-events-none absolute inset-0">
          {HOTSPOTS.map((id) => (
            <div
              key={id}
              ref={(el) => {
                spotRefs.current[id] = el;
              }}
              className="group/spot absolute left-0 top-0 opacity-0 transition-opacity duration-300"
              style={{ willChange: 'transform' }}
              data-side="right"
            >
              <button
                type="button"
                onClick={() => setActive((a) => (a === id ? null : id))}
                onBlur={() => setActive((a) => (a === id ? null : a))}
                aria-label={s.hotspots[id]}
                aria-expanded={active === id}
                className="group absolute -left-3 -top-3 flex h-6 w-6 items-center justify-center outline-none"
              >
                <span className="block h-1.5 w-1.5 rounded-full border border-[#00AEEF] bg-[#070A10]/60 shadow-[0_0_6px_rgba(0,174,239,0.7)] transition-transform duration-200 group-hover:scale-150 group-focus-visible:scale-150" />
                <span
                  className={`pointer-events-none absolute left-[18px] top-1/2 -translate-y-1/2 whitespace-nowrap group-data-[side=left]/spot:left-auto group-data-[side=left]/spot:right-[18px] rounded-[2px] border border-[#00AEEF]/40 bg-[#0B111E]/90 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#E6EDF5] backdrop-blur-sm transition-[opacity,transform] duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 ${
                    active === id ? 'translate-x-0 opacity-100' : '-translate-x-1 opacity-0'
                  }`}
                >
                  <span className="absolute -left-[13px] top-1/2 h-px w-3 bg-[#00AEEF]/60 group-data-[side=left]/spot:left-auto group-data-[side=left]/spot:-right-[13px]" aria-hidden="true" />
                  {s.hotspots[id]}
                </span>
              </button>
            </div>
          ))}
        </div>
        </div>

        {/* Stage timeline and play/pause, along the bottom edge */}
        <nav aria-label={s.stageNav} className="absolute inset-x-0 bottom-0 flex items-stretch border-t border-[#00AEEF]/15 bg-[#070A10]/75 backdrop-blur-sm">
          {!still && (
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? s.pause : s.play}
              className="flex w-9 shrink-0 items-center justify-center border-e border-[#00AEEF]/15 text-[#8FA3B8] transition-colors hover:text-[#00AEEF] sm:w-10"
            >
              {playing ? <Pause className="h-3.5 w-3.5" strokeWidth={1.75} /> : <Play className="h-3.5 w-3.5" strokeWidth={1.75} />}
            </button>
          )}
          <ol className="grid flex-1 grid-cols-6">
            {s.stagesShort.map((label, i) => {
              const on = i === stage;
              return (
                <li key={i} className="min-w-0">
                  <button
                    type="button"
                    onClick={() => seek(i)}
                    aria-current={on ? 'step' : undefined}
                    aria-label={s.stages[i]}
                    className={`relative flex h-9 w-full items-center justify-center gap-1.5 px-1 font-mono text-[9.5px] uppercase tracking-[0.1em] transition-colors sm:h-10 sm:text-[10px] ${
                      on ? 'text-[#00AEEF]' : 'text-[#64748B] hover:text-[#9FB0C3]'
                    }`}
                  >
                    <span className={`absolute inset-x-1 top-0 h-[2px] transition-colors ${on ? 'bg-[#00AEEF]' : 'bg-transparent'}`} aria-hidden="true" />
                    <span dir="ltr">{String(i + 1).padStart(2, '0')}</span>
                    <span className="hidden truncate lg:inline">{label}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>
    </div>
  );
}
