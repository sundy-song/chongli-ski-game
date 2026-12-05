import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

function makeFlareTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,248,230,0.95)');
  g.addColorStop(0.18, 'rgba(255,214,140,0.45)');
  g.addColorStop(0.45, 'rgba(255,186,90,0.12)');
  g.addColorStop(1, 'rgba(255,186,90,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Warm sun, aerial haze, and a soft streak that stays in frame. */
export const CinematicAtmosphere: React.FC<{ follow?: boolean }> = ({ follow = false }) => {
  const sun = useRef<THREE.Group>(null);
  const { camera } = useThree();
  const flare = useMemo(() => makeFlareTexture(), []);
  const ahead = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    if (!follow || !sun.current) return;
    camera.getWorldDirection(ahead);
    ahead.y = Math.max(0.22, ahead.y * 0.35 + 0.42);
    ahead.x += 0.28;
    ahead.normalize();
    sun.current.position.copy(camera.position).addScaledVector(ahead, 70);
    sun.current.quaternion.copy(camera.quaternion);
  });

  return (
    <>
      <color attach="background" args={['#9eb4c9']} />
      <fog attach="fog" args={['#c5d3e2', 90, 2100]} />
      <hemisphereLight args={['#f4f7fb', '#6d7c6a', 0.55]} />
      <directionalLight position={[480, 620, -220]} intensity={2.35} color="#fff4df" />
      <directionalLight position={[-260, 180, 320]} intensity={0.38} color="#9ec4e6" />
      <group ref={sun} position={follow ? [0, 40, 0] : [220, 380, -60]}>
        {flare && (
          <sprite scale={[34, 34, 1]}>
            <spriteMaterial
              map={flare}
              transparent
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              opacity={0.72}
            />
          </sprite>
        )}
      </group>
    </>
  );
};
