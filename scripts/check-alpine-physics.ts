import {
  buildTreeIndex,
  gravityFromSlopeDrop,
  queryTreeHit,
  stepSkiMotion,
  type AlpineTechnique,
  type SkiMotionState,
} from '../src/three/alpineSki.ts';

function simulate(
  technique: AlpineTechnique,
  slopeDeg: number,
  seconds: number,
  options: { tuck?: boolean; surface?: 'groomed' | 'grass' | 'ice'; brake?: boolean; steer?: number } = {}
): SkiMotionState & { speed: number } {
  const alpha = (slopeDeg * Math.PI) / 180;
  const drop = Math.sin(alpha) * 4;
  const run = Math.cos(alpha) * 4;
  const gravity = gravityFromSlopeDrop(drop, run);
  let state: SkiMotionState = { vx: 0, vz: 0.4, yaw: 0, lean: 0 };
  const dt = 1 / 60;
  let speed = 0;
  for (let t = 0; t < seconds; t += dt) {
    const step = stepSkiMotion(state, {
      dt,
      steer: options.steer ?? 0,
      tuck: options.tuck ?? false,
      brake: options.brake ?? false,
      crashed: false,
      isSki: true,
      technique,
      edgeGrip: 1,
      agility: 1,
      surface: options.surface ?? 'groomed',
      gravityX: gravity.x,
      gravityZ: gravity.z,
      normalY: gravity.normalY,
      mogul: 0,
    });
    state = step;
    speed = step.speed;
  }
  return { ...state, speed };
}

function assert(cond: boolean, message: string) {
  if (!cond) {
    console.error('FAIL', message);
    process.exitCode = 1;
  } else {
    console.log('ok', message);
  }
}

const flat = gravityFromSlopeDrop(0, 4);
let parked: SkiMotionState = { vx: 0, vz: 0, yaw: 0, lean: 0 };
for (let i = 0; i < 120; i++) {
  parked = stepSkiMotion(parked, {
    dt: 1 / 60,
    steer: 0,
    tuck: true,
    brake: false,
    crashed: false,
    isSki: true,
    technique: 'carving',
    edgeGrip: 1,
    agility: 1,
    surface: 'groomed',
    gravityX: flat.x,
    gravityZ: flat.z,
    normalY: flat.normalY,
    mogul: 0,
  });
}
assert(parked.vz < 0.2 && parked.vx < 0.2, `平地不会自己加速 (vz=${parked.vz.toFixed(3)})`);

let braking: SkiMotionState = { vx: 0, vz: 6, yaw: 0, lean: 0 };
for (let i = 0; i < 180; i++) {
  braking = stepSkiMotion(braking, {
    dt: 1 / 60,
    steer: 0,
    tuck: false,
    brake: true,
    crashed: false,
    isSki: true,
    technique: 'snowplow',
    edgeGrip: 1,
    agility: 1,
    surface: 'groomed',
    gravityX: 0,
    gravityZ: 0,
    normalY: 1,
    mogul: 0,
  });
}
assert(braking.vz < 1, `刹车后可以低于旧的 4.5m/s 下限 (vz=${braking.vz.toFixed(3)})`);

let grass: SkiMotionState = { vx: 0, vz: 16, yaw: 0, lean: 0 };
const steep = gravityFromSlopeDrop(Math.sin((28 * Math.PI) / 180) * 4, Math.cos((28 * Math.PI) / 180) * 4);
for (let i = 0; i < 90; i++) {
  grass = stepSkiMotion(grass, {
    dt: 1 / 60,
    steer: 0,
    tuck: true,
    brake: false,
    crashed: false,
    isSki: true,
    technique: 'carving',
    edgeGrip: 1,
    agility: 1,
    surface: 'grass',
    gravityX: steep.x,
    gravityZ: steep.z,
    normalY: steep.normalY,
    mogul: 0,
  });
}
assert(grass.speed === undefined || Math.hypot(grass.vx, grass.vz) < 0.4, `草地 1.5 秒内停住 (speed=${Math.hypot(grass.vx, grass.vz).toFixed(3)})`);

let grassHold: SkiMotionState = { vx: 0, vz: 0, yaw: 0, lean: 0 };
for (let i = 0; i < 180; i++) {
  grassHold = stepSkiMotion(grassHold, {
    dt: 1 / 60,
    steer: 0,
    tuck: true,
    brake: false,
    crashed: false,
    isSki: true,
    technique: 'parallel',
    edgeGrip: 1,
    agility: 1,
    surface: 'grass',
    gravityX: steep.x,
    gravityZ: steep.z,
    normalY: steep.normalY,
    mogul: 0,
  });
}
assert(Math.hypot(grassHold.vx, grassHold.vz) < 0.15, `陡坡草地也不会滑起来 (speed=${Math.hypot(grassHold.vx, grassHold.vz).toFixed(3)})`);

const carve = simulate('carving', 16, 8, { tuck: true });
const parallel = simulate('parallel', 16, 8);
const wedge = simulate('snowplow', 16, 8);
console.log(
  `speeds m/s carve=${carve.speed.toFixed(2)} parallel=${parallel.speed.toFixed(2)} snowplow=${wedge.speed.toFixed(2)}`
);
assert(carve.speed > parallel.speed && parallel.speed > wedge.speed, '同一坡度：卡宾收身 > 平行 > 犁式');
assert(wedge.speed > 2 && carve.speed < 40, '速度来自坡度阻力平衡，没有硬封顶也没有飞掉');
assert(carve.speed > 8, '中坡卡宾在 8 秒内能被坡度带起来');

const index = buildTreeIndex([
  { x: 10, z: 4, scale: 1 },
  { x: 40, z: 40, scale: 1.2 },
]);
const hit = queryTreeHit(index, 10.2, 4.1);
const miss = queryTreeHit(index, 18, 4);
assert(Boolean(hit) && hit!.dist < hit!.radius, '贴近树干判定为撞击');
assert(miss === null, '离开树干不算撞击');

if (process.exitCode) {
  process.exit(process.exitCode);
}
console.log('alpine physics checks passed');
