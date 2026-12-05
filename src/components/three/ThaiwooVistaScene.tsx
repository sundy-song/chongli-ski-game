import React, { useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ThaiwooWorldMesh } from './ThaiwooWorldMesh';
import { ChibiRiderModel } from './ChibiRiderModel';
import { CinematicAtmosphere } from './CinematicAtmosphere';
import { useGameStore } from '../../store/useGameStore';
import { getCompiledTrail, sampleLocalY } from '../../three/thaiwooTerrain';

const VistaStage: React.FC = () => {
  const profile = useGameStore((s) => s.profile);
  const spot = useMemo(() => {
    const trail = getCompiledTrail('tw-4c-huaerzi');
    const s = trail.samples[Math.min(6, trail.samples.length - 1)];
    const yaw = Math.atan2(s.tx, s.tz);
    return { x: s.x, y: sampleLocalY(s.x, s.z), z: s.z, yaw };
  }, []);
  const skier = useMemo(
    () => ({ ...profile, discipline: 'ski' as const, gogglePosition: 'eyes' as const, headwearMode: 'helmet' as const }),
    [profile]
  );

  useFrame(({ clock, camera: active }) => {
    const t = clock.elapsedTime;
    const fx = Math.sin(spot.yaw);
    const fz = Math.cos(spot.yaw);
    const rx = fz;
    const rz = -fx;
    const sway = Math.sin(t * 0.15) * 1.4;
    active.position.set(
      spot.x - fx * 6.4 + rx * (0.7 + sway * 0.35),
      spot.y + 2.25 + Math.sin(t * 0.2) * 0.08,
      spot.z - fz * 6.4 + rz * (0.7 + sway * 0.35)
    );
    active.lookAt(spot.x + fx * 22, spot.y + 1.6, spot.z + fz * 22);
  });

  return (
    <>
      <CinematicAtmosphere />
      <ThaiwooWorldMesh mode="play" selectedTrailId="tw-4c-huaerzi" />
      <group position={[spot.x, spot.y + 0.16, spot.z]} rotation={[0.08, spot.yaw, 0]}>
        <ChibiRiderModel profile={skier} inGameMode alpineTechnique="parallel" />
      </group>
    </>
  );
};

export const ThaiwooVistaScene: React.FC = () => (
  <Canvas
    dpr={[1, 1.25]}
    gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.18 }}
    camera={{ fov: 42, near: 0.2, far: 3600, position: [0, 40, 80] }}
    className="absolute inset-0"
  >
    <VistaStage />
  </Canvas>
);
