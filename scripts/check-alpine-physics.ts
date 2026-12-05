import {
  buildTreeIndex,
  gravityFromSlopeDrop,
  queryTreeHit,
  skiMountShift,
  skiStancePose,
  stepSkiMotion,
  type AlpineTechnique,
  type SkiMotionState,
} from '../src/three/alpineSki.ts';
import { createMindState, feelFor, MIND_STAGES, tickMind, type MindState } from '../src/three/alpineMindset.ts';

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

function skiEnds(technique: AlpineTechnique, yaw: number, footX: number, halfL = 0.7) {
  const mount = skiMountShift(technique, yaw, footX);
  return {
    tip: mount + Math.sin(yaw) * halfL,
    tail: mount + Math.sin(yaw) * -halfL,
  };
}

const plowPose = skiStancePose('snowplow', 0);
const plowLeft = skiEnds('snowplow', plowPose.leftYaw, -0.13);
const plowRight = skiEnds('snowplow', plowPose.rightYaw, 0.13);
const plowTip = Math.abs(plowRight.tip - plowLeft.tip);
const plowTail = Math.abs(plowRight.tail - plowLeft.tail);
assert(plowPose.leftYaw > 0.3 && plowPose.rightYaw < -0.3, '犁式板头朝身体中线');
assert(plowTip < plowTail * 0.35, `犁式板头比板尾拢 (tip=${plowTip.toFixed(3)} tail=${plowTail.toFixed(3)})`);
assert(plowLeft.tip > -0.12 && plowRight.tip < 0.12, '犁式板头靠近中线');
assert(plowLeft.tail < -0.45 && plowRight.tail > 0.45, '犁式板尾分开');

const halfStraight = skiStancePose('half_snowplow', 0);
const halfLeftEnd = skiEnds('half_snowplow', halfStraight.leftYaw, -0.13);
const halfRightEnd = skiEnds('half_snowplow', halfStraight.rightYaw, 0.13);
assert(
  Math.abs(halfRightEnd.tip - halfLeftEnd.tip) < Math.abs(halfRightEnd.tail - halfLeftEnd.tail),
  '直滑半犁式也是内八'
);
const halfTurn = skiStancePose('half_snowplow', 1);
const outside = skiEnds('half_snowplow', halfTurn.rightYaw, 0.13);
const inside = skiEnds('half_snowplow', halfTurn.leftYaw, -0.13);
assert(halfTurn.rightYaw < -0.35 && Math.abs(halfTurn.leftYaw) < 0.12, '左转只外展外侧板');
assert(outside.tail > 0.45 && outside.tip < 0.13, '外侧板板尾外展、板头仍朝内');
assert(Math.abs(inside.tip + 0.13) < 0.25, '内侧板接近平行');

const parallelPose = skiStancePose('parallel', 0.8);
assert(
  parallelPose.leftYaw < 0 && Math.abs(parallelPose.leftYaw - parallelPose.rightYaw) < 1e-6,
  '平行式两板同向'
);
assert(skiMountShift('parallel', parallelPose.leftYaw, -0.13) === -0.13, '平行式不绕板头转');
assert(skiMountShift('carving', 0.02, -0.13) === -0.13, '卡宾不绕板头转');
const carvingPose = skiStancePose('carving', 0.8);
assert(Math.abs(carvingPose.leftYaw) < 0.05 && Math.abs(carvingPose.rightYaw) < 0.05, '卡宾保持平行立刃');

const confidence = MIND_STAGES.map((stage) => stage.confidence);
const cognition = MIND_STAGES.map((stage) => stage.cognition);
assert(
  cognition.every((value, index) => index === 0 || value > cognition[index - 1]),
  '认知从左到右升高'
);
assert(confidence[2] > confidence[1] && confidence[1] > confidence[0], '自信升到愚昧之巅');
assert(confidence[4] < confidence[3] && confidence[4] < confidence[0], '谷底低于起步');
assert(confidence[5] > confidence[4] && confidence[6] < confidence[5] && confidence[7] > confidence[6], '回升、小挫、小峰');
assert(
  confidence[8] < confidence[7] && confidence[9] > confidence[8] && confidence[10] < confidence[9],
  '再跌之后开悟，再落到平和'
);

let mind: MindState = createMindState(0);
let tech: AlpineTechnique = 'snowplow';
function skate(
  frames: number,
  patch: { steer?: number; brake?: boolean; tuck?: boolean; speed?: number; crashed?: boolean } = {}
) {
  for (let i = 0; i < frames; i++) {
    const stepped = tickMind(mind, {
      dt: 1 / 60,
      isSki: true,
      technique: tech,
      steer: patch.steer ?? 0,
      brake: patch.brake ?? false,
      tuck: patch.tuck ?? false,
      speed: patch.speed ?? 5,
      crashed: patch.crashed ?? false,
    });
    mind = stepped.state;
    if (stepped.advanced) tech = stepped.suggest;
  }
}

skate(Math.ceil(4 * 60) + 3, { speed: 4 });
assert(mind.index === 1 && tech === 'half_snowplow', `起步之后上升并换成半犁式 (${mind.index})`);
for (const steer of [1, -1, 1, -1]) skate(6, { steer, speed: 5 });
assert(mind.index === 2 && tech === 'parallel', `换向之后到愚昧之巅 (${mind.index})`);
skate(Math.ceil(6 * 60) + 3, { speed: 9 });
assert(mind.index === 3, `没摔倒就跌下自信 (${mind.index} ${MIND_STAGES[mind.index]?.title})`);
assert(feelFor(createMindState(3), 'parallel').feel.styleMul === 0, '下跌时姿态分停掉');
skate(Math.ceil(5 * 60) + 3, { speed: 6 });
assert(mind.index === 4 && tech === 'snowplow', `谷底回到犁式 (${mind.index})`);
assert(feelFor(createMindState(4), 'snowplow').feel.dragMul > 1.6, '谷底犁式发闷');
skate(Math.ceil(6 * 60) + 3, { speed: 3 });
assert(mind.index === 5 && tech === 'carving', `开始试卡宾 (${mind.index})`);
skate(Math.ceil(3.5 * 60) + 3, { speed: 6 });
assert(mind.index === 6, `卡宾小挫 (${mind.index})`);
assert(feelFor(createMindState(6), 'carving').feel.gripMul < 0.5, '小挫时卡宾没有雪感');
skate(Math.ceil(3.5 * 60) + 3, { speed: 6 });
assert(mind.index === 7, `小峰 (${mind.index})`);
skate(Math.ceil(2.5 * 60) + 3, { speed: 5, steer: 0.8 });
assert(mind.index === 8 && tech === 'skidded_short', `再跌去搓雪 (${mind.index})`);
assert(feelFor(createMindState(8), 'skidded_short').feel.dragMul > 1.7, '搓雪练习发闷');
skate(Math.ceil(5.5 * 60) + 3, { speed: 3 });
assert(mind.index === 9 && tech === 'snowplow', `开悟回炉犁式 (${mind.index})`);
skate(Math.ceil(1.2 * 60) + 3, { speed: 3 });
tech = 'carving';
skate(30, { speed: 4, tuck: true, steer: 0.7 });
assert(mind.index === 10, `引伸、用刃之后化境 (${mind.index} ${mind.voice})`);
assert(feelFor(mind, 'mogul').feel.gripMul === 1 && feelFor(createMindState(2), 'parallel').crashMul < 0.4, '化境手感诚实，愚昧之巅摔得轻');

const knocked = tickMind(createMindState(2), {
  dt: 1 / 60,
  isSki: true,
  technique: 'parallel',
  steer: 0,
  brake: false,
  tuck: false,
  speed: 9,
  crashed: true,
});
assert(knocked.state.index === 2 && knocked.state.movingSec === 0, '愚昧之巅一摔，计时清掉');

if (process.exitCode) {
  process.exit(process.exitCode);
}
console.log('alpine physics checks passed');
