import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { RiderAvatar } from './RiderAvatar';
import { useGameStore, type RunResult } from '../../store/useGameStore';
import { getGearById, getResortAndTrail } from '../../data/catalog';
import { alpineAudio } from '../../audio/alpineAudio';
import type { SkiResort, SkiTrail } from '../../types';

export interface PlayControlInput {
  left: boolean;
  right: boolean;
  steerAxis?: number;
  tuck: boolean;
  brake: boolean;
  jumpQueued: boolean;
  dialActiveTurn?: boolean;
  turnAxis?: number;
  weightFwd?: number;
  dialActiveEdge?: boolean;
  edgeAxis?: number;
  edgeLeftKey?: boolean;
  edgeRightKey?: boolean;
}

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
  lensSplash?: number;
  skyLabel?: string;
  airTimeSec?: number;
  boardSlipDeg?: number;
  edgeAngleDeg?: number;
  comFwd?: number;
  comLat?: number;
  carveMode?: 'straight' | 'carve' | 'skid' | 'wedge' | 'air' | 'crash';
  wedgeFactor?: number;
  outsideLoadPct?: number;
  outsideSki?: 'left' | 'right' | 'both';
  backseatWarn?: boolean;
  impactFlash?: number;
  crashCount?: number;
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
  getGroundY: (z: number) => number;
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
  const getGroundY = (z: number) => {
    const baseDrop = -z * slopeTan;
    const roller = Math.sin(z * 0.045) * (0.4 + undulation * 1.4);
    return baseDrop + roller;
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
      const dist = halfWidth + 3.5 + rand() * 14;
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
  const segX = 6;
  const totalWidth = world.halfWidth * 2 + 28; // Include outer snow banks

  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  for (let iz = 0; iz <= segZ; iz++) {
    const z = (iz / segZ) * (world.runLength + 40) - 10;
    const cx = world.getCenterX(z);
    const gy = world.getGroundY(z);

    for (let ix = 0; ix <= segX; ix++) {
      const u = ix / segX - 0.5; // -0.5 ~ 0.5
      const localX = u * totalWidth;
      const distFromEdge = Math.max(0, Math.abs(localX) - world.halfWidth);
      // Slight raised snowbanks outside the groomed piste
      const bankLift = distFromEdge * 0.18;

      positions.push(cx + localX, gy + bankLift, z);

      // Subtle groomed corduroy stripe vs darker outer snowbank tint
      if (distFromEdge > 0.5) {
        colors.push(0.76, 0.83, 0.92);
      } else {
        const stripe = iz % 2 === 0 ? 0.96 : 0.92;
        colors.push(stripe, stripe + 0.02, 0.99);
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
  controlInputRef: React.MutableRefObject<PlayControlInput>;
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
  const [carveLeanState, setCarveLeanState] = useState(0);
  const [edgeAngleState, setEdgeAngleState] = useState(0);
  const [boardSlipState, setBoardSlipState] = useState(0);
  const [comFwdState, setComFwdState] = useState(0);
  const [wedgeState, setWedgeState] = useState(0);
  const [stumbleState, setStumbleState] = useState(0);
  const [crouchState, setCrouchState] = useState(0);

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
    vz: 8.5, // initial push-off m/s
    yaw: 0,
    airborne: false,
    spinAngle: 0,
    spinVel: 0,
    airOriginKicker: false,
    jumpAirTime: 0,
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
    edgeRad: 0,
    boardSlipRad: 0,
    comFwd: 0,
    comLat: 0,
    wedgeFactor: 0,
    outsideLoadPct: 50,
    outsideSki: 'both' as 'left' | 'right' | 'both',
    backseatWarn: false,
    stumbleTimer: 0,
    impactFlash: 0,
    cameraShake: 0,
    crashCount: 0,
    collisionCooldown: 0,
    carveMode: 'straight' as 'straight' | 'carve' | 'skid' | 'wedge' | 'air' | 'crash',
  });

  // Reset physics when trail changes
  useEffect(() => {
    phys.current = {
      x: world.getCenterX(0),
      y: world.getGroundY(0),
      z: 0,
      vx: 0,
      vy: 0,
      vz: 8.5,
      yaw: 0,
      airborne: false,
      spinAngle: 0,
      spinVel: 0,
      airOriginKicker: false,
      jumpAirTime: 0,
      airTrickAwarded: false,
      elapsed: 0,
      topSpeedKmh: 0,
      styleScore: 0,
      tricksLanded: 0,
      finished: false,
      noticeText: `出发！${resort.name} · ${trail.name}`,
      noticeTimer: 2.6,
      hudTimer: 0,
      lean: 0,
      edgeRad: 0,
      boardSlipRad: 0,
      comFwd: 0,
      comLat: 0,
      wedgeFactor: 0,
      outsideLoadPct: 50,
      outsideSki: 'both',
      backseatWarn: false,
      stumbleTimer: 0,
      impactFlash: 0,
      cameraShake: 0,
      crashCount: 0,
      collisionCooldown: 0,
      carveMode: 'straight',
    };
    world.gates.forEach((g) => (g.passed = false));
    world.jumps.forEach((j) => (j.triggered = false));
  }, [world, resort.name, trail.name]);

  const slopeGeo = useMemo(() => createSlopeRibbonGeometry(world), [world]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const p = phys.current;
    const inp = controlInputRef.current;
    const isSki = profile.discipline === 'ski';

    if (!p.finished) {
      p.elapsed += dt;
      p.stumbleTimer = Math.max(0, p.stumbleTimer - dt);
      p.impactFlash = Math.max(0, p.impactFlash - dt * 2.4);
      p.cameraShake = Math.max(0, p.cameraShake - dt * 2.8);
      p.collisionCooldown = Math.max(0, p.collisionCooldown - dt);

      const stumbling = p.stumbleTimer > 0;
      const ctrlScale = stumbling ? 0.35 : 1.0;

      const gravityAccel = 9.81 * Math.sin(Math.atan(world.slopeTan)) * 2.15;
      const maxBaseSpeed = 17 + trail.avgSlopeDeg * 0.92;
      const targetComFwd = Math.max(
        -1,
        Math.min(
          1,
          inp.dialActiveTurn
            ? (inp.weightFwd ?? 0)
            : (inp.tuck ? 0.9 : 0) - (inp.brake ? 0.88 : 0)
        )
      );
      const rawTurnSigned = Math.max(
        -1,
        Math.min(
          1,
          inp.dialActiveTurn
            ? (inp.turnAxis ?? 0)
            : (inp.right ? 1 : 0) - (inp.left ? 1 : 0) + (inp.steerAxis ?? 0)
        )
      );
      const turnSigned = rawTurnSigned * ctrlScale;
      p.comFwd = THREE.MathUtils.lerp(p.comFwd, targetComFwd, dt * 10);
      p.comLat = THREE.MathUtils.lerp(p.comLat, turnSigned, dt * 10);

      const rawBack = Math.max(0, -p.comFwd);
      const manualEdge = Boolean(inp.dialActiveEdge || inp.edgeLeftKey || inp.edgeRightKey);
      const wantsWedge =
        isSki && !p.airborne && !stumbling && rawBack > 0.24 && Math.abs(turnSigned) < 0.24 && !manualEdge;
      p.wedgeFactor = THREE.MathUtils.lerp(p.wedgeFactor, wantsWedge ? rawBack : 0, dt * 10);

      let targetEdgeRad = 0;
      if (wantsWedge) {
        targetEdgeRad = 0;
      } else if (inp.dialActiveEdge) {
        targetEdgeRad = (inp.edgeAxis ?? 0) * 1.08 * ctrlScale;
      } else if (inp.edgeLeftKey || inp.edgeRightKey) {
        targetEdgeRad = ((inp.edgeRightKey ? 1 : 0) - (inp.edgeLeftKey ? 1 : 0)) * 0.98 * ctrlScale;
      } else if (!p.airborne && !isSki && p.comFwd < -0.25 && Math.abs(turnSigned) < 0.14) {
        targetEdgeRad = 0.78 * (-p.comFwd);
      } else {
        targetEdgeRad = THREE.MathUtils.clamp(turnSigned * 0.88, -1.05, 1.05);
      }
      p.edgeRad = THREE.MathUtils.lerp(p.edgeRad, targetEdgeRad, dt * 10);
      p.lean = THREE.MathUtils.lerp(
        p.lean,
        THREE.MathUtils.clamp(turnSigned * 0.72 + (p.edgeRad / 1.08) * 0.35, -1, 1),
        dt * 10
      );

      // Forward heading & slip
      if (!p.airborne) {
        p.yaw = THREE.MathUtils.clamp(p.yaw - turnSigned * 2.1 * agilityMod * dt, -1.05, 1.05);
      }
      const fwdX = Math.sin(p.yaw);
      const fwdZ = Math.cos(p.yaw);
      const velYaw = Math.hypot(p.vx, p.vz) > 0.6 ? Math.atan2(p.vx, p.vz) : p.yaw;
      const rawSlip = Math.atan2(Math.sin(velYaw - p.yaw), Math.cos(velYaw - p.yaw));
      p.boardSlipRad = THREE.MathUtils.lerp(p.boardSlipRad, rawSlip, dt * 14);

      const tuckMult = p.comFwd > 0.15 ? 1 + p.comFwd * 0.28 : 1.0;
      p.vz += gravityAccel * tuckMult * dt;

      const curSpeed = Math.hypot(p.vx, p.vz);
      const edgeMag = Math.sin(Math.min(1.12, Math.abs(p.edgeRad)));
      const backseatWashout =
        isSki && !p.airborne && p.comFwd < -0.3 && curSpeed > 11 && Math.abs(turnSigned) > 0.35;
      p.backseatWarn = backseatWashout;

      const brakingCheck = isSki
        ? p.wedgeFactor > 0.22 || (rawBack > 0.25 && Math.abs(turnSigned) > 0.24)
        : rawBack > 0.22;

      if (!p.airborne) {
        if (isSki && p.wedgeFactor > 0.2) {
          p.vz *= Math.max(0.15, 1 - p.wedgeFactor * 2.75 * dt);
          p.vx = THREE.MathUtils.lerp(p.vx, fwdX * curSpeed, Math.min(1, dt * 2.2));
        } else {
          const shinMult = isSki
            ? p.comFwd > 0.15
              ? 1 + p.comFwd * 0.26
              : backseatWashout
                ? 0.65
                : 1.0
            : 1.0;
          const targetVx = (-turnSigned * (8.5 + curSpeed * 0.36) + (-p.edgeRad * 4.5)) * edgeGripMod * shinMult;
          p.vx = THREE.MathUtils.lerp(p.vx, targetVx, dt * (6.2 * agilityMod));
          if (brakingCheck) {
            p.vz *= Math.max(0.2, 1 - (0.6 + rawBack * 1.9) * dt);
          } else if (edgeMag > 0.25 && curSpeed > 11 && !backseatWashout) {
            p.styleScore += Math.round(16 * edgeMag * dt);
          }
        }

        if (!brakingCheck && !stumbling && p.vz < 3.4) {
          p.vz += (p.comFwd > 0.2 ? 5.0 : 3.0) * dt;
        }
      } else {
        // Ballistic air inertia (minimal aero drift)
        p.vx *= Math.max(0.85, 1 - 0.12 * dt);
        p.vz *= Math.max(0.85, 1 - 0.08 * dt);
      }

      if (brakingCheck) {
        p.vz = Math.max(0.8, p.vz);
      }
      p.vz = Math.min(maxBaseSpeed * tuckMult, p.vz);

      if (
        !isSki ||
        p.airborne ||
        p.wedgeFactor > 0.24 ||
        (Math.abs(p.edgeRad) < 0.08 && Math.abs(turnSigned) < 0.12)
      ) {
        p.outsideSki = 'both';
        p.outsideLoadPct = 50;
      } else {
        const steerNet = Math.abs(p.edgeRad) > 0.08 ? p.edgeRad : turnSigned;
        p.outsideSki = steerNet < 0 ? 'right' : 'left';
        p.outsideLoadPct = Math.round(
          50 + Math.min(44, (Math.abs(p.edgeRad) / 1.08) * 34 + Math.abs(turnSigned) * 12)
        );
      }

      if (p.airborne) {
        p.carveMode = 'air';
      } else if (stumbling && p.collisionCooldown > 0.1) {
        p.carveMode = 'crash';
      } else if (isSki && p.wedgeFactor > 0.22) {
        p.carveMode = 'wedge';
      } else if (brakingCheck && Math.abs(turnSigned) > 0.2) {
        p.carveMode = 'skid';
      } else if (edgeMag > 0.22 || Math.abs(turnSigned) > 0.18) {
        p.carveMode = 'carve';
      } else {
        p.carveMode = 'straight';
      }

      // Jump / Ollie (blocked during stumble recovery)
      if (inp.jumpQueued) {
        inp.jumpQueued = false;
        if (!p.airborne && !stumbling && curSpeed >= 1.8) {
          p.vy = 6.6 * agilityMod;
          p.airborne = true;
          p.airOriginKicker = false;
          p.jumpAirTime = 0;
          p.spinVel = 0;
          p.spinAngle = 0;
          p.airTrickAwarded = false;
        }
      }

      // Advance position
      p.x += p.vx * dt;
      p.z += p.vz * dt;

      // Solid collisions with Chongli slope-bordering trees & floodlight poles
      for (const t of world.trees) {
        if (Math.abs(p.z - t.z) > 4) continue;
        const dx = p.x - t.x;
        const dz = p.z - t.z;
        const minR = 0.55 * t.scale + 0.55;
        const d2 = dx * dx + dz * dz;
        if (d2 < minR * minR) {
          const d = Math.sqrt(d2) || 0.01;
          const nx = dx / d;
          const nz = dz / d;
          p.x = t.x + nx * (minR + 0.08);
          p.z = t.z + nz * (minR + 0.08);
          const vn = p.vx * nx + p.vz * nz;
          if (vn < 0) {
            p.vx -= 1.25 * vn * nx;
            p.vz -= 1.25 * vn * nz;
            p.vx *= 0.4;
            p.vz *= 0.4;
          }
          if (p.collisionCooldown <= 0) {
            p.collisionCooldown = 0.45;
            p.stumbleTimer = 0.65;
            p.impactFlash = 0.72;
            p.cameraShake = 0.48;
            p.crashCount += 1;
            p.carveMode = 'crash';
            alpineAudio.triggerCrashImpact(0.75);
            p.noticeText = '撞上雪道边松树！急停避障';
            p.noticeTimer = 1.6;
          }
        }
      }

      for (const post of world.posts) {
        if (Math.abs(p.z - post.z) > 2.5) continue;
        const dx = p.x - post.x;
        const dz = p.z - post.z;
        const minR = 0.7;
        const d2 = dx * dx + dz * dz;
        if (d2 < minR * minR) {
          const d = Math.sqrt(d2) || 0.01;
          p.x = post.x + (dx / d) * (minR + 0.05);
          p.z = post.z + (dz / d) * (minR + 0.05);
          p.vx *= 0.7;
          p.vz *= 0.7;
          if (p.collisionCooldown <= 0) {
            p.collisionCooldown = 0.4;
            p.cameraShake = 0.2;
            alpineAudio.triggerCrashImpact(0.35);
            p.noticeText = '擦碰雪道边界杆 · 注意控线';
            p.noticeTimer = 1.2;
          }
        }
      }

      // Hard snowbank corridor boundary
      const cx = world.getCenterX(p.z);
      const maxLateral = world.halfWidth + 1.5;
      if (p.x > cx + maxLateral) {
        p.x = cx + maxLateral;
        p.vx *= -0.25;
        p.vz *= 0.86;
      } else if (p.x < cx - maxLateral) {
        p.x = cx - maxLateral;
        p.vx *= -0.25;
        p.vz *= 0.86;
      }

      // Vertical physics vs ground surface
      const groundY = world.getGroundY(p.z);

      // Check park kicker ramps
      for (const jump of world.jumps) {
        if (!jump.triggered && Math.abs(p.z - jump.z) < 3.2 && Math.abs(p.x - jump.x) < 3.4) {
          jump.triggered = true;
          p.vy = Math.max(p.vy, 9.6 * agilityMod);
          p.airborne = true;
          p.airOriginKicker = true;
          p.jumpAirTime = 0;
          p.spinVel = 0;
          p.spinAngle = 0;
          p.airTrickAwarded = false;
          p.noticeText = '飞跃跳台！按 A/D 空中转体抓板';
          p.noticeTimer = 1.8;
        }
      }

      if (p.airborne) {
        p.jumpAirTime += dt;
        p.vy -= 18.5 * dt;
        p.y += p.vy * dt;
        const targetSpin =
          Math.abs(rawTurnSigned) > 0.18 ? -rawTurnSigned * 7.2 : p.airOriginKicker ? 6.4 : 0;
        p.spinVel = THREE.MathUtils.lerp(p.spinVel, targetSpin, dt * 6);
        p.spinAngle += p.spinVel * dt;

        if (p.y <= groundY) {
          p.y = groundY;
          p.vy = 0;
          p.airborne = false;
          const spinErr = Math.abs(Math.atan2(Math.sin(p.spinAngle), Math.cos(p.spinAngle)));
          p.spinAngle = 0;
          p.spinVel = 0;
          if (spinErr > 0.85) {
            p.vx *= 0.65;
            p.vz *= 0.65;
            p.stumbleTimer = 0.45;
            p.impactFlash = 0.35;
            p.noticeText = '落地偏刃！稳住重心';
            p.noticeTimer = 1.4;
          } else if (!p.airTrickAwarded && (p.airOriginKicker || p.jumpAirTime > 0.5)) {
            p.airTrickAwarded = true;
            if (p.airOriginKicker) p.tricksLanded += 1;
            const pts = p.airOriginKicker ? 350 : 120;
            p.styleScore += pts;
            p.noticeText = p.airOriginKicker ? '稳稳落地！+350 风格分' : '稳健跃雪！+120';
            p.noticeTimer = 1.5;
          }
          p.airOriginKicker = false;
          p.jumpAirTime = 0;
        }
      } else {
        p.y = groundY;
        p.spinAngle = 0;
        p.spinVel = 0;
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
        setEdgeAngleState(p.edgeRad / 1.08);
        setBoardSlipState(p.boardSlipRad);
        setComFwdState(p.comFwd);
        setWedgeState(p.wedgeFactor);
        setStumbleState(Math.min(1, p.stumbleTimer / 0.75));
        setCrouchState(
          p.comFwd > 0.2
            ? 0.24 + p.comFwd * 0.62
            : p.comFwd < -0.2
              ? 0.24 + (-p.comFwd) * 0.35
              : 0.24
        );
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
          boardSlipDeg: Math.round(THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(p.boardSlipRad) + p.comLat * 14, -72, 72)),
          edgeAngleDeg: Math.round(THREE.MathUtils.radToDeg(p.edgeRad)),
          comFwd: Number(p.comFwd.toFixed(2)),
          comLat: Number(p.comLat.toFixed(2)),
          carveMode: p.carveMode,
          wedgeFactor: Number(p.wedgeFactor.toFixed(2)),
          outsideLoadPct: p.outsideLoadPct,
          outsideSki: p.outsideSki,
          backseatWarn: p.backseatWarn,
          impactFlash: Number(p.impactFlash.toFixed(2)),
          crashCount: p.crashCount,
        });
      }
    }

    // Update Rider Mesh Transform
    if (riderGroupRef.current) {
      riderGroupRef.current.position.set(p.x, p.y, p.z);
      const slopePitch = Math.atan(world.slopeTan);
      const headingYaw = Math.atan2(p.vx, p.vz);
      riderGroupRef.current.rotation.set(slopePitch, headingYaw + p.spinAngle, 0);
    }

    const shakeX = p.cameraShake > 0.01 ? Math.sin(p.elapsed * 46) * p.cameraShake * 0.26 : 0;
    const shakeY = p.cameraShake > 0.01 ? Math.cos(p.elapsed * 58) * p.cameraShake * 0.2 : 0;

    // Smooth Chase or First-Person Goggle Camera
    if (firstPerson) {
      const eyeY = p.y + 1.55 * (profile.heightCm / 175);
      camera.position.set(p.x + shakeX * 0.4, eyeY + shakeY * 0.4, p.z + 0.25);
      camera.lookAt(p.x + p.vx * 0.4, p.y - world.slopeTan * 12 + 0.8, p.z + 14);
    } else {
      const desiredCamX = p.x - p.vx * 0.18 + shakeX;
      const desiredCamY = p.y + 3.6 + (p.airborne ? 0.5 : 0) + shakeY;
      const desiredCamZ = p.z - 6.8;
      camera.position.lerp(new THREE.Vector3(desiredCamX, desiredCamY, desiredCamZ), 0.14);
      camera.lookAt(p.x, p.y + 1.15, p.z + 9);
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
      <fog attach="fog" args={[skyColor, 26, 155]} />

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
          <ambientLight intensity={0.8} color="#dbeafe" />
          <directionalLight position={[18, 36, 12]} intensity={1.9} color="#fffbeb" />
        </>
      )}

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
          <mesh position={[0, 1.0, 0]}>
            <cylinderGeometry args={[0.12, 0.16, 2.0, 6]} />
            <meshStandardMaterial color={t.isBirch ? '#e2e8f0' : '#4a3525'} roughness={0.9} />
          </mesh>
          <mesh position={[0, 2.8, 0]}>
            <coneGeometry args={[1.15, 3.2, 7]} />
            <meshStandardMaterial color={t.isBirch ? '#cbd5e1' : '#1b4332'} roughness={0.9} flatShading />
          </mesh>
          <mesh position={[0, 4.1, 0]}>
            <coneGeometry args={[0.75, 2.0, 7]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.85} flatShading />
          </mesh>
        </group>
      ))}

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

      {/* Playable Rider wearing user's exact 3D real-brand outfit */}
      <group ref={riderGroupRef} visible={!firstPerson}>
        <RiderAvatar
          profile={profile}
          inGameMode
          carveLean={carveLeanState}
          edgeAngle={edgeAngleState}
          boardSlipRad={boardSlipState}
          comFwd={comFwdState}
          wedgeFactor={wedgeState}
          stumbleFactor={stumbleState}
          crouchFactor={crouchState}
        />
      </group>
    </>
  );
};

interface ChongliRunSceneProps {
  firstPerson: boolean;
  runNonce: number;
  controlInputRef: React.MutableRefObject<PlayControlInput>;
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
