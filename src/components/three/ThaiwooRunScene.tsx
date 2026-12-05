import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { ChibiRiderModel } from './ChibiRiderModel';
import { ThaiwooWorldMesh } from './ThaiwooWorldMesh';
import { CinematicAtmosphere } from './CinematicAtmosphere';
import { SkiGroove, type GrooveSample } from './SkiGroove';
import type { ChaseCamera } from '../../three/chaseCamera';
import { useGameStore, type RunResult } from '../../store/useGameStore';
import { getGearById } from '../../data/catalog';
import {
  buildTreeIndex,
  dampYaw,
  gravityFromNormal,
  queryTreeHit,
  separateFromTrunk,
  stepSkiMotion,
  SURFACE_LABEL,
  techniqueInfo,
  type AlpineTechnique,
  type SurfaceKind,
} from '../../three/alpineSki';
import { createMindState, saveMind, tickMind, type MindState } from '../../three/alpineMindset';
import {
  BASE_ELEVATION,
  classifySurface,
  findNearestTrail,
  getCompiledTrail,
  getThaiwooTrees,
  sampleElevation,
  sampleLocalY,
  sampleMogulIntensity,
  sampleNormal,
  worldToMapNorm,
  type CompiledTrail,
} from '../../three/thaiwooTerrain';
import type { LiveHudState } from './ChongliRunScene';

interface TrailObjectProps {
  compiled: CompiledTrail;
  cameraMode: ChaseCamera;
  runNonce: number;
  controlInputRef: React.MutableRefObject<{
    left: boolean;
    right: boolean;
    steerAxis?: number;
    tuck: boolean;
    brake: boolean;
    jumpQueued: boolean;
    paused?: boolean;
    technique?: AlpineTechnique;
    mind?: MindState;
  }>;
  onHudUpdate: (hud: LiveHudState) => void;
  onFinish: (result: RunResult) => void;
}

const ThaiwooRunLoop: React.FC<TrailObjectProps> = ({
  compiled,
  cameraMode,
  runNonce,
  controlInputRef,
  onHudUpdate,
  onFinish,
}) => {
  const profile = useGameStore((s) => s.profile);
  const { camera } = useThree();
  const riderGroupRef = useRef<THREE.Group>(null);
  const sprayRef = useRef<THREE.Group>(null);
  const grooveRef = useRef<GrooveSample[]>([]);
  const motionRef = useRef({ speed: 0 });

  const [carveLeanState, setCarveLeanState] = useState(0);
  const [crouchState, setCrouchState] = useState(0);
  const [sprayIntensity, setSprayIntensity] = useState(0);
  const [techniqueVis, setTechniqueVis] = useState<AlpineTechnique>(
    profile.discipline === 'ski' ? 'snowplow' : 'parallel'
  );
  const [downed, setDowned] = useState(false);
  const [mogulPump, setMogulPump] = useState(0);
  const keyLightRef = useRef<THREE.PointLight>(null);
  const treeIndex = useMemo(
    () => buildTreeIndex(getThaiwooTrees().map((tree) => ({ x: tree.x, z: tree.z, scale: tree.scale }))),
    []
  );

  const activeBoard = getGearById(
    profile.discipline === 'snowboard'
      ? profile.loadout.snowboardId
      : profile.loadout.skisId
  );
  const edgeGripMod = activeBoard?.specs.gameplayModifiers?.edgeGrip ?? 1.0;
  const agilityMod = activeBoard?.specs.gameplayModifiers?.popAgility ?? 1.0;

  const isIceTrack =
    compiled.data.features.includes('ice_track') || compiled.data.code === '4G';
  const isFisRace = compiled.data.features.includes('fis_racing');
  const isParkRun = compiled.data.features.includes('terrain_park');
  const isMogulRun = compiled.data.features.includes('moguls');

  // Build slalom gates & park kickers directly along real DEM trail curve
  const { gates, kickers, markers } = useMemo(() => {
    const gList: {
      id: number;
      x: number;
      y: number;
      z: number;
      yaw: number;
      passed: boolean;
      color: string;
    }[] = [];
    const kList: {
      id: number;
      x: number;
      y: number;
      z: number;
      yaw: number;
      triggered: boolean;
    }[] = [];
    const mList: { x: number; y: number; z: number }[] = [];

    const samples = compiled.samples;
    const totalLen = compiled.data.lengthM;
    const gateCount = isFisRace
      ? Math.max(7, Math.floor(totalLen / 75))
      : Math.max(4, Math.floor(totalLen / 95));

    for (let i = 1; i < gateCount; i++) {
      const t = i / (gateCount + 0.5);
      const idx = Math.min(samples.length - 1, Math.floor(t * (samples.length - 1)));
      const s = samples[idx];
      const side = i % 2 === 0 ? -1 : 1;
      const rx = -s.tz;
      const rz = s.tx;
      const latOffset = side * (compiled.halfWidth * 0.36);
      const gx = s.x + rx * latOffset;
      const gz = s.z + rz * latOffset;
      gList.push({
        id: i,
        x: gx,
        y: sampleLocalY(gx, gz),
        z: gz,
        yaw: Math.atan2(s.tx, s.tz),
        passed: false,
        color: side === -1 ? '#ef4444' : '#0284c7',
      });
    }

    // Add kickers: dense on terrain-park-linked runs (4E/9A), selective elsewhere
    const kickerTs = isParkRun
      ? [0.18, 0.35, 0.52, 0.70, 0.85]
      : compiled.data.difficulty !== 'beginner' && !isIceTrack
        ? [0.3, 0.62]
        : [0.55];
    kickerTs.forEach((kt, idx) => {
      const s = samples[Math.floor(kt * (samples.length - 1))];
      kList.push({
        id: idx,
        x: s.x,
        y: sampleLocalY(s.x, s.z),
        z: s.z,
        yaw: Math.atan2(s.tx, s.tz),
        triggered: false,
      });
    });

    // Edge boundary posts (FIS safety blue on ice/racing runs, orange elsewhere)
    for (let i = 2; i < samples.length - 1; i += 3) {
      const s = samples[i];
      const rx = -s.tz;
      const rz = s.tx;
      for (const side of [-1, 1]) {
        const mx = s.x + rx * side * (compiled.halfWidth + 2);
        const mz = s.z + rz * side * (compiled.halfWidth + 2);
        mList.push({ x: mx, y: sampleLocalY(mx, mz), z: mz });
      }
    }

    return { gates: gList, kickers: kList, markers: mList };
  }, [compiled, isFisRace, isParkRun, isIceTrack]);

  const startSample = compiled.samples[1];
  const endSample = compiled.samples[compiled.samples.length - 1];

  const phys = useRef({
    x: startSample.x,
    y: sampleLocalY(startSample.x, startSample.z),
    z: startSample.z,
    vx: startSample.tx * 2.2,
    vy: 0,
    vz: startSample.tz * 2.2,
    speed: 2.2,
    yaw: Math.atan2(startSample.tx, startSample.tz),
    camYaw: Math.atan2(startSample.tx, startSample.tz),
    airborne: false,
    spinAngle: 0,
    airTrickAwarded: false,
    elapsed: 0,
    topSpeedKmh: 0,
    styleScore: 0,
    tricksLanded: 0,
    finished: false,
    progressT: 0,
    noticeText: `太舞 · ${compiled.data.code} ${compiled.data.name}（实景海拔 ${compiled.data.topAltitudeM}m）`,
    noticeTimer: 3.0,
    hudTimer: 0,
    lean: 0,
    crashTimer: 0,
    mogulLock: 0,
    surfaceKind: 'groomed' as SurfaceKind,
    activeTrailName: `${compiled.data.code} ${compiled.data.name}`,
  });

  useEffect(() => {
    const s = compiled.samples[1];
    const startY = sampleLocalY(s.x, s.z);
    const yaw = Math.atan2(s.tx, s.tz);
    phys.current = {
      x: s.x,
      y: startY,
      z: s.z,
      vx: s.tx * 2.2,
      vy: 0,
      vz: s.tz * 2.2,
      speed: 2.2,
      yaw,
      camYaw: yaw,
      airborne: false,
      spinAngle: 0,
      airTrickAwarded: false,
      elapsed: 0,
      topSpeedKmh: 0,
      styleScore: 0,
      tricksLanded: 0,
      finished: false,
      progressT: 0,
      noticeText:
        profile.discipline === 'ski'
          ? '双板：1犁式 2半犁式 3平行式 4卡宾 5搓雪小弯 6蘑菇'
          : isIceTrack
            ? `4G 兰巴达 · 冰状雪更滑，但速度仍然只来自坡度`
            : isFisRace
              ? `${compiled.data.code} ${compiled.data.name} · FIS 国际认证赛道！`
              : `出发！太舞 ${compiled.data.code} ${compiled.data.name}`,
      noticeTimer: 3.2,
      hudTimer: 0,
      lean: 0,
      crashTimer: 0,
      mogulLock: 0,
      surfaceKind: 'groomed' as SurfaceKind,
      activeTrailName: `${compiled.data.code} ${compiled.data.name}`,
    };
    gates.forEach((g) => (g.passed = false));
    kickers.forEach((k) => (k.triggered = false));

    // Snap camera immediately to rider start chase position so frame 0 is never underground!
    const fwdX = Math.sin(yaw);
    const fwdZ = Math.cos(yaw);
    const camX = s.x - fwdX * 6.5;
    const camZ = s.z - fwdZ * 6.5;
    const camY = Math.max(startY + 3.4, sampleLocalY(camX, camZ) + 2.5);
    camera.position.set(camX, camY, camZ);
    camera.lookAt(s.x + fwdX * 14, startY + 1.05, s.z + fwdZ * 14);
  }, [compiled, runNonce, gates, kickers, camera, profile.discipline]);

  const normalTmp = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.1);
    const p = phys.current;
    const inp = controlInputRef.current;

    if (!p.finished && !inp.paused) {
      p.elapsed += dt;

      // +1 = left turn. Speed is integrated from slope gravity only.
      const keySteer = (inp.left ? 1 : 0) - (inp.right ? 1 : 0);
      const steer = Math.max(-1, Math.min(1, keySteer + (inp.steerAxis ?? 0)));
      const isSki = profile.discipline === 'ski';
      if (!inp.mind) inp.mind = createMindState(0);
      let technique: AlpineTechnique = inp.technique ?? 'snowplow';
      const mind = tickMind(inp.mind, {
        dt,
        isSki,
        technique,
        steer: p.airborne ? steer * 0.35 : steer,
        brake: inp.brake,
        tuck: inp.tuck,
        speed: p.speed,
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

      sampleNormal(p.x, p.z, normalTmp);
      const gravity = gravityFromNormal(normalTmp.x, normalTmp.y, normalTmp.z);

      let nearestIdx = 0;
      let bestDistSq = Infinity;
      for (let i = 0; i < compiled.samples.length; i++) {
        const s = compiled.samples[i];
        const d2 = (p.x - s.x) ** 2 + (p.z - s.z) ** 2;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          nearestIdx = i;
        }
      }
      const distFromSelected = Math.sqrt(bestDistSq);
      const nearestSample = compiled.samples[nearestIdx];
      p.progressT = Math.max(p.progressT, nearestSample.t);

      const globalNearest = findNearestTrail(p.x, p.z);
      const surface = classifySurface(p.x, p.z, globalNearest);
      p.activeTrailName = `${globalNearest.compiled.data.code} ${globalNearest.compiled.data.name}`;
      if (surface !== p.surfaceKind && p.noticeTimer <= 0.2) {
        if (surface === 'grass') {
          p.noticeText = '滑进草地了，雪板咬不住';
          p.noticeTimer = 1.8;
        } else if (surface === 'rock') {
          p.noticeText = '岩石上没有雪，停住了';
          p.noticeTimer = 1.6;
        } else if (p.surfaceKind === 'grass' || p.surfaceKind === 'rock') {
          p.noticeText = `回到${SURFACE_LABEL[surface]}，速度跟着坡走`;
          p.noticeTimer = 1.3;
        }
      }
      p.surfaceKind = surface;

      const mogul = sampleMogulIntensity(p.x, p.z, isMogulRun, p.progressT);
      const stepped = stepSkiMotion(
        { vx: p.vx, vz: p.vz, yaw: p.yaw, lean: p.lean },
        {
          dt,
          steer: p.airborne ? steer * 0.35 : steer,
          tuck: inp.tuck,
          brake: inp.brake,
          crashed: p.crashTimer > 0,
          isSki,
          technique,
          edgeGrip: edgeGripMod,
          agility: agilityMod,
          surface,
          gravityX: p.airborne ? gravity.x * 0.15 : gravity.x,
          gravityZ: p.airborne ? gravity.z * 0.15 : gravity.z,
          normalY: normalTmp.y,
          mogul: p.airborne || p.mogulLock > 0 ? 0 : mogul,
          feel: mind.feel,
        }
      );
      p.vx = stepped.vx;
      p.vz = stepped.vz;
      p.yaw = stepped.yaw;
      p.lean = stepped.lean;
      p.speed = stepped.speed;
      p.styleScore += stepped.styleDelta;
      if (stepped.pop > 0 && !p.airborne && p.crashTimer <= 0) {
        p.vy = stepped.pop * agilityMod;
        p.airborne = true;
        p.airTrickAwarded = false;
        p.mogulLock = 0.9;
        p.noticeText = '雪包把人弹飞了。换蘑菇屈伸才能吸收';
        p.noticeTimer = 1.7;
      }

      // Ollie / Jump
      if (inp.jumpQueued) {
        inp.jumpQueued = false;
        if (!p.airborne) {
          p.vy = 6.8 * agilityMod;
          p.airborne = true;
          p.airTrickAwarded = false;
        }
      }

      // Advance XZ
      p.x += p.vx * dt;
      p.z += p.vz * dt;

      if (!p.airborne && p.crashTimer <= 0) {
        const hit = queryTreeHit(treeIndex, p.x, p.z);
        if (hit) {
          const pushed = separateFromTrunk(p.x, p.z, hit);
          p.x = pushed.x;
          p.z = pushed.z;
          if (p.speed > 2.6) {
            p.crashTimer = 2.4 * mind.crashMul;
            p.vx *= 0.04;
            p.vz *= 0.04;
            p.speed = Math.hypot(p.vx, p.vz);
            p.styleScore = Math.max(0, p.styleScore - 200);
            p.noticeText = '撞上树干，人摔在树边停住了';
            p.noticeTimer = 2.2;
          } else {
            p.vx = 0;
            p.vz = 0;
            p.speed = 0;
            if (p.noticeTimer <= 0) {
              p.noticeText = '树干挡住了，过不去';
              p.noticeTimer = 1.1;
            }
          }
        }
      }

      const groundY = sampleLocalY(p.x, p.z);

      // Park Kicker Jump Check
      for (const k of kickers) {
        if (!k.triggered && Math.hypot(p.x - k.x, p.z - k.z) < 5.5) {
          k.triggered = true;
          p.vy = Math.max(p.vy, 9.8 * agilityMod);
          p.airborne = true;
          p.airTrickAwarded = false;
          p.noticeText = '飞跃跳台！空中抓板 360°！';
          p.noticeTimer = 1.8;
        }
      }

      if (p.airborne) {
        p.vy -= 18.5 * dt;
        p.y += p.vy * dt;
        p.spinAngle += dt * 7.6;

        if (p.y <= groundY) {
          p.y = groundY;
          p.vy = 0;
          p.airborne = false;
          p.spinAngle = 0;
          if (!p.airTrickAwarded) {
            p.airTrickAwarded = true;
            p.tricksLanded += 1;
            p.styleScore += 350;
            p.noticeText = '稳稳落雪！+350 风格分';
            p.noticeTimer = 1.5;
          }
        }
      } else {
        p.y = groundY;
        p.spinAngle = 0;
      }

      // Slalom Gate Pass Check
      for (const g of gates) {
        if (!g.passed && Math.hypot(p.x - g.x, p.z - g.z) < 6.0) {
          g.passed = true;
          const pts = isFisRace ? 250 : 150;
          p.styleScore += pts;
          p.noticeText = isFisRace ? `FIS 赛道精准过门！+${pts}` : '旗门完美刻滑！+150';
          p.noticeTimer = 1.2;
        }
      }

      const speedKmh = p.speed * 3.6;
      if (speedKmh > p.topSpeedKmh) p.topSpeedKmh = speedKmh;

      if (p.noticeTimer > 0) {
        p.noticeTimer -= dt;
        if (p.noticeTimer <= 0) p.noticeText = '';
      }

      // Finish check (end of selected trail or reached base station)
      const distToEnd = Math.hypot(p.x - endSample.x, p.z - endSample.z);
      if (p.progressT >= 0.965 || (distToEnd < 32 && p.elapsed > 6)) {
        p.finished = true;
        onFinish({
          resortName: '太舞滑雪小镇',
          trailName: `${compiled.data.code} ${compiled.data.name}`,
          trailDifficulty: compiled.data.difficulty,
          distanceM: compiled.data.lengthM,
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
        setSprayIntensity(!p.airborne && p.speed > 5 ? (Math.abs(p.lean) > 0.18 ? 1 : 0.4) : 0);

        const norm = worldToMapNorm(p.x, p.z);
        const prog = Math.min(1, Math.max(p.progressT, distFromSelected < 120 ? p.progressT : 0));
        onHudUpdate({
          speedKmh: Math.round(speedKmh),
          distanceM: Math.round(prog * compiled.data.lengthM),
          totalLengthM: compiled.data.lengthM,
          altitudeM: Math.round(sampleElevation(p.x, p.z)),
          elapsedSec: p.elapsed,
          styleScore: Math.round(p.styleScore),
          tricksLanded: p.tricksLanded,
          airborne: p.airborne,
          noticeText: p.noticeText,
          currentTrailName: p.activeTrailName,
          mapU: norm.u,
          mapV: norm.v,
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

    // Rider Mesh Transform aligned cleanly above DEM surface (+0.22m prevents snow triangle clipping)
    motionRef.current.speed = p.speed;
    const snow = p.surfaceKind === 'groomed' || p.surfaceKind === 'powder' || p.surfaceKind === 'ice';
    if (snow && !p.airborne && p.speed > 0.35 && !inp.paused) {
      const last = grooveRef.current[grooveRef.current.length - 1];
      const moved = !last || Math.hypot(p.x - last.x, p.z - last.z) > 0.55;
      if (moved) {
        const slow = 1 - Math.min(1, p.speed / 8);
        const press = inp.tuck || inp.brake ? 1.35 : 0.7;
        const ski = profile.discipline === 'ski' ? 1 : 0.55;
        grooveRef.current.push({
          x: p.x,
          y: p.y,
          z: p.z,
          yaw: p.yaw,
          depth: Math.min(1.2, (0.35 + slow * 0.65) * press * ski),
        });
        if (grooveRef.current.length > 72) grooveRef.current.shift();
      }
    }
    if (riderGroupRef.current) {
      const mogulRipple =
        isMogulRun && !p.airborne && p.progressT > 0.25 && p.progressT < 0.78
          ? Math.abs(Math.sin(p.progressT * 85)) * 0.14
          : 0;
      const sinkBase = profile.discipline === 'ski' ? 0.06 : 0.03;
      const sink = sinkBase * (1.15 - Math.min(1, p.speed / 9)) * (inp.tuck || inp.brake ? 1.4 : 1);
      riderGroupRef.current.position.set(p.x, p.y + 0.22 + mogulRipple - sink, p.z);
      const fwdX = Math.sin(p.yaw);
      const fwdZ = Math.cos(p.yaw);
      const slopeAhead = sampleLocalY(p.x + fwdX * 3, p.z + fwdZ * 3) - p.y;
      const slopePitch = -Math.atan2(slopeAhead, 3);
      const crashTilt = p.crashTimer > 0 ? 1.05 : 0;
      riderGroupRef.current.rotation.set(slopePitch + crashTilt, p.yaw + p.spinAngle, p.lean * -0.15, 'YXZ');
    }

    if (sprayRef.current) {
      sprayRef.current.position.set(p.x, p.y + 0.3, p.z);
    }

    // Smooth Chase or Goggle First-Person Camera along travel direction
    p.camYaw = dampYaw(p.camYaw, p.yaw, dt, 4.2);
    const fwdX = Math.sin(p.camYaw);
    const fwdZ = Math.cos(p.camYaw);
    const persp = camera as THREE.PerspectiveCamera;
    const rightX = fwdZ;
    const rightZ = -fwdX;
    const eye = 1.45 * (0.72 + ((profile.heightCm - 125) / 75) * 0.34);
    let wantFov = 42;
    let camX = p.x - fwdX * 8.4;
    let camY = p.y + 3.5;
    let camZ = p.z - fwdZ * 8.4;
    let lookX = p.x + fwdX * 8;
    let lookY = p.y + 1.15;
    let lookZ = p.z + fwdZ * 8;
    let hideBody = false;
    if (cameraMode === 'first') {
      wantFov = 70;
      hideBody = true;
      camX = p.x + fwdX * 0.25;
      camY = p.y + eye;
      camZ = p.z + fwdZ * 0.25;
      lookX = p.x + fwdX * 24;
      lookY = p.y + 1.15;
      lookZ = p.z + fwdZ * 24;
    } else if (cameraMode === 'tip') {
      wantFov = 62;
      hideBody = true;
      camX = p.x + fwdX * 1.2;
      camY = p.y + 0.55;
      camZ = p.z + fwdZ * 1.2;
      lookX = p.x + fwdX * 16;
      lookY = p.y + 0.4;
      lookZ = p.z + fwdZ * 16;
    } else if (cameraMode === 'snow') {
      wantFov = 54;
      camX = p.x - fwdX * 2.1;
      camY = p.y + 0.55;
      camZ = p.z - fwdZ * 2.1;
      lookY = p.y + 0.4;
    } else if (cameraMode === 'overhead') {
      wantFov = 48;
      camX = p.x;
      camY = p.y + 22;
      camZ = p.z;
      lookX = p.x + fwdX * 6;
      lookY = p.y;
      lookZ = p.z + fwdZ * 6;
    } else if (cameraMode === 'left') {
      camX = p.x - rightX * 8;
      camY = p.y + 2.2;
      camZ = p.z - rightZ * 8;
    } else if (cameraMode === 'right') {
      camX = p.x + rightX * 8;
      camY = p.y + 2.2;
      camZ = p.z + rightZ * 8;
    } else if (cameraMode === 'front') {
      wantFov = 40;
      camX = p.x + fwdX * 9;
      camY = p.y + 1.8;
      camZ = p.z + fwdZ * 9;
      lookX = p.x;
      lookY = p.y + 1.05;
      lookZ = p.z;
    } else if (cameraMode === 'tele') {
      wantFov = 22;
      camX = p.x - fwdX * 24;
      camY = p.y + 7;
      camZ = p.z - fwdZ * 24;
    }
    if (riderGroupRef.current) riderGroupRef.current.visible = !hideBody;
    if (Math.abs(persp.fov - wantFov) > 0.4) {
      persp.fov = wantFov;
      persp.updateProjectionMatrix();
    }
    const roll = cameraMode === 'chase' ? (p.crashTimer > 0 ? 0.18 : -p.lean * 0.04) : 0;
    camera.up.set(Math.sin(roll), Math.cos(roll), 0);
    const camGround = sampleLocalY(camX, camZ);
    if (cameraMode === 'chase' || cameraMode === 'tele') camY = Math.max(camY, camGround + 1.8);
    camera.position.lerp(new THREE.Vector3(camX, camY, camZ), cameraMode === 'chase' ? 0.16 : 0.22);
    camera.lookAt(lookX, lookY, lookZ);
  });

  return (
    <>
      <CinematicAtmosphere follow />
      <pointLight ref={keyLightRef} intensity={0.55} distance={14} color="#fffaf0" />
      <SkiGroove samples={grooveRef} />

      {/* Unified Full-Scale Thaiwoo Mountain World (1:1 real meters!) */}
      <ThaiwooWorldMesh mode="play" selectedTrailId={compiled.data.id} />

      {/* Trail Slalom Gates */}
      {gates.map((g) => (
        <group key={g.id} position={[g.x, g.y, g.z]} rotation={[0, g.yaw, 0]}>
          <mesh position={[-2.4, 1.15, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 2.3, 8]} />
            <meshStandardMaterial color={g.color} />
          </mesh>
          <mesh position={[2.4, 1.15, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 2.3, 8]} />
            <meshStandardMaterial color={g.color} />
          </mesh>
          <mesh position={[0, 2.0, 0]}>
            <boxGeometry args={[4.8, 0.42, 0.08]} />
            <meshStandardMaterial
              color={g.color}
              emissive={g.color}
              emissiveIntensity={0.3}
            />
          </mesh>
        </group>
      ))}

      {/* Park Kicker Jumps */}
      {kickers.map((k) => (
        <group key={k.id} position={[k.x, k.y, k.z]} rotation={[0, k.yaw, 0]}>
          <mesh position={[0, 0.75, 0]} rotation={[0.25, 0, 0]}>
            <boxGeometry args={[6.4, 1.3, 6.2]} />
            <meshStandardMaterial color="#f0f9ff" roughness={0.85} />
          </mesh>
          {[-3.2, 3.2].map((ox, idx) => (
            <mesh key={idx} position={[ox, 1.45, 2.8]}>
              <boxGeometry args={[0.2, 0.85, 0.2]} />
              <meshStandardMaterial color="#f97316" emissive="#f97316" emissiveIntensity={0.45} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Safety Trail Boundary Posts (FIS Blue on Ice/Racing, Orange elsewhere) */}
      {markers.map((m, idx) => (
        <mesh key={idx} position={[m.x, m.y + 0.9, m.z]}>
          <cylinderGeometry args={[0.09, 0.11, 1.8, 6]} />
          <meshStandardMaterial color={isIceTrack || isFisRace ? '#0284c7' : '#f97316'} roughness={0.5} />
        </mesh>
      ))}

      {/* Finish Line Arch at Bottom of Selected Trail */}
      <group
        position={[
          endSample.x,
          sampleLocalY(endSample.x, endSample.z),
          endSample.z,
        ]}
        rotation={[0, Math.atan2(endSample.tx, endSample.tz), 0]}
      >
        {[-12, 12].map((fx, idx) => (
          <mesh key={idx} position={[fx, 4, 0]}>
            <cylinderGeometry args={[0.38, 0.44, 8, 10]} />
            <meshStandardMaterial color="#f59e0b" />
          </mesh>
        ))}
        <mesh position={[0, 7.2, 0]}>
          <boxGeometry args={[24.8, 1.6, 0.5]} />
          <meshStandardMaterial color="#0ea5e9" emissive="#0ea5e9" emissiveIntensity={0.4} />
        </mesh>
      </group>

      {/* Carve Snow Spray & Atmospheric Snowflakes */}
      <group ref={sprayRef}>
        <Sparkles
          count={sprayIntensity > 0 ? 40 : 8}
          scale={[3, 1.2, 3]}
          size={sprayIntensity > 0 ? 4.5 : 1.5}
          speed={1.8}
          opacity={sprayIntensity > 0 ? 0.85 : 0.2}
          color="#ffffff"
        />
      </group>

      {/* Playable Chibi Blind-Box Rider */}
      <group ref={riderGroupRef}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
          <circleGeometry args={[0.62, 20]} />
          <meshBasicMaterial color="#0f172a" transparent opacity={0.28} />
        </mesh>
        <ChibiRiderModel
          profile={profile}
          inGameMode
          carveLean={carveLeanState}
          crouchFactor={crouchState}
          alpineTechnique={techniqueVis}
          downed={downed}
          mogulPump={mogulPump}
          motionRef={motionRef}
        />
      </group>

      <group name={`base-${BASE_ELEVATION}`} />
    </>
  );
};

interface ThaiwooRunSceneProps {
  trailId: string;
  cameraMode: ChaseCamera;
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

export const ThaiwooRunScene: React.FC<ThaiwooRunSceneProps> = ({
  trailId,
  cameraMode,
  runNonce,
  controlInputRef,
  onHudUpdate,
  onFinish,
}) => {
  const compiled = useMemo(() => getCompiledTrail(trailId), [trailId]);
  const quality = useGameStore((s) => s.graphicsQuality);

  return (
    <Canvas
      dpr={quality === 'film' ? [1, 1.25] : [1, 1]}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.16,
      }}
      camera={{ fov: 42, near: 0.2, far: 3600 }}
      className="w-full h-full"
    >
      <ThaiwooRunLoop
        compiled={compiled}
        cameraMode={cameraMode}
        runNonce={runNonce}
        controlInputRef={controlInputRef}
        onHudUpdate={onHudUpdate}
        onFinish={onFinish}
      />
    </Canvas>
  );
};
