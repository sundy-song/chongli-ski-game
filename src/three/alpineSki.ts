/**
 * 双板滑行：速度只来自坡面重力分量，草地/岩石不滑行，撞树会摔停。
 * 六种基本技术改变立刃、搓雪和刹车，不额外注入加速度。
 */

export type AlpineTechnique =
  | 'snowplow'
  | 'half_snowplow'
  | 'parallel'
  | 'carving'
  | 'skidded_short'
  | 'mogul';

export type SurfaceKind = 'groomed' | 'ice' | 'powder' | 'grass' | 'rock';

export interface AlpineTechniqueInfo {
  id: AlpineTechnique;
  key: string;
  label: string;
  hint: string;
}

export const ALPINE_TECHNIQUES: readonly AlpineTechniqueInfo[] = [
  { id: 'snowplow', key: '1', label: '犁式', hint: '双板内八，用板尾犁住雪面减速' },
  { id: 'half_snowplow', key: '2', label: '半犁式', hint: '外侧板板尾外展，板头仍然朝内' },
  { id: 'parallel', key: '3', label: '平行式', hint: '双板平行，转弯带一点搓雪' },
  { id: 'carving', key: '4', label: '卡宾', hint: '立刃走弧，尽量把速度留在坡上' },
  { id: 'skidded_short', key: '5', label: '搓雪小弯', hint: '连续短半径搓雪，主动卸速' },
  { id: 'mogul', key: '6', label: '蘑菇', hint: '屈伸吸收雪包，避免被包顶弹起' },
] as const;

const TECHNIQUE_ORDER: AlpineTechnique[] = ALPINE_TECHNIQUES.map((item) => item.id);

export const SURFACE_LABEL: Record<SurfaceKind, string> = {
  groomed: '压雪道',
  ice: '冰状雪',
  powder: '粉雪',
  grass: '草地',
  rock: '岩石',
};

export function techniqueInfo(id: AlpineTechnique): AlpineTechniqueInfo {
  return ALPINE_TECHNIQUES.find((item) => item.id === id) ?? ALPINE_TECHNIQUES[2];
}

export function techniqueFromKey(key: string): AlpineTechnique | null {
  const found = ALPINE_TECHNIQUES.find((item) => item.key === key);
  return found ? found.id : null;
}

export function cycleTechnique(current: AlpineTechnique, direction: 1 | -1): AlpineTechnique {
  const index = TECHNIQUE_ORDER.indexOf(current);
  const next = (index + direction + TECHNIQUE_ORDER.length) % TECHNIQUE_ORDER.length;
  return TECHNIQUE_ORDER[next];
}

/** 雪板相对身体的摆位：犁式内八、半犁单侧外展、卡宾立刃。 */
export function skiStancePose(technique: AlpineTechnique, steer: number) {
  const s = Math.max(-1, Math.min(1, steer));
  switch (technique) {
    case 'snowplow':
      // 正 yaw 把左板板头拨向身体中线，负 yaw 把右板板头拨向中线：内八，板尾分开。
      return { leftYaw: 0.52, rightYaw: -0.52, edge: s * 0.16, knee: 0.46, torso: 0.22, arm: 0.52 };
    case 'half_snowplow': {
      const stem = 0.44;
      const turningLeft = s > 0.18;
      const turningRight = s < -0.18;
      return {
        leftYaw: turningRight ? stem : turningLeft ? 0.05 : 0.22,
        rightYaw: turningLeft ? -stem : turningRight ? -0.05 : -0.22,
        edge: s * 0.24,
        knee: 0.36,
        torso: 0.16,
        arm: 0.6,
      };
    }
    case 'carving':
      return { leftYaw: 0.02, rightYaw: -0.02, edge: s * 0.66, knee: 0.4, torso: 0.3, arm: 0.88 };
    case 'skidded_short':
      return { leftYaw: -s * 0.22, rightYaw: -s * 0.22, edge: s * 0.12, knee: 0.5, torso: 0.14, arm: 0.76 };
    case 'mogul':
      return { leftYaw: -s * 0.08, rightYaw: -s * 0.08, edge: s * 0.22, knee: 0.55, torso: 0.2, arm: 0.64 };
    default:
      return { leftYaw: -s * 0.05, rightYaw: -s * 0.05, edge: s * 0.3, knee: 0.32, torso: 0.18, arm: 0.7 };
  }
}

/** 犁式绕靠近板头的点转，板尾张开、板头留在内侧。平行和卡宾不挪支点。 */
export function skiMountShift(technique: AlpineTechnique, yaw: number, footX: number): number {
  const wedge = technique === 'snowplow' || technique === 'half_snowplow';
  const pivot = wedge ? 0.52 : 0;
  return footX - Math.sin(yaw) * pivot;
}

const G = 9.81;

const SURFACE_MU: Record<SurfaceKind, number> = {
  groomed: 0.028,
  ice: 0.01,
  powder: 0.13,
  grass: 1.25,
  rock: 1.45,
};

const SURFACE_GRIP: Record<SurfaceKind, number> = {
  groomed: 1,
  ice: 0.4,
  powder: 0.48,
  grass: 0.06,
  rock: 0.04,
};

interface TechTune {
  yawRate: number;
  carveBySpeed: boolean;
  edgeRad: number;
  skid: number;
  extraMu: number;
  turnMu: number;
  drag: number;
  brakeMu: number;
}

const SKI_TUNE: Record<AlpineTechnique, TechTune> = {
  snowplow: { yawRate: 0.72, carveBySpeed: false, edgeRad: 0.2, skid: 0.58, extraMu: 0.11, turnMu: 0.05, drag: 0.026, brakeMu: 0.16 },
  half_snowplow: { yawRate: 0.9, carveBySpeed: false, edgeRad: 0.28, skid: 0.42, extraMu: 0.06, turnMu: 0.045, drag: 0.015, brakeMu: 0.16 },
  parallel: { yawRate: 1.05, carveBySpeed: false, edgeRad: 0.36, skid: 0.28, extraMu: 0.02, turnMu: 0.035, drag: 0.0072, brakeMu: 0.18 },
  carving: { yawRate: 0.95, carveBySpeed: true, edgeRad: 0.62, skid: 0.05, extraMu: 0.012, turnMu: 0.01, drag: 0.0046, brakeMu: 0.16 },
  skidded_short: { yawRate: 1.45, carveBySpeed: false, edgeRad: 0.18, skid: 0.76, extraMu: 0.03, turnMu: 0.14, drag: 0.012, brakeMu: 0.2 },
  mogul: { yawRate: 1.28, carveBySpeed: false, edgeRad: 0.32, skid: 0.38, extraMu: 0.035, turnMu: 0.06, drag: 0.0085, brakeMu: 0.18 },
};

const BOARD_TUNE: TechTune = {
  yawRate: 1.75,
  carveBySpeed: false,
  edgeRad: 0.4,
  skid: 0.2,
  extraMu: 0.018,
  turnMu: 0.03,
  drag: 0.0068,
  brakeMu: 0.18,
};

export interface SkiMotionState {
  vx: number;
  vz: number;
  yaw: number;
  lean: number;
}

export interface SkiFeel {
  yawMul: number;
  dragMul: number;
  gripMul: number;
  brakeMul: number;
  styleMul: number;
}

export const NEUTRAL_FEEL: SkiFeel = {
  yawMul: 1,
  dragMul: 1,
  gripMul: 1,
  brakeMul: 1,
  styleMul: 1,
};

export interface SkiEnv {
  dt: number;
  steer: number;
  tuck: boolean;
  brake: boolean;
  crashed: boolean;
  isSki: boolean;
  technique: AlpineTechnique;
  edgeGrip: number;
  agility: number;
  surface: SurfaceKind;
  gravityX: number;
  gravityZ: number;
  normalY: number;
  /** 0..1，雪包迎面的陡度 */
  mogul: number;
  feel?: SkiFeel;
}

export interface SkiStepResult extends SkiMotionState {
  speed: number;
  styleDelta: number;
  /** 雪包把人弹起时的向上速度，否则为 0 */
  pop: number;
  absorb: number;
}

/** 镜头用的航向平滑，走最短角，避免猛打方向时人被甩出画面。 */
export function dampYaw(current: number, target: number, dt: number, rate = 4.5): number {
  let delta = target - current;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  return current + delta * (1 - Math.exp(-rate * dt));
}

export function gravityFromNormal(nx: number, ny: number, nz: number, g = G): { x: number; z: number } {
  const y = Math.max(0.05, ny);
  return { x: g * nx * y, z: g * nz * y };
}

/** drop > 0 表示沿 +Z 下坡。加速度是 g·sinθ 在水平面上的投影，没有额外倍率。 */
export function gravityFromSlopeDrop(drop: number, run: number, g = G): { x: number; z: number; normalY: number } {
  const alpha = Math.atan2(drop, Math.max(0.25, run));
  return {
    x: 0,
    z: g * Math.sin(alpha) * Math.cos(alpha),
    normalY: Math.cos(alpha),
  };
}

function deadSurface(kind: SurfaceKind): boolean {
  return kind === 'grass' || kind === 'rock';
}

export function stepSkiMotion(state: SkiMotionState, env: SkiEnv): SkiStepResult {
  const dt = Math.max(0, Math.min(0.05, env.dt));
  const steer = env.crashed ? 0 : Math.max(-1, Math.min(1, env.steer));
  const tune = env.isSki ? SKI_TUNE[env.technique] : BOARD_TUNE;
  const edgeGrip = Math.max(0.35, env.edgeGrip);
  const agility = Math.max(0.35, env.agility);
  const normalY = Math.max(0.2, Math.min(1, env.normalY));

  let { vx, vz, yaw } = state;
  let lean = state.lean + (steer - state.lean) * (1 - Math.exp(-8 * dt));

  const feel = env.feel ?? NEUTRAL_FEEL;
  const techniqueMu = deadSurface(env.surface)
    ? 0
    : tune.extraMu +
      tune.turnMu * Math.abs(steer) +
      (env.brake ? tune.brakeMu * feel.brakeMul : 0);
  const mu = SURFACE_MU[env.surface] + techniqueMu;
  const holdAccel = mu * G * normalY;
  const gAccel = Math.hypot(env.gravityX, env.gravityZ);

  if (env.crashed) {
    const damp = Math.exp(-9 * dt);
    vx *= damp;
    vz *= damp;
    if (Math.hypot(vx, vz) < 0.25) {
      vx = 0;
      vz = 0;
    }
    return { vx, vz, yaw, lean, speed: Math.hypot(vx, vz), styleDelta: 0, pop: 0, absorb: 0 };
  }

  const speedBefore = Math.hypot(vx, vz);
  if (speedBefore < 0.45 && holdAccel >= gAccel) {
    vx = 0;
    vz = 0;
  } else {
    vx += env.gravityX * dt;
    vz += env.gravityZ * dt;

    let speed = Math.hypot(vx, vz);
    const frictionDrop = Math.min(speed, holdAccel * dt);
    if (speed > 1e-5) {
      const scale = (speed - frictionDrop) / speed;
      vx *= scale;
      vz *= scale;
      speed *= scale;
    }

    const tuckOk = env.tuck && env.isSki && env.technique !== 'snowplow' && env.technique !== 'half_snowplow';
    const tuckOkBoard = env.tuck && !env.isSki;
    const dragK = tune.drag * (tuckOk || tuckOkBoard ? 0.62 : 1) * feel.dragMul;
    const dragScale = Math.max(0, 1 - dragK * speed * dt);
    vx *= dragScale;
    vz *= dragScale;

    if (deadSurface(env.surface)) {
      const kill = Math.exp(-7.2 * dt);
      vx *= kill;
      vz *= kill;
      if (Math.hypot(vx, vz) < 0.35) {
        vx = 0;
        vz = 0;
      }
    }
  }

  const speed = Math.hypot(vx, vz);
  let yawRate = tune.yawRate * agility;
  if (tune.carveBySpeed && env.isSki) {
    const gate = Math.min(1, Math.max(0, (speed - 4) / 6));
    const carveOmega = (G * Math.tan(Math.min(1.05, tune.edgeRad * edgeGrip))) / Math.max(speed, 4);
    yawRate = tune.yawRate * (1 - gate) + carveOmega * gate;
  }
  const speedFactor = Math.min(1.05, Math.max(0.62, 8 / Math.max(speed, 2.8)));
  yawRate = Math.min(1.35, yawRate * speedFactor * feel.yawMul);
  if (deadSurface(env.surface)) yawRate *= 0.4;
  yaw += yawRate * steer * dt;

  const fwdX = Math.sin(yaw);
  const fwdZ = Math.cos(yaw);
  let skid = tune.skid;
  if (env.isSki && env.technique === 'carving') {
    const gate = Math.min(1, Math.max(0, (speed - 4) / 6));
    skid = 0.55 * (1 - gate) + tune.skid * gate;
  }
  if (env.brake) skid = Math.min(1, skid + 0.35);

  const spdNow = Math.hypot(vx, vz);
  if (spdNow > 0.2 && !deadSurface(env.surface)) {
    const grip = (1 - skid) * edgeGrip * SURFACE_GRIP[env.surface] * feel.gripMul;
    const align = 1 - Math.exp(-(0.35 + grip * 8) * dt);
    const targetVx = fwdX * spdNow;
    const targetVz = fwdZ * spdNow;
    vx += (targetVx - vx) * align;
    vz += (targetVz - vz) * align;

    const scrub = skid * Math.abs(steer) * (0.45 + tune.turnMu * 4) * dt;
    const after = Math.hypot(vx, vz);
    const kept = Math.max(0, after * (1 - Math.min(0.45, scrub)));
    if (after > 1e-5) {
      const scale = kept / after;
      vx *= scale;
      vz *= scale;
    }
  }

  let styleDelta = 0;
  let pop = 0;
  let absorb = 0;
  const finalSpeed = Math.hypot(vx, vz);
  const mogul = Math.max(0, Math.min(1, env.mogul));

  if (mogul > 0.4) {
    if (env.isSki && env.technique === 'mogul') {
      absorb = mogul;
      styleDelta += 16 * mogul * dt * Math.min(1.4, finalSpeed / 8);
      const keep = 1 - 0.06 * mogul * dt;
      vx *= keep;
      vz *= keep;
    } else if (finalSpeed > 6.5 && mogul > 0.72) {
      pop = 3.6 + finalSpeed * 0.07;
      vx *= 0.76;
      vz *= 0.76;
    } else {
      const keep = 1 - 0.4 * mogul * dt;
      vx *= keep;
      vz *= keep;
    }
  }

  const movingTurn = finalSpeed > 8 && Math.abs(steer) > 0.4 && !deadSurface(env.surface);
  if (env.isSki && movingTurn) {
    if (env.technique === 'carving' && (env.surface === 'groomed' || env.surface === 'ice')) {
      styleDelta += 20 * dt;
    } else if (env.technique === 'skidded_short') {
      styleDelta += 12 * dt;
    } else if (env.technique === 'parallel') {
      styleDelta += 6 * dt;
    }
  }
  styleDelta *= feel.styleMul;

  return {
    vx,
    vz,
    yaw,
    lean,
    speed: Math.hypot(vx, vz),
    styleDelta,
    pop,
    absorb,
  };
}

export interface TreePoint {
  x: number;
  z: number;
  scale: number;
}

export interface TreeIndex {
  cell: number;
  trees: TreePoint[];
  buckets: Map<string, number[]>;
}

export function buildTreeIndex(trees: TreePoint[], cell = 20): TreeIndex {
  const buckets = new Map<string, number[]>();
  trees.forEach((tree, index) => {
    const key = `${Math.floor(tree.x / cell)}|${Math.floor(tree.z / cell)}`;
    const bucket = buckets.get(key);
    if (bucket) bucket.push(index);
    else buckets.set(key, [index]);
  });
  return { cell, trees, buckets };
}

export interface TreeContact {
  x: number;
  z: number;
  scale: number;
  dist: number;
  radius: number;
}

/** 树干半径随缩放变化。擦到树干才算撞上，不会把整片树冠都当成墙。 */
export function queryTreeHit(index: TreeIndex, x: number, z: number, body = 0.4): TreeContact | null {
  const cx = Math.floor(x / index.cell);
  const cz = Math.floor(z / index.cell);
  let best: TreeContact | null = null;
  for (let ix = cx - 1; ix <= cx + 1; ix++) {
    for (let iz = cz - 1; iz <= cz + 1; iz++) {
      const bucket = index.buckets.get(`${ix}|${iz}`);
      if (!bucket) continue;
      for (const treeIndex of bucket) {
        const tree = index.trees[treeIndex];
        const dist = Math.hypot(x - tree.x, z - tree.z);
        const radius = body + Math.max(0.22, tree.scale * 0.42);
        if (dist < radius && (!best || dist < best.dist)) {
          best = { x: tree.x, z: tree.z, scale: tree.scale, dist, radius };
        }
      }
    }
  }
  return best;
}

export function separateFromTrunk(x: number, z: number, hit: TreeContact): { x: number; z: number } {
  const dx = x - hit.x;
  const dz = z - hit.z;
  const len = Math.hypot(dx, dz) || 1;
  return {
    x: hit.x + (dx / len) * hit.radius,
    z: hit.z + (dz / len) * hit.radius,
  };
}
