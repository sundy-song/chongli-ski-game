import {
  NEUTRAL_FEEL,
  type AlpineTechnique,
  type SkiFeel,
} from './alpineSki.ts';

/**
 * 自信（纵轴）对认知（横轴）。阶段由滑行动作推进，手感跟着阶段变。
 * 纵轴数值就是自信：起步低，愚昧之巅最高，谷底最低，开悟后再落到平和。
 */
export interface MindStage {
  id: string;
  title: string;
  voice: string;
  cognition: number;
  confidence: number;
  suggest: AlpineTechnique;
}

export const MIND_STAGES: readonly MindStage[] = [
  { id: 'start', title: '起步', voice: '能刹住就行，滑雪很简单', cognition: 4, confidence: 18, suggest: 'snowplow' },
  { id: 'rise', title: '上升', voice: '初级道会转弯了，敢上中级道', cognition: 14, confidence: 46, suggest: 'half_snowplow' },
  { id: 'peak', title: '愚昧之巅', voice: '刹得住，也没摔，我已经会了', cognition: 28, confidence: 94, suggest: 'parallel' },
  { id: 'doubt', title: '下跌', voice: '视频发出去，都说好丑', cognition: 40, confidence: 50, suggest: 'parallel' },
  { id: 'valley', title: '谷底', voice: '回炉练犁式，又枯燥又难', cognition: 50, confidence: 12, suggest: 'snowplow' },
  { id: 'carve_try', title: '回升', voice: '开始试卡宾', cognition: 60, confidence: 40, suggest: 'carving' },
  { id: 'carve_dip', title: '小挫', voice: '卡宾好丑，雪感没长', cognition: 68, confidence: 26, suggest: 'carving' },
  { id: 'small_peak', title: '小峰', voice: '死磕卡宾姿态，或者改去搓雪', cognition: 76, confidence: 58, suggest: 'carving' },
  { id: 'skid_drop', title: '再跌', voice: '搓雪别扭，练得发闷', cognition: 84, confidence: 18, suggest: 'skidded_short' },
  { id: 'enlighten', title: '开悟', voice: '看破了，从犁式重新来', cognition: 93, confidence: 74, suggest: 'snowplow' },
  { id: 'calm', title: '化境', voice: '心态平和，知道自己知道', cognition: 100, confidence: 66, suggest: 'mogul' },
] as const;

export interface MindState {
  index: number;
  plowSec: number;
  movingSec: number;
  carveSec: number;
  skidSec: number;
  edgeCarveSec: number;
  lastSteer: number;
  turns: number;
  didExtend: boolean;
  didEdge: boolean;
  didReturnPlow: boolean;
  didCounter: boolean;
  mogulSec: number;
  voice: string;
}

export interface MindTickInput {
  dt: number;
  isSki: boolean;
  technique: AlpineTechnique;
  steer: number;
  brake: boolean;
  tuck: boolean;
  speed: number;
  crashed: boolean;
}

export interface MindTickResult {
  state: MindState;
  advanced: boolean;
  suggest: AlpineTechnique;
  voice: string;
  title: string;
  index: number;
  cognition: number;
  confidence: number;
  feel: SkiFeel;
  crashMul: number;
}

const STORAGE_KEY = 'chongli-alpine-mind-v1';

export function createMindState(index = 0): MindState {
  const clamped = Math.max(0, Math.min(MIND_STAGES.length - 1, index));
  return {
    index: clamped,
    plowSec: 0,
    movingSec: 0,
    carveSec: 0,
    skidSec: 0,
    edgeCarveSec: 0,
    lastSteer: 0,
    turns: 0,
    didExtend: false,
    didEdge: false,
    didReturnPlow: false,
    didCounter: false,
    mogulSec: 0,
    voice: MIND_STAGES[clamped].voice,
  };
}

export function loadMind(): MindState {
  if (typeof localStorage === 'undefined') return createMindState(0);
  const raw = Number(localStorage.getItem(STORAGE_KEY));
  if (!Number.isFinite(raw)) return createMindState(0);
  return createMindState(Math.floor(raw));
}

export function saveMind(state: MindState) {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, String(state.index));
}

function stageOf(state: MindState): MindStage {
  return MIND_STAGES[state.index] ?? MIND_STAGES[0];
}

function enter(index: number): MindState {
  return createMindState(index);
}

export function feelFor(state: MindState, technique: AlpineTechnique): { feel: SkiFeel; crashMul: number } {
  const id = stageOf(state).id;
  const feel: SkiFeel = { ...NEUTRAL_FEEL };
  let crashMul = 1;

  if (id === 'start') {
    if (technique === 'snowplow') {
      feel.brakeMul = 1.5;
      feel.dragMul = 0.82;
      feel.yawMul = 0.9;
    } else {
      feel.yawMul = 0.4;
      feel.dragMul = 1.75;
      feel.gripMul = 0.35;
    }
  } else if (id === 'rise') {
    if (technique === 'snowplow' || technique === 'half_snowplow') {
      feel.yawMul = 1.2;
      feel.brakeMul = 1.15;
    } else {
      feel.gripMul = 0.62;
    }
  } else if (id === 'peak') {
    feel.dragMul = 0.7;
    feel.gripMul = 1.18;
    feel.styleMul = 1.25;
    crashMul = 0.28;
  } else if (id === 'doubt') {
    feel.gripMul = 0.46;
    feel.dragMul = 1.35;
    feel.yawMul = 0.82;
    feel.styleMul = 0;
  } else if (id === 'valley') {
    if (technique === 'snowplow') {
      feel.dragMul = 1.9;
      feel.yawMul = 0.48;
      feel.brakeMul = 1.2;
      feel.styleMul = 0;
    } else {
      feel.gripMul = 0.3;
      feel.dragMul = 1.65;
      feel.styleMul = 0;
    }
  } else if (id === 'carve_try') {
    if (technique === 'carving') feel.gripMul = 0.88;
  } else if (id === 'carve_dip') {
    if (technique === 'carving') {
      feel.gripMul = 0.4;
      feel.dragMul = 1.45;
      feel.yawMul = 0.72;
      feel.styleMul = 0;
    }
  } else if (id === 'small_peak') {
    if (technique === 'carving') feel.gripMul = 1.16;
    if (technique === 'skidded_short') {
      feel.yawMul = 1.12;
      feel.dragMul = 0.88;
    }
  } else if (id === 'skid_drop') {
    if (technique === 'skidded_short') {
      feel.dragMul = 1.95;
      feel.yawMul = 0.58;
      feel.styleMul = 0;
    } else {
      feel.gripMul = 0.7;
    }
  } else if (id === 'enlighten') {
    if (technique === 'snowplow') {
      feel.dragMul = 1.02;
      feel.yawMul = 0.95;
    }
    if (state.didExtend && state.didEdge) feel.gripMul = 1.24;
  }

  return { feel, crashMul };
}

export function tickMind(state: MindState, input: MindTickInput): MindTickResult {
  if (!input.isSki) {
    const stage = stageOf(state);
    return {
      state,
      advanced: false,
      suggest: stage.suggest,
      voice: stage.voice,
      title: stage.title,
      index: state.index,
      cognition: stage.cognition,
      confidence: stage.confidence,
      feel: NEUTRAL_FEEL,
      crashMul: 1,
    };
  }

  const dt = Math.max(0, Math.min(0.05, input.dt));
  let next: MindState = { ...state, voice: state.voice };
  const moving = input.speed > 2 && !input.crashed;
  const drilling = input.speed > 0.55 && !input.crashed;
  if (moving) next.movingSec += dt;
  if (input.crashed && stageOf(state).id === 'peak') next.movingSec = 0;

  const sign = Math.abs(input.steer) > 0.35 ? Math.sign(input.steer) : 0;
  if (
    sign !== 0 &&
    next.lastSteer !== 0 &&
    sign !== next.lastSteer &&
    input.speed > 1.6
  ) {
    next.turns += 1;
  }
  if (sign !== 0) next.lastSteer = sign;

  const id = stageOf(state).id;
  if (id === 'start' && input.technique === 'snowplow' && drilling) {
    next.plowSec += dt + (input.brake ? dt : 0);
  }
  if (id === 'valley' && input.technique === 'snowplow' && drilling) next.plowSec += dt;
  if ((id === 'carve_try' || id === 'carve_dip') && input.technique === 'carving' && moving) {
    next.carveSec += dt;
  }
  if (id === 'small_peak' && drilling) {
    if (input.technique === 'carving' && Math.abs(input.steer) > 0.35) next.edgeCarveSec += dt;
    if (input.technique === 'skidded_short') next.skidSec += dt;
  }
  if (id === 'skid_drop' && input.technique === 'skidded_short' && input.speed > 1.4) {
    next.skidSec += dt;
  }
  if (id === 'enlighten') {
    if (input.technique === 'snowplow' && input.speed > 1.4) {
      next.didReturnPlow = true;
      next.plowSec += dt;
      next.voice = '从犁式重新来';
    }
    if (input.tuck && input.speed > 2 && input.technique !== 'snowplow') {
      next.didExtend = true;
      next.voice = '引伸';
    }
    if (Math.abs(input.steer) > 0.3 && input.speed > 2 && input.technique !== 'snowplow') {
      next.didEdge = true;
      next.voice = next.didExtend ? '引伸、用刃' : '用刃';
    }
    if (input.technique === 'carving' && Math.abs(input.steer) > 0.55 && input.speed > 2) {
      next.didCounter = true;
      next.voice = '反弓';
    }
  }
  if (id === 'calm' && input.technique === 'mogul' && input.speed > 3) {
    next.mogulSec += dt;
    if (next.mogulSec > 2) next.voice = '雪包也慢慢稳了';
  }
  if (id === 'small_peak') {
    if (next.skidSec > next.edgeCarveSec && next.skidSec > 0.4) next.voice = '不练卡宾了，去搓雪';
    else if (next.edgeCarveSec > 0.4) next.voice = '卡宾姿态顺了一点';
  }

  let advanced = false;
  if (id === 'start' && next.plowSec > 4) advanced = true;
  else if (id === 'rise' && next.turns >= 3) advanced = true;
  else if (id === 'peak' && next.movingSec > 6) advanced = true;
  else if (id === 'doubt' && next.movingSec > 5) advanced = true;
  else if (id === 'valley' && next.plowSec > 6) advanced = true;
  else if (id === 'carve_try' && next.carveSec > 3.5) advanced = true;
  else if (id === 'carve_dip' && next.carveSec > 3.5) advanced = true;
  else if (id === 'small_peak' && (next.edgeCarveSec > 2.5 || next.skidSec > 2)) advanced = true;
  else if (id === 'skid_drop' && next.skidSec > 5.5) advanced = true;
  else if (
    id === 'enlighten' &&
    next.didReturnPlow &&
    next.didExtend &&
    next.didEdge &&
    next.plowSec > 1.2
  ) {
    advanced = true;
  }

  if (advanced && next.index < MIND_STAGES.length - 1) {
    next = enter(next.index + 1);
  }

  const stage = stageOf(next);
  const applied = advanced ? stage.suggest : input.technique;
  const { feel, crashMul } = feelFor(next, applied);
  return {
    state: next,
    advanced,
    suggest: stage.suggest,
    voice: next.voice,
    title: stage.title,
    index: next.index,
    cognition: stage.cognition,
    confidence: stage.confidence,
    feel,
    crashMul,
  };
}
