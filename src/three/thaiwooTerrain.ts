import * as THREE from 'three';
import rawMountain from '../data/thaiwoo-mountain.json';
import type { TerrainFeature, TrailDifficulty } from '../types';

export interface Vec3Point {
  x: number;
  y: number;
  z: number;
}

export interface ThaiwooTrailData {
  id: string;
  code: string;
  name: string;
  englishName: string;
  difficulty: TrailDifficulty;
  lift: string;
  lengthM: number;
  avgWidthM: number;
  avgSlopeDeg: number;
  maxSlopeDeg: number;
  verticalDropM: number;
  topAltitudeM: number;
  bottomAltitudeM: number;
  features: TerrainFeature[];
  fisCertified?: boolean;
  nightOpen?: boolean;
  description: string;
  points: Vec3Point[];
}

export interface ThaiwooLiftData {
  id: string;
  code: string;
  name: string;
  type: 'gondola' | 'chair_lift';
  capacity: string;
  color: string;
  points: Vec3Point[];
}

export interface ThaiwooLandmark {
  id: string;
  name: string;
  subtitle: string;
  kind:
    | 'summit_lodge'
    | 'mid_lodge'
    | 'lift_top'
    | 'park'
    | 'base_village'
    | 'great_wall'
    | 'freeride_zone'
    | 'second_beach';
  position: Vec3Point;
}

export interface ThaiwooMountainDataset {
  resortId: string;
  name: string;
  englishName: string;
  peakName: string;
  source: string;
  origin: { lat: number; lon: number };
  grid: {
    cols: number;
    rows: number;
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    minElevationM: number;
    maxElevationM: number;
  };
  heights: number[];
  trails: ThaiwooTrailData[];
  lifts: ThaiwooLiftData[];
  magicCarpets: { id: string; points: Vec3Point[] }[];
  landmarks: ThaiwooLandmark[];
}

export const thaiwooMountain = rawMountain as ThaiwooMountainDataset;
export const BASE_ELEVATION = thaiwooMountain.grid.minElevationM;
export const GRID = thaiwooMountain.grid;
export const GRID_SPAN_X = GRID.maxX - GRID.minX;
export const GRID_SPAN_Z = GRID.maxZ - GRID.minZ;

/** Official Thaiwoo 4-tier North American difficulty color legend */
export const DIFFICULTY_COLOR: Record<TrailDifficulty, string> = {
  beginner: '#16a34a',     // 初级道 ● 绿
  intermediate: '#2563eb', // 中级道 ■ 蓝
  advanced: '#1e293b',     // 高级道 ◆ 单黑钻
  expert: '#090d16',       // 专业道 ◆◆ 双黑钻
  park: '#0ea5e9',
};

/** Official Great Wall ridge waypoints on the REAL 2050-2122m northwestern skyline ridge */
export const GREAT_WALL_RIDGE_XZ: [number, number][] = [
  [-840, -1260],
  [-890, -1040],
  [-935, -810],
  [-955, -560],
  [-945, -310],
  [-905, -85],
];

/** Official Freestyle Ski Moguls Zone coordinates between 4C & 4B */
export const MOGUL_ZONE_CENTER = { x: 446, z: 360 };

/** Official Terrain Parks coordinates */
export const INBOW_PARK_CENTER = { x: 145, z: 620 };
export const DAOQU_PARK_CENTER = { x: -690, z: 395 };

/** Official Freeride Bowl (极限野雪区) ellipse between 4D & 4C */
export const FREERIDE_BOWL = { cx: 248, cz: 225, rx: 138, ry: 255, rot: -0.14 };

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

/** Smooth Catmull-Rom bicubic DEM elevation sampling (meters above sea level, 0 allocations) */
export function sampleElevation(x: number, z: number): number {
  const { cols, rows, minX, maxX, minZ, maxZ } = GRID;
  const u = Math.max(0, Math.min(1, (x - minX) / (maxX - minX)));
  const v = Math.max(0, Math.min(1, (z - minZ) / (maxZ - minZ)));
  const fx = u * (cols - 1);
  const fz = v * (rows - 1);
  const c1 = Math.min(cols - 1, Math.floor(fx));
  const r1 = Math.min(rows - 1, Math.floor(fz));
  const tx = fx - c1;
  const tz = fz - r1;

  const c0 = c1 > 0 ? c1 - 1 : 0;
  const c2 = c1 + 1 < cols ? c1 + 1 : cols - 1;
  const c3 = c1 + 2 < cols ? c1 + 2 : cols - 1;

  const r0 = r1 > 0 ? r1 - 1 : 0;
  const r2 = r1 + 1 < rows ? r1 + 1 : rows - 1;
  const r3 = r1 + 2 < rows ? r1 + 2 : rows - 1;

  const h = thaiwooMountain.heights;
  const row0 = catmullRom(h[r0 * cols + c0], h[r0 * cols + c1], h[r0 * cols + c2], h[r0 * cols + c3], tx);
  const row1 = catmullRom(h[r1 * cols + c0], h[r1 * cols + c1], h[r1 * cols + c2], h[r1 * cols + c3], tx);
  const row2 = catmullRom(h[r2 * cols + c0], h[r2 * cols + c1], h[r2 * cols + c2], h[r2 * cols + c3], tx);
  const row3 = catmullRom(h[r3 * cols + c0], h[r3 * cols + c1], h[r3 * cols + c2], h[r3 * cols + c3], tx);

  return catmullRom(row0, row1, row2, row3, tz);
}

export function sampleLocalY(x: number, z: number): number {
  return sampleElevation(x, z) - BASE_ELEVATION;
}

export function sampleNormal(x: number, z: number, out = new THREE.Vector3()): THREE.Vector3 {
  const step = 8;
  const hL = sampleLocalY(x - step, z);
  const hR = sampleLocalY(x + step, z);
  const hD = sampleLocalY(x, z - step);
  const hU = sampleLocalY(x, z + step);
  out.set(hL - hR, 2 * step, hD - hU).normalize();
  return out;
}

export function sampleSlopeDeg(x: number, z: number): number {
  const n = sampleNormal(x, z);
  const cosTheta = Math.max(-1, Math.min(1, n.y));
  return (Math.acos(cosTheta) * 180) / Math.PI;
}

export function worldToMapNorm(x: number, z: number): { u: number; v: number } {
  return {
    u: Math.max(0, Math.min(1, (x - GRID.minX) / GRID_SPAN_X)),
    v: Math.max(0, Math.min(1, (z - GRID.minZ) / GRID_SPAN_Z)),
  };
}

export interface TrailSampleFrame {
  t: number;
  x: number;
  y: number;
  z: number;
  tx: number;
  tz: number;
}

export interface CompiledTrail {
  data: ThaiwooTrailData;
  curve: THREE.CatmullRomCurve3;
  halfWidth: number;
  samples: TrailSampleFrame[];
  aabb: { minX: number; maxX: number; minZ: number; maxZ: number };
}

function buildCompiledTrails(): CompiledTrail[] {
  return thaiwooMountain.trails.map((trail) => {
    const pts = trail.points.map(
      (p) => new THREE.Vector3(p.x, sampleLocalY(p.x, p.z), p.z)
    );
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.45);
    const steps = 80;
    const samples: TrailSampleFrame[] = [];
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const pos = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      const horizLen = Math.hypot(tan.x, tan.z) || 1;
      if (pos.x < minX) minX = pos.x;
      if (pos.x > maxX) maxX = pos.x;
      if (pos.z < minZ) minZ = pos.z;
      if (pos.z > maxZ) maxZ = pos.z;
      samples.push({
        t,
        x: pos.x,
        y: sampleLocalY(pos.x, pos.z),
        z: pos.z,
        tx: tan.x / horizLen,
        tz: tan.z / horizLen,
      });
    }
    return {
      data: trail,
      curve,
      halfWidth: Math.max(18, (trail.avgWidthM || 44) * 0.55),
      samples,
      aabb: { minX, maxX, minZ, maxZ },
    };
  });
}

export const COMPILED_TRAILS: CompiledTrail[] = buildCompiledTrails();

export const compiledTrailById: Record<string, CompiledTrail> = Object.fromEntries(
  COMPILED_TRAILS.map((c) => [c.data.id, c])
);

export function getCompiledTrail(trailId: string): CompiledTrail {
  return compiledTrailById[trailId] ?? COMPILED_TRAILS[0];
}

export function findNearestTrail(
  x: number,
  z: number
): { compiled: CompiledTrail; distM: number; sample: TrailSampleFrame } {
  let best = COMPILED_TRAILS[0];
  let bestDistSq = Infinity;
  let bestSample = best.samples[0];

  for (const ct of COMPILED_TRAILS) {
    for (const s of ct.samples) {
      const dx = x - s.x;
      const dz = z - s.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        best = ct;
        bestSample = s;
      }
    }
  }
  return { compiled: best, distM: Math.sqrt(bestDistSq), sample: bestSample };
}

function distToSegment(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): number {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const len2 = vx * vx + vz * vz;
  if (len2 <= 1e-6) return Math.hypot(wx, wz);
  const t = Math.max(0, Math.min(1, (wx * vx + wz * vz) / len2));
  return Math.hypot(px - (ax + t * vx), pz - (az + t * vz));
}

function minDistanceToPolyline(x: number, z: number, pts: Vec3Point[]): number {
  let minD = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const d = distToSegment(x, z, pts[i - 1].x, pts[i - 1].z, pts[i].x, pts[i].z);
    if (d < minD) minD = d;
  }
  return minD;
}

export function isInsideFreerideBowl(x: number, z: number): boolean {
  const dx = x - FREERIDE_BOWL.cx;
  const dz = z - FREERIDE_BOWL.cz;
  const cosR = Math.cos(-FREERIDE_BOWL.rot);
  const sinR = Math.sin(-FREERIDE_BOWL.rot);
  const rx = dx * cosR - dz * sinR;
  const rz = dx * sinR + dz * cosR;
  return (rx * rx) / (FREERIDE_BOWL.rx * FREERIDE_BOWL.rx) +
    (rz * rz) / (FREERIDE_BOWL.ry * FREERIDE_BOWL.ry) <= 1;
}

export function createThaiwooTerrainGeometry(
  segX = 200,
  segZ = 200,
  xzScale = 1,
  yScale = 1
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iz = 0; iz <= segZ; iz++) {
    const v = iz / segZ;
    const z = GRID.minZ + v * GRID_SPAN_Z;
    for (let ix = 0; ix <= segX; ix++) {
      const u = ix / segX;
      const x = GRID.minX + u * GRID_SPAN_X;
      const y = sampleLocalY(x, z);
      positions.push(x * xzScale, y * yScale, z * xzScale);
      uvs.push(u, 1 - v);
    }
  }

  const stride = segX + 1;
  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iz * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Watertight 4-wall + bottom-cap geological cutaway plinth matching createThaiwooTerrainGeometry(segX, segZ)
 * Eliminates any air gap or floating sheet look from any 360-degree / oblique viewing angle.
 */
export function createThaiwooSolidSkirtGeometry(
  segX = 200,
  segZ = 200,
  xzScale = 0.01,
  yScale = 0.0135,
  baseY = -1.6
): THREE.BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  // Geological strata palette down each cutaway face
  const strataStops: { frac: number; rgb: [number, number, number] }[] = [
    { frac: 0.0, rgb: [0.91, 0.949, 0.988] },   // #e8f2fc top snow lip
    { frac: 0.1, rgb: [0.608, 0.725, 0.847] },  // #9bb9d8 glacier ice seam
    { frac: 0.26, rgb: [0.302, 0.373, 0.471] }, // #4d5f78 weathered alpine granite
    { frac: 0.78, rgb: [0.118, 0.161, 0.231] }, // #1e293b deep slate plinth
    { frac: 1.0, rgb: [0.078, 0.11, 0.169] },   // #141c2b dark base trim
  ];

  // Build each side independently so corners keep crisp architectural creases
  const addWall = (edgePts: { wx: number; wz: number }[]) => {
    const startIdx = positions.length / 3;
    const nPts = edgePts.length;
    const nBands = strataStops.length;

    for (let j = 0; j < nBands; j++) {
      const { frac, rgb } = strataStops[j];
      for (let i = 0; i < nPts; i++) {
        const { wx, wz } = edgePts[i];
        const yTop = sampleLocalY(wx, wz) * yScale;
        const y = yTop * (1 - frac) + baseY * frac;
        positions.push(wx * xzScale, y, wz * xzScale);
        colors.push(rgb[0], rgb[1], rgb[2]);
      }
    }

    for (let j = 0; j < nBands - 1; j++) {
      for (let i = 0; i < nPts - 1; i++) {
        const tl = startIdx + j * nPts + i;
        const tr = tl + 1;
        const bl = tl + nPts;
        const br = bl + 1;
        // Clockwise XZ perimeter traversal -> (TR - TL) x (BL - TL) points strictly outward
        indices.push(tl, tr, bl);
        indices.push(tr, br, bl);
      }
    }
  };

  // 1. North wall (z = minZ, x: minX -> maxX)
  const northEdge: { wx: number; wz: number }[] = [];
  for (let ix = 0; ix <= segX; ix++) {
    northEdge.push({ wx: GRID.minX + (ix / segX) * GRID_SPAN_X, wz: GRID.minZ });
  }
  addWall(northEdge);

  // 2. East wall (x = maxX, z: minZ -> maxZ)
  const eastEdge: { wx: number; wz: number }[] = [];
  for (let iz = 0; iz <= segZ; iz++) {
    eastEdge.push({ wx: GRID.maxX, wz: GRID.minZ + (iz / segZ) * GRID_SPAN_Z });
  }
  addWall(eastEdge);

  // 3. South wall (z = maxZ, x: maxX -> minX)
  const southEdge: { wx: number; wz: number }[] = [];
  for (let ix = segX; ix >= 0; ix--) {
    southEdge.push({ wx: GRID.minX + (ix / segX) * GRID_SPAN_X, wz: GRID.maxZ });
  }
  addWall(southEdge);

  // 4. West wall (x = minX, z: maxZ -> minZ)
  const westEdge: { wx: number; wz: number }[] = [];
  for (let iz = segZ; iz >= 0; iz--) {
    westEdge.push({ wx: GRID.minX, wz: GRID.minZ + (iz / segZ) * GRID_SPAN_Z });
  }
  addWall(westEdge);

  // 5. Solid bottom cap at y = baseY (normal facing -Y)
  const capBase = positions.length / 3;
  const xMin = GRID.minX * xzScale;
  const xMax = GRID.maxX * xzScale;
  const zMin = GRID.minZ * xzScale;
  const zMax = GRID.maxZ * xzScale;
  const capCorners = [
    [xMin, baseY, zMin],
    [xMax, baseY, zMin],
    [xMax, baseY, zMax],
    [xMin, baseY, zMax],
  ];
  for (const c of capCorners) {
    positions.push(c[0], c[1], c[2]);
    colors.push(0.07, 0.1, 0.16);
  }
  indices.push(capBase, capBase + 1, capBase + 2);
  indices.push(capBase, capBase + 2, capBase + 3);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

let cachedSurfaceTexture: THREE.CanvasTexture | null = null;
let cachedPlaySnowTexture: THREE.CanvasTexture | null = null;
let cachedPisteMaskTexture: THREE.CanvasTexture | null = null;

function hash2D(ix: number, iy: number): number {
  const s = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function valueNoise2D(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

/** Generates & caches 2048x2048 James-Niehues-style official alpine illustration texture */
export function getThaiwooSurfaceTexture(): THREE.CanvasTexture {
  if (cachedSurfaceTexture) return cachedSurfaceTexture;

  // Step A: Build 512x512 blurred clearance mask separating forested islands vs carved white pistes
  const M = 512;
  const maskRaw = document.createElement('canvas');
  maskRaw.width = M;
  maskRaw.height = M;
  const mctx = maskRaw.getContext('2d')!;
  mctx.fillStyle = '#000000';
  mctx.fillRect(0, 0, M, M);

  const toMask = (x: number, z: number): [number, number] => [
    ((x - GRID.minX) / GRID_SPAN_X) * M,
    ((z - GRID.minZ) / GRID_SPAN_Z) * M,
  ];
  const mPxPerM = M / GRID_SPAN_X;

  mctx.lineCap = 'round';
  mctx.lineJoin = 'round';
  mctx.strokeStyle = '#ffffff';

  for (const ct of COMPILED_TRAILS) {
    mctx.lineWidth = Math.max(12, ct.halfWidth * 2.2 * mPxPerM);
    mctx.beginPath();
    ct.samples.forEach((s, idx) => {
      const [mx, my] = toMask(s.x, s.z);
      if (idx === 0) mctx.moveTo(mx, my);
      else mctx.lineTo(mx, my);
    });
    mctx.stroke();
  }

  for (const lift of thaiwooMountain.lifts) {
    mctx.lineWidth = Math.max(7, 18 * mPxPerM);
    mctx.beginPath();
    lift.points.forEach((p, idx) => {
      const [mx, my] = toMask(p.x, p.z);
      if (idx === 0) mctx.moveTo(mx, my);
      else mctx.lineTo(mx, my);
    });
    mctx.stroke();
  }

  for (const mc of thaiwooMountain.magicCarpets) {
    mctx.lineWidth = Math.max(9, 38 * mPxPerM);
    mctx.beginPath();
    mc.points.forEach((p, idx) => {
      const [mx, my] = toMask(p.x, p.z);
      if (idx === 0) mctx.moveTo(mx, my);
      else mctx.lineTo(mx, my);
    });
    mctx.stroke();
  }

  // Great Wall ridge corridor stays snow/rock clear
  mctx.lineWidth = Math.max(10, 36 * mPxPerM);
  mctx.beginPath();
  GREAT_WALL_RIDGE_XZ.forEach(([wx, wz], idx) => {
    const [mx, my] = toMask(wx, wz);
    if (idx === 0) mctx.moveTo(mx, my);
    else mctx.lineTo(mx, my);
  });
  mctx.stroke();

  mctx.fillStyle = '#ffffff';
  const fillEllipseMask = (cx: number, cz: number, rx: number, ry: number, rot = 0) => {
    const [mx, my] = toMask(cx, cz);
    mctx.save();
    mctx.translate(mx, my);
    mctx.rotate(rot);
    mctx.beginPath();
    mctx.ellipse(0, 0, rx * mPxPerM, ry * mPxPerM, 0, 0, Math.PI * 2);
    mctx.fill();
    mctx.restore();
  };
  fillEllipseMask(INBOW_PARK_CENTER.x, INBOW_PARK_CENTER.z, 85, 120, -0.18);
  fillEllipseMask(DAOQU_PARK_CENTER.x, DAOQU_PARK_CENTER.z, 95, 130, 0.48);
  fillEllipseMask(447, 1020, 145, 145);
  fillEllipseMask(-256, 495, 88, 88);
  fillEllipseMask(398, 865, 55, 75, 0.1);
  fillEllipseMask(447, -961, 75, 75);
  fillEllipseMask(425, -280, 65, 65);

  const maskBlur = document.createElement('canvas');
  maskBlur.width = M;
  maskBlur.height = M;
  const mbctx = maskBlur.getContext('2d')!;
  mbctx.filter = 'blur(2.5px)';
  mbctx.drawImage(maskRaw, 0, 0);
  const maskPixels = mbctx.getImageData(0, 0, M, M).data;

  // Step B: Render 2048x2048 alpine relief shading + Chongli forest texture + orange Freeride bowl
  const W = 2048;
  const H = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const img = ctx.createImageData(W, H);
  const data = img.data;
  const n = new THREE.Vector3();
  const sunDir = new THREE.Vector3(0.62, 0.58, 0.52).normalize();
  const cosBowl = Math.cos(-FREERIDE_BOWL.rot);
  const sinBowl = Math.sin(-FREERIDE_BOWL.rot);

  for (let py = 0; py < H; py++) {
    const v = py / (H - 1);
    const z = GRID.minZ + v * GRID_SPAN_Z;
    const my = Math.min(M - 1, Math.floor(v * (M - 1)));
    const maskRowOffset = my * M;

    for (let px = 0; px < W; px++) {
      const u = px / (W - 1);
      const x = GRID.minX + u * GRID_SPAN_X;
      const mx = Math.min(M - 1, Math.floor(u * (M - 1)));
      const clearance = maskPixels[(maskRowOffset + mx) * 4] / 255;

      const elev = sampleElevation(x, z);
      sampleNormal(x, z, n);

      const dot = Math.max(0.08, Math.min(1, n.dot(sunDir)));
      const shade = Math.pow(dot, 0.88);
      const slope = 1 - n.y;

      // Base James-Niehues snow palette: ivory sunlit -> glacial sky-blue shadow
      let r = 154 + shade * 99;
      let g = 194 + shade * 60;
      let b = 236 + shade * 19;

      // Steep alpine cliff faces above treeline
      if (slope > 0.145 && elev > 1920 && clearance < 0.35) {
        const rockMix = Math.min(0.62, (slope - 0.145) * 3.8) * (1 - clearance);
        const cr = 104 + shade * 38;
        const cg = 118 + shade * 38;
        const cb = 140 + shade * 36;
        r = r * (1 - rockMix) + cr * rockMix;
        g = g * (1 - rockMix) + cg * rockMix;
        b = b * (1 - rockMix) + cb * rockMix;
      }

      // Chongli winter birch + dark spruce forest islands (dramatically frame white pistes!)
      if (clearance < 0.65 && elev < 2095) {
        const forestWeight = Math.min(1, (0.65 - clearance) / 0.45) * Math.min(1, (2095 - elev) / 55);
        const n1 = valueNoise2D(px * 0.048, py * 0.048);
        const n2 = valueNoise2D(px * 0.16 + 11.3, py * 0.16 + 7.1);
        const clump = n1 * 0.65 + n2 * 0.35;

        // Distance inside iconic Freeride Bowl
        const bx = x - FREERIDE_BOWL.cx;
        const bz = z - FREERIDE_BOWL.cz;
        const rx = bx * cosBowl - bz * sinBowl;
        const rz = bx * sinBowl + bz * cosBowl;
        const bowlDistSq =
          (rx * rx) / (FREERIDE_BOWL.rx * FREERIDE_BOWL.rx) +
          (rz * rz) / (FREERIDE_BOWL.ry * FREERIDE_BOWL.ry);

        let fr: number;
        let fg: number;
        let fb: number;

        if (bowlDistSq < 1.0 && clearance < 0.6) {
          // Iconic fiery terracotta-orange autumn larch bowl + snowy powder chutes
          const chuteNoise = valueNoise2D(px * 0.028 + 3.1, py * 0.015 + 9.4);
          if (chuteNoise > 0.72) {
            fr = 225 + shade * 28;
            fg = 222 + shade * 28;
            fb = 235 + shade * 18;
          } else {
            const bowlFactor = Math.max(0.25, 1 - bowlDistSq * 0.55);
            const tLit = shade * 0.72 + clump * 0.28;
            fr = (162 + tLit * 66) * bowlFactor + 185 * (1 - bowlFactor);
            fg = (68 + tLit * 48) * bowlFactor + 140 * (1 - bowlFactor);
            fb = (38 + tLit * 28) * bowlFactor + 98 * (1 - bowlFactor);
          }
        } else if (clump > 0.56) {
          // Golden-ochre Chongli birch groves + sunlit snow frost
          const lit = shade * 0.75 + n2 * 0.25;
          fr = 154 + lit * 64;
          fg = 134 + lit * 54;
          fb = 104 + lit * 38;
        } else if (clump < 0.28) {
          // Frosted alpine snow gaps inside woods
          fr = r * 0.92;
          fg = g * 0.94;
          fb = b * 0.96;
        } else {
          // Frosted deep Chongli pine/spruce canopy
          const lit = shade * 0.78 + n2 * 0.22;
          fr = 48 + lit * 36;
          fg = 76 + lit * 42;
          fb = 66 + lit * 32;
        }

        const applyW = forestWeight * 0.86;
        r = r * (1 - applyW) + fr * applyW;
        g = g * (1 - applyW) + fg * applyW;
        b = b * (1 - applyW) + fb * applyW;
      }

      // Delicate film-grain shimmer
      const micro = (hash2D(px, py) - 0.5) * 4;
      const idx = (py * W + px) * 4;
      data[idx] = Math.max(0, Math.min(255, r + micro));
      data[idx + 1] = Math.max(0, Math.min(255, g + micro));
      data[idx + 2] = Math.max(0, Math.min(255, b + micro));
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const toPx = (x: number, z: number): [number, number] => [
    ((x - GRID.minX) / GRID_SPAN_X) * W,
    ((z - GRID.minZ) / GRID_SPAN_Z) * H,
  ];
  const pxPerMeter = W / GRID_SPAN_X;

  // Step C: Paint crisp carved pistes, parks, moguls, snow beaches & resort hiking/SUV paths
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const ct of COMPILED_TRAILS) {
    const trailW = Math.max(18, ct.halfWidth * 2 * pxPerMeter);
    ctx.beginPath();
    ct.samples.forEach((s, idx) => {
      const [px, py] = toPx(s.x, s.z);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    // Cool alpine-blue carved trail edge shadow
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.52)';
    ctx.lineWidth = trailW + 12;
    ctx.stroke();

    // Sunlit white corduroy / 4G icy race track sheen
    ctx.strokeStyle =
      ct.data.code === '4G' ? 'rgba(210, 242, 255, 0.97)' : 'rgba(255, 255, 255, 0.97)';
    ctx.lineWidth = trailW;
    ctx.stroke();

    // Corduroy inner sheen stripe
    ctx.strokeStyle =
      ct.data.code === '4G' ? 'rgba(147, 219, 255, 0.45)' : 'rgba(226, 238, 252, 0.42)';
    ctx.lineWidth = trailW * 0.34;
    ctx.stroke();
  }

  // Terrain Park sky-blue pads + crisp white kicker lines
  for (const [cx, cz, rx, ry, rot] of [
    [INBOW_PARK_CENTER.x, INBOW_PARK_CENTER.z, 76, 112, -0.18],
    [DAOQU_PARK_CENTER.x, DAOQU_PARK_CENTER.z, 92, 122, 0.48],
  ] as [number, number, number, number, number][]) {
    const [px, py] = toPx(cx, cz);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    const pg = ctx.createRadialGradient(0, 0, 10, 0, 0, ry * pxPerMeter);
    pg.addColorStop(0, 'rgba(56, 189, 248, 0.48)');
    pg.addColorStop(0.75, 'rgba(125, 211, 252, 0.25)');
    pg.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * pxPerMeter, ry * pxPerMeter, 0, 0, Math.PI * 2);
    ctx.fill();

    // White park line lanes
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 4;
    for (const dx of [-18, 0, 18]) {
      ctx.beginPath();
      ctx.moveTo(dx * pxPerMeter, -68 * pxPerMeter);
      ctx.lineTo(dx * pxPerMeter, 68 * pxPerMeter);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Sculpted Freestyle Moguls Zone grid shading between 4C & 4B
  {
    const [mx, my] = toPx(MOGUL_ZONE_CENTER.x, MOGUL_ZONE_CENTER.z);
    for (let row = -3; row <= 3; row++) {
      for (let col = -1; col <= 1; col++) {
        const ox = mx + (col * 14 + (row % 2) * 7) * pxPerMeter;
        const oy = my + row * 24 * pxPerMeter;
        ctx.fillStyle = 'rgba(148, 184, 224, 0.42)';
        ctx.beginPath();
        ctx.arc(ox + 2, oy + 2, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.beginPath();
        ctx.arc(ox, oy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Magic carpet snow lanes
  for (const mc of thaiwooMountain.magicCarpets) {
    ctx.beginPath();
    mc.points.forEach((p, idx) => {
      const [px, py] = toPx(p.x, p.z);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.97)';
    ctx.lineWidth = 44;
    ctx.stroke();
  }

  // Kids Snow Tubing pastel rose-pink lanes next to 4-Express base
  {
    const [kx, ky] = toPx(398, 865);
    ctx.save();
    ctx.translate(kx, ky);
    ctx.rotate(0.1);
    ctx.fillStyle = 'rgba(244, 114, 182, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 50 * pxPerMeter, 74 * pxPerMeter, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 3;
    for (const dx of [-16, 0, 16]) {
      ctx.beginPath();
      ctx.moveTo(dx * pxPerMeter, -48 * pxPerMeter);
      ctx.lineTo(dx * pxPerMeter, 48 * pxPerMeter);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Eastern flank Snow Hiking & SUV Exploration routes (official map amber-ochre dashed tracks)
  {
    const scenicPts: [number, number][] = [
      [540, 820],
      [635, 580],
      [710, 320],
      [740, 40],
      [685, -240],
    ];
    ctx.save();
    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.72)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    scenicPts.forEach(([sx, sz], idx) => {
      const [px, py] = toPx(sx, sz);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.restore();
  }

  // First Snow Beach (1650m) & Second Snow Beach (1705m) warm European stone resort plazas + base road
  {
    const [vx, vy] = toPx(447, 1020);
    const [ex, ey] = toPx(615, 1130);
    ctx.strokeStyle = 'rgba(180, 164, 146, 0.75)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(vx - 110, vy + 24);
    ctx.lineTo(vx, vy + 30);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  }
  for (const [bx, bz, rad, color] of [
    [447, 1020, 138, 'rgba(229, 213, 194, 0.96)'],
    [-256, 495, 82, 'rgba(232, 242, 255, 0.94)'],
  ] as [number, number, number, string][]) {
    const [px, py] = toPx(bx, bz);
    const bg = ctx.createRadialGradient(px, py, 10, px, py, rad * pxPerMeter);
    bg.addColorStop(0, color);
    bg.addColorStop(1, 'rgba(229, 213, 194, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(px, py, rad * pxPerMeter, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  cachedSurfaceTexture = tex;
  return tex;
}

/**
 * Generates & caches 1024x1024 luminous winter alpine snowpack texture for Play Mode
 * (crisp sunlit alabaster pistes, glacial-blue shadow powder, subtle slate cliffs — zero brown dirt).
 */
export function getThaiwooPlaySnowTexture(): THREE.CanvasTexture {
  if (cachedPlaySnowTexture) return cachedPlaySnowTexture;

  const W = 1024;
  const H = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(W, H);
  const data = img.data;
  const n = new THREE.Vector3();
  const sunDir = new THREE.Vector3(0.58, 0.56, 0.59).normalize();

  for (let py = 0; py < H; py++) {
    const v = py / (H - 1);
    const z = GRID.minZ + v * GRID_SPAN_Z;
    for (let px = 0; px < W; px++) {
      const u = px / (W - 1);
      const x = GRID.minX + u * GRID_SPAN_X;
      const elev = sampleElevation(x, z);
      sampleNormal(x, z, n);

      const dot = Math.max(0.12, Math.min(1, n.dot(sunDir)));
      const shade = Math.pow(dot, 0.85);
      const slope = 1 - n.y;
      const drift = valueNoise2D(px * 0.09, py * 0.09) * 0.5 + valueNoise2D(px * 0.24, py * 0.24) * 0.5;

      // Pure winter snow: luminous glacial blue in shade -> bright sunlit alabaster on crests
      let r = 208 + shade * 45 + (drift - 0.5) * 6;
      let g = 224 + shade * 30 + (drift - 0.5) * 5;
      let b = 244 + shade * 11 + (drift - 0.5) * 3;

      // Steep alpine rock outcrops strictly on sheer cliffs
      if (slope > 0.22 && elev > 1945) {
        const rockW = Math.min(0.72, (slope - 0.22) * 4.5) * smoothEdge(0.35, 0.68, drift);
        const rr = 108 + shade * 42;
        const rg = 118 + shade * 42;
        const rb = 136 + shade * 40;
        r = r * (1 - rockW) + rr * rockW;
        g = g * (1 - rockW) + rg * rockW;
        b = b * (1 - rockW) + rb * rockW;
      }

      const idx = (py * W + px) * 4;
      data[idx] = Math.max(0, Math.min(255, r));
      data[idx + 1] = Math.max(0, Math.min(255, g));
      data[idx + 2] = Math.max(0, Math.min(255, b));
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const toPx = (x: number, z: number): [number, number] => [
    ((x - GRID.minX) / GRID_SPAN_X) * W,
    ((z - GRID.minZ) / GRID_SPAN_Z) * H,
  ];
  const pxPerMeter = W / GRID_SPAN_X;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const ct of COMPILED_TRAILS) {
    const trailW = Math.max(10, ct.halfWidth * 2 * pxPerMeter);
    ctx.beginPath();
    ct.samples.forEach((s, idx) => {
      const [px, py] = toPx(s.x, s.z);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    // Subtle groomed berm edge
    ctx.strokeStyle = 'rgba(186, 214, 248, 0.34)';
    ctx.lineWidth = trailW + 6;
    ctx.stroke();

    // Bright groomed piste surface (4G ice track has crisp glacier-blue sheen)
    ctx.strokeStyle =
      ct.data.code === '4G' ? 'rgba(222, 245, 255, 0.96)' : 'rgba(250, 252, 255, 0.95)';
    ctx.lineWidth = trailW;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  cachedPlaySnowTexture = tex;
  return tex;
}

function smoothEdge(a: number, b: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a || 1)));
  return t * t * (3 - 2 * t);
}

/**
 * Generates & caches 512x512 piste control map for Play Mode snow shader:
 * R = groomed intensity [0..1], G = downhill tangent X (0.5+0.5*tx), B = downhill tangent Z (0.5+0.5*tz)
 */
export function getThaiwooPisteMaskTexture(): THREE.CanvasTexture {
  if (cachedPisteMaskTexture) return cachedPisteMaskTexture;

  const S = 512;
  const toPx = (x: number, z: number): [number, number] => [
    ((x - GRID.minX) / GRID_SPAN_X) * S,
    ((z - GRID.minZ) / GRID_SPAN_Z) * S,
  ];
  const pxPerM = S / GRID_SPAN_X;

  // Tangent canvas (expanded width so edges inherit valid trail flow direction)
  const tanCanvas = document.createElement('canvas');
  tanCanvas.width = S;
  tanCanvas.height = S;
  const tctx = tanCanvas.getContext('2d')!;
  tctx.fillStyle = 'rgb(128, 255, 0)';
  tctx.fillRect(0, 0, S, S);
  tctx.lineCap = 'round';
  tctx.lineJoin = 'round';

  for (const ct of COMPILED_TRAILS) {
    const w = Math.max(10, (ct.halfWidth * 2 + 16) * pxPerM);
    tctx.lineWidth = w;
    for (let i = 0; i < ct.samples.length - 1; i++) {
      const s0 = ct.samples[i];
      const s1 = ct.samples[i + 1];
      const [x0, y0] = toPx(s0.x, s0.z);
      const [x1, y1] = toPx(s1.x, s1.z);
      const r = Math.round((s0.tx * 0.5 + 0.5) * 255);
      const g = Math.round((s0.tz * 0.5 + 0.5) * 255);
      tctx.strokeStyle = `rgb(${r}, ${g}, 0)`;
      tctx.beginPath();
      tctx.moveTo(x0, y0);
      tctx.lineTo(x1, y1);
      tctx.stroke();
    }
  }

  // Groomed weight canvas (with soft shoulder feather)
  const wCanvas = document.createElement('canvas');
  wCanvas.width = S;
  wCanvas.height = S;
  const wctx = wCanvas.getContext('2d')!;
  wctx.fillStyle = '#000000';
  wctx.fillRect(0, 0, S, S);
  wctx.lineCap = 'round';
  wctx.lineJoin = 'round';
  wctx.strokeStyle = '#ffffff';
  for (const ct of COMPILED_TRAILS) {
    wctx.lineWidth = Math.max(8, ct.halfWidth * 2 * pxPerM);
    wctx.beginPath();
    ct.samples.forEach((s, idx) => {
      const [px, py] = toPx(s.x, s.z);
      if (idx === 0) wctx.moveTo(px, py);
      else wctx.lineTo(px, py);
    });
    wctx.stroke();
  }

  const wBlur = document.createElement('canvas');
  wBlur.width = S;
  wBlur.height = S;
  const wbctx = wBlur.getContext('2d')!;
  wbctx.filter = 'blur(2.5px)';
  wbctx.drawImage(wCanvas, 0, 0);

  const wData = wbctx.getImageData(0, 0, S, S).data;
  const tData = tctx.getImageData(0, 0, S, S).data;
  const outCanvas = document.createElement('canvas');
  outCanvas.width = S;
  outCanvas.height = S;
  const octx = outCanvas.getContext('2d')!;
  const outImg = octx.createImageData(S, S);
  const od = outImg.data;

  for (let i = 0; i < S * S; i++) {
    const p = i * 4;
    od[p] = wData[p];
    od[p + 1] = tData[p];
    od[p + 2] = tData[p + 1];
    od[p + 3] = 255;
  }
  octx.putImageData(outImg, 0, 0);

  const tex = new THREE.CanvasTexture(outCanvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  cachedPisteMaskTexture = tex;
  return tex;
}

export interface TreePlacement {
  x: number;
  y: number;
  z: number;
  scale: number;
  species: 'pine' | 'birch' | 'larch';
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let cachedTrees: TreePlacement[] | null = null;

/** Generates up to 3,200 volumetric Chongli pine, golden birch & autumn larch trees clear of pistes/lifts */
export function getThaiwooTrees(): TreePlacement[] {
  if (cachedTrees) return cachedTrees;
  const rand = mulberry32(2160);
  const trees: TreePlacement[] = [];

  for (let attempt = 0; attempt < 11000 && trees.length < 3200; attempt++) {
    const x = GRID.minX + 68 + rand() * (GRID_SPAN_X - 136);
    const z = GRID.minZ + 68 + rand() * (GRID_SPAN_Z - 136);
    const elev = sampleElevation(x, z);
    if (elev > 2126) continue;

    // Exclude Great Wall ridge line
    let nearWall = false;
    for (let i = 1; i < GREAT_WALL_RIDGE_XZ.length; i++) {
      const d = distToSegment(
        x,
        z,
        GREAT_WALL_RIDGE_XZ[i - 1][0],
        GREAT_WALL_RIDGE_XZ[i - 1][1],
        GREAT_WALL_RIDGE_XZ[i][0],
        GREAT_WALL_RIDGE_XZ[i][1]
      );
      if (d < 32) {
        nearWall = true;
        break;
      }
    }
    if (nearWall) continue;

    // Exclude terrain parks, Kids Tubing & snow beaches
    if (Math.hypot(x - INBOW_PARK_CENTER.x, z - INBOW_PARK_CENTER.z) < 82) continue;
    if (Math.hypot(x - DAOQU_PARK_CENTER.x, z - DAOQU_PARK_CENTER.z) < 88) continue;
    if (Math.hypot(x - 398, z - 865) < 62) continue;

    let blocked = false;
    for (const lm of thaiwooMountain.landmarks) {
      if (lm.kind === 'freeride_zone') continue;
      const clearR = lm.kind === 'base_village' ? 145 : lm.kind === 'second_beach' ? 82 : 60;
      if (Math.hypot(x - lm.position.x, z - lm.position.z) < clearR) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;

    for (const ct of COMPILED_TRAILS) {
      const pad = ct.halfWidth + 9;
      if (
        x < ct.aabb.minX - pad ||
        x > ct.aabb.maxX + pad ||
        z < ct.aabb.minZ - pad ||
        z > ct.aabb.maxZ + pad
      ) {
        continue;
      }
      if (minDistanceToPolyline(x, z, ct.data.points) < pad) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;

    for (const lift of thaiwooMountain.lifts) {
      if (minDistanceToPolyline(x, z, lift.points) < 22) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;

    for (const mc of thaiwooMountain.magicCarpets) {
      if (minDistanceToPolyline(x, z, mc.points) < 34) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;

    let species: 'pine' | 'birch' | 'larch';
    if (isInsideFreerideBowl(x, z)) {
      species = 'larch';
    } else {
      const groveNoise = valueNoise2D(x * 0.008, z * 0.008);
      if (elev < 1940) {
        species = groveNoise > 0.45 ? 'birch' : 'pine';
      } else {
        species = groveNoise > 0.72 ? 'birch' : 'pine';
      }
    }

    trees.push({
      x,
      y: elev - BASE_ELEVATION,
      z,
      scale: 0.8 + rand() * 0.72,
      species,
    });
  }

  cachedTrees = trees;
  return trees;
}
