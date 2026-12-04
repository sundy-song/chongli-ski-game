import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { ChibiRiderModel } from './ChibiRiderModel';
import { ThaiwooWorldMesh } from './ThaiwooWorldMesh';
import { useGameStore, type RunResult } from '../../store/useGameStore';
import { getGearById } from '../../data/catalog';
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
import type { LiveHudState } from './ChongliRunScene';

interface TrailObjectProps {
  compiled: CompiledTrail;
  firstPerson: boolean;
  runNonce: number;
  controlInputRef: React.MutableRefObject<{
    left: boolean;
    right: boolean;
    steerAxis?: number;
    tuck: boolean;
    brake: boolean;
    jumpQueued: boolean;
  }>;
  onHudUpdate: (hud: LiveHudState) => void;
  onFinish: (result: RunResult) => void;
}

const ThaiwooRunLoop: React.FC<TrailObjectProps> = ({
  compiled,
  firstPerson,
  runNonce,
  controlInputRef,
  onHudUpdate,
  onFinish,
}) => {
  const profile = useGameStore((s) => s.profile);
  const { camera } = useThree();
  const riderGroupRef = useRef<THREE.Group>(null);
  const sprayRef = useRef<THREE.Group>(null);

  const [carveLeanState, setCarveLeanState] = useState(0);
  const [crouchState, setCrouchState] = useState(0);
  const [sprayIntensity, setSprayIntensity] = useState(0);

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
    vx: startSample.tx * 7,
    vy: 0,
    vz: startSample.tz * 7,
    speed: 8,
    yaw: Math.atan2(startSample.tx, startSample.tz),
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
      vx: s.tx * 7,
      vy: 0,
      vz: s.tz * 7,
      speed: 8,
      yaw,
      airborne: false,
      spinAngle: 0,
      airTrickAwarded: false,
      elapsed: 0,
      topSpeedKmh: 0,
      styleScore: 0,
      tricksLanded: 0,
      finished: false,
      progressT: 0,
      noticeText: isIceTrack
        ? `4G 兰巴达 · 国内首条高山速降冰状雪赛道！注意单刃控速`
        : isFisRace
          ? `${compiled.data.code} ${compiled.data.name} · FIS 国际认证赛道！`
          : `出发！太舞 ${compiled.data.code} ${compiled.data.name}`,
      noticeTimer: 3.0,
      hudTimer: 0,
      lean: 0,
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
    camera.lookAt(s.x + fwdX * 9, startY + 1.0, s.z + fwdZ * 9);
  }, [compiled, runNonce, gates, kickers, camera]);

  const normalTmp = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const p = phys.current;
    const inp = controlInputRef.current;

    if (!p.finished) {
      p.elapsed += dt;

      // Combine keyboard + analog touch steering (+1 = left, -1 = right)
      const keySteer = (inp.left ? 1 : 0) - (inp.right ? 1 : 0);
      const steer = Math.max(-1, Math.min(1, keySteer + (inp.steerAxis ?? 0)));
      p.lean = THREE.MathUtils.lerp(p.lean, steer, dt * 8);

      // Turn yaw smoothly
      const turnRate = (p.airborne ? 0.55 : 1.75 * agilityMod) * steer;
      p.yaw += turnRate * dt;

      // Sample real DEM surface normal at current world (x, z)
      sampleNormal(p.x, p.z, normalTmp);
      // Downhill gravity acceleration along tangent plane: a_slope = g * (0,-1,0) projected onto plane
      // Tangent component in XZ: (g * n.x * n.y, g * n.z * n.y)
      const gx = 9.81 * normalTmp.x * normalTmp.y * (isIceTrack ? 2.45 : 2.15);
      const gz = 9.81 * normalTmp.z * normalTmp.y * (isIceTrack ? 2.45 : 2.15);

      const fwdX = Math.sin(p.yaw);
      const fwdZ = Math.cos(p.yaw);

      const tuckMult = inp.tuck ? 1.28 : 1.0;
      const brakeDrag = inp.brake ? (isIceTrack ? 0.9 : 0.85) : 0.994;

      // Apply gravity acceleration into velocity
      p.vx += gx * tuckMult * dt;
      p.vz += gz * tuckMult * dt;

      // Align velocity toward board/ski direction (carving grip!)
      const rawSpeed = Math.hypot(p.vx, p.vz);
      const gripBlend = p.airborne ? 0.04 : Math.min(1, dt * (isIceTrack ? 3.8 : 4.8) * edgeGripMod);
      const targetVx = fwdX * rawSpeed;
      const targetVz = fwdZ * rawSpeed;
      p.vx = THREE.MathUtils.lerp(p.vx, targetVx, gripBlend);
      p.vz = THREE.MathUtils.lerp(p.vz, targetVz, gripBlend);

      // Natural aerodynamic & snow drag + gentle carving bleed
      const speedCap = (18 + compiled.data.avgSlopeDeg * 0.85 + (isIceTrack ? 3.5 : 0)) * tuckMult;
      if (Math.abs(steer) > 0.15 && !p.airborne) {
        p.vx *= 1 - 0.055 * Math.abs(steer) * dt;
        p.vz *= 1 - 0.055 * Math.abs(steer) * dt;
        if (rawSpeed > 10) p.styleScore += Math.round(16 * dt);
      }
      if (inp.brake && !p.airborne) {
        const bFactor = Math.pow(brakeDrag, dt * 60);
        p.vx *= bFactor;
        p.vz *= bFactor;
      }

      // Check proximity to selected trail & adjacent Thaiwoo trails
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

      // Soft check across all 22 trails to identify where rider actually is
      const globalNearest = findNearestTrail(p.x, p.z);
      const onGroomedTrail = globalNearest.distM <= globalNearest.compiled.halfWidth + 5;
      p.activeTrailName = `${globalNearest.compiled.data.code} ${globalNearest.compiled.data.name}`;

      // Soft powder drag when wandering outside groomed runs
      if (!onGroomedTrail && !p.airborne) {
        p.vx *= 1 - 0.48 * dt;
        p.vz *= 1 - 0.48 * dt;
        if (p.noticeTimer <= 0) {
          p.noticeText = '进入道外深粉雪区！可往明亮压雪道刻滑回归';
          p.noticeTimer = 1.6;
        }
      }

      // Gentle boundary assist if way too far off selected mountain corridor (>130m from any trail)
      if (globalNearest.distM > 125) {
        const toTrailX = globalNearest.sample.x - p.x;
        const toTrailZ = globalNearest.sample.z - p.z;
        const len = Math.hypot(toTrailX, toTrailZ) || 1;
        p.vx += (toTrailX / len) * 14 * dt;
        p.vz += (toTrailZ / len) * 14 * dt;
      }

      // Maintain minimum glide & enforce speed cap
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
        setSprayIntensity(!p.airborne && Math.abs(p.lean) > 0.25 && p.speed > 9 ? 1 : 0);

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
        });
      }
    }

    // Rider Mesh Transform aligned cleanly above DEM surface (+0.22m prevents snow triangle clipping)
    if (riderGroupRef.current) {
      const mogulRipple =
        isMogulRun && !p.airborne && p.progressT > 0.25 && p.progressT < 0.78
          ? Math.abs(Math.sin(p.progressT * 85)) * 0.14
          : 0;
      riderGroupRef.current.position.set(p.x, p.y + 0.22 + mogulRipple, p.z);
      const fwdX = Math.sin(p.yaw);
      const fwdZ = Math.cos(p.yaw);
      const slopeAhead = sampleLocalY(p.x + fwdX * 3, p.z + fwdZ * 3) - p.y;
      const slopePitch = -Math.atan2(slopeAhead, 3);
      riderGroupRef.current.rotation.set(slopePitch, p.yaw + p.spinAngle, 0, 'YXZ');
    }

    if (sprayRef.current) {
      sprayRef.current.position.set(p.x, p.y + 0.3, p.z);
    }

    // Smooth Chase or Goggle First-Person Camera along travel direction
    const fwdX = Math.sin(p.yaw);
    const fwdZ = Math.cos(p.yaw);
    if (firstPerson) {
      const eyeY = p.y + 1.35 * (0.72 + ((profile.heightCm - 125) / 75) * 0.34);
      camera.position.set(p.x + fwdX * 0.2, eyeY, p.z + fwdZ * 0.2);
      const lookY = sampleLocalY(p.x + fwdX * 18, p.z + fwdZ * 18) + 0.9;
      camera.lookAt(p.x + fwdX * 18, lookY, p.z + fwdZ * 18);
    } else {
      const targetCamX = p.x - fwdX * 6.5;
      const targetCamZ = p.z - fwdZ * 6.5;
      const camGround = sampleLocalY(targetCamX, targetCamZ);
      const targetCamY = Math.max(p.y + 3.2, camGround + 2.4) + (p.airborne ? 0.5 : 0);
      camera.position.lerp(new THREE.Vector3(targetCamX, targetCamY, targetCamZ), 0.14);
      camera.lookAt(p.x + fwdX * 9, p.y + 0.95, p.z + fwdZ * 9);
    }
  });

  return (
    <>
      <color attach="background" args={['#93c5fd']} />
      <fog attach="fog" args={['#dbeeff', 260, 2850]} />

      <hemisphereLight args={['#e0f2fe', '#64748b', 0.85]} />
      <directionalLight position={[320, 680, 260]} intensity={1.75} color="#fff8ec" />
      <directionalLight position={[-280, 320, -240]} intensity={0.55} color="#93c5fd" />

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
      <group ref={riderGroupRef} visible={!firstPerson}>
        <ChibiRiderModel
          profile={profile}
          inGameMode
          carveLean={carveLeanState}
          crouchFactor={crouchState}
        />
      </group>

      <group name={`base-${BASE_ELEVATION}`} />
    </>
  );
};

interface ThaiwooRunSceneProps {
  trailId: string;
  firstPerson: boolean;
  runNonce: number;
  controlInputRef: React.MutableRefObject<{
    left: boolean;
    right: boolean;
    steerAxis?: number;
    tuck: boolean;
    brake: boolean;
    jumpQueued: boolean;
  }>;
  onHudUpdate: (hud: LiveHudState) => void;
  onFinish: (result: RunResult) => void;
}

export const ThaiwooRunScene: React.FC<ThaiwooRunSceneProps> = ({
  trailId,
  firstPerson,
  runNonce,
  controlInputRef,
  onHudUpdate,
  onFinish,
}) => {
  const compiled = useMemo(() => getCompiledTrail(trailId), [trailId]);

  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.04,
      }}
      camera={{ fov: firstPerson ? 74 : 56, near: 0.2, far: 3600 }}
      className="w-full h-full"
    >
      <ThaiwooRunLoop
        compiled={compiled}
        firstPerson={firstPerson}
        runNonce={runNonce}
        controlInputRef={controlInputRef}
        onHudUpdate={onHudUpdate}
        onFinish={onFinish}
      />
    </Canvas>
  );
};
