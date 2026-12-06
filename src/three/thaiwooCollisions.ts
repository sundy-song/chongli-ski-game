import * as THREE from 'three';
import {
  DAOQU_PARK_CENTER,
  GREAT_WALL_RIDGE_XZ,
  GRID,
  INBOW_PARK_CENTER,
  getThaiwooTrees,
  sampleLocalY,
  thaiwooMountain,
} from './thaiwooTerrain';

export type ObstacleKind =
  | 'tree'
  | 'pylon'
  | 'building'
  | 'wall'
  | 'tower'
  | 'rail'
  | 'pillar'
  | 'post'
  | 'boundary';

interface CircleCollider {
  id: number;
  x: number;
  z: number;
  r: number;
  kind: ObstacleKind;
  label: string;
  soft?: boolean;
}

interface BoxCollider {
  id: number;
  cx: number;
  cz: number;
  hx: number;
  hz: number;
  cosR: number;
  sinR: number;
  kind: 'building' | 'rail';
  label: string;
}

interface SegmentCollider {
  id: number;
  ax: number;
  az: number;
  bx: number;
  bz: number;
  halfW: number;
  kind: 'wall';
  label: string;
}

interface ParkKickerZone {
  id: number;
  cx: number;
  cz: number;
  hx: number;
  hz: number;
  cosR: number;
  sinR: number;
}

export interface ExtraCircleObstacle {
  x: number;
  z: number;
  r: number;
  kind?: ObstacleKind;
  label: string;
  soft?: boolean;
}

export interface CollisionResolution {
  x: number;
  z: number;
  vx: number;
  vz: number;
  hitKind: ObstacleKind | 'none';
  hitLabel: string;
  impactSeverity: number;
  hitKicker: boolean;
  onRail: boolean;
  brushedSoft: boolean;
}

const CELL_SIZE = 24;

interface SpatialWorldIndex {
  circleBuckets: Map<string, CircleCollider[]>;
  boxes: BoxCollider[];
  segments: SegmentCollider[];
  kickers: ParkKickerZone[];
}

let cachedIndex: SpatialWorldIndex | null = null;

function bucketKey(cx: number, cz: number): string {
  return `${cx},${cz}`;
}

function getWorldIndex(): SpatialWorldIndex {
  if (cachedIndex) return cachedIndex;

  const circleBuckets = new Map<string, CircleCollider[]>();
  const boxes: BoxCollider[] = [];
  const segments: SegmentCollider[] = [];
  const kickers: ParkKickerZone[] = [];
  let nextId = 1;

  const insertCircle = (c: CircleCollider) => {
    const minCx = Math.floor((c.x - c.r) / CELL_SIZE);
    const maxCx = Math.floor((c.x + c.r) / CELL_SIZE);
    const minCz = Math.floor((c.z - c.r) / CELL_SIZE);
    const maxCz = Math.floor((c.z + c.r) / CELL_SIZE);
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const key = bucketKey(cx, cz);
        let arr = circleBuckets.get(key);
        if (!arr) {
          arr = [];
          circleBuckets.set(key, arr);
        }
        arr.push(c);
      }
    }
  };

  // 1. Forest trunks matching ThaiwooWorldMesh Play mode (first 1,800 trees)
  const playTrees = getThaiwooTrees().slice(0, 1800);
  for (const t of playTrees) {
    const k = t.scale * 0.88;
    const r = Math.max(0.72, k * (t.species === 'birch' ? 0.58 : 0.92));
    insertCircle({
      id: nextId++,
      x: t.x,
      z: t.z,
      r,
      kind: 'tree',
      label:
        t.species === 'birch'
          ? '白桦树干'
          : t.species === 'larch'
            ? '落叶松'
            : '高山雪松',
    });
  }

  // 2. Lift pylons matching AnimatedLiftMesh CatmullRom tower placement
  for (const lift of thaiwooMountain.lifts) {
    const isGondola = lift.type === 'gondola';
    const towerH = isGondola ? 12 : 9;
    const pts = lift.points.map(
      (p) => new THREE.Vector3(p.x, sampleLocalY(p.x, p.z) + towerH, p.z)
    );
    const crv = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.2);
    const pylonCount = Math.max(5, Math.min(11, lift.points.length));
    for (let i = 0; i < pylonCount; i++) {
      const u = i / (pylonCount - 1);
      const pt = crv.getPointAt(u);
      insertCircle({
        id: nextId++,
        x: pt.x,
        z: pt.z,
        r: 1.35,
        kind: 'pylon',
        label: `${lift.code}缆车支架`,
      });
    }
  }

  // 3. Great Wall masonry segments + 5 Beacon Watchtowers
  const wallPts = GREAT_WALL_RIDGE_XZ.map(
    ([x, z]) => new THREE.Vector3(x, sampleLocalY(x, z), z)
  );
  const wallCurve = new THREE.CatmullRomCurve3(wallPts);
  for (const t of [0.02, 0.26, 0.5, 0.74, 0.98]) {
    const tw = wallCurve.getPointAt(t);
    insertCircle({
      id: nextId++,
      x: tw.x,
      z: tw.z,
      r: 6.2,
      kind: 'tower',
      label: '长城烽火台',
    });
  }
  for (let i = 1; i < GREAT_WALL_RIDGE_XZ.length; i++) {
    segments.push({
      id: nextId++,
      ax: GREAT_WALL_RIDGE_XZ[i - 1][0],
      az: GREAT_WALL_RIDGE_XZ[i - 1][1],
      bx: GREAT_WALL_RIDGE_XZ[i][0],
      bz: GREAT_WALL_RIDGE_XZ[i][1],
      halfW: 2.6,
      kind: 'wall',
      label: '古长城城墙',
    });
  }

  // 4. Lodges & European Base Village Chalets matching ThaiwooLandmarksMesh
  const addAxisBox = (
    cx: number,
    cz: number,
    hx: number,
    hz: number,
    kind: 'building' | 'rail',
    label: string,
    rotY = 0
  ) => {
    boxes.push({
      id: nextId++,
      cx,
      cz,
      hx,
      hz,
      cosR: Math.cos(-rotY),
      sinR: Math.sin(-rotY),
      kind,
      label,
    });
  };

  const summit = thaiwooMountain.landmarks.find((l) => l.kind === 'summit_lodge');
  if (summit) {
    addAxisBox(summit.position.x, summit.position.z, 24, 17, 'building', '2160峰顶餐厅');
    addAxisBox(summit.position.x - 34, summit.position.z - 8, 9, 9, 'building', '10索上站站房');
  }
  const mid = thaiwooMountain.landmarks.find((l) => l.kind === 'mid_lodge');
  if (mid) {
    addAxisBox(mid.position.x, mid.position.z, 14, 9, 'building', '4索中站餐厅');
    addAxisBox(mid.position.x + 18, mid.position.z - 4, 7, 8, 'building', '4索中站缆车站');
  }
  const beach2 = thaiwooMountain.landmarks.find((l) => l.kind === 'second_beach');
  if (beach2) {
    addAxisBox(beach2.position.x, beach2.position.z, 12, 8, 'building', '第二雪滩木屋');
  }

  const village = thaiwooMountain.landmarks.find((l) => l.kind === 'base_village');
  if (village) {
    const chalets = [
      { dx: -92, dz: -6, w: 28, d: 18 },
      { dx: -64, dz: 14, w: 30, d: 20 },
      { dx: -32, dz: 10, w: 26, d: 18 },
      { dx: 0, dz: 12, w: 46, d: 24 },
      { dx: 42, dz: 14, w: 30, d: 18 },
      { dx: 76, dz: 20, w: 26, d: 18 },
      { dx: -82, dz: 44, w: 26, d: 18 },
      { dx: -50, dz: 48, w: 32, d: 20 },
      { dx: -16, dz: 52, w: 28, d: 18 },
      { dx: 20, dz: 50, w: 34, d: 20 },
      { dx: 56, dz: 48, w: 28, d: 18 },
      { dx: 92, dz: 54, w: 30, d: 20 },
      { dx: -36, dz: 84, w: 32, d: 22 },
      { dx: 12, dz: 86, w: 36, d: 22 },
      { dx: 54, dz: 82, w: 28, d: 20 },
      { dx: 132, dz: 92, w: 42, d: 24 },
    ];
    for (const ch of chalets) {
      addAxisBox(
        village.position.x + ch.dx,
        village.position.z + ch.dz,
        ch.w * 0.5,
        ch.d * 0.5,
        'building',
        '太舞小镇建筑'
      );
    }
  }

  // 5. Official Terrain Park Kickers & Rails (INBOW & DAOQU)
  const parkCenters = [
    { ...INBOW_PARK_CENTER, rot: -0.2 },
    { ...DAOQU_PARK_CENTER, rot: 0.45 },
  ];
  for (const c of parkCenters) {
    [-42, -14, 14, 42].forEach((dz, i) => {
      const ox = c.x + dz * 0.22;
      const oz = c.z + dz;
      if (i % 2 === 0) {
        kickers.push({
          id: nextId++,
          cx: ox,
          cz: oz,
          hx: 4.5,
          hz: 5.2,
          cosR: Math.cos(-c.rot),
          sinR: Math.sin(-c.rot),
        });
      } else {
        addAxisBox(ox, oz, 0.95, 7.6, 'rail', '公园铁杆', c.rot);
      }
    });
  }

  cachedIndex = { circleBuckets, boxes, segments, kickers };
  return cachedIndex;
}

export function resolveThaiwooCollisions(params: {
  x: number;
  z: number;
  y: number;
  groundY: number;
  vx: number;
  vz: number;
  riderRadius?: number;
  extraCircles?: ExtraCircleObstacle[];
}): CollisionResolution {
  const idx = getWorldIndex();
  const riderR = params.riderRadius ?? 0.58;
  let x = params.x;
  let z = params.z;
  let vx = params.vx;
  let vz = params.vz;

  let bestSeverity = 0;
  let bestKind: ObstacleKind | 'none' = 'none';
  let bestLabel = '';
  let brushedSoft = false;
  let onRail = false;
  let hitKicker = false;

  const applyCirclePush = (
    ox: number,
    oz: number,
    orad: number,
    kind: ObstacleKind,
    label: string,
    soft = false
  ) => {
    const dx = x - ox;
    const dz = z - oz;
    const minDist = riderR + orad;
    const distSq = dx * dx + dz * dz;
    if (distSq >= minDist * minDist) return;

    const dist = Math.sqrt(distSq);
    let nx = 0;
    let nz = 1;
    if (dist > 1e-4) {
      nx = dx / dist;
      nz = dz / dist;
    } else {
      const spd = Math.hypot(vx, vz) || 1;
      nx = -vx / spd;
      nz = -vz / spd;
    }

    const pen = minDist - dist;
    x += nx * (pen + (soft ? 0.04 : 0.1));
    z += nz * (pen + (soft ? 0.04 : 0.1));

    const vn = vx * nx + vz * nz;
    if (vn < 0) {
      const impactMps = -vn;
      const restitution = soft ? 0.08 : 0.22;
      vx -= (1 + restitution) * vn * nx;
      vz -= (1 + restitution) * vn * nz;

      if (soft) {
        vx *= 0.9;
        vz *= 0.9;
        brushedSoft = true;
        if (bestSeverity < 0.22) {
          bestSeverity = 0.22;
          bestKind = kind;
          bestLabel = label;
        }
      } else {
        const sev = Math.max(0.16, Math.min(1, impactMps / 14));
        const speedScrub = impactMps < 5.2 ? 0.65 : Math.max(0.18, 0.42 - sev * 0.24);
        vx *= speedScrub;
        vz *= speedScrub;
        if (sev >= bestSeverity) {
          bestSeverity = sev;
          bestKind = kind;
          bestLabel = label;
        }
      }
    } else if (!soft && bestKind === 'none') {
      bestSeverity = Math.max(bestSeverity, 0.2);
      bestKind = kind;
      bestLabel = label;
    }
  };

  for (let pass = 0; pass < 2; pass++) {
    const seen = new Set<number>();
    const cellX = Math.floor(x / CELL_SIZE);
    const cellZ = Math.floor(z / CELL_SIZE);

    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const list = idx.circleBuckets.get(bucketKey(cellX + dx, cellZ + dz));
        if (!list) continue;
        for (const c of list) {
          if (seen.has(c.id)) continue;
          seen.add(c.id);
          applyCirclePush(c.x, c.z, c.r, c.kind, c.label, c.soft);
        }
      }
    }

    if (params.extraCircles) {
      for (const ec of params.extraCircles) {
        applyCirclePush(ec.x, ec.z, ec.r, ec.kind ?? 'pillar', ec.label, ec.soft);
      }
    }

    // OBB checks for buildings & terrain park rails
    for (const box of idx.boxes) {
      const relX = x - box.cx;
      const relZ = z - box.cz;
      if (Math.abs(relX) > box.hx + box.hz + 4 || Math.abs(relZ) > box.hx + box.hz + 4) {
        continue;
      }
      const lx = relX * box.cosR - relZ * box.sinR;
      const lz = relX * box.sinR + relZ * box.cosR;
      const clx = Math.max(-box.hx, Math.min(box.hx, lx));
      const clz = Math.max(-box.hz, Math.min(box.hz, lz));

      if (box.kind === 'rail') {
        const inRailFootprint = Math.abs(lx) <= box.hx + 0.35 && Math.abs(lz) <= box.hz;
        if (inRailFootprint && params.y > params.groundY + 0.35) {
          onRail = true;
          continue;
        }
      }

      const dlx = lx - clx;
      const dlz = lz - clz;
      const dSq = dlx * dlx + dlz * dlz;
      if (dSq < riderR * riderR) {
        const worldClosestX = box.cx + clx * box.cosR + clz * box.sinR;
        const worldClosestZ = box.cz - clx * box.sinR + clz * box.cosR;
        applyCirclePush(worldClosestX, worldClosestZ, 0.05, box.kind, box.label, false);
      }
    }

    // Great Wall segment capsules
    for (const seg of idx.segments) {
      const abx = seg.bx - seg.ax;
      const abz = seg.bz - seg.az;
      const len2 = abx * abx + abz * abz || 1;
      const t = Math.max(0, Math.min(1, ((x - seg.ax) * abx + (z - seg.az) * abz) / len2));
      const px = seg.ax + t * abx;
      const pz = seg.az + t * abz;
      applyCirclePush(px, pz, seg.halfW, seg.kind, seg.label, false);
    }

    // Mountain world boundaries
    const minX = GRID.minX + 45;
    const maxX = GRID.maxX - 45;
    const minZ = GRID.minZ + 45;
    const maxZ = GRID.maxZ - 45;
    if (x < minX) {
      x = minX;
      if (vx < 0) vx = -vx * 0.25;
      bestKind = 'boundary';
      bestLabel = '雪场安全边界';
      bestSeverity = Math.max(bestSeverity, 0.25);
    } else if (x > maxX) {
      x = maxX;
      if (vx > 0) vx = -vx * 0.25;
      bestKind = 'boundary';
      bestLabel = '雪场安全边界';
      bestSeverity = Math.max(bestSeverity, 0.25);
    }
    if (z < minZ) {
      z = minZ;
      if (vz < 0) vz = -vz * 0.25;
      bestKind = 'boundary';
      bestLabel = '雪场安全边界';
      bestSeverity = Math.max(bestSeverity, 0.25);
    } else if (z > maxZ) {
      z = maxZ;
      if (vz > 0) vz = -vz * 0.25;
      bestKind = 'boundary';
      bestLabel = '雪场安全边界';
      bestSeverity = Math.max(bestSeverity, 0.25);
    }
  }

  // Official terrain park kicker launch detection
  for (const k of idx.kickers) {
    const relX = x - k.cx;
    const relZ = z - k.cz;
    const lx = relX * k.cosR - relZ * k.sinR;
    const lz = relX * k.sinR + relZ * k.cosR;
    if (Math.abs(lx) <= k.hx && Math.abs(lz) <= k.hz) {
      hitKicker = true;
      break;
    }
  }

  return {
    x,
    z,
    vx,
    vz,
    hitKind: bestKind,
    hitLabel: bestLabel,
    impactSeverity: bestSeverity,
    hitKicker,
    onRail,
    brushedSoft,
  };
}
