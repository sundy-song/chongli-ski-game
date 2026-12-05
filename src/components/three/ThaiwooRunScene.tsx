import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RiderAvatar } from './RiderAvatar';
import { ThaiwooWorldMesh } from './ThaiwooWorldMesh';
import { ColdSmokeAtmosphere } from './ColdSmokeAtmosphere';
import { CarvedTracksMesh } from './CarvedTracksMesh';
import { PowderSpraySystem } from './PowderSpraySystem';
import { CinematicPostFX } from './CinematicPostFX';
import { useGameStore, type RunResult } from '../../store/useGameStore';
import { getGearById } from '../../data/catalog';
import {
  SKY_THEMES,
  sampleCycleTheme,
  type SkyThemeConfig,
} from '../../three/coldsmoke/skyThemes';
import { coldSmokeAudio } from '../../audio/coldSmokeAudio';
import {
  BASE_ELEVATION,
  findNearestTrail,
  getCompiledTrail,
  sampleElevation,
  sampleLocalY,
  sampleNormal,
  worldToMapNorm,
  type CompiledTrail,
} from '../../three/thaiwooTerrain';
import type { LiveHudState, PlayControlInput } from './ChongliRunScene';
import type { RunTraceSample } from '../../types';

const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

interface TrailObjectProps {
  compiled: CompiledTrail;
  runNonce: number;
  controlInputRef: React.MutableRefObject<PlayControlInput>;
  snapshotBuilderRef?: React.MutableRefObject<(() => RunResult) | null>;
  onHudUpdate: (hud: LiveHudState) => void;
  onFinish: (result: RunResult) => void;
}

const ThaiwooRunLoop: React.FC<TrailObjectProps> = ({
  compiled,
  runNonce,
  controlInputRef,
  snapshotBuilderRef,
  onHudUpdate,
  onFinish,
}) => {
  const profile = useGameStore((s) => s.profile);
  const skyTheme = useGameStore((s) => s.skyTheme);
  const autoTimeCycle = useGameStore((s) => s.autoTimeCycle);
  const weather = useGameStore((s) => s.weather);
  const cameraView = useGameStore((s) => s.cameraView);
  const audioEnabled = useGameStore((s) => s.audioEnabled);
  const photoMode = useGameStore((s) => s.photoMode);

  const { camera } = useThree();
  const riderGroupRef = useRef<THREE.Group>(null);
  const [carveLeanState, setCarveLeanState] = useState(0);
  const [edgeAngleState, setEdgeAngleState] = useState(0);
  const [boardSlipState, setBoardSlipState] = useState(0);
  const [comFwdState, setComFwdState] = useState(0);
  const [crouchState, setCrouchState] = useState(0);
  const [airborneState, setAirborneState] = useState(false);
  const [speedState, setSpeedState] = useState(0);

  const clockMinRef = useRef(SKY_THEMES[skyTheme].clockMin);
  const [cycleTheme, setCycleTheme] = useState<SkyThemeConfig>(() => SKY_THEMES[skyTheme]);

  useEffect(() => {
    clockMinRef.current = SKY_THEMES[skyTheme].clockMin;
    setCycleTheme(SKY_THEMES[skyTheme]);
  }, [skyTheme]);

  const activeTheme = autoTimeCycle ? cycleTheme : SKY_THEMES[skyTheme];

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

    const kickerTs = isParkRun
      ? [0.18, 0.35, 0.52, 0.7, 0.85]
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
    vx: startSample.tx * 7,
    vy: 0,
    vz: startSample.tz * 7,
    speed: 8,
    yaw: Math.atan2(startSample.tx, startSample.tz),
    airborne: false,
    spinAngle: 0,
    airTrickAwarded: false,
    elapsed: 0,
    airTimeSec: 0,
    topSpeedKmh: 0,
    styleScore: 0,
    tricksLanded: 0,
    finished: false,
    progressT: 0,
    noticeText: `太舞 · ${compiled.data.code} ${compiled.data.name}`,
    noticeTimer: 3.0,
    hudTimer: 0,
    traceTimer: 0,
    cycleTimer: 0,
    lean: 0,
    edgeRad: 0,
    boardSlipRad: 0,
    comFwd: 0,
    comLat: 0,
    skidIntensity: 0,
    carveMode: 'straight' as 'straight' | 'carve' | 'skid' | 'air',
    lensSplash: 0,
    activeTrailName: `${compiled.data.code} ${compiled.data.name}`,
    trace: [] as RunTraceSample[],
  });

  const trackStateRef = useRef({
    x: startSample.x,
    z: startSample.z,
    yaw: Math.atan2(startSample.tx, startSample.tz),
    lean: 0,
    skidIntensity: 0,
    airborne: false,
    speedMps: 8,
  });

  const sprayStateRef = useRef({
    x: startSample.x,
    y: sampleLocalY(startSample.x, startSample.z),
    z: startSample.z,
    yaw: Math.atan2(startSample.tx, startSample.tz),
    lean: 0,
    skidIntensity: 0,
    speedMps: 8,
    airborne: false,
    landingBurst: 0,
  });

  const buildCurrentRunResult = (): RunResult => {
    const p = phys.current;
    const dist = Math.round(Math.max(0.05, p.progressT) * compiled.data.lengthM);
    const startElev = sampleElevation(startSample.x, startSample.z);
    const curElev = sampleElevation(p.x, p.z);
    return {
      resortName: '太舞滑雪小镇',
      trailId: compiled.data.id,
      trailCode: compiled.data.code,
      trailName: `${compiled.data.code} ${compiled.data.name}`,
      trailDifficulty: compiled.data.difficulty,
      distanceM: dist,
      elapsedSec: Number(p.elapsed.toFixed(1)),
      topSpeedKmh: Math.round(p.topSpeedKmh),
      styleScore: Math.round(p.styleScore),
      tricksLanded: p.tricksLanded,
      verticalDropM: Math.max(0, Math.round(startElev - curElev)),
      airTimeSec: Number(p.airTimeSec.toFixed(1)),
      skyTheme: activeTheme.id,
      weather,
      trace: p.trace.slice(),
    };
  };

  useEffect(() => {
    if (snapshotBuilderRef) {
      snapshotBuilderRef.current = buildCurrentRunResult;
      return () => {
        snapshotBuilderRef.current = null;
      };
    }
  });

  useEffect(() => {
    return () => {
      coldSmokeAudio.silence();
    };
  }, []);

  useEffect(() => {
    const s = compiled.samples[1];
    const startY = sampleLocalY(s.x, s.z);
    const yaw = Math.atan2(s.tx, s.tz);
    phys.current = {
      x: s.x,
      y: startY,
      z: s.z,
      vx: s.tx * 7,
      vy: 0,
      vz: s.tz * 7,
      speed: 8,
      yaw,
      airborne: false,
      spinAngle: 0,
      airTrickAwarded: false,
      elapsed: 0,
      airTimeSec: 0,
      topSpeedKmh: 0,
      styleScore: 0,
      tricksLanded: 0,
      finished: false,
      progressT: 0,
      noticeText: isIceTrack
        ? `4G 兰巴达 · 国内首条高山速降冰状雪赛道！注意控速`
        : isFisRace
          ? `${compiled.data.code} ${compiled.data.name} · FIS 国际雪联认证赛道`
          : `过把雪瘾 · 太舞 ${compiled.data.code} ${compiled.data.name}`,
      noticeTimer: 3.0,
      hudTimer: 0,
      traceTimer: 0,
      cycleTimer: 0,
      lean: 0,
      edgeRad: 0,
      boardSlipRad: 0,
      comFwd: 0,
      comLat: 0,
      skidIntensity: 0,
      carveMode: 'straight',
      lensSplash: 0,
      activeTrailName: `${compiled.data.code} ${compiled.data.name}`,
      trace: [
        {
          x: s.x,
          y: sampleElevation(s.x, s.z),
          z: s.z,
          speedKmh: 28,
          airborne: false,
          t: 0,
        },
      ],
    };
    gates.forEach((g) => (g.passed = false));
    kickers.forEach((k) => (k.triggered = false));

    const fwdX = Math.sin(yaw);
    const fwdZ = Math.cos(yaw);
    const camX = s.x - fwdX * 6.4;
    const camZ = s.z - fwdZ * 6.4;
    const camY = Math.max(startY + 3.0, sampleLocalY(camX, camZ) + 2.2);
    camera.position.set(camX, camY, camZ);
    camera.lookAt(s.x + fwdX * 9, startY + 1.0, s.z + fwdZ * 9);
  }, [compiled, runNonce, gates, kickers, camera, isIceTrack, isFisRace]);

  const normalTmp = useMemo(() => new THREE.Vector3(), []);
  const camTargetTmp = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const p = phys.current;
    const inp = controlInputRef.current;

    if (autoTimeCycle && !photoMode) {
      clockMinRef.current = (clockMinRef.current + dt * 22) % 1440;
      p.cycleTimer += dt;
      if (p.cycleTimer >= 0.25) {
        p.cycleTimer = 0;
        setCycleTheme(sampleCycleTheme(clockMinRef.current));
      }
    }

    if (photoMode) {
      coldSmokeAudio.update({
        enabled: audioEnabled,
        speedKmh: 0,
        lean: 0,
        airborne: false,
        themeId: activeTheme.id,
        paused: true,
      });
      return;
    }

    if (!p.finished) {
      p.elapsed += dt;
      p.lensSplash = Math.max(0, p.lensSplash - dt * 0.65);

      const turnSigned = Math.max(
        -1,
        Math.min(
          1,
          inp.dialActiveTurn
            ? (inp.turnAxis ?? 0)
            : (inp.right ? 1 : 0) - (inp.left ? 1 : 0) + (inp.steerAxis ?? 0)
        )
      );
      const targetComFwd = Math.max(
        -1,
        Math.min(
          1,
          inp.dialActiveTurn
            ? (inp.weightFwd ?? 0)
            : (inp.tuck ? 0.9 : 0) - (inp.brake ? 0.85 : 0)
        )
      );
      p.comFwd = THREE.MathUtils.lerp(p.comFwd, targetComFwd, dt * 10);
      p.comLat = THREE.MathUtils.lerp(p.comLat, turnSigned, dt * 10);

      // Edge target: direct dial / Q-E manual edge, OR auto-coupled carve/brake edge
      let targetEdgeRad = 0;
      if (inp.dialActiveEdge) {
        targetEdgeRad = (inp.edgeAxis ?? 0) * 1.08;
      } else if (inp.edgeLeftKey || inp.edgeRightKey) {
        targetEdgeRad = ((inp.edgeRightKey ? 1 : 0) - (inp.edgeLeftKey ? 1 : 0)) * 0.96;
      } else if (!p.airborne && p.comFwd < -0.25 && Math.abs(turnSigned) < 0.14) {
        // Pulling CoM back to brake engages a clean speed-check edge bite automatically
        targetEdgeRad = 0.78 * (-p.comFwd);
      } else {
        targetEdgeRad = THREE.MathUtils.clamp(
          turnSigned * 0.85 +
            (p.comFwd < -0.25 ? (turnSigned >= 0 ? 1 : -1) * 0.42 * (-p.comFwd) : 0),
          -1.05,
          1.05
        );
      }
      p.edgeRad = THREE.MathUtils.lerp(p.edgeRad, targetEdgeRad, dt * 10);

      p.lean = THREE.MathUtils.lerp(
        p.lean,
        THREE.MathUtils.clamp(turnSigned * 0.72 + (p.edgeRad / 1.08) * 0.35, -1, 1),
        dt * 10
      );

      // Board / ski heading (turnSigned < 0 = left turn = +yaw; turnSigned > 0 = right turn = -yaw)
      const backWeight = Math.max(0, -p.comFwd);
      const pivotBoost = 1.0 + 0.95 * backWeight;
      const turnRate = (p.airborne ? 0.65 : 2.35 * agilityMod * pivotBoost) * -turnSigned;
      p.yaw += turnRate * dt;

      const velYaw = Math.hypot(p.vx, p.vz) > 0.5 ? Math.atan2(p.vx, p.vz) : p.yaw;
      if (!p.airborne && p.comFwd < -0.22 && Math.abs(turnSigned) < 0.16 && !inp.dialActiveEdge) {
        // Standalone braking check swings board across fall line (~52 deg) for搓雪刹车
        const brakeTargetYaw = velYaw - 0.92 * backWeight;
        const diff = wrapAngle(brakeTargetYaw - p.yaw);
        p.yaw += diff * Math.min(1, dt * 6.5);
      }

      // Clamp extreme ground slip so rider stays downslope without unintended backwards spins
      let rawSlip = wrapAngle(velYaw - p.yaw);
      if (!p.airborne && Math.abs(rawSlip) > 1.25) {
        const excess = rawSlip - Math.sign(rawSlip) * 1.25;
        p.yaw = wrapAngle(p.yaw + excess * 0.5);
        rawSlip = wrapAngle(velYaw - p.yaw);
      }
      p.boardSlipRad = THREE.MathUtils.lerp(p.boardSlipRad, rawSlip, dt * 16);

      sampleNormal(p.x, p.z, normalTmp);
      const gx = 9.81 * normalTmp.x * normalTmp.y * (isIceTrack ? 2.45 : 2.15);
      const gz = 9.81 * normalTmp.z * normalTmp.y * (isIceTrack ? 2.45 : 2.15);

      const fwdX = Math.sin(p.yaw);
      const fwdZ = Math.cos(p.yaw);

      const tuckMult = p.comFwd > 0.15 ? 1.0 + p.comFwd * 0.3 : 1.0;

      p.vx += gx * tuckMult * dt;
      p.vz += gz * tuckMult * dt;

      const rawSpeed = Math.hypot(p.vx, p.vz);
      const slipAbs = Math.abs(p.boardSlipRad);
      const edgeMag = Math.sin(Math.min(1.12, Math.abs(p.edgeRad)));

      // Back weight frees tail to pivot & skid across slope; neutral/forward weight bites into clean rails
      const brakingCheck = backWeight > 0.22;
      const gripRate = p.airborne
        ? 0.6
        : brakingCheck
          ? 0.55 + 0.65 * edgeMag
          : slipAbs < 0.42
            ? (2.4 + 4.4 * edgeMag * edgeGripMod) * (1.0 + 0.25 * Math.max(0, p.comFwd))
            : 1.05 + 1.0 * edgeMag;
      const gripBlend = Math.min(1, dt * gripRate);
      p.vx = THREE.MathUtils.lerp(p.vx, fwdX * rawSpeed, gripBlend);
      p.vz = THREE.MathUtils.lerp(p.vz, fwdZ * rawSpeed, gripBlend);

      const skidForce = !p.airborne
        ? Math.sin(Math.min(Math.PI * 0.5, slipAbs)) *
          (0.32 + 0.95 * edgeMag) *
          (1.0 + 0.55 * backWeight)
        : 0;
      p.skidIntensity = THREE.MathUtils.lerp(p.skidIntensity, Math.min(1, skidForce), dt * 12);

      if (p.airborne) {
        p.carveMode = 'air';
      } else if (
        (slipAbs >= 0.28 && (edgeMag > 0.22 || brakingCheck)) ||
        (brakingCheck && Math.abs(turnSigned) > 0.2)
      ) {
        p.carveMode = 'skid';
      } else if (edgeMag > 0.22 || Math.abs(turnSigned) > 0.18) {
        p.carveMode = 'carve';
      } else {
        p.carveMode = 'straight';
      }

      const speedCap =
        (18 + compiled.data.avgSlopeDeg * 0.85 + (isIceTrack ? 3.5 : 0)) * tuckMult;

      if (!p.airborne) {
        if (p.carveMode === 'skid') {
          const decel = 1 - Math.min(0.75, p.skidIntensity * (isIceTrack ? 1.55 : 2.35) * dt);
          p.vx *= decel;
          p.vz *= decel;
          if (rawSpeed > 12) {
            p.lensSplash = Math.min(1, p.lensSplash + dt * 0.52 * p.skidIntensity);
          }
        } else if (p.carveMode === 'carve') {
          p.vx *= 1 - 0.04 * edgeMag * dt;
          p.vz *= 1 - 0.04 * edgeMag * dt;
          if (rawSpeed > 10) p.styleScore += Math.round(18 * edgeMag * dt);
          if (edgeMag > 0.68 && rawSpeed > 16) {
            p.lensSplash = Math.min(1, p.lensSplash + dt * 0.35);
          }
        }
      }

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
      const onGroomedTrail = globalNearest.distM <= globalNearest.compiled.halfWidth + 5;
      p.activeTrailName = `${globalNearest.compiled.data.code} ${globalNearest.compiled.data.name}`;

      if (!onGroomedTrail && !p.airborne) {
        p.vx *= 1 - 0.48 * dt;
        p.vz *= 1 - 0.48 * dt;
        if (p.noticeTimer <= 0) {
          p.noticeText = '进入道外深粉雪区 · 可刻滑回压雪道';
          p.noticeTimer = 1.6;
        }
      }

      if (globalNearest.distM > 125) {
        const toTrailX = globalNearest.sample.x - p.x;
        const toTrailZ = globalNearest.sample.z - p.z;
        const len = Math.hypot(toTrailX, toTrailZ) || 1;
        p.vx += (toTrailX / len) * 14 * dt;
        p.vz += (toTrailZ / len) * 14 * dt;
      }

      let spd = Math.hypot(p.vx, p.vz);
      if (spd < 4.5) {
        p.vx = fwdX * 4.5;
        p.vz = fwdZ * 4.5;
        spd = 4.5;
      } else if (spd > speedCap) {
        const ratio = speedCap / spd;
        p.vx *= ratio;
        p.vz *= ratio;
        spd = speedCap;
      }
      p.speed = spd;

      if (inp.jumpQueued) {
        inp.jumpQueued = false;
        if (!p.airborne) {
          p.vy = 6.8 * agilityMod;
          p.airborne = true;
          p.airTrickAwarded = false;
        }
      }

      p.x += p.vx * dt;
      p.z += p.vz * dt;

      const groundY = sampleLocalY(p.x, p.z);

      for (const k of kickers) {
        if (!k.triggered && Math.hypot(p.x - k.x, p.z - k.z) < 5.5) {
          k.triggered = true;
          p.vy = Math.max(p.vy, 9.8 * agilityMod);
          p.airborne = true;
          p.airTrickAwarded = false;
          p.noticeText = '腾空抓板 · 360°';
          p.noticeTimer = 1.8;
        }
      }

      if (p.airborne) {
        p.airTimeSec += dt;
        p.vy -= 18.5 * dt;
        p.y += p.vy * dt;
        p.spinAngle += dt * 7.6;

        if (p.y <= groundY) {
          p.y = groundY;
          p.vy = 0;
          p.airborne = false;
          p.spinAngle = 0;
          p.lensSplash = Math.min(1, p.lensSplash + 0.72);
          sprayStateRef.current.landingBurst = 1.0;
          if (!p.airTrickAwarded) {
            p.airTrickAwarded = true;
            p.tricksLanded += 1;
            p.styleScore += 350;
            p.noticeText = '完美落地 · +350';
            p.noticeTimer = 1.5;
          }
        }
      } else {
        p.y = groundY;
        p.spinAngle = 0;
      }

      for (const g of gates) {
        if (!g.passed && Math.hypot(p.x - g.x, p.z - g.z) < 6.0) {
          g.passed = true;
          const pts = isFisRace ? 250 : 150;
          p.styleScore += pts;
          p.noticeText = isFisRace ? `FIS 精准过门 +${pts}` : `旗门刻滑 +150`;
          p.noticeTimer = 1.2;
        }
      }

      const speedKmh = p.speed * 3.6;
      if (speedKmh > p.topSpeedKmh) p.topSpeedKmh = speedKmh;

      if (p.noticeTimer > 0) {
        p.noticeTimer -= dt;
        if (p.noticeTimer <= 0) p.noticeText = '';
      }

      // Record route card trace (~3Hz)
      p.traceTimer += dt;
      if (p.traceTimer >= 0.32) {
        p.traceTimer = 0;
        p.trace.push({
          x: p.x,
          y: sampleElevation(p.x, p.z),
          z: p.z,
          speedKmh: Math.round(speedKmh),
          airborne: p.airborne,
          t: Number(p.elapsed.toFixed(1)),
        });
      }

      // Sync shared refs for carved tracks & powder spray
      trackStateRef.current.x = p.x;
      trackStateRef.current.z = p.z;
      trackStateRef.current.yaw = p.yaw;
      trackStateRef.current.lean = p.edgeRad / 1.08;
      trackStateRef.current.skidIntensity = p.skidIntensity;
      trackStateRef.current.airborne = p.airborne;
      trackStateRef.current.speedMps = p.speed;

      sprayStateRef.current.x = p.x;
      sprayStateRef.current.y = p.y;
      sprayStateRef.current.z = p.z;
      sprayStateRef.current.yaw = p.yaw;
      sprayStateRef.current.lean = p.edgeRad / 1.08;
      sprayStateRef.current.skidIntensity = p.skidIntensity;
      sprayStateRef.current.speedMps = p.speed;
      sprayStateRef.current.airborne = p.airborne;

      // Update Cold Smoke Procedural WebAudio
      coldSmokeAudio.update({
        enabled: audioEnabled,
        speedKmh,
        lean: p.lean,
        airborne: p.airborne,
        themeId: activeTheme.id,
        paused: false,
      });

      const distToEnd = Math.hypot(p.x - endSample.x, p.z - endSample.z);
      if (p.progressT >= 0.965 || (distToEnd < 32 && p.elapsed > 6)) {
        p.finished = true;
        coldSmokeAudio.silence();
        onFinish(buildCurrentRunResult());
      }

      // Throttled HUD updates (~15Hz)
      p.hudTimer += dt;
      if (p.hudTimer >= 0.065) {
        p.hudTimer = 0;
        const normEdge = p.edgeRad / 1.08;
        setCarveLeanState(p.lean);
        setEdgeAngleState(normEdge);
        setBoardSlipState(p.boardSlipRad);
        setComFwdState(p.comFwd);
        setCrouchState(
          p.comFwd > 0.2
            ? 0.24 + p.comFwd * 0.62
            : p.comFwd < -0.2
              ? 0.24 + (-p.comFwd) * 0.35
              : 0.24
        );
        setAirborneState(p.airborne);
        setSpeedState(speedKmh);

        const norm = worldToMapNorm(p.x, p.z);
        const prog = Math.min(1, Math.max(p.progressT, distFromSelected < 120 ? p.progressT : 0));
        const visualSlipDeg = Math.round(
          THREE.MathUtils.clamp(
            THREE.MathUtils.radToDeg(p.boardSlipRad) + p.comLat * 14,
            -72,
            72
          )
        );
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
          lensSplash: p.lensSplash,
          skyLabel: activeTheme.shortLabel,
          airTimeSec: Number(p.airTimeSec.toFixed(1)),
          boardSlipDeg: visualSlipDeg,
          edgeAngleDeg: Math.round(THREE.MathUtils.radToDeg(p.edgeRad)),
          comFwd: Number(p.comFwd.toFixed(2)),
          comLat: Number(p.comLat.toFixed(2)),
          carveMode: p.carveMode,
        });
      }
    }

    if (riderGroupRef.current) {
      const mogulRipple =
        isMogulRun && !p.airborne && p.progressT > 0.25 && p.progressT < 0.78
          ? Math.abs(Math.sin(p.progressT * 85)) * 0.14
          : 0;
      const yBias = profile.avatarStyle === 'realistic' ? 0.03 : 0.22;
      riderGroupRef.current.position.set(p.x, p.y + yBias + mogulRipple, p.z);
      const fwdX = Math.sin(p.yaw);
      const fwdZ = Math.cos(p.yaw);
      const slopeAhead = sampleLocalY(p.x + fwdX * 3, p.z + fwdZ * 3) - p.y;
      const slopePitch = -Math.atan2(slopeAhead, 3);
      riderGroupRef.current.rotation.set(slopePitch, p.yaw + p.spinAngle, 0, 'YXZ');
    }

    // 4 Cold Smoke Cinematic Camera Views (chase / low / fpv / tip)
    // Chase & low cameras blend velocity travel direction so skidding turns clearly reveal sideways board slip
    const vLen = Math.hypot(p.vx, p.vz);
    const velYaw = vLen > 0.5 ? Math.atan2(p.vx, p.vz) : p.yaw;
    const camYaw = Math.atan2(
      Math.sin(velYaw) * 0.65 + Math.sin(p.yaw) * 0.35,
      Math.cos(velYaw) * 0.65 + Math.cos(p.yaw) * 0.35
    );
    const camFwdX = Math.sin(camYaw);
    const camFwdZ = Math.cos(camYaw);
    const fwdX = Math.sin(p.yaw);
    const fwdZ = Math.cos(p.yaw);
    if (cameraView === 'fpv') {
      const eyeY = p.y + 1.48 * (profile.heightCm / 176);
      camera.position.set(p.x + fwdX * 0.22, eyeY, p.z + fwdZ * 0.22);
      const lookY = sampleLocalY(p.x + fwdX * 22, p.z + fwdZ * 22) + 0.9;
      camera.lookAt(p.x + fwdX * 22, lookY, p.z + fwdZ * 22);
    } else if (cameraView === 'tip') {
      const tipX = p.x + fwdX * 0.9;
      const tipZ = p.z + fwdZ * 0.9;
      const camX = tipX - fwdX * 2.1;
      const camZ = tipZ - fwdZ * 2.1;
      const camY = Math.max(p.y + 0.75, sampleLocalY(camX, camZ) + 0.6);
      camTargetTmp.set(camX, camY, camZ);
      camera.position.lerp(camTargetTmp, 0.2);
      camera.lookAt(p.x + fwdX * 16, sampleLocalY(p.x + fwdX * 16, p.z + fwdZ * 16) + 0.8, p.z + fwdZ * 16);
    } else if (cameraView === 'low') {
      const camX = p.x - camFwdX * 4.9;
      const camZ = p.z - camFwdZ * 4.9;
      const camGround = sampleLocalY(camX, camZ);
      const camY = Math.max(p.y + 1.55, camGround + 1.2) + (p.airborne ? 0.35 : 0);
      camTargetTmp.set(camX, camY, camZ);
      camera.position.lerp(camTargetTmp, 0.16);
      camera.lookAt(p.x + camFwdX * 11, p.y + 1.25, p.z + camFwdZ * 11);
    } else {
      const camX = p.x - camFwdX * 6.3;
      const camZ = p.z - camFwdZ * 6.3;
      const camGround = sampleLocalY(camX, camZ);
      const camY = Math.max(p.y + 2.95, camGround + 2.2) + (p.airborne ? 0.45 : 0);
      camTargetTmp.set(camX, camY, camZ);
      camera.position.lerp(camTargetTmp, 0.15);
      camera.lookAt(p.x + camFwdX * 9.5, p.y + 1.0, p.z + camFwdZ * 9.5);
    }
  });

  return (
    <>
      <ColdSmokeAtmosphere
        theme={activeTheme}
        weather={weather}
        scaleMode="world"
        focusPos={[phys.current.x, phys.current.y, phys.current.z]}
      />

      {/* Unified Full-Scale Thaiwoo Mountain World (1:1 real meters + Cold Smoke snow shader & trees) */}
      <ThaiwooWorldMesh mode="play" selectedTrailId={compiled.data.id} theme={activeTheme} />

      {/* Real-Time Carved Snow Trenches */}
      <CarvedTracksMesh
        discipline={profile.discipline}
        runNonce={runNonce}
        trackerRef={trackStateRef}
        shadowTint={activeTheme.snowShadowTint}
      />

      {/* Cold Smoke Backlit Powder Spray & Glinting Ice Crystals */}
      <PowderSpraySystem
        emitterRef={sprayStateRef}
        plumeColor={activeTheme.cloudSeaTop}
        crystalColor={activeTheme.glintColor}
      />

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
            <meshStandardMaterial color={g.color} emissive={g.color} emissiveIntensity={0.35} />
          </mesh>
        </group>
      ))}

      {/* Park Kicker Jumps */}
      {kickers.map((k) => (
        <group key={k.id} position={[k.x, k.y, k.z]} rotation={[0, k.yaw, 0]}>
          <mesh position={[0, 0.75, 0]} rotation={[0.25, 0, 0]}>
            <boxGeometry args={[6.4, 1.3, 6.2]} />
            <meshStandardMaterial color="#f0f9ff" roughness={0.82} />
          </mesh>
          {[-3.2, 3.2].map((ox, idx) => (
            <mesh key={idx} position={[ox, 1.45, 2.8]}>
              <boxGeometry args={[0.2, 0.85, 0.2]} />
              <meshStandardMaterial color="#f97316" emissive="#f97316" emissiveIntensity={0.5} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Safety Trail Boundary Posts (FIS Blue on Ice/Racing, Orange elsewhere) */}
      {markers.map((m, idx) => (
        <mesh key={idx} position={[m.x, m.y + 0.9, m.z]}>
          <cylinderGeometry args={[0.09, 0.11, 1.8, 6]} />
          <meshStandardMaterial
            color={isIceTrack || isFisRace ? '#0284c7' : '#f97316'}
            roughness={0.5}
          />
        </mesh>
      ))}

      {/* Finish Line Arch at Bottom of Selected Trail */}
      <group
        position={[endSample.x, sampleLocalY(endSample.x, endSample.z), endSample.z]}
        rotation={[0, Math.atan2(endSample.tx, endSample.tz), 0]}
      >
        {[-12, 12].map((fx, idx) => (
          <mesh key={idx} position={[fx, 4, 0]}>
            <cylinderGeometry args={[0.38, 0.44, 8, 10]} />
            <meshStandardMaterial color="#ffd08a" />
          </mesh>
        ))}
        <mesh position={[0, 7.2, 0]}>
          <boxGeometry args={[24.8, 1.6, 0.5]} />
          <meshStandardMaterial color="#0284c7" emissive="#38bdf8" emissiveIntensity={0.55} />
        </mesh>
      </group>

      {/* Playable Dual-Style Rider (28-bone PBR Tripo OR 64-MBTI Chibi) */}
      <group ref={riderGroupRef} visible={cameraView !== 'fpv'}>
        <RiderAvatar
          profile={profile}
          inGameMode
          carveLean={carveLeanState}
          edgeAngle={edgeAngleState}
          boardSlipRad={boardSlipState}
          comFwd={comFwdState}
          crouchFactor={crouchState}
          airborne={airborneState}
          speedKmh={speedState}
          headlampIntensity={activeTheme.headlampStrength}
        />
      </group>

      {/* Freeze-Frame Free Camera Orbit in Photo Mode */}
      {photoMode && (
        <OrbitControls
          target={[phys.current.x, phys.current.y + 1.05, phys.current.z]}
          minDistance={2.2}
          maxDistance={28}
          maxPolarAngle={Math.PI / 2 - 0.04}
          enableDamping
        />
      )}

      {/* Subtle Cold Smoke HDR Bloom + ACES Output */}
      <CinematicPostFX bloomStrength={activeTheme.bloomStrength} bloomThreshold={0.9} bloomRadius={0.45} />

      <group name={`base-${BASE_ELEVATION}`} />
    </>
  );
};

interface ThaiwooRunSceneProps {
  trailId: string;
  runNonce: number;
  controlInputRef: React.MutableRefObject<PlayControlInput>;
  snapshotBuilderRef?: React.MutableRefObject<(() => RunResult) | null>;
  onCanvasReady?: (canvas: HTMLCanvasElement) => void;
  onHudUpdate: (hud: LiveHudState) => void;
  onFinish: (result: RunResult) => void;
}

export const ThaiwooRunScene: React.FC<ThaiwooRunSceneProps> = ({
  trailId,
  runNonce,
  controlInputRef,
  snapshotBuilderRef,
  onCanvasReady,
  onHudUpdate,
  onFinish,
}) => {
  const compiled = useMemo(() => getCompiledTrail(trailId), [trailId]);
  const cameraView = useGameStore((s) => s.cameraView);

  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      gl={{
        preserveDrawingBuffer: true,
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.04,
      }}
      camera={{ fov: cameraView === 'fpv' ? 76 : cameraView === 'low' ? 60 : 54, near: 0.2, far: 5200 }}
      onCreated={({ gl }) => {
        onCanvasReady?.(gl.domElement);
      }}
      className="w-full h-full"
    >
      <ThaiwooRunLoop
        compiled={compiled}
        runNonce={runNonce}
        controlInputRef={controlInputRef}
        snapshotBuilderRef={snapshotBuilderRef}
        onHudUpdate={onHudUpdate}
        onFinish={onFinish}
      />
    </Canvas>
  );
};
