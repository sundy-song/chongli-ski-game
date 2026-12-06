import * as THREE from 'three';

/** Exact 28-bone indices for articulated freeride & freestyle alpine rig */
export const BONES = {
  pelvis: 0,
  spine: 1,
  chest: 2,
  head: 3,
  uarmL: 4,
  farmL: 5,
  handL: 6,
  uarmR: 7,
  farmR: 8,
  handR: 9,
  thighL: 10,
  shinL: 11,
  footL: 12,
  thighR: 13,
  shinR: 14,
  footR: 15,
  poleL: 16,
  poleR: 17,
  kneeL: 18,
  kneeR: 19,
  elbowL: 20,
  elbowR: 21,
  seatL: 22,
  seatR: 23,
  shL: 24,
  shR: 25,
  neck: 26,
  tail: 27,
} as const;

const LEN = {
  thigh: 0.43,
  shin: 0.43,
  uarm: 0.30,
  farm: 0.26,
  grip: 0.075,
  hipW: 0.09,
  hipD: 0.05,
  shW: 0.185,
  shD: 0.05,
  ankle: 0.16,
  spine: 0.25,
  chest: 0.25,
  neck: 0.085,
  head: 0.065,
};

type Vec3 = [number, number, number];
interface Basis {
  X: Vec3;
  Y: Vec3;
  Z: Vec3;
}

const vadd = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const vsub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vmul = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
const vmad = (a: Vec3, b: Vec3, s: number): Vec3 => [
  a[0] + b[0] * s,
  a[1] + b[1] * s,
  a[2] + b[2] * s,
];
const vdot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vcross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const vlen = (a: Vec3): number => Math.hypot(a[0], a[1], a[2]);
const vnorm = (a: Vec3): Vec3 => {
  const l = vlen(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const vlerp = (a: Vec3, b: Vec3, t: number): Vec3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const sat = (x: number) => Math.max(0, Math.min(1, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => {
  const t = sat((x - a) / (b - a || 1));
  return t * t * (3 - 2 * t);
};
const smin = (a: number, b: number, k: number) => {
  const h = sat(0.5 + (0.5 * (b - a)) / Math.max(1e-6, k));
  return lerp(b, a, h) - k * h * (1 - h);
};

function fr(b: Basis, x: number, y: number, z: number): Vec3 {
  return [
    b.X[0] * x + b.Y[0] * y + b.Z[0] * z,
    b.X[1] * x + b.Y[1] * y + b.Z[1] * z,
    b.X[2] * x + b.Y[2] * y + b.Z[2] * z,
  ];
}

function basis(yaw: number, pitch: number, roll: number): Basis {
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const f = (v: Vec3): Vec3 => {
    const x = v[0];
    const y = v[1] * cp + v[2] * sp;
    const z = -v[1] * sp + v[2] * cp;
    const x2 = x * cr + y * sr;
    const y2 = -x * sr + y * cr;
    return [x2 * cy - z * sy, y2, x2 * sy + z * cy];
  };
  return { X: f([1, 0, 0]), Y: f([0, 1, 0]), Z: f([0, 0, 1]) };
}

function fromBasis(X: Vec3, Y: Vec3, Z: Vec3, p: Vec3): number[] {
  return [
    X[0], X[1], X[2], 0,
    Y[0], Y[1], Y[2], 0,
    Z[0], Z[1], Z[2], 0,
    p[0], p[1], p[2], 1,
  ];
}

function frameXY(o: Vec3, ydir: Vec3, xhint: Vec3): number[] {
  const y = vnorm(ydir);
  let x = vsub(xhint, vmul(y, vdot(xhint, y)));
  if (vlen(x) < 1e-5) x = vcross(y, [0, 0, 1]);
  x = vnorm(x);
  return fromBasis(x, y, vcross(x, y), o);
}

function mulMat4(a: number[], b: number[]): number[] {
  const o = new Array<number>(16);
  for (let c = 0; c < 4; c++) {
    const b0 = b[c * 4];
    const b1 = b[c * 4 + 1];
    const b2 = b[c * 4 + 2];
    const b3 = b[c * 4 + 3];
    o[c * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
    o[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
    o[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    o[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return o;
}

function ik2(a: Vec3, c: Vec3, l1: number, l2: number, pole: Vec3): Vec3 {
  const d = vsub(c, a);
  const L = vlen(d) || 1e-6;
  const Lc = clamp(L, Math.abs(l1 - l2) + 1e-4, l1 + l2 - 1e-4);
  const dn = vmul(d, 1 / L);
  const x = (l1 * l1 - l2 * l2 + Lc * Lc) / (2 * Lc);
  const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  let p = vsub(pole, vmul(dn, vdot(pole, dn)));
  if (vlen(p) < 1e-5) p = [0, 0, -1];
  p = vnorm(p);
  return vadd(vmad(a, dn, x), vmul(p, h));
}

export interface SolverInput {
  discipline: 'ski' | 'snowboard';
  goofy?: boolean;
  fem?: number; // 0..1 anatomical feminine silhouette & stance
  kid?: number; // 0..1 youth proportions & relaxed posture
  relaxed?: boolean; // natural casual showcase pose vs athletic carve pose
  lean?: number; // -1..1
  edge?: number; // rad
  crouch?: number; // 0..1
  tuck?: number; // 0..1
  air?: number; // 0..1
  grab?: number; // 0..1
  headYaw?: number;
  victory?: number; // 0..1 showcase wave / peace pose
  breath?: number; // sin(t)
  comFwd?: number; // -1..1 fore-aft center of mass weight
  wedge?: number; // 0..1 dual-ski snowplow V-wedge braking
  stumble?: number; // 0..1 collision stumble recovery
}

export interface SolvedRig {
  F: (number[] | null)[];
  J: Record<string, Vec3>;
  boardMatrix?: number[];
}

/** Analytical 28-bone alpine ski solver */
export function solveSkiPose(inp: SolverInput): SolvedRig {
  const fem = sat(inp.fem ?? 0);
  const kid = sat(inp.kid ?? 0);
  const relaxed = Boolean(inp.relaxed);
  const comFwd = clamp(inp.comFwd ?? 0, -1, 1);
  const wedge = sat(inp.wedge ?? 0);
  const stumble = sat(inp.stumble ?? 0);
  const lean = clamp(inp.lean ?? 0, -0.85, 0.85);
  const sl = Math.sin(lean);
  const edge = inp.edge ?? lean * 0.72;
  const tuck = sat(inp.tuck ?? 0);
  const air = sat(inp.air ?? 0);
  const grab = smooth(0, 1, inp.grab ?? 0);
  const vic = sat(inp.victory ?? 0);
  const br = inp.breath ?? 0;

  const hipW = LEN.hipW * (1 + 0.08 * fem - 0.06 * kid);
  const shW = LEN.shW * (1 - 0.14 * fem - 0.1 * kid);
  const stance = 0.32 - 0.065 * fem - 0.04 * kid + wedge * 0.14;
  const lead = lean * 0.085;
  const c = lerp(sat(inp.crouch ?? 0.24), 1, grab * 0.85);
  const H0 = 1.07 - 0.34 * c - 0.1 * tuck - 0.05 * grab + 0.01 * br - 0.05 * wedge;

  // Individual foot frames: parallel carving when wedge=0, inward V-wedge inside edges when wedge>0
  const fbL = basis(wedge * 0.34, 0, edge + wedge * 0.44);
  const fbR = basis(-wedge * 0.34, 0, edge - wedge * 0.44);
  const fbC = basis(0, 0, edge);
  const liftY = 0.05 * Math.abs(Math.sin(edge));

  const J: Record<string, Vec3> = {};
  J.footL = [-stance * 0.5, liftY + air * 0.08 * grab, lead];
  J.footR = [stance * 0.5, liftY + air * 0.08 * grab, -lead];
  J.ankleL = vmad(J.footL, fbL.Y, LEN.ankle);
  J.ankleR = vmad(J.footR, fbR.Y, LEN.ankle);

  const hinge = clamp(
    0.32 +
      0.42 * c +
      0.65 * tuck +
      0.36 * grab +
      0.14 * comFwd -
      0.22 * stumble -
      0.14 * vic -
      (relaxed ? 0.1 * (fem + kid * 0.6) : 0),
    0.04,
    1.42
  );
  const pb = basis(0, hinge * 0.5, lean * 0.62 - stumble * 0.12 * br);

  let H = H0;
  let pel: Vec3 = [0, H, 0];
  let hipL: Vec3 = [0, H, 0];
  let hipR: Vec3 = [0, H, 0];

  for (let it = 0; it < 6; it++) {
    const D0 = smin(H - LEN.hipD - LEN.ankle, 0.8385, 0.1);
    const flex = smin(Math.acos(clamp(D0 / (LEN.thigh + LEN.shin), -1, 1)), 0.54, 0.15);
    const dy = D0 - LEN.shin * Math.cos(flex);
    const zP =
      -LEN.shin * Math.sin(flex) +
      Math.sqrt(Math.max(0, LEN.thigh * LEN.thigh - dy * dy)) -
      0.015 -
      0.048 * comFwd +
      0.05 * stumble;
    pel = [H * Math.sin(lean) + 0.06 * sl, H * Math.cos(lean), zP];
    hipL = vadd(vmad(pel, pb.X, -hipW), vmul(pb.Y, -LEN.hipD));
    hipR = vadd(vmad(pel, pb.X, hipW), vmul(pb.Y, -LEN.hipD));
    const over =
      Math.max(vlen(vsub(hipL, J.ankleL)), vlen(vsub(hipR, J.ankleR))) -
      (LEN.thigh + LEN.shin) * 0.975;
    if (over <= -0.025) break;
    H -= over * 1.05;
  }

  J.pelvis = pel;
  J.hipL = hipL;
  J.hipR = hipR;

  const kneePole = (side: number): Vec3 =>
    vnorm(vadd(vmul(fbC.Z, -1), [side * (0.12 - 0.04 * fem - 0.06 * wedge) - sl * 0.18, 0.08, 0]));
  J.kneeL = ik2(hipL, J.ankleL, LEN.thigh, LEN.shin, kneePole(-1));
  J.kneeR = ik2(hipR, J.ankleR, LEN.thigh, LEN.shin, kneePole(1));

  const t1 = basis(0, hinge * 0.82, lean * 0.35 + stumble * 0.14 * br);
  const t2 = basis(0, clamp(hinge * 1.08 + 0.05 - 0.025 * br, 0.04, 1.5), lean * 0.2);

  J.chest = vmad(pel, t1.Y, LEN.spine);
  J.neck = vmad(J.chest, t2.Y, LEN.chest);
  J.shL = vadd(vmad(J.neck, t2.X, -shW), vmul(t2.Y, -LEN.shD));
  J.shR = vadd(vmad(J.neck, t2.X, shW), vmul(t2.Y, -LEN.shD));

  const hb = basis(inp.headYaw ?? 0, clamp(0.06 + 0.1 * c, -0.2, 0.5), lean * 0.1);
  const nY = vnorm(vadd(t2.Y, hb.Y));
  J.skull = vmad(J.neck, nY, LEN.neck);
  J.head = vadd(vmad(J.skull, hb.Y, LEN.head), vmul(hb.Z, -0.015));

  // Hands: relaxed slender silhouette for female/youth showcase vs athletic carve stance vs stumble flail
  const handOffset = (side: number): Vec3 => {
    const slimX = relaxed ? lerp(0.22, 0.135, Math.max(fem, kid * 0.85)) : 0.22 - 0.03 * fem;
    const baseY = relaxed && (fem > 0.5 || kid > 0.5) ? -0.47 : -0.42;
    const baseZ = relaxed && (fem > 0.5 || kid > 0.5) ? -0.25 : -0.34;
    const base: Vec3 = [side * slimX, baseY + (side < 0 ? sl * 0.12 : -sl * 0.12), baseZ];
    const tuckO = vlerp(base, [side * 0.12, -0.34, -0.44], tuck);
    const airO = vlerp(tuckO, [side * 0.36, -0.08, -0.26], air * (1 - grab));
    const stumbleO = stumble > 0.01 ? vlerp(airO, [side * 0.44, 0.06 + side * 0.12 * br, -0.18], stumble) : airO;
    if (side > 0 && vic > 0.01) {
      return vlerp(stumbleO, [0.34, 0.24 + 0.03 * br, -0.18], vic);
    }
    return stumbleO;
  };

  const makeArm = (side: number, sh: Vec3) => {
    const o = handOffset(side);
    let grip = vadd(sh, fr(t2, o[0], o[1], o[2]));
    const d0 = vsub(grip, sh);
    const maxR = (LEN.uarm + LEN.farm + LEN.grip) * 0.96;
    if (vlen(d0) > maxR) grip = vmad(sh, d0, maxR / vlen(d0));
    const elbowFlare = relaxed && (fem > 0.5 || kid > 0.5) ? 0.38 : 0.65;
    const elbow = ik2(sh, grip, LEN.uarm, LEN.farm + LEN.grip, fr(t2, side * elbowFlare, -0.35, 0.6));
    const wrist = vmad(elbow, vnorm(vsub(grip, elbow)), LEN.farm);
    const pDir = vnorm(fr(t2, side * 0.18, -0.82 + 0.55 * tuck, 0.52 + 0.4 * tuck));
    return { grip, elbow, wrist, pDir };
  };

  const armL = makeArm(-1, J.shL);
  const armR = makeArm(1, J.shR);
  J.gripL = armL.grip;
  J.elbowL = armL.elbow;
  J.wristL = armL.wrist;
  J.gripR = armR.grip;
  J.elbowR = armR.elbow;
  J.wristR = armR.wrist;

  const F: (number[] | null)[] = new Array(28).fill(null);
  F[BONES.pelvis] = fromBasis(pb.X, pb.Y, pb.Z, pel);
  F[BONES.spine] = frameXY(pel, vsub(J.chest, pel), vadd(pb.X, t1.X));
  F[BONES.chest] = frameXY(J.chest, vsub(J.neck, J.chest), t2.X);
  F[BONES.neck] = frameXY(J.neck, nY, vadd(t2.X, hb.X));
  F[BONES.head] = fromBasis(hb.X, hb.Y, hb.Z, J.skull);

  const limb = (i0: number, a: Vec3, b: Vec3, cPt: Vec3, xh: Vec3) => {
    const ax = vcross(vsub(b, a), vsub(cPt, b));
    const hx = vlen(ax) > 1e-4 ? vnorm(ax) : xh;
    F[i0] = frameXY(a, vsub(b, a), hx);
    F[i0 + 1] = frameXY(b, vsub(cPt, b), hx);
  };

  limb(BONES.uarmL, J.shL, J.elbowL, J.gripL, [1, 0, 0]);
  F[BONES.handL] = frameXY(
    J.wristL,
    vsub(J.gripL, J.elbowL),
    vcross(vsub(J.gripL, J.elbowL), armL.pDir)
  );
  limb(BONES.uarmR, J.shR, J.elbowR, J.gripR, [1, 0, 0]);
  F[BONES.handR] = frameXY(
    J.wristR,
    vsub(J.gripR, J.elbowR),
    vcross(vsub(J.gripR, J.elbowR), armR.pDir)
  );

  limb(BONES.thighL, hipL, J.kneeL, J.ankleL, [-1, 0, 0]);
  limb(BONES.thighR, hipR, J.kneeR, J.ankleR, [-1, 0, 0]);

  F[BONES.footL] = fromBasis(fbL.X, fbL.Y, fbL.Z, J.footL);
  F[BONES.footR] = fromBasis(fbR.X, fbR.Y, fbR.Z, J.footR);
  F[BONES.poleL] = frameXY(J.gripL, vmul(armL.pDir, -1), t2.X);
  F[BONES.poleR] = frameXY(J.gripR, vmul(armR.pDir, -1), t2.X);

  return { F, J };
}

/** Analytical 28-bone snowboard solver */
export function solveBoardPose(inp: SolverInput): SolvedRig {
  const fem = sat(inp.fem ?? 0);
  const kid = sat(inp.kid ?? 0);
  const relaxed = Boolean(inp.relaxed);
  const goofy = Boolean(inp.goofy);
  const rawLean = clamp(inp.lean ?? 0, -0.95, 0.95);
  const stumble = sat(inp.stumble ?? 0);
  // In regular stance: leaning toward +X turn (right in figure space) = toeside (+lean in board space).
  const lean = rawLean * (goofy ? -1 : 1);
  const edge = (inp.edge ?? rawLean * 0.72) * (goofy ? -1 : 1);
  const tuck = sat(inp.tuck ?? 0);
  const air = sat(inp.air ?? 0);
  const grab = smooth(0, 1, inp.grab ?? 0);
  const vic = sat(inp.victory ?? 0);
  const br = inp.breath ?? 0;

  const hipW = LEN.hipW * (1 + 0.08 * fem - 0.06 * kid);
  const shW = LEN.shW * (1 - 0.14 * fem - 0.1 * kid);
  const ts = smooth(0, 0.85, lean);
  const hs = smooth(0, 0.85, -lean);
  let c = sat(inp.crouch ?? 0.24);
  c = Math.max(c, 0.42 * tuck);
  c = lerp(c, Math.max(c, 0.5), air * 0.7);
  c = lerp(c, 0.9, grab);

  const halfStance = 0.26 - 0.025 * fem - 0.025 * kid;
  const hw = 0.13;
  const bb = basis(0, edge, 0);
  const O: Vec3 = [0, hw * Math.abs(Math.sin(edge)), 0];

  const yawIn = (b: Basis, yaw: number): Basis => {
    const y = basis(yaw, 0, 0);
    return { X: fr(b, ...y.X), Y: fr(b, ...y.Y), Z: fr(b, ...y.Z) };
  };
  const fbL = yawIn(bb, -0.26);
  const fbR = yawIn(bb, 0.15);

  const J: Record<string, Vec3> = {};
  J.footL = vmad(O, bb.X, -halfStance);
  J.footR = vmad(O, bb.X, halfStance);
  J.ankleL = vmad(J.footL, fbL.Y, LEN.ankle);
  J.ankleR = vmad(J.footR, fbR.Y, LEN.ankle);

  const hinge =
    0.16 +
    0.24 * c +
    (lean > 0 ? 0.5 * lean : 0.42 * lean) +
    0.5 * tuck +
    0.24 * grab -
    (relaxed ? 0.08 * (fem + kid * 0.5) : 0);
  const up2 = Math.min(hinge * 1.08 + 0.05 - 0.03 * br, 1.55);
  const yawP = -0.28;
  const yawC = -0.4 + 0.12 * vic;

  const pb = basis(yawP, clamp(hinge * 0.55, -0.3, 0.9), 0);
  const t1 = basis((yawP + yawC) * 0.5, hinge, 0);
  const t2 = basis(yawC, up2, 0);

  const oC = vmul(t1.Y, LEN.spine);
  const oN = vadd(oC, vmul(t2.Y, LEN.chest));
  const aM = vlerp(J.ankleL, J.ankleR, 0.5);
  const up = vadd(vmul(oC, 0.35), vmul(oN, 0.2));

  let H = 0.875 - 0.3 * c - 0.04 * Math.abs(lean) - 0.05 * tuck + 0.008 * br;
  let pel: Vec3 = [0, H, 0];
  let hipL: Vec3 = [0, H, 0];
  let hipR: Vec3 = [0, H, 0];

  for (let it = 0; it < 10; it++) {
    const cy = 0.85 * H + up[1] + 0.15 * aM[1];
    const tz = -Math.tan(clamp(lean, -1.25, 1.25)) * (cy - O[1]);
    pel = [(-up[0] - 0.15 * aM[0]) / 0.85, H, (tz - up[2] - 0.15 * aM[2]) / 0.85];
    hipL = vadd(vmad(pel, pb.X, -hipW), vmul(pb.Y, -LEN.hipD));
    hipR = vadd(vmad(pel, pb.X, hipW), vmul(pb.Y, -LEN.hipD));
    const over =
      Math.max(vlen(vsub(hipL, J.ankleL)), vlen(vsub(hipR, J.ankleR))) -
      (LEN.thigh + LEN.shin) * 0.96;
    if (over <= -0.02) break;
    H -= over * 1.05;
  }

  J.pelvis = pel;
  J.hipL = hipL;
  J.hipR = hipR;

  const kA = 0.9 * Math.max(lean, 0);
  const kneeDir = (fb: Basis, sx: number): Vec3 =>
    vnorm(vadd(vmul(fb.Z, -Math.cos(kA)), [sx, 0.1 + Math.sin(kA), 0]));
  J.kneeL = ik2(hipL, J.ankleL, LEN.thigh, LEN.shin, kneeDir(fbL, -0.1));
  J.kneeR = ik2(hipR, J.ankleR, LEN.thigh, LEN.shin, kneeDir(fbR, 0.1));

  J.chest = vadd(pel, oC);
  J.neck = vadd(pel, oN);
  J.shL = vadd(vmad(J.neck, t2.X, -shW), vmul(t2.Y, -LEN.shD));
  J.shR = vadd(vmad(J.neck, t2.X, shW), vmul(t2.Y, -LEN.shD));

  const yawH = -1.12 + 0.18 * ts - 0.15 * hs + (inp.headYaw ?? 0) * 0.5;
  const hp = Math.max(0.1 + 0.08 * c, up2 - 1.0);
  const hb = basis(yawH, hp, 0);
  const nY = vnorm(vadd(t2.Y, hb.Y));
  J.skull = vmad(J.neck, nY, LEN.neck);
  J.head = vadd(vmad(J.skull, hb.Y, LEN.head), vmul(hb.Z, -0.015));

  const hl = basis(yawC, 0, 0);
  const reach = (LEN.uarm + LEN.farm + LEN.grip) * 0.97;
  const makeHand = (side: number) => {
    const sh = side < 0 ? J.shL : J.shR;
    const armClose = relaxed && (fem > 0.5 || kid > 0.5) ? 0.68 : 1.0;
    let o: Vec3 =
      side < 0
        ? [-0.24 * armClose, -0.48, -0.14]
        : [0.14 * armClose, -0.52, -0.04];
    o = vadd(o, vmul(side < 0 ? [-0.06, -0.06, -0.12] : [0.02, -0.04, -0.1], ts));
    o = vadd(o, vmul(side < 0 ? [0.06, 0.1, -0.22] : [-0.06, 0.12, -0.22], hs));
    o = vadd(o, vmul(side < 0 ? [-0.2, 0.24, -0.02] : [0.22, 0.22, 0.06], air * (1 - grab)));
    o = vadd(o, vmul([side < 0 ? 0.12 : -0.05, 0.05, -0.18], tuck));
    if (side < 0 && vic > 0.01) {
      o = vlerp(o, [-0.26, 0.3 + 0.03 * br, -0.22], vic);
    }
    if (stumble > 0.01) {
      o = vlerp(o, [side * 0.44, 0.08 + side * 0.14 * br, -0.18], stumble);
    }
    let w = vadd(sh, fr(hl, o[0], o[1], o[2]));
    if (grab > 0) {
      w = vlerp(w, vadd(O, fr(bb, side < 0 ? -0.34 : 0.0, 0.04, -hw - 0.02)), grab);
    }
    const d0 = vsub(w, sh);
    if (vlen(d0) > reach) w = vmad(sh, d0, reach / vlen(d0));
    const elbowFlare = relaxed && (fem > 0.5 || kid > 0.5) ? 0.42 : 0.7;
    const e = ik2(sh, w, LEN.uarm, LEN.farm + LEN.grip, fr(hl, side * elbowFlare, -0.2, 0.7));
    return {
      w,
      e,
      wrist: vmad(e, vnorm(vsub(w, e)), LEN.farm),
      d: vnorm(fr(hl, side * 0.1, -1, -0.35)),
    };
  };

  const hL = makeHand(-1);
  const hR = makeHand(1);
  J.gripL = hL.w;
  J.elbowL = hL.e;
  J.wristL = hL.wrist;
  J.gripR = hR.w;
  J.elbowR = hR.e;
  J.wristR = hR.wrist;

  const F: (number[] | null)[] = new Array(28).fill(null);
  F[BONES.pelvis] = fromBasis(pb.X, pb.Y, pb.Z, pel);
  F[BONES.spine] = frameXY(pel, vsub(J.chest, pel), vadd(pb.X, t1.X));
  F[BONES.chest] = frameXY(J.chest, vsub(J.neck, J.chest), t2.X);
  F[BONES.neck] = frameXY(J.neck, nY, vadd(t2.X, hb.X));
  F[BONES.head] = fromBasis(hb.X, hb.Y, hb.Z, J.skull);

  const limb = (i0: number, a: Vec3, b: Vec3, cPt: Vec3, xh: Vec3) => {
    const ax = vcross(vsub(b, a), vsub(cPt, b));
    const hx = vlen(ax) > 1e-4 ? vnorm(ax) : xh;
    F[i0] = frameXY(a, vsub(b, a), hx);
    F[i0 + 1] = frameXY(b, vsub(cPt, b), hx);
  };

  limb(BONES.uarmL, J.shL, J.elbowL, J.gripL, [1, 0, 0]);
  F[BONES.handL] = frameXY(
    J.wristL,
    vsub(J.gripL, J.elbowL),
    vcross(vsub(J.gripL, J.elbowL), hL.d)
  );
  limb(BONES.uarmR, J.shR, J.elbowR, J.gripR, [1, 0, 0]);
  F[BONES.handR] = frameXY(
    J.wristR,
    vsub(J.gripR, J.elbowR),
    vcross(vsub(J.gripR, J.elbowR), hR.d)
  );
  limb(BONES.thighL, hipL, J.kneeL, J.ankleL, [-1, 0, 0]);
  limb(BONES.thighR, hipR, J.kneeR, J.ankleR, [-1, 0, 0]);

  F[BONES.footL] = fromBasis(fbL.X, fbL.Y, fbL.Z, J.footL);
  F[BONES.footR] = fromBasis(fbR.X, fbR.Y, fbR.Z, J.footR);
  F[BONES.poleL] = frameXY(J.gripL, vmul(hL.d, -1), [1, 0, 0]);
  F[BONES.poleR] = frameXY(J.gripR, vmul(hR.d, -1), [1, 0, 0]);

  const Mb = fromBasis(vmul(bb.Z, -1), bb.Y, bb.X, O);

  // Quarter turn into skier space (-Z forward), or opposite quarter turn for goofy stance
  const rotY90 = goofy ? -Math.PI / 2 : Math.PI / 2;
  const cr = Math.cos(rotY90);
  const sr = Math.sin(rotY90);
  const Qp = (q: Vec3): Vec3 => [q[0] * cr - q[2] * sr, q[1], q[0] * sr + q[2] * cr];
  const QM = fromBasis([cr, 0, sr], [0, 1, 0], [-sr, 0, cr], [0, 0, 0]);

  for (const k of Object.keys(J)) {
    J[k] = Qp(J[k]);
  }
  for (let i = 0; i < F.length; i++) {
    const f = F[i];
    if (f) F[i] = mulMat4(QM, f);
  }
  const boardMatrix = mulMat4(QM, Mb);

  return { F, J, boardMatrix };
}

const HELPER_SPECS: [number, number, number, string][] = [
  [18, 10, 11, 'kneeL'],
  [19, 13, 14, 'kneeR'],
  [20, 4, 5, 'elbowL'],
  [21, 7, 8, 'elbowR'],
  [22, 0, 10, 'hipL'],
  [23, 0, 13, 'hipR'],
  [24, 2, 4, 'shL'],
  [25, 2, 7, 'shR'],
];

function matToQuat(m: THREE.Matrix4): [number, number, number, number] {
  const e = m.elements;
  const m00 = e[0], m10 = e[1], m20 = e[2];
  const m01 = e[4], m11 = e[5], m21 = e[6];
  const m02 = e[8], m12 = e[9], m22 = e[10];
  const tr = m00 + m11 + m22;
  if (tr > 0) {
    const s = Math.sqrt(tr + 1) * 2;
    return [(m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s, s / 4];
  }
  if (m00 > m11 && m00 > m22) {
    const s = Math.sqrt(1 + m00 - m11 - m22) * 2;
    return [s / 4, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s];
  }
  if (m11 > m22) {
    const s = Math.sqrt(1 + m11 - m00 - m22) * 2;
    return [(m01 + m10) / s, s / 4, (m12 + m21) / s, (m02 - m20) / s];
  }
  const s = Math.sqrt(1 + m22 - m00 - m11) * 2;
  return [(m02 + m20) / s, (m12 + m21) / s, s / 4, (m10 - m01) / s];
}

/**
 * Computes all 28 runtime bone transform matrices (mapping rest vertices -> solved pose)
 * including crease-helper half-frames [18..25] + [27] tail.
 */
export function computeRiderSkinMatrices(
  solved: SolvedRig,
  bindAInverses: (THREE.Matrix4 | null)[],
  jointsA: Record<string, [number, number, number]>,
  outMats: THREE.Matrix4[]
): void {
  const tmpF = new THREE.Matrix4();

  for (let b = 0; b < 28; b++) {
    const fArr = solved.F[b];
    const invA = bindAInverses[b];
    if (fArr && invA) {
      tmpF.fromArray(fArr);
      outMats[b].multiplyMatrices(tmpF, invA);
    } else {
      outMats[b].identity();
    }
  }

  for (const [h, a, b, jn] of HELPER_SPECS) {
    const pa = jointsA[jn];
    const pb = solved.J[jn];
    if (!pa || !pb) continue;
    const qa = matToQuat(outMats[a]);
    const qb = matToQuat(outMats[b]);
    const sg = qa[0] * qb[0] + qa[1] * qb[1] + qa[2] * qb[2] + qa[3] * qb[3] < 0 ? -1 : 1;
    let x = qa[0] + sg * qb[0];
    let y = qa[1] + sg * qb[1];
    let z = qa[2] + sg * qb[2];
    let w = qa[3] + sg * qb[3];
    const l = Math.hypot(x, y, z, w) || 1;
    x /= l;
    y /= l;
    z /= l;
    w /= l;

    const r00 = 1 - 2 * (y * y + z * z);
    const r01 = 2 * (x * y - w * z);
    const r02 = 2 * (x * z + w * y);
    const r10 = 2 * (x * y + w * z);
    const r11 = 1 - 2 * (x * x + z * z);
    const r12 = 2 * (y * z - w * x);
    const r20 = 2 * (x * z - w * y);
    const r21 = 2 * (y * z + w * x);
    const r22 = 1 - 2 * (x * x + y * y);

    const tx = pb[0] - (r00 * pa[0] + r01 * pa[1] + r02 * pa[2]);
    const ty = pb[1] - (r10 * pa[0] + r11 * pa[1] + r12 * pa[2]);
    const tz = pb[2] - (r20 * pa[0] + r21 * pa[1] + r22 * pa[2]);

    outMats[h].set(
      r00, r01, r02, tx,
      r10, r11, r12, ty,
      r20, r21, r22, tz,
      0, 0, 0, 1
    );
  }

  outMats[BONES.tail].copy(outMats[BONES.spine]);
}
