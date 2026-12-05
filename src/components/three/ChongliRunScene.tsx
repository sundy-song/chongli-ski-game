import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { ChibiRiderModel } from './ChibiRiderModel';
import { useGameStore, type RunResult } from '../../store/useGameStore';
import { getGearById, getResortAndTrail } from '../../data/catalog';
import type { SkiResort, SkiTrail } from '../../types';
import {
  buildTreeIndex,
  dampYaw,
  gravityFromSlopeDrop,
  queryTreeHit,
  separateFromTrunk,
  stepSkiMotion,
  SURFACE_LABEL,
  techniqueInfo,
  type AlpineTechnique,
  type SurfaceKind,
} from '../../three/alpineSki';
import { createMindState, saveMind, tickMind, type MindState } from '../../three/alpineMindset';

export interface LiveHudState {
  speedKmh: number;
  distanceM: number;
  totalLengthM: number;
  altitudeM: number;
  elapsedSec: number;
  styleScore: number;
  tricksLanded: number;
  airborne: boolean;
  noticeText: string;
  currentTrailName?: string;
  mapU?: number;
  mapV?: number;
  techniqueId?: AlpineTechnique;
  techniqueLabel?: string;
  surfaceLabel?: string;
  downed?: boolean;
  mindIndex?: number;
  mindTitle?: string;
  mindVoice?: string;
  mindConfidence?: number;
  mindCognition?: number;
}

/** 可复现伪随机数生成器（确保每条崇礼雪道地形一致） */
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

interface TrailGeometryData {
  runLength: number;
  halfWidth: number;
  slopeTan: number;
  getCenterX: (z: number) => number;
  getGroundY: (z: number, x?: number) => number;
  gates: { id: number; x: number; z: number; passed: boolean; color: string }[];
  jumps: { id: number; x: number; z: number; triggered: boolean }[];
  trees: { x: number; y: number; z: number; scale: number; isBirch: boolean }[];
  posts: { x: number; y: number; z: number; isNightLight: boolean }[];
}

function buildTrailWorld(trail: SkiTrail): TrailGeometryData {
  const rand = mulberry32(trail.proceduralProfile.seed);
  // Compress ultra-long 3.5km trails slightly so a full exhilarating run takes ~35–75 seconds
  const runLength = Math.max(220, Math.min(1150, trail.lengthM * 0.55));
  const halfWidth = Math.max(9.5, Math.min(20, (trail.avgWidthM ?? 42) * 0.32));
  const slopeRad = THREE.MathUtils.degToRad(Math.max(6, Math.min(30, trail.avgSlopeDeg)));
  const slopeTan = Math.tan(slopeRad);

  const curviness = trail.proceduralProfile.curviness;
  const freq1 = 0.008 + rand() * 0.006;
  const freq2 = 0.02 + rand() * 0.01;
  const amp1 = 10 + curviness * 22;
  const amp2 = 3 + curviness * 8;
  const phase1 = rand() * Math.PI * 2;
  const phase2 = rand() * Math.PI * 2;

  const getCenterX = (z: number) => {
    const startRamp = Math.min(1, z / 55);
    return (
      startRamp *
      (Math.sin(z * freq1 + phase1) * amp1 + Math.cos(z * freq2 + phase2) * amp2)
    );
  };

  const undulation = trail.proceduralProfile.undulation;
  const isMogul = trail.features.includes('moguls');
  const getGroundY = (z: number, x?: number) => {
    const baseDrop = -z * slopeTan;
    const roller = Math.sin(z * 0.045) * (0.4 + undulation * 1.4);
    let y = baseDrop + roller;
    if (isMogul && x !== undefined) {
      const t = z / runLength;
      if (t > 0.2 && t < 0.8) {
        const env = Math.sin(((t - 0.2) / 0.6) * Math.PI);
        const center = getCenterX(z);
        y += Math.sin(z * 0.7) * Math.cos((x - center) * 0.5) * 0.62 * env;
      }
    }
    return y;
  };

  // Slalom gates (for carving flow & score)
  const gates: TrailGeometryData['gates'] = [];
  const gateStep = 44;
  let gid = 0;
  for (let z = 55; z < runLength - 40; z += gateStep) {
    const cx = getCenterX(z);
    const side = gid % 2 === 0 ? -1 : 1;
    const offset = side * (halfWidth * (0.28 + rand() * 0.28));
    gates.push({
      id: gid,
      x: cx + offset,
      z,
      passed: false,
      color: side === -1 ? '#ef4444' : '#38bdf8',
    });
    gid++;
  }

  // Park kickers / natural rollers
  const jumps: TrailGeometryData['jumps'] = [];
  const isPark = trail.difficulty === 'park' || trail.features.includes('terrain_park');
  const jumpStep = isPark ? 70 : 145;
  let jid = 0;
  for (let z = 85; z < runLength - 60; z += jumpStep) {
    const cx = getCenterX(z);
    const offset = (rand() - 0.5) * halfWidth * 0.8;
    jumps.push({ id: jid++, x: cx + offset, z, triggered: false });
  }

  // Chongli birch & pine trees bordering the slope
  const trees: TrailGeometryData['trees'] = [];
  const treeStep = Math.max(7, Math.round(16 - trail.proceduralProfile.treeDensity * 9));
  for (let z = 10; z < runLength + 40; z += treeStep) {
    const cx = getCenterX(z);
    const y = getGroundY(z);
    for (const side of [-1, 1]) {
      const dist = halfWidth + 2.6 + rand() * 11;
      trees.push({
        x: cx + side * dist,
        y,
        z: z + (rand() - 0.5) * 4,
        scale: 0.8 + rand() * 0.85,
        isBirch: rand() > 0.52,
      });
    }
  }

  // Edge markers & night floodlight poles
  const posts: TrailGeometryData['posts'] = [];
  const isNight = trail.proceduralProfile.defaultAtmosphere === 'night_floodlight';
  for (let z = 20; z < runLength; z += 28) {
    const cx = getCenterX(z);
    const y = getGroundY(z);
    posts.push({ x: cx - halfWidth - 0.8, y, z, isNightLight: isNight });
    posts.push({ x: cx + halfWidth + 0.8, y, z, isNightLight: isNight });
  }

  return {
    runLength,
    halfWidth,
    slopeTan,
    getCenterX,
    getGroundY,
    gates,
    jumps,
    trees,
    posts,
  };
}

/** 根据雪道参数生成连续 3D 雪道带状网格 */
function createSlopeRibbonGeometry(world: TrailGeometryData): THREE.BufferGeometry {
  const segZ = Math.floor(world.runLength / 4);
  const segX = 16;
  const totalWidth = world.halfWidth * 2 + 44; // Piste plus grass shoulders

  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  for (let iz = 0; iz <= segZ; iz++) {
    const z = (iz / segZ) * (world.runLength + 40) - 10;
    const cx = world.getCenterX(z);
    const baseY = world.getGroundY(z);

    for (let ix = 0; ix <= segX; ix++) {
      const u = ix / segX - 0.5; // -0.5 ~ 0.5
      const localX = u * totalWidth;
      const worldX = cx + localX;
      const distFromEdge = Math.max(0, Math.abs(localX) - world.halfWidth);
      const ground = world.getGroundY(z, worldX);
      const bankLift = distFromEdge > 0.2 ? Math.min(1.4, distFromEdge * 0.08) : 0;

      positions.push(worldX, ground + bankLift, z);

      if (distFromEdge > 1.15) {
        const tuft = ((iz * 5 + ix * 3) % 7) / 18;
        colors.push(0.28 + tuft, 0.45 + tuft * 0.35, 0.2);
      } else if (distFromEdge > 0.2) {
        colors.push(0.78, 0.86, 0.93);
      } else {
        const cord = Math.sin(z * 0.85) > 0 ? 0.97 : 0.9;
        const mogulShade = Math.abs(ground - baseY) > 0.16 ? 0.07 : 0;
        colors.push(cord - mogulShade, cord + 0.02 - mogulShade, 0.99);
      }
    }
  }

  const rowStride = segX + 1;
  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iz * rowStride + ix;
      const b = a + 1;
      const c = a + rowStride;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

interface SlopeGameLoopProps {
  resort: SkiResort;
  trail: SkiTrail;
  world: TrailGeometryData;
  firstPerson: boolean;
  controlInputRef: React.MutableRefObject<{
    left: boolean;
    right: boolean;
    steerAxis?: number;
    tuck: boolean;
    brake: boolean;
    jumpQueued: boolean;
    technique?: AlpineTechnique;
    mind?: MindState;
  }>;
  onHudUpdate: (hud: LiveHudState) => void;
  onFinish: (result: RunResult) => void;
}

const SlopeGameLoop: React.FC<SlopeGameLoopProps> = ({
  resort,
  trail,
  world,
  firstPerson,
  controlInputRef,
  onHudUpdate,
  onFinish,
}) => {
  const profile = useGameStore((s) => s.profile);
  const { camera } = useThree();

  const riderGroupRef = useRef<THREE.Group>(null);
  const keyLightRef = useRef<THREE.PointLight>(null);
  const [carveLeanState, setCarveLeanState] = useState(0);
  const [crouchState, setCrouchState] = useState(0);
  const [techniqueVis, setTechniqueVis] = useState<AlpineTechnique>(
    profile.discipline === 'ski' ? 'snowplow' : 'parallel'
  );
  const [downed, setDowned] = useState(false);
  const [mogulPump, setMogulPump] = useState(0);
  const treeIndex = useMemo(
    () => buildTreeIndex(world.trees.map((tree) => ({ x: tree.x, z: tree.z, scale: tree.scale }))),
    [world]
  );

  // Read optional gear performance modifiers
  const activeBoard = getGearById(
    profile.discipline === 'snowboard'
      ? profile.loadout.snowboardId
      : profile.loadout.skisId
  );
  const edgeGripMod = activeBoard?.specs.gameplayModifiers?.edgeGrip ?? 1.0;
  const agilityMod = activeBoard?.specs.gameplayModifiers?.popAgility ?? 1.0;

  // Mutable physics state (60fps ref, avoids React re-renders every frame)
  const phys = useRef({
    x: world.getCenterX(0),
    y: world.getGroundY(0),
    z: 0,
    vx: 0,
    vy: 0,
    vz: 2.2,
    yaw: 0,
    camYaw: 0,
    airborne: false,
    spinAngle: 0,
    airTrickAwarded: false,
    elapsed: 0,
    topSpeedKmh: 0,
    styleScore: 0,
    tricksLanded: 0,
    finished: false,
    noticeText: `欢迎来到${resort.name} · ${trail.name}`,
    noticeTimer: 2.8,
    hudTimer: 0,
    lean: 0,
    crashTimer: 0,
    mogulLock: 0,
    surfaceKind: 'groomed' as SurfaceKind,
  });

  // Reset physics when trail changes
  useEffect(() => {
    phys.current = {
      x: world.getCenterX(0),
      y: world.getGroundY(0),
      z: 0,
      vx: 0,
      vy: 0,
      vz: 2.2,
      yaw: 0,
      camYaw: 0,
      airborne: false,
      spinAngle: 0,
      airTrickAwarded: false,
      elapsed: 0,
      topSpeedKmh: 0,
      styleScore: 0,
      tricksLanded: 0,
      finished: false,
      noticeText:
        profile.discipline === 'ski'
          ? '双板：1犁式 2半犁式 3平行式 4卡宾 5搓雪小弯 6蘑菇。草地和树都会让你停住'
          : `出发！${resort.name} · ${trail.name}`,
      noticeTimer: 3.2,
      hudTimer: 0,
      lean: 0,
      crashTimer: 0,
      mogulLock: 0,
      surfaceKind: 'groomed' as SurfaceKind,
    };
    world.gates.forEach((g) => (g.passed = false));
    world.jumps.forEach((j) => (j.triggered = false));
  }, [world, resort.name, trail.name, profile.discipline]);

  const slopeGeo = useMemo(() => createSlopeRibbonGeometry(world), [world]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const p = phys.current;
    const inp = controlInputRef.current;

    if (!p.finished) {
      p.elapsed += dt;

      const keySteer = (inp.left ? 1 : 0) - (inp.right ? 1 : 0);
      const steerDir = Math.max(-1, Math.min(1, keySteer + (inp.steerAxis ?? 0)));
      const isSki = profile.discipline === 'ski';
      if (!inp.mind) inp.mind = createMindState(0);
      let technique: AlpineTechnique = inp.technique ?? 'snowplow';
      const mind = tickMind(inp.mind, {
        dt,
        isSki,
        technique,
        steer: p.airborne ? steerDir * 0.35 : steerDir,
        brake: inp.brake,
        tuck: inp.tuck,
        speed: Math.hypot(p.vx, p.vz),
        crashed: p.crashTimer > 0,
      });
      if (mind.advanced) {
        technique = mind.suggest;
        inp.technique = mind.suggest;
        p.noticeText = mind.voice;
        p.noticeTimer = 2.6;
      } else if (mind.voice !== inp.mind.voice) {
        p.noticeText = mind.voice;
        p.noticeTimer = 1.6;
      }
      if (mind.index !== inp.mind.index) saveMind(mind.state);
      inp.mind = mind.state;
      if (p.crashTimer > 0) p.crashTimer = Math.max(0, p.crashTimer - dt);
      if (p.mogulLock > 0) p.mogulLock = Math.max(0, p.mogulLock - dt);

      const yForward = world.getGroundY(p.z + 2, p.x);
      const yBack = world.getGroundY(Math.max(0, p.z - 2), p.x);
      const gravity = gravityFromSlopeDrop(yBack - yForward, 4);
      const lateral = Math.abs(p.x - world.getCenterX(p.z));
      let surface: SurfaceKind = trail.features.includes('ice_track') ? 'ice' : 'groomed';
      if (lateral > world.halfWidth + 0.85) surface = 'grass';
      else if (lateral > world.halfWidth - 0.35) surface = 'powder';
      if (surface !== p.surfaceKind && p.noticeTimer <= 0.15) {
        if (surface === 'grass') {
          p.noticeText = '滑到草地了，雪板停住';
          p.noticeTimer = 1.6;
        } else if (p.surfaceKind === 'grass') {
          p.noticeText = `回到${SURFACE_LABEL[surface]}`;
          p.noticeTimer = 1.1;
        }
      }
      p.surfaceKind = surface;

      const progressNow = p.z / world.runLength;
      const mogul =
        trail.features.includes('moguls') && progressNow > 0.2 && progressNow < 0.8
          ? Math.abs(Math.sin(p.z * 0.7) * Math.cos((p.x - world.getCenterX(p.z)) * 0.5))
          : 0;
      const stepped = stepSkiMotion(
        { vx: p.vx, vz: p.vz, yaw: p.yaw, lean: p.lean },
        {
          dt,
          steer: p.airborne ? steerDir * 0.35 : steerDir,
          tuck: inp.tuck,
          brake: inp.brake,
          crashed: p.crashTimer > 0,
          isSki,
          technique,
          edgeGrip: edgeGripMod,
          agility: agilityMod,
          surface,
          gravityX: p.airborne ? 0 : gravity.x,
          gravityZ: p.airborne ? 0 : gravity.z,
          normalY: gravity.normalY,
          mogul: p.airborne || p.mogulLock > 0 ? 0 : mogul,
          feel: mind.feel,
        }
      );
      p.vx = stepped.vx;
      p.vz = stepped.vz;
      p.yaw = stepped.yaw;
      p.lean = stepped.lean;
      p.styleScore += stepped.styleDelta;
      if (stepped.pop > 0 && !p.airborne && p.crashTimer <= 0) {
        p.vy = stepped.pop * agilityMod;
        p.airborne = true;
        p.airTrickAwarded = false;
        p.mogulLock = 0.85;
        p.noticeText = '雪包把人弹起来了。蘑菇屈伸才能吸收';
        p.noticeTimer = 1.6;
      }

      // Jump / Ollie
      if (inp.jumpQueued) {
        inp.jumpQueued = false;
        if (!p.airborne) {
          p.vy = 6.8 * agilityMod;
          p.airborne = true;
          p.airTrickAwarded = false;
        }
      }

      // Advance position
      p.x += p.vx * dt;
      p.z += p.vz * dt;

      const cx = world.getCenterX(p.z);
      const maxLateral = world.halfWidth + 20;
      if (p.x > cx + maxLateral) {
        p.x = cx + maxLateral;
        p.vx = 0;
      } else if (p.x < cx - maxLateral) {
        p.x = cx - maxLateral;
        p.vx = 0;
      }

      if (!p.airborne && p.crashTimer <= 0) {
        const hit = queryTreeHit(treeIndex, p.x, p.z, 0.42);
        if (hit) {
          const pushed = separateFromTrunk(p.x, p.z, hit);
          p.x = pushed.x;
          p.z = pushed.z;
          const spd = Math.hypot(p.vx, p.vz);
          if (spd > 2.4) {
            p.crashTimer = 2.3 * mind.crashMul;
            p.vx *= 0.04;
            p.vz *= 0.04;
            p.styleScore = Math.max(0, p.styleScore - 200);
            p.noticeText = '撞上树干，人摔停了';
            p.noticeTimer = 2.2;
          } else {
            p.vx = 0;
            p.vz = 0;
            if (p.noticeTimer <= 0) {
              p.noticeText = '树干挡住了';
              p.noticeTimer = 1.1;
            }
          }
        }
      }

      // Vertical physics vs ground surface, including mogul bumps
      const groundY = world.getGroundY(p.z, p.x);

      // Check park kicker ramps
      for (const jump of world.jumps) {
        if (!jump.triggered && Math.abs(p.z - jump.z) < 3.2 && Math.abs(p.x - jump.x) < 3.4) {
          jump.triggered = true;
          p.vy = Math.max(p.vy, 9.6 * agilityMod);
          p.airborne = true;
          p.airTrickAwarded = false;
          p.noticeText = '飞跃跳台！空中抓板 +360° 炫技！';
          p.noticeTimer = 1.8;
        }
      }

      if (p.airborne) {
        p.vy -= 18.5 * dt;
        p.y += p.vy * dt;
        p.spinAngle += dt * 7.8;

        if (p.y <= groundY) {
          p.y = groundY;
          p.vy = 0;
          p.airborne = false;
          p.spinAngle = 0;
          if (!p.airTrickAwarded) {
            p.airTrickAwarded = true;
            p.tricksLanded += 1;
            p.styleScore += 350;
            p.noticeText = '稳稳落地！+350 风格分';
            p.noticeTimer = 1.5;
          }
        }
      } else {
        p.y = groundY;
        p.spinAngle = 0;
      }

      // Check slalom gate pass
      for (const gate of world.gates) {
        if (!gate.passed && p.z >= gate.z && p.z <= gate.z + 5) {
          if (Math.abs(p.x - gate.x) < 4.8) {
            gate.passed = true;
            p.styleScore += 150;
            p.noticeText = '完美旗门刻滑！+150';
            p.noticeTimer = 1.1;
          }
        }
      }

      const speedKmh = Math.hypot(p.vx, p.vz) * 3.6;
      if (speedKmh > p.topSpeedKmh) p.topSpeedKmh = speedKmh;

      if (p.noticeTimer > 0) {
        p.noticeTimer -= dt;
        if (p.noticeTimer <= 0) p.noticeText = '';
      }

      // Finish line check
      if (p.z >= world.runLength) {
        p.finished = true;
        onFinish({
          resortName: resort.name,
          trailName: trail.name,
          trailDifficulty: trail.difficulty,
          distanceM: trail.lengthM,
          elapsedSec: Number(p.elapsed.toFixed(1)),
          topSpeedKmh: Math.round(p.topSpeedKmh),
          styleScore: Math.round(p.styleScore),
          tricksLanded: p.tricksLanded,
        });
      }

      // Throttled HUD updates (~12Hz)
      p.hudTimer += dt;
      if (p.hudTimer >= 0.08) {
        p.hudTimer = 0;
        setCarveLeanState(p.lean);
        setCrouchState(inp.tuck ? 1 : 0);
        setTechniqueVis(technique);
        setDowned(p.crashTimer > 0);
        setMogulPump(stepped.absorb);
        const progress = Math.min(1, p.z / world.runLength);
        const topAlt = trail.topAltitudeM ?? resort.maxAltitudeM;
        const drop = trail.verticalDropM ?? Math.round(trail.lengthM * Math.sin(Math.atan(world.slopeTan)));
        onHudUpdate({
          speedKmh: Math.round(speedKmh),
          distanceM: Math.round(progress * trail.lengthM),
          totalLengthM: trail.lengthM,
          altitudeM: Math.round(topAlt - progress * drop),
          elapsedSec: p.elapsed,
          styleScore: Math.round(p.styleScore),
          tricksLanded: p.tricksLanded,
          airborne: p.airborne,
          noticeText: p.noticeText,
          techniqueId: technique,
          techniqueLabel: isSki ? techniqueInfo(technique).label : '单板',
          surfaceLabel: SURFACE_LABEL[p.surfaceKind],
          downed: p.crashTimer > 0,
          mindIndex: mind.index,
          mindTitle: mind.title,
          mindVoice: mind.voice,
          mindConfidence: mind.confidence,
          mindCognition: mind.cognition,
        });
      }
    }

    // Update Rider Mesh Transform
    if (riderGroupRef.current) {
      riderGroupRef.current.position.set(p.x, p.y, p.z);
      const ahead = world.getGroundY(p.z + 3, p.x);
      const slopePitch = Math.atan2(p.y - ahead, 3);
      const crashTilt = p.crashTimer > 0 ? 1.05 : 0;
      riderGroupRef.current.rotation.set(slopePitch + crashTilt, p.yaw + p.spinAngle, -p.lean * 0.18);
    }

    const persp = camera as THREE.PerspectiveCamera;
    const wantFov = firstPerson ? 68 : 42;
    if (Math.abs(persp.fov - wantFov) > 0.4) {
      persp.fov = wantFov;
      persp.updateProjectionMatrix();
    }
    p.camYaw = dampYaw(p.camYaw, p.yaw, dt, 4.2);
    const fwdX = Math.sin(p.camYaw);
    const fwdZ = Math.cos(p.camYaw);
    if (keyLightRef.current) {
      keyLightRef.current.position.set(p.x - fwdX * 1.4 + 1.6, p.y + 2.5, p.z - fwdZ * 1.4);
    }
    if (firstPerson) {
      camera.up.set(0, 1, 0);
      const eyeY = p.y + 1.42 * (profile.heightCm / 175);
      camera.position.set(p.x + fwdX * 0.15, eyeY, p.z + fwdZ * 0.15);
      camera.lookAt(p.x + fwdX * 16, p.y - world.slopeTan * 10 + 0.9, p.z + fwdZ * 16);
    } else {
      const roll = p.crashTimer > 0 ? 0.16 : -p.lean * 0.04;
      camera.up.set(Math.sin(roll), Math.cos(roll), 0);
      const desiredCamX = p.x - fwdX * 8.4;
      const desiredCamY = p.y + 4.15 + (p.airborne ? 0.7 : 0);
      const desiredCamZ = p.z - fwdZ * 8.4;
      camera.position.lerp(new THREE.Vector3(desiredCamX, desiredCamY, desiredCamZ), 0.2);
      camera.lookAt(p.x + fwdX * 6.5, p.y + 1.05, p.z + fwdZ * 6.5);
    }
  });

  const atm = trail.proceduralProfile.defaultAtmosphere;
  const skyColor =
    atm === 'night_floodlight'
      ? '#091124'
      : atm === 'golden_sunset'
        ? '#4c2a4f'
        : atm === 'light_snow'
          ? '#64748b'
          : '#2563eb';

  return (
    <>
      <color attach="background" args={[skyColor]} />
      <fog attach="fog" args={[skyColor, 48, 230]} />

      {/* Atmosphere Lighting */}
      {atm === 'night_floodlight' ? (
        <>
          <ambientLight intensity={0.5} color="#93c5fd" />
          <directionalLight position={[10, 35, 10]} intensity={1.3} color="#fef08a" />
        </>
      ) : atm === 'golden_sunset' ? (
        <>
          <ambientLight intensity={0.65} color="#fed7aa" />
          <directionalLight position={[25, 22, -10]} intensity={2.0} color="#fb923c" />
        </>
      ) : (
        <>
          <ambientLight intensity={0.55} color="#dbeafe" />
          <hemisphereLight args={['#e0f2fe', '#3f6212', 0.45]} />
          <directionalLight position={[18, 36, 12]} intensity={1.85} color="#fffbeb" />
          <directionalLight position={[-14, 10, -8]} intensity={0.45} color="#7dd3fc" />
        </>
      )}
      <pointLight ref={keyLightRef} intensity={0.9} distance={12} color="#fffaf0" />

      {/* Groomed Ski Slope Ribbon */}
      <mesh geometry={slopeGeo} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.86} metalness={0.04} />
      </mesh>

      {/* Slalom Gates */}
      {world.gates.map((g) => {
        const y = world.getGroundY(g.z);
        return (
          <group key={g.id} position={[g.x, y, g.z]}>
            <mesh position={[-2.2, 1.05, 0]}>
              <cylinderGeometry args={[0.06, 0.06, 2.1, 8]} />
              <meshStandardMaterial color={g.color} />
            </mesh>
            <mesh position={[2.2, 1.05, 0]}>
              <cylinderGeometry args={[0.06, 0.06, 2.1, 8]} />
              <meshStandardMaterial color={g.color} />
            </mesh>
            <mesh position={[0, 1.85, 0]}>
              <boxGeometry args={[4.4, 0.35, 0.06]} />
              <meshStandardMaterial
                color={g.color}
                emissive={g.color}
                emissiveIntensity={0.25}
              />
            </mesh>
          </group>
        );
      })}

      {/* Park Kicker Jumps */}
      {world.jumps.map((j) => {
        const y = world.getGroundY(j.z);
        return (
          <group key={j.id} position={[j.x, y, j.z]}>
            <mesh position={[0, 0.65, 0]} rotation={[0.28, 0, 0]}>
              <boxGeometry args={[5.5, 1.1, 5.8]} />
              <meshStandardMaterial color="#e0f2fe" roughness={0.85} />
            </mesh>
            {/* Bright orange lip markers */}
            {[-2.75, 2.75].map((ox, idx) => (
              <mesh key={idx} position={[ox, 1.25, 2.6]}>
                <boxGeometry args={[0.18, 0.75, 0.18]} />
                <meshStandardMaterial color="#f97316" emissive="#f97316" emissiveIntensity={0.4} />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* Chongli Birch & Pine Trees */}
      {world.trees.map((t, idx) => (
        <group key={idx} position={[t.x, t.y, t.z]} scale={[t.scale, t.scale, t.scale]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
            <circleGeometry args={[1.15, 8]} />
            <meshStandardMaterial color="#3f6212" roughness={1} />
          </mesh>
          <mesh position={[0, 1.15, 0]} castShadow>
            <cylinderGeometry args={[t.isBirch ? 0.11 : 0.16, t.isBirch ? 0.16 : 0.24, 2.3, 7]} />
            <meshStandardMaterial color={t.isBirch ? '#f8fafc' : '#5c4033'} roughness={0.9} />
          </mesh>
          {t.isBirch &&
            [0.4, 0.9, 1.4].map((hy) => (
              <mesh key={hy} position={[0.12, hy, 0]}>
                <boxGeometry args={[0.03, 0.08, 0.02]} />
                <meshStandardMaterial color="#1f2937" />
              </mesh>
            ))}
          <mesh position={[0, t.isBirch ? 3.1 : 2.9, 0]} castShadow>
            {t.isBirch ? (
              <dodecahedronGeometry args={[1.15, 0]} />
            ) : (
              <coneGeometry args={[1.35, 3.4, 7]} />
            )}
            <meshStandardMaterial color={t.isBirch ? '#c4a574' : '#1b4332'} roughness={0.9} flatShading />
          </mesh>
          <mesh position={[0, t.isBirch ? 4.3 : 4.35, 0]} castShadow>
            {t.isBirch ? (
              <dodecahedronGeometry args={[0.8, 0]} />
            ) : (
              <coneGeometry args={[0.85, 2.15, 7]} />
            )}
            <meshStandardMaterial color={t.isBirch ? '#e7d3a1' : '#dbeafe'} roughness={0.85} flatShading />
          </mesh>
        </group>
      ))}

      {[
        [-1, 0.18, 22],
        [1, 0.42, 30],
        [-1, 0.7, 16],
        [1, 0.92, 24],
      ].map(([side, zFrac, height], idx) => {
        const z = world.runLength * zFrac;
        const x = side * (world.halfWidth + 34);
        const y = world.getGroundY(z, x);
        return (
          <group key={`peak-${idx}`} position={[x, y, z]}>
            <mesh position={[0, height * 0.28, 0]} castShadow>
              <coneGeometry args={[height * 0.72, height * 0.7, 5]} />
              <meshStandardMaterial color="#78716c" flatShading roughness={0.95} />
            </mesh>
            <mesh position={[0, height * 0.62, 0]} castShadow>
              <coneGeometry args={[height * 0.46, height * 0.85, 5]} />
              <meshStandardMaterial color="#f8fafc" flatShading roughness={0.82} />
            </mesh>
          </group>
        );
      })}

      {/* Trail Edge Markers & Fulong Night Floodlights */}
      {world.posts.map((post, idx) => (
        <group key={idx} position={[post.x, post.y, post.z]}>
          <mesh position={[0, post.isNightLight ? 3.4 : 0.85, 0]}>
            <cylinderGeometry
              args={[0.07, 0.09, post.isNightLight ? 6.8 : 1.7, 6]}
            />
            <meshStandardMaterial
              color={post.isNightLight ? '#64748b' : '#f97316'}
              roughness={0.5}
            />
          </mesh>
          {post.isNightLight && (
            <mesh position={[0, 6.7, 0]}>
              <boxGeometry args={[0.9, 0.35, 0.45]} />
              <meshBasicMaterial color="#fef08a" />
            </mesh>
          )}
        </group>
      ))}

      {/* Finish Line Arch */}
      <group
        position={[
          world.getCenterX(world.runLength),
          world.getGroundY(world.runLength),
          world.runLength,
        ]}
      >
        {[-world.halfWidth * 0.7, world.halfWidth * 0.7].map((fx, idx) => (
          <mesh key={idx} position={[fx, 3.5, 0]}>
            <cylinderGeometry args={[0.32, 0.36, 7, 10]} />
            <meshStandardMaterial color="#f59e0b" />
          </mesh>
        ))}
        <mesh position={[0, 6.5, 0]}>
          <boxGeometry args={[world.halfWidth * 1.45, 1.4, 0.4]} />
          <meshStandardMaterial color="#0ea5e9" emissive="#0ea5e9" emissiveIntensity={0.35} />
        </mesh>
      </group>

      {/* Falling Snow Particles */}
      <Sparkles
        count={240}
        scale={[50, 35, 90]}
        position={[
          phys.current.x,
          phys.current.y + 8,
          phys.current.z + 25,
        ]}
        size={3.2}
        speed={1.2}
        opacity={0.7}
        color="#ffffff"
      />

      {/* Playable Chibi Rider wearing user's exact 3D real-brand outfit */}
      <group ref={riderGroupRef} visible={!firstPerson}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
          <circleGeometry args={[0.58, 18]} />
          <meshBasicMaterial color="#0f172a" transparent opacity={0.3} />
        </mesh>
        <ChibiRiderModel
          profile={profile}
          inGameMode
          carveLean={carveLeanState}
          crouchFactor={crouchState}
          alpineTechnique={techniqueVis}
          downed={downed}
          mogulPump={mogulPump}
        />
      </group>
    </>
  );
};

interface ChongliRunSceneProps {
  firstPerson: boolean;
  runNonce: number;
  controlInputRef: React.MutableRefObject<{
    left: boolean;
    right: boolean;
    steerAxis?: number;
    tuck: boolean;
    brake: boolean;
    jumpQueued: boolean;
    technique?: AlpineTechnique;
    mind?: MindState;
  }>;
  onHudUpdate: (hud: LiveHudState) => void;
  onFinish: (result: RunResult) => void;
}

export const ChongliRunScene: React.FC<ChongliRunSceneProps> = ({
  firstPerson,
  runNonce,
  controlInputRef,
  onHudUpdate,
  onFinish,
}) => {
  const selectedResortId = useGameStore((s) => s.selectedResortId);
  const selectedTrailId = useGameStore((s) => s.selectedTrailId);

  const { resort, trail } = useMemo(
    () => getResortAndTrail(selectedResortId, selectedTrailId),
    [selectedResortId, selectedTrailId]
  );

  const world = useMemo(() => buildTrailWorld(trail), [trail, runNonce]);

  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ fov: firstPerson ? 72 : 56, near: 0.1, far: 240 }}
      className="w-full h-full"
    >
      <SlopeGameLoop
        resort={resort}
        trail={trail}
        world={world}
        firstPerson={firstPerson}
        controlInputRef={controlInputRef}
        onHudUpdate={onHudUpdate}
        onFinish={onFinish}
      />
    </Canvas>
  );
};
