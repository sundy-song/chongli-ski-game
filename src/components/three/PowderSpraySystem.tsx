import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getSoftParticleTexture } from '../../three/coldsmoke/particleTexture';

export interface PowderSpraySystemProps {
  emitterRef: React.MutableRefObject<{
    x: number;
    y: number;
    z: number;
    yaw: number;
    lean: number;
    skidIntensity?: number;
    airborne: boolean;
    speedMps: number;
    landingBurst: number;
  }>;
  plumeColor: string;
  crystalColor: string;
}

const PLUME_COUNT = 160;
const GRAIN_COUNT = 220;

interface ParticlePool {
  pos: Float32Array;
  vel: Float32Array;
  age: Float32Array;
  life: Float32Array;
  head: number;
}

function createPool(n: number): ParticlePool {
  const age = new Float32Array(n);
  age.fill(99);
  return {
    pos: new Float32Array(n * 3),
    vel: new Float32Array(n * 3),
    age,
    life: new Float32Array(n),
    head: 0,
  };
}

/**
 * Cold Smoke backlit powder spray billowing plumes & glittering edge ice crystals
 */
export const PowderSpraySystem: React.FC<PowderSpraySystemProps> = ({
  emitterRef,
  plumeColor,
  crystalColor,
}) => {
  const plumePtsRef = useRef<THREE.Points>(null);
  const grainPtsRef = useRef<THREE.Points>(null);
  const spriteTex = useMemo(() => getSoftParticleTexture(), []);

  const pools = useMemo(
    () => ({
      plume: createPool(PLUME_COUNT),
      grain: createPool(GRAIN_COUNT),
    }),
    []
  );

  const spawnParticle = (
    pool: ParticlePool,
    maxN: number,
    px: number,
    py: number,
    pz: number,
    vx: number,
    vy: number,
    vz: number,
    life: number
  ) => {
    const i = pool.head;
    pool.head = (pool.head + 1) % maxN;
    pool.pos[i * 3] = px;
    pool.pos[i * 3 + 1] = py;
    pool.pos[i * 3 + 2] = pz;
    pool.vel[i * 3] = vx;
    pool.vel[i * 3 + 1] = vy;
    pool.vel[i * 3 + 2] = vz;
    pool.age[i] = 0;
    pool.life[i] = life;
  };

  useFrame((_, rawDt) => {
    const dt = Math.min(0.05, rawDt);
    const e = emitterRef.current;

    const fwdX = Math.sin(e.yaw);
    const fwdZ = Math.cos(e.yaw);
    const rightX = fwdZ;
    const rightZ = -fwdX;

    // Emit spray proportionally to edge bite * speed + skid snow shaving + landing impulse
    const skidBoost = (e.skidIntensity ?? 0) * 1.45;
    const carveDrive = !e.airborne && e.speedMps > 4.2
      ? Math.min(1.65, (Math.abs(e.lean) * 0.85 + skidBoost) * (e.speedMps / 15))
      : 0;
    const burst = e.landingBurst > 0 ? 1.5 : 0;
    const sprayDir = e.lean >= 0 ? -1 : 1; // spray throws outside the turn

    const plumeSpawns = Math.floor((carveDrive * 3.8 + burst * 10) * (dt * 60));
    for (let s = 0; s < plumeSpawns; s++) {
      const spread = (Math.random() - 0.5) * 0.45;
      const sx = e.x - fwdX * (0.3 + Math.random() * 0.5) + rightX * (sprayDir * 0.25 + spread);
      const sz = e.z - fwdZ * (0.3 + Math.random() * 0.5) + rightZ * (sprayDir * 0.25 + spread);
      const sideSpeed = (2.6 + Math.random() * 3.2 + burst * 2.0) * (burst > 0 ? (Math.random() > 0.5 ? 1 : -1) : sprayDir);
      spawnParticle(
        pools.plume,
        PLUME_COUNT,
        sx,
        e.y + 0.14 + Math.random() * 0.12,
        sz,
        rightX * sideSpeed - fwdX * 1.4,
        1.1 + Math.random() * 1.4 + burst * 1.2,
        rightZ * sideSpeed - fwdZ * 1.4,
        0.55 + Math.random() * 0.45
      );
    }

    const grainSpawns = Math.floor((carveDrive * 5.2 + burst * 12) * (dt * 60));
    for (let s = 0; s < grainSpawns; s++) {
      const sideSpeed = (3.4 + Math.random() * 4.5) * (burst > 0 ? (Math.random() > 0.5 ? 1 : -1) : sprayDir);
      spawnParticle(
        pools.grain,
        GRAIN_COUNT,
        e.x - fwdX * 0.4 + (Math.random() - 0.5) * 0.35,
        e.y + 0.15,
        e.z - fwdZ * 0.4 + (Math.random() - 0.5) * 0.35,
        rightX * sideSpeed + (Math.random() - 0.5) * 1.2,
        2.2 + Math.random() * 2.8,
        rightZ * sideSpeed + (Math.random() - 0.5) * 1.2,
        0.45 + Math.random() * 0.4
      );
    }
    e.landingBurst = Math.max(0, e.landingBurst - dt * 4);

    // Step plume physics
    const stepPool = (
      pool: ParticlePool,
      maxN: number,
      gravity: number,
      drag: number,
      pts: THREE.Points | null
    ) => {
      for (let i = 0; i < maxN; i++) {
        pool.age[i] += dt;
        const p3 = i * 3;
        if (pool.age[i] < pool.life[i]) {
          pool.vel[p3] *= drag;
          pool.vel[p3 + 1] = pool.vel[p3 + 1] * drag - gravity * dt;
          pool.vel[p3 + 2] *= drag;
          pool.pos[p3] += pool.vel[p3] * dt;
          pool.pos[p3 + 1] += pool.vel[p3 + 1] * dt;
          pool.pos[p3 + 2] += pool.vel[p3 + 2] * dt;
        } else {
          pool.pos[p3 + 1] = -9999; // Park expired vertices safely out of view
        }
      }
      if (pts) {
        pts.geometry.attributes.position.needsUpdate = true;
      }
    };

    stepPool(pools.plume, PLUME_COUNT, 2.2, 0.94, plumePtsRef.current);
    stepPool(pools.grain, GRAIN_COUNT, 7.6, 0.985, grainPtsRef.current);
  });

  return (
    <group>
      <points ref={plumePtsRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[pools.plume.pos, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={spriteTex}
          color={plumeColor}
          size={0.54}
          transparent
          alphaTest={0.01}
          opacity={0.32}
          depthWrite={false}
        />
      </points>
      <points ref={grainPtsRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[pools.grain.pos, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={spriteTex}
          color={crystalColor}
          size={0.26}
          transparent
          alphaTest={0.01}
          opacity={0.85}
          depthWrite={false}
        />
      </points>
    </group>
  );
};
