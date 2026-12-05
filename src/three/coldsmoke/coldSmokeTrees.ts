import * as THREE from 'three';
import type { SkyThemeConfig } from './skyThemes';

export type ColdSmokeTreeVariant = 'spruceTall' | 'spruceBroad' | 'birchWinter' | 'larchCopper';
export type ColdSmokeTreeLod = 'hero' | 'play' | 'map';

const TAU = Math.PI * 2;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const sat = (x: number) => Math.max(0, Math.min(1, x));
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => {
  const t = sat((x - a) / (b - a || 1));
  return t * t * (3 - 2 * t);
};
const smin = (a: number, b: number, k: number) => {
  const h = sat(0.5 + (0.5 * (b - a)) / Math.max(1e-6, k));
  return lerp(b, a, h) - k * h * (1 - h);
};
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);

function hash3(x: number, y: number, z: number, seed: number): number {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647) + Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function vnoise3(x: number, y: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);
  const n000 = hash3(ix, iy, iz, seed);
  const n100 = hash3(ix + 1, iy, iz, seed);
  const n010 = hash3(ix, iy + 1, iz, seed);
  const n110 = hash3(ix + 1, iy + 1, iz, seed);
  const n001 = hash3(ix, iy, iz + 1, seed);
  const n101 = hash3(ix + 1, iy, iz + 1, seed);
  const n011 = hash3(ix, iy + 1, iz + 1, seed);
  const n111 = hash3(ix + 1, iy + 1, iz + 1, seed);
  const x00 = lerp(n000, n100, ux);
  const x10 = lerp(n010, n110, ux);
  const x01 = lerp(n001, n101, ux);
  const x11 = lerp(n011, n111, ux);
  return lerp(lerp(x00, x10, uy), lerp(x01, x11, uy), uz) * 2 - 1;
}

// ============================================================================
// 1. Cold Smoke Snow Pillow Distance Field & Height-Field Mesher (from 14_trees.js)
// ============================================================================
const CL = [2.0, 1.25, 0.6];
const CW = [0.52, 0.36, 0.2];
const CT = [0.175, 0.16, 0.135];
const envCurve = (t: number) => Math.sqrt(Math.max(0, 5.07 * t * (1 - t) * (1 - 0.45 * t)));

interface PillowMeshData {
  n: number;
  V: Float32Array; // [x, y, z, nx, ny, nz, ao, open]
  I: Uint32Array;
}

function makePillowLow(cls: number, seed: number, thin: number, nx: number, nz: number): PillowMeshData {
  const rnd = mulberry32(seed);
  const L = CL[cls];
  const W = CW[cls];
  const TH = CT[cls];
  const E: number[][] = [];
  const nLumps = [5, 4, 2][cls];
  for (let i = 0; i < nLumps; i++) {
    const t = (i + 0.62 + (rnd() - 0.5) * 0.25) / (nLumps + 0.25);
    E.push([
      t * L,
      0.03,
      (rnd() - 0.5) * 0.08,
      (0.64 * L) / nLumps * (0.9 + 0.3 * rnd()),
      TH * (0.75 + 0.45 * rnd()) * (0.65 + 0.35 * Math.sin(Math.PI * t)),
      0.6 * W * envCurve(t) * (0.85 + 0.3 * rnd()) + 0.05,
      1,
      0,
    ]);
  }
  const ns = [3, 2, 1][cls];
  for (let sg = -1; sg <= 1; sg += 2) {
    for (let i = 0; i < ns; i++) {
      const t = 0.28 + (0.56 * (i + 0.5 + (rnd() - 0.5) * 0.4)) / ns;
      const w = W * envCurve(t);
      const a = sg * (0.6 + 0.3 * rnd());
      if (rnd() >= thin * 0.6) {
        E.push([
          t * L + 0.04 * L,
          0.02,
          sg * w * (0.62 + 0.2 * rnd()),
          (0.5 + 0.2 * rnd()) * w + 0.05,
          TH * (0.6 + 0.35 * rnd()),
          (0.36 + 0.1 * rnd()) * w + 0.04,
          Math.cos(a),
          Math.sin(a),
        ]);
      }
    }
  }
  E.push([0.965 * L, 0.015, 0, 0.07 * L + 0.03, TH * 0.55, 0.05 * L + 0.035, 1, 0]);
  if (thin > 0) {
    for (let i = E.length - 2; i >= 1; i--) {
      if (rnd() < thin * 0.45) E.splice(i, 1);
    }
    for (const e of E) {
      e[4] *= 1 - 0.25 * thin;
      e[5] *= 1 - 0.18 * thin;
    }
  }
  const rb = E.map((e) => Math.max(e[3], e[5]) + 0.16);
  const sn = seed % 97;
  const f = (x: number, y: number, z: number) => {
    let d = 1e9;
    for (let i = 0; i < E.length; i++) {
      const e = E[i];
      const dx = x - e[0];
      const dz = z - e[2];
      if (dx > rb[i] || dx < -rb[i] || dz > rb[i] || dz < -rb[i]) continue;
      const lx = (dx * e[6] + dz * e[7]) / e[3];
      const ly = (y - e[1]) / e[4];
      const lz = (dz * e[6] - dx * e[7]) / e[5];
      const k0 = Math.sqrt(lx * lx + ly * ly + lz * lz);
      const ax = lx / e[3];
      const ay = ly / e[4];
      const az = lz / e[5];
      const k1 = Math.sqrt(ax * ax + ay * ay + az * az);
      d = smin(d, k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -e[4], 0.09);
    }
    if (d < 0.2) {
      d -=
        0.034 * vnoise3(x * 2.3, y * 2.3, z * 2.3, 5 + sn) +
        0.022 * vnoise3(x * 4.9, y * 4.9, z * 4.9, 6 + sn) +
        0.01 * vnoise3(x * 10.3, y * 10.3, z * 10.3, 7);
    }
    return smax(d, -(y + 0.02), 0.045);
  };

  const bmaxY = TH * 1.55 + 0.17;
  const x0 = -0.04;
  const x1 = L + 0.1;
  const z1 = W + 0.14;
  const nVerts = (nx + 1) * (nz + 1);
  const V = new Float32Array(nVerts * 8);
  const has = new Uint8Array(nVerts);
  const rawIdx: number[] = [];
  const top = bmaxY - 0.02;

  for (let j = 0; j <= nz; j++) {
    for (let i = 0; i <= nx; i++) {
      const x = x0 + ((x1 - x0) * i) / nx;
      const z = -z1 + (2 * z1 * j) / nz;
      const k = j * (nx + 1) + i;
      const o = k * 8;
      let y = top;
      let hit = false;
      for (; y > -0.02; y -= 0.022) {
        if (f(x, y, z) < 0) {
          hit = true;
          break;
        }
      }
      let nxn = 0;
      let nyn = 1;
      let nzn = 0;
      let ao = 0.7;
      let op = 0.8;
      if (hit) {
        let lo = y;
        let hi = y + 0.022;
        for (let q = 0; q < 6; q++) {
          const md = 0.5 * (lo + hi);
          if (f(x, md, z) < 0) lo = md;
          else hi = md;
        }
        y = 0.5 * (lo + hi);
        const e = 0.03;
        const gx = f(x + e, y, z) - f(x - e, y, z);
        const gy = f(x, y + e, z) - f(x, y - e, z);
        const gz = f(x, y, z + e) - f(x, y, z - e);
        const l = Math.hypot(gx, gy, gz) || 1;
        nxn = gx / l;
        nyn = gy / l;
        nzn = gz / l;
        if (nyn < 0.15) {
          nyn = 0.15;
          const l2 = Math.hypot(nxn, nyn, nzn) || 1;
          nxn /= l2;
          nyn /= l2;
          nzn /= l2;
        }
        ao = sat(
          0.18 +
            0.82 *
              (0.5 * sat(f(x + nxn * 0.07, y + nyn * 0.07, z + nzn * 0.07) / 0.07) +
                0.5 * sat(f(x + nxn * 0.22, y + nyn * 0.22, z + nzn * 0.22) / 0.22))
        );
        op = sat(0.55 * sat(f(x, y + 0.14, z) / 0.14) + 0.45 * sat(f(x, y + 0.4, z) / 0.4));
        has[k] = 1;
      } else {
        y = -0.02;
      }
      V[o] = x;
      V[o + 1] = y;
      V[o + 2] = z;
      V[o + 3] = nxn;
      V[o + 4] = nyn;
      V[o + 5] = nzn;
      V[o + 6] = ao;
      V[o + 7] = op;
    }
  }

  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      const b = a + 1;
      const c = a + nx + 1;
      const d = c + 1;
      if (!(has[a] | has[b] | has[c] | has[d])) continue;
      rawIdx.push(a, c, b, b, c, d);
    }
  }

  const used = new Int32Array(nVerts).fill(-1);
  let m = 0;
  for (const idx of rawIdx) {
    if (used[idx] < 0) used[idx] = m++;
  }
  const V2 = new Float32Array(m * 8);
  for (let i = 0; i < nVerts; i++) {
    const o = used[i];
    if (o >= 0) {
      for (let k = 0; k < 8; k++) V2[o * 8 + k] = V[i * 8 + k];
    }
  }
  return { n: m, V: V2, I: Uint32Array.from(rawIdx, (i) => used[i]) };
}

type PillowBank = PillowMeshData[][]; // [cls][which]
const pillowBankCache = new Map<ColdSmokeTreeLod, PillowBank>();

function getPillowBank(lod: ColdSmokeTreeLod): PillowBank {
  const existing = pillowBankCache.get(lod);
  if (existing) return existing;
  const grid =
    lod === 'hero'
      ? [
          [9, 6],
          [6, 4],
          [4, 3],
        ]
      : lod === 'play'
        ? [
            [6, 4],
            [5, 3],
            [3, 2],
          ]
        : [
            [4, 3],
            [3, 2],
            [3, 2],
          ];
  const bank: PillowBank = [];
  for (let cls = 0; cls < 3; cls++) {
    bank.push([]);
    for (let w = 0; w < 5; w++) {
      bank[cls].push(makePillowLow(cls, 211 + cls * 31 + w * 7, w < 3 ? 0 : w === 3 ? 0.55 : 1, grid[cls][0], grid[cls][1]));
    }
  }
  pillowBankCache.set(lod, bank);
  return bank;
}

// ============================================================================
// 2. Species Specifications & Bough Layout (Faithful to Cold Smoke 14_trees.js)
// ============================================================================
interface SpeciesSpec {
  seedOffset: number;
  K: Record<ColdSmokeTreeLod, number>;
  y0: number;
  y1: number;
  R0: number;
  pw: number;
  m0: number;
  m1: number;
  d0: number;
  d1: number;
  riseMin: number;
  riseMax: number;
  load: number;
  bare: number;
  lean: number;
  mode: 'evergreen' | 'larch' | 'birch';
}

const SPECIES: Record<ColdSmokeTreeVariant, SpeciesSpec> = {
  // Iconic Cold Smoke snow-draped alpine spruce
  spruceTall: {
    seedOffset: 9001,
    K: { hero: 16, play: 12, map: 8 },
    y0: 0.72,
    y1: 9.45,
    R0: 2.05,
    pw: 0.80,
    m0: 6.0,
    m1: 3.3,
    d0: 0.66,
    d1: 0.28,
    riseMin: 0.12,
    riseMax: 0.26,
    load: 1.04,
    bare: 0.03,
    lean: 0.22,
    mode: 'evergreen',
  },
  // Broad heavy mountain fir / spruce
  spruceBroad: {
    seedOffset: 9137,
    K: { hero: 15, play: 11, map: 7 },
    y0: 0.80,
    y1: 9.25,
    R0: 2.52,
    pw: 0.88,
    m0: 6.2,
    m1: 3.2,
    d0: 0.54,
    d1: 0.22,
    riseMin: 0.12,
    riseMax: 0.28,
    load: 0.86,
    bare: 0.07,
    lean: 0.30,
    mode: 'evergreen',
  },
  // Chongli high-altitude winter silver birch (airy rising forked crown + silver-white bark)
  birchWinter: {
    seedOffset: 9293,
    K: { hero: 13, play: 10, map: 7 },
    y0: 2.55,
    y1: 9.20,
    R0: 2.05,
    pw: 0.44,
    m0: 4.8,
    m1: 3.2,
    d0: 0.08,
    d1: -0.08,
    riseMin: 0.42,
    riseMax: 0.64,
    load: 0.36,
    bare: 0.08,
    lean: 0.38,
    mode: 'birch',
  },
  // Cold Smoke larch: bare winter copper-ochre twig canopy with delicate snow flecks
  larchCopper: {
    seedOffset: 9419,
    K: { hero: 16, play: 12, map: 8 },
    y0: 0.95,
    y1: 9.40,
    R0: 2.35,
    pw: 0.90,
    m0: 6.2,
    m1: 3.6,
    d0: 0.72,
    d1: 0.32,
    riseMin: 0.14,
    riseMax: 0.28,
    load: 0.38,
    bare: 0.05,
    lean: 0.32,
    mode: 'larch',
  },
};

interface Bough {
  id: number;
  ca: number;
  sa: number;
  L: number;
  W: number;
  y0: number;
  rise: number;
  k2: number;
  cls: number;
  pw: number;
  flip: number;
  th: number;
  cur: number;
}

function buildColdSmokeTreeGeometry(
  variant: ColdSmokeTreeVariant,
  lod: ColdSmokeTreeLod
): THREE.BufferGeometry {
  const spec = SPECIES[variant];
  const rnd = mulberry32(spec.seedOffset);
  const K = spec.K[lod];
  const pillows = getPillowBank(lod);

  const la = rnd() * TAU;
  const lk = spec.lean * (0.5 + 0.5 * rnd());
  const lx = Math.cos(la) * lk;
  const lz = Math.sin(la) * lk;
  const ka = la + 2.1 + rnd() * 1.8;
  const kx = Math.cos(ka) * lk * 0.6;
  const kz = Math.sin(ka) * lk * 0.6;
  const topY = 9.85;

  const axis = (y: number): [number, number] => {
    const q = clamp(y, 0, 10) / 10;
    const s = Math.sin(q * Math.PI);
    return [lx * q * q + kx * s * q, lz * q * q + kz * s * q];
  };
  const crown = (y: number) => {
    const frac = clamp(1 - y / 10.15, 0.02, 1);
    return spec.R0 * Math.pow(frac, spec.pw) + 0.14;
  };

  const boughs: Bough[] = [];
  for (let k = 0; k < K; k++) {
    const u = k / Math.max(1, K - 1);
    const y =
      spec.y0 +
      (spec.y1 - spec.y0) * Math.pow(u, 0.92) +
      (k > 0 && k < K - 1 ? (rnd() - 0.5) * 0.16 : 0);
    const R = crown(y) * (0.92 + 0.16 * rnd());
    const Mn = Math.max(2, Math.round(lerp(spec.m0, spec.m1, u) + (rnd() - 0.5) * 0.8));
    const ph = k * 2.4 + rnd() * 0.8;

    for (let j = 0; j < Mn; j++) {
      const r1 = rnd();
      const r2 = rnd();
      const r3 = rnd();
      const r4 = rnd();
      const r5 = rnd();
      const r6 = rnd();
      const r7 = rnd();
      const r8 = rnd();
      if (r7 < spec.bare) continue;
      const a = ph + ((j + (r1 - 0.5) * 0.6) * TAU) / Mn;
      let L = R * (0.62 + 0.48 * r2);
      if (r8 < 0.08) L = Math.min(L * 1.2, spec.R0 * 1.18);
      else if (r8 > 0.93) L *= 0.62;
      const y0 = y + (r3 - 0.5) * 0.24;
      const rise = lerp(spec.riseMin, spec.riseMax, r4);
      let droop = lerp(spec.d0, spec.d1, u) * (0.8 + 0.45 * r5);
      droop = Math.min(droop, (y0 + 0.25) / L);
      const W = Math.max(0.16, L * (0.27 + 0.08 * r6));
      const cls = L >= 1.5 ? 0 : L >= 0.82 ? 1 : 2;
      const lr = rnd();
      const ld = spec.load - 0.25 * (k < 2 ? 1 : 0);
      const pw = lr < ld - 0.28 ? Math.floor(rnd() * 3) : lr < ld + 0.05 ? 3 : 4;
      boughs.push({
        id: boughs.length,
        ca: Math.cos(a),
        sa: Math.sin(a),
        L,
        W,
        y0,
        rise,
        k2: (rise + droop) / L,
        cls,
        pw,
        flip: rnd() < 0.5 ? -1 : 1,
        th: (0.88 + 0.36 * rnd()) * Math.min(spec.load + 0.1, 1.12),
        cur: 0.5 + 0.5 * rnd(),
      });
    }
  }
  // Crown apex boughlets
  for (let j = 0; j < 3; j++) {
    const a = rnd() * TAU;
    const L = spec.mode === 'birch' ? 0.55 + 0.25 * rnd() : 0.28 + 0.16 * rnd();
    const y0 = 9.35 + 0.16 * j;
    boughs.push({
      id: boughs.length,
      ca: Math.cos(a),
      sa: Math.sin(a),
      L,
      W: Math.max(0.15, L * 0.34),
      y0,
      rise: spec.mode === 'birch' ? 0.45 : 0.22,
      k2: 0.42 / L,
      cls: 2,
      pw: Math.floor(rnd() * 3),
      flip: 1,
      th: spec.mode === 'evergreen' ? 0.92 : 0.45,
      cur: 0.35,
    });
  }

  const NS = lod === 'hero' ? [6, 4, 3] : lod === 'play' ? [4, 3, 2] : [3, 2, 2];
  const trunkRings = lod === 'hero' ? 12 : lod === 'play' ? 8 : 5;
  const trunkSides = lod === 'hero' ? 7 : lod === 'play' ? 5 : 4;

  const posArr: number[] = [];
  const nrmArr: number[] = [];
  const matArr: number[] = []; // kind, ao, open, boughId
  const txArr: number[] = []; // a, b, c, lev
  const idxArr: number[] = [];
  let vertCount = 0;

  const pushVert = (
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    kind: number,
    ao: number,
    open: number,
    boughId: number,
    a: number,
    b: number,
    c: number,
    lev: number
  ) => {
    const nl = Math.hypot(nx, ny, nz) || 1;
    posArr.push(x, y, z);
    nrmArr.push(nx / nl, ny / nl, nz / nl);
    matArr.push(kind, ao, open, boughId);
    txArr.push(a, b, c, lev);
    return vertCount++;
  };

  const inCrown = (r: number, y: number) => smooth(0.25, 0.9, r / crown(y));
  const sprayKind = spec.mode === 'evergreen' ? 1 : spec.mode === 'larch' ? 4 : 7;
  const curtainKind = spec.mode === 'evergreen' ? 2 : spec.mode === 'larch' ? 5 : 8;
  const barkKind = spec.mode === 'birch' ? 6 : 3;

  for (const b of boughs) {
    const ax = axis(b.y0);
    const sagK = spec.mode === 'birch' ? 0.16 / b.W : 0.38 / b.W;

    // Snow pillow mesh (evergreen carries thick sculpted cushions; birch/larch skip heavy solid cushions and rely on twig frost)
    if (spec.mode === 'evergreen') {
      const p = pillows[b.cls][b.pw];
      const sx = b.L / CL[b.cls];
      const sz = (b.W / CW[b.cls]) * b.flip;
      const sy = b.th;
      const base = vertCount;

      for (let i = 0; i < p.n; i++) {
        const o = i * 8;
        const r = p.V[o] * sx;
        const zz = p.V[o + 2] * sz;
        const hh = p.V[o + 1] * sy;
        const gy = b.rise - 2 * b.k2 * r;
        const hz = -2 * sagK * zz;
        const y = b.y0 + b.rise * r - b.k2 * r * r - sagK * zz * zz + hh;
        let nx = p.V[o + 3] / sx;
        const ny = p.V[o + 4] / sy;
        let nz = p.V[o + 5] / sz;
        nx -= gy * ny;
        nz -= hz * ny;
        const q = inCrown(r, y);
        pushVert(
          ax[0] + r * b.ca - zz * b.sa,
          y,
          ax[1] + r * b.sa + zz * b.ca,
          nx * b.ca - nz * b.sa,
          ny,
          nx * b.sa + nz * b.ca,
          0,
          p.V[o + 6] * lerp(0.55, 1.0, q),
          p.V[o + 7] * lerp(0.32, 1.0, q),
          b.id,
          Math.max(hh, 0),
          0,
          lod === 'hero' ? 0 : 1,
          r
        );
      }
      if (b.flip > 0) {
        for (let i = 0; i < p.I.length; i++) idxArr.push(base + p.I[i]);
      } else {
        for (let i = 0; i < p.I.length; i += 3) {
          idxArr.push(base + p.I[i], base + p.I[i + 2], base + p.I[i + 1]);
        }
      }
    }

    // Needle / Twig spray sheet beneath and extending past snow pillow
    const nSeg = NS[b.cls];
    const Ws = 1.24 * b.W;
    const t0 = 0.02;
    const t1 = 1.09;
    const s0 = vertCount;
    const spine = (t: number): [number, number, number] => {
      const r = t * b.L;
      return [r, b.y0 + b.rise * r - b.k2 * r * r - 0.03, b.rise - 2 * b.k2 * r];
    };

    for (let i = 0; i <= nSeg; i++) {
      const t = t0 + ((t1 - t0) * i) / nSeg;
      const sp = spine(t);
      const r = sp[0];
      const w = Ws * envCurve(Math.min(t / 1.06, 1)) * (t > 1 ? 0.5 : 1) + 0.07;
      const q = inCrown(r, sp[1]);
      for (let e = -1; e <= 1; e++) {
        const zz = e * w;
        const y = sp[1] - sagK * zz * zz * (e !== 0 ? 1.15 : 1);
        const nx = -sp[2];
        const nz = 2 * sagK * zz * 1.15;
        pushVert(
          ax[0] + r * b.ca - zz * b.sa,
          y,
          ax[1] + r * b.sa + zz * b.ca,
          nx * b.ca - nz * b.sa,
          1,
          nx * b.sa + nz * b.ca,
          sprayKind,
          lerp(0.38, 0.85, q),
          lerp(0.18, 0.92, q),
          b.id,
          r,
          zz,
          Math.abs(e),
          r
        );
      }
    }
    for (let i = 0; i < nSeg; i++) {
      for (let e = 0; e < 2; e++) {
        const a = s0 + i * 3 + e;
        const c = a + 3;
        idxArr.push(a, a + 1, c, a + 1, c + 1, c);
      }
    }

    // Hanging curtain tendrils beneath branch spine for feathered winter silhouette
    if (b.cls < 2 || lod === 'hero') {
      const c0 = vertCount;
      const drop = (0.16 + 0.21 * b.cur) * Math.sqrt(b.L) * (b.cls === 2 ? 0.8 : 1);
      for (let i = 0; i <= nSeg; i++) {
        const t = 0.1 + (0.92 * i) / nSeg;
        const sp = spine(t);
        const r = sp[0];
        const d = drop * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.08)));
        const q = inCrown(r, sp[1]);
        for (let e = 0; e < 2; e++) {
          pushVert(
            ax[0] + r * b.ca,
            sp[1] - e * d,
            ax[1] + r * b.sa,
            -b.sa,
            0.08,
            b.ca,
            curtainKind,
            lerp(0.32, 0.72, q),
            lerp(0.12, 0.55, q),
            b.id,
            r,
            e * d,
            e,
            r
          );
        }
      }
      for (let i = 0; i < nSeg; i++) {
        const a = c0 + i * 2;
        const c = a + 2;
        idxArr.push(a, a + 1, c, a + 1, c + 1, c);
      }
    }

    // Cross-curtains for hero/close depth when looking end-on
    if (lod !== 'map' && b.cls < 2) {
      const crossCount = lod === 'hero' && b.cls === 0 ? 2 : 1;
      for (let m = 0; m < crossCount; m++) {
        const t = crossCount === 2 ? (m ? 0.86 : 0.52) : 0.7;
        const sp = spine(t);
        const r = sp[0];
        const w = Ws * envCurve(t) * 0.92;
        const d = (0.14 + 0.16 * b.cur) * Math.sqrt(b.L);
        const q = inCrown(r, sp[1]);
        const c0 = vertCount;
        for (let e = -1; e <= 1; e++) {
          for (let k = 0; k < 2; k++) {
            const zz = e * w;
            const y = sp[1] - sagK * zz * zz - k * d * (e !== 0 ? 0.7 : 1);
            pushVert(
              ax[0] + r * b.ca - zz * b.sa,
              y,
              ax[1] + r * b.sa + zz * b.ca,
              b.ca,
              0.3,
              b.sa,
              curtainKind,
              lerp(0.32, 0.72, q),
              lerp(0.12, 0.55, q),
              b.id,
              zz + 7 * m + b.id,
              k * d,
              k,
              r
            );
          }
        }
        for (let e = 0; e < 2; e++) {
          const a = c0 + e * 2;
          const c = a + 2;
          idxArr.push(a, a + 1, c, a + 1, c + 1, c);
        }
      }
    }
  }

  // Tapered curved trunk stem
  const stemBase = vertCount;
  const rBase = spec.mode === 'birch' ? 0.14 : 0.18;
  for (let i = 0; i < trunkRings; i++) {
    const y = -0.35 + ((topY + 0.35) * i) / (trunkRings - 1);
    const ax = axis(y);
    const rad =
      lerp(rBase, 0.025, sat(y / topY)) * (y < 0.6 ? 1 + 0.38 * (0.6 - Math.max(y, -0.25)) : 1);
    const q = sat(y / 10);
    for (let k = 0; k <= trunkSides; k++) {
      const a = (k * TAU) / trunkSides;
      const c = Math.cos(a);
      const s = Math.sin(a);
      pushVert(
        ax[0] + c * rad,
        y,
        ax[1] + s * rad,
        c,
        0.1,
        s,
        barkKind,
        lerp(0.38, 0.85, q * q),
        lerp(0.12, 0.72, q * q),
        -1,
        a * rad,
        y,
        0,
        0
      );
    }
  }
  const ringStride = trunkSides + 1;
  for (let i = 0; i < trunkRings - 1; i++) {
    for (let k = 0; k < trunkSides; k++) {
      const a = stemBase + i * ringStride + k;
      const c = a + ringStride;
      idxArr.push(a, c, a + 1, a + 1, c, c + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrmArr, 3));
  geo.setAttribute('aTreeMat', new THREE.Float32BufferAttribute(matArr, 4));
  geo.setAttribute('aTreeTx', new THREE.Float32BufferAttribute(txArr, 4));
  geo.setIndex(idxArr);
  geo.computeBoundingSphere();
  return geo;
}

const geoCache = new Map<string, Record<ColdSmokeTreeVariant, THREE.BufferGeometry>>();

export function getColdSmokeTreeGeometries(
  lod: ColdSmokeTreeLod
): Record<ColdSmokeTreeVariant, THREE.BufferGeometry> {
  const hit = geoCache.get(lod);
  if (hit) return hit;
  const pack: Record<ColdSmokeTreeVariant, THREE.BufferGeometry> = {
    spruceTall: buildColdSmokeTreeGeometry('spruceTall', lod),
    spruceBroad: buildColdSmokeTreeGeometry('spruceBroad', lod),
    birchWinter: buildColdSmokeTreeGeometry('birchWinter', lod),
    larchCopper: buildColdSmokeTreeGeometry('larchCopper', lod),
  };
  geoCache.set(lod, pack);
  return pack;
}

// ============================================================================
// 3. Cold Smoke Tree Light & Needle-Cutout ShaderMaterial (14_trees.js port)
// ============================================================================
export function createColdSmokeTreeMaterial(
  theme: SkyThemeConfig,
  isMapMode: boolean
): THREE.ShaderMaterial {
  const baseFogDensity = 1.85 / Math.max(350, theme.fogFar);
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(...theme.sunDir).normalize() },
      uSunCol: { value: new THREE.Color(theme.sunColor).multiplyScalar(theme.sunIntensity * 0.36) },
      uAmbSky: { value: new THREE.Color(theme.hemiSky).multiplyScalar(theme.hemiIntensity * 0.54) },
      uAmbGnd: { value: new THREE.Color(theme.snowShadowTint).multiplyScalar(0.38) },
      uFogCol: { value: new THREE.Color(theme.fogColor) },
      uFogDensity: { value: isMapMode ? baseFogDensity * 0.12 : baseFogDensity * 0.42 },
      uIsMapMode: { value: isMapMode ? 1.0 : 0.0 },
    },
    vertexShader: /* glsl */ `
attribute vec4 aTreeMat;
attribute vec4 aTreeTx;

varying vec3 vWorldPos;
varying vec3 vNormalW;
varying vec4 vTreeMat;
varying vec4 vTreeTx;
varying float vTreeSeed;

uniform float uTime;

void main() {
  vTreeMat = aTreeMat;
  vTreeTx = aTreeTx;

  vec3 pos = position;
  float lev = aTreeTx.w;
  float kind = aTreeMat.x;

#ifdef USE_INSTANCING
  mat4 instMat = instanceMatrix;
  float seedVal = fract(sin(instMat[3][0] * 12.9898 + instMat[3][2] * 78.233) * 43758.5453);
#else
  float seedVal = 0.42;
#endif
  vTreeSeed = seedVal;

  // Gentle Cold Smoke wind sway in crown & tips
  float ph = seedVal * 6.2832;
  float q = clamp(pos.y * 0.1, 0.0, 1.0);
  if (kind < 2.5 || kind > 3.5) {
    pos.y += lev * lev * 0.008 * sin(uTime * 1.9 + aTreeMat.w * 1.7 + ph);
  }
  pos.x += q * q * 0.06 * sin(uTime * 1.15 + ph);
  pos.z += q * q * 0.045 * cos(uTime * 0.95 + ph * 1.3);

#ifdef USE_INSTANCING
  vec4 wp = modelMatrix * instMat * vec4(pos, 1.0);
  vec3 nw = (modelMatrix * instMat * vec4(normal, 0.0)).xyz;
#else
  vec4 wp = modelMatrix * vec4(pos, 1.0);
  vec3 nw = (modelMatrix * vec4(normal, 0.0)).xyz;
#endif

  vWorldPos = wp.xyz;
  vNormalW = normalize(nw + vec3(0.0, 1e-5, 0.0));
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,
    fragmentShader: /* glsl */ `
varying vec3 vWorldPos;
varying vec3 vNormalW;
varying vec4 vTreeMat;
varying vec4 vTreeTx;
varying float vTreeSeed;

uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform vec3 uAmbSky;
uniform vec3 uAmbGnd;
uniform vec3 uFogCol;
uniform float uFogDensity;
uniform float uIsMapMode;

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float valueNoise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i + vec2(0.0, 0.0)), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float sprayAt(vec4 tx, vec4 mat) {
  return (tx.x + 0.030 * sin(tx.y * 21.0 + mat.w * 5.0) + 0.018 * sin(tx.x * 33.0 + mat.w * 3.0) - abs(tx.y) * 0.9) / 0.115 + mat.w * 0.37;
}

float twigCut(vec4 mat, vec4 tx, float fw, float isBirch) {
  float cur = (mat.x > 4.5 && mat.x < 5.5) || (mat.x > 7.5) ? 1.0 : 0.0;
  float pitch = mix(0.11, 0.075, cur);
  float ap = fw / max(pitch, 0.005);
  float s = cur > 0.5
    ? (tx.x + 0.012 * sin(tx.y * 19.0 + mat.w * 7.0)) / pitch + mat.w * 0.61
    : sprayAt(tx, mat);
  float k = floor(s);
  float f = abs(s - k - 0.5);
  float h = hash11(k + mat.w * 19.0);
  float e = tx.z / (mix(0.68, 0.35, cur) + mix(0.32, 0.60, cur) * h);
  float wid = mix(0.28, 0.36, isBirch) * (1.0 - 0.35 * e);
  float fine = clamp((wid - f) / max(ap, 0.002) + 0.5, 0.0, 1.0) * step(e, 1.0);
  float farDensity = mix(0.46, 0.52, isBirch);
  float farMask = step(tx.z, mix(0.88, 0.68, cur)) *
    step(hash21(floor(tx.xy * vec2(8.0, 10.0)) + vec2(mat.w * 3.1, mat.w * 1.7)), farDensity);
  return mix(fine, farMask, smoothstep(0.35, 1.05, ap));
}

float treeCut(vec4 mat, vec4 tx, float fw) {
  float knd = mat.x;
  if (knd < 0.5) {
    return tx.z > 0.5 ? step(0.016, tx.x) : 1.0;
  }
  // Trunk bark (3 = spruce, 6 = birch)
  if ((knd > 2.5 && knd < 3.5) || (knd > 5.5 && knd < 6.5)) {
    return 1.0;
  }
  // Larch twigs (4,5) & Birch crown twigs (7,8)
  if (knd > 3.5) {
    float isBirch = step(6.5, knd);
    return twigCut(mat, tx, fw, isBirch);
  }
  // Evergreen spruce needle spray sheet (kind = 1)
  if (knd < 1.5) {
    float ap = fw / 0.115;
    if (ap > 1.2) return step(tx.z, 0.82);
    float s = sprayAt(tx, mat);
    float k = floor(s);
    float f = abs(s - k - 0.5);
    float h = hash11(k + mat.w * 17.0);
    float e = tx.z / (0.78 + 0.22 * h);
    float comb = abs(fract(abs(tx.y) * 62.0 + h * 7.0) - 0.5) * 2.0;
    float wid = mix(0.60, 0.14, smoothstep(0.30, 1.0, e)) * (0.75 + 0.5 * fract(h * 7.3)) * mix(0.70 + 0.60 * comb, 1.0, clamp(fw * 60.0, 0.0, 1.0));
    float fine = clamp((wid - f) / max(ap, 0.002) + 0.5, 0.0, 1.0) * step(e, 1.0);
    float s2 = (tx.x - abs(tx.y) * 0.5 + 0.022 * sin(tx.y * 27.0 + mat.w * 9.0)) / 0.083 + mat.w * 0.71;
    float k2 = floor(s2);
    float f2 = abs(s2 - k2 - 0.5);
    float e2 = tx.z / (0.50 + 0.38 * hash11(k2 + mat.w * 23.0));
    fine = max(fine, clamp((mix(0.52, 0.12, smoothstep(0.25, 1.0, e2)) - f2) / max(fw / 0.083, 0.002) + 0.5, 0.0, 1.0) * step(e2, 1.0));
    return mix(fine, step(tx.z, 0.82), smoothstep(0.45, 1.2, ap));
  }
  // Hanging needle curtain (kind = 2)
  float ap3 = fw / 0.06;
  if (ap3 > 1.2) return step(tx.z, 0.64);
  float c3 = (tx.x + 0.012 * sin(tx.y * 19.0 + mat.w * 7.0)) / 0.06 + mat.w * 0.61;
  float k3 = floor(c3);
  float f3 = abs(c3 - k3 - 0.5);
  float e3 = tx.z / (0.36 + 0.64 * hash11(k3 + mat.w * 13.0));
  float fine3 = clamp((0.46 * (1.0 - 0.6 * e3) - f3) / max(ap3, 0.002) + 0.5, 0.0, 1.0) * step(e3, 1.0);
  float c4 = (tx.x - 0.010 * sin(tx.y * 23.0 + mat.w * 4.0)) / 0.043 + mat.w * 0.29;
  float k4 = floor(c4);
  float f4 = abs(c4 - k4 - 0.5);
  float e4 = tx.z / (0.22 + 0.50 * hash11(k4 + mat.w * 31.0));
  fine3 = max(fine3, clamp((0.42 * (1.0 - 0.6 * e4) - f4) / max(fw / 0.043, 0.002) + 0.5, 0.0, 1.0) * step(e4, 1.0));
  return mix(fine3, step(tx.z, 0.64), smoothstep(0.45, 1.2, ap3));
}

void main() {
  vec3 toC = cameraPosition - vWorldPos;
  float dist = length(toC);
  vec3 V = toC / max(dist, 0.0001);

  vec2 d1 = dFdx(vTreeTx.xy);
  vec2 d2 = dFdy(vTreeTx.xy);
  float fw = sqrt(0.5 * (dot(d1, d1) + dot(d2, d2)));

  float cut = treeCut(vTreeMat, vTreeTx, fw);
  if (cut < 0.42) discard;

  vec3 N = normalize(vNormalW + vec3(0.0, 1e-5, 0.0));
  if (!gl_FrontFacing) N = -N;
  float nd = valueNoise2(vTreeTx.xy * vec2(7.5, 7.5) + vec2(vTreeMat.w * 1.9, vTreeSeed * 13.0));
  float nFine = valueNoise2(vWorldPos.xz * 2.1 + vWorldPos.y * 1.7);

  // Subtle surface normal perturbation for snow crusts and pine needles
  N = normalize(N + vec3(nd - 0.5, 0.0, nFine - 0.5) * 0.28 + vec3(0.0, 1e-5, 0.0));

  float knd = vTreeMat.x;
  float ao = vTreeMat.y;
  float open = vTreeMat.z;

  float isSnowMesh = step(knd, 0.5);
  float isBark = ((knd > 2.5 && knd < 3.5) || (knd > 5.5 && knd < 6.5)) ? 1.0 : 0.0;
  float isLarchTwig = (knd > 3.5 && knd < 5.5) ? 1.0 : 0.0;
  float isBirchTwig = step(6.5, knd);
  float isBirchBark = (knd > 5.5 && knd < 6.5) ? 1.0 : 0.0;

  // Keep evergreen pine needles deep dark bottle-green underneath the bright snow pillows!
  float snow = isSnowMesh * smoothstep(-0.008, 0.012, vTreeTx.x + (nd - 0.5) * 0.05);
  float sprayFrost = smoothstep(0.55, 0.95, N.y) * smoothstep(0.72, 0.92, nd * 0.6 + nFine * 0.25 + open * 0.22);
  snow = max(snow, isLarchTwig * sprayFrost * 0.28 + isBirchTwig * sprayFrost * 0.42);

  vec3 L = normalize(uSunDir + vec3(0.0, 1e-5, 0.0));
  float ndl = dot(N, L);
  float back = clamp(dot(-V, L), 0.0, 1.0);
  float rim = pow(max(1.0 - clamp(dot(N, V), 0.0, 1.0), 0.0001), 2.5);

  vec3 sky = uAmbSky * (0.34 + 0.66 * open);

  // Sculpted snow pillow lighting (from Cold Smoke 14_trees.js treeLight)
  vec3 ambSnow = sky * (0.95 + 0.85 * N.y) + uAmbGnd * (0.36 - 0.26 * N.y);
  vec3 colSnow = vec3(0.92, 0.95, 0.99) * (uSunCol * clamp((ndl + 0.30) / 1.30, 0.0, 1.0) + ambSnow * ao);
  colSnow += uSunCol * vec3(1.0, 0.93, 0.84) * (back * back * rim * 0.85 + 0.12 * clamp(-ndl + 0.25, 0.0, 1.0) * open);

  // Foliage & bark albedos with per-stand natural seed tint
  float tone = clamp(0.4 + 0.4 * nd + 0.2 * open, 0.0, 1.0);
  vec3 pineAlb = mix(vec3(0.018, 0.036, 0.025), vec3(0.044, 0.068, 0.032), tone);
  float seedTone = mix(0.78, 1.24, fract(vTreeSeed * 19.3));
  pineAlb *= seedTone;

  vec3 twigAlb = mix(pineAlb, vec3(0.24, 0.13, 0.08) * seedTone, isLarchTwig);
  twigAlb = mix(twigAlb, vec3(0.32, 0.26, 0.16) * seedTone, isBirchTwig);

  // Birch white bark with dark charcoal lenticels vs dark spruce bark
  float lenticel = smoothstep(0.68, 0.78, valueNoise2(vec2(vTreeTx.x * 18.0, vTreeTx.y * 26.0)));
  vec3 birchBarkCol = mix(vec3(0.76, 0.78, 0.82), vec3(0.14, 0.16, 0.19), lenticel * 0.82);
  vec3 spruceBarkCol = vec3(0.075, 0.056, 0.044);
  vec3 barkAlb = mix(spruceBarkCol, birchBarkCol, isBirchBark);

  vec3 matAlb = mix(twigAlb, barkAlb, isBark);
  vec3 ambFol = sky * (0.85 + 0.65 * N.y) + uAmbGnd * (0.40 - 0.30 * N.y);
  vec3 colFol = matAlb * (uSunCol * clamp((ndl + 0.45) / 1.45, 0.0, 1.0) + ambFol * ao);
  colFol += matAlb * uSunCol * back * back * rim * 2.2 * (1.0 - isBark);
  // Warm backlit evergreen needle subsurface fringe
  colFol += vec3(0.052, 0.074, 0.020) * uSunCol * ((1.0 - isSnowMesh) * (1.0 - isBark) * (1.0 - isLarchTwig) * clamp(-ndl + 0.2, 0.0, 1.0) * (0.35 + 0.65 * back));

  // Keep tree snow below bloom threshold (0.9) so zero glowing white aura halos appear in Day mode
  vec3 finalCol = mix(colFol, colSnow, snow);

  // Exponential distance fog matching Cold Smoke atmosphere
  float fogFac = 1.0 - exp(-pow(max(dist * uFogDensity, 0.0001), 1.32));
  fogFac = clamp(fogFac, 0.0, uIsMapMode > 0.5 ? 0.32 : 0.78);
  finalCol = mix(finalCol, uFogCol, fogFac);

  finalCol = min(finalCol, vec3(0.88));
  gl_FragColor = vec4(finalCol, 1.0);
  #include <colorspace_fragment>
}
`,
  });
  return mat;
}

export function updateColdSmokeTreeUniforms(
  mat: THREE.ShaderMaterial,
  theme: SkyThemeConfig,
  elapsedSec: number,
  isMapMode: boolean
): void {
  const baseFogDensity = 1.85 / Math.max(350, theme.fogFar);
  mat.uniforms.uTime.value = elapsedSec;
  mat.uniforms.uSunDir.value.set(...theme.sunDir).normalize();
  mat.uniforms.uSunCol.value.set(theme.sunColor).multiplyScalar(theme.sunIntensity * 0.36);
  mat.uniforms.uAmbSky.value.set(theme.hemiSky).multiplyScalar(theme.hemiIntensity * 0.54);
  mat.uniforms.uAmbGnd.value.set(theme.snowShadowTint).multiplyScalar(0.38);
  mat.uniforms.uFogCol.value.set(theme.fogColor);
  mat.uniforms.uFogDensity.value = isMapMode ? baseFogDensity * 0.12 : baseFogDensity * 0.42;
  mat.uniforms.uIsMapMode.value = isMapMode ? 1.0 : 0.0;
}
