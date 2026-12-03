import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { RiderModel } from './RiderModel';
import { useGameStore, type CameraPreset } from '../../store/useGameStore';
import type { ShowcaseBackdrop } from '../../types';

const CAMERA_TARGETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  full: { pos: [0.35, 1.45, 3.65], target: [0, 0.96, 0] },
  head: { pos: [0.18, 1.68, 1.35], target: [0, 1.58, 0] },
  board: { pos: [1.35, 0.65, 1.65], target: [0.08, 0.35, 0] },
  back: { pos: [-0.25, 1.45, -3.55], target: [0, 0.98, 0] },
};

const CameraRig: React.FC<{
  preset: CameraPreset;
  nonce: number;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}> = ({ preset, nonce, controlsRef }) => {
  const { camera } = useThree();
  const animatingRef = useRef(false);
  const desiredPos = useRef(new THREE.Vector3(...CAMERA_TARGETS.full.pos));
  const desiredTarget = useRef(new THREE.Vector3(...CAMERA_TARGETS.full.target));

  useEffect(() => {
    const cfg = CAMERA_TARGETS[preset];
    desiredPos.current.set(...cfg.pos);
    desiredTarget.current.set(...cfg.target);
    animatingRef.current = true;
  }, [preset, nonce]);

  useFrame(() => {
    if (!animatingRef.current || !controlsRef.current) return;
    camera.position.lerp(desiredPos.current, 0.1);
    controlsRef.current.target.lerp(desiredTarget.current, 0.1);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(desiredPos.current) < 0.025 &&
      controlsRef.current.target.distanceTo(desiredTarget.current) < 0.025
    ) {
      animatingRef.current = false;
    }
  });

  return null;
};

/** 崇礼雪山与白桦松林背景 */
const ChongliEnvironment: React.FC<{ backdrop: ShowcaseBackdrop }> = ({ backdrop }) => {
  const bgColors: Record<ShowcaseBackdrop, string> = {
    chongli_summit: '#1d4f8a',
    lodge_deck: '#2c1f38',
    studio_clean: '#0f172a',
  };

  const mountains = useMemo(
    () => [
      { pos: [-8, 1.6, -12] as [number, number, number], r: 5.5, h: 6.5, c: '#dbeafe' },
      { pos: [0, 2.2, -15] as [number, number, number], r: 7.5, h: 8.2, c: '#eff6ff' },
      { pos: [9, 1.8, -11] as [number, number, number], r: 5.8, h: 6.8, c: '#cbd5e1' },
      { pos: [-14, 1.0, -7] as [number, number, number], r: 4.2, h: 4.8, c: '#e2e8f0' },
      { pos: [13, 1.1, -6] as [number, number, number], r: 4.6, h: 5.2, c: '#e2e8f0' },
    ],
    []
  );

  const trees = useMemo(
    () => [
      [-3.4, 0, -3.2],
      [-4.6, 0, -2.0],
      [3.6, 0, -2.8],
      [4.5, 0, -4.1],
      [-2.2, 0, -4.8],
      [2.1, 0, -5.2],
    ] as [number, number, number][],
    []
  );

  return (
    <>
      <color attach="background" args={[bgColors[backdrop]]} />
      <fog
        attach="fog"
        args={[bgColors[backdrop], backdrop === 'studio_clean' ? 8 : 9, backdrop === 'studio_clean' ? 22 : 28]}
      />

      {/* Lighting tailored per backdrop */}
      {backdrop === 'chongli_summit' && (
        <>
          <ambientLight intensity={0.75} color="#dbeafe" />
          <directionalLight
            position={[6, 10, 6]}
            intensity={1.9}
            color="#fffaf0"
            castShadow
            shadow-mapSize={[1024, 1024]}
          />
          <directionalLight position={[-6, 4, -5]} intensity={0.7} color="#7dd3fc" />
        </>
      )}

      {backdrop === 'lodge_deck' && (
        <>
          <ambientLight intensity={0.6} color="#fed7aa" />
          <directionalLight
            position={[7, 6, 5]}
            intensity={2.0}
            color="#fb923c"
            castShadow
            shadow-mapSize={[1024, 1024]}
          />
          <pointLight position={[-3, 3, 2]} intensity={1.4} color="#fde047" />
        </>
      )}

      {backdrop === 'studio_clean' && (
        <>
          <ambientLight intensity={0.6} color="#e2e8f0" />
          <directionalLight
            position={[4, 8, 5]}
            intensity={1.65}
            color="#ffffff"
            castShadow
            shadow-mapSize={[1024, 1024]}
          />
          <directionalLight position={[-5, 5, -4]} intensity={1.1} color="#38bdf8" />
          <directionalLight position={[0, 3, -6]} intensity={0.9} color="#f472b6" />
        </>
      )}

      {/* Ground / Pedestal */}
      {backdrop === 'studio_clean' ? (
        <group>
          <mesh position={[0, -0.05, 0]} receiveShadow>
            <cylinderGeometry args={[1.55, 1.75, 0.1, 48]} />
            <meshStandardMaterial color="#1e293b" roughness={0.32} metalness={0.45} />
          </mesh>
          <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.45, 1.52, 64]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.6} />
          </mesh>
        </group>
      ) : backdrop === 'lodge_deck' ? (
        <group>
          <mesh position={[0, -0.04, 0]} receiveShadow>
            <cylinderGeometry args={[2.5, 2.6, 0.08, 36]} />
            <meshStandardMaterial color="#5c3d2e" roughness={0.82} />
          </mesh>
          <mesh position={[0, -0.09, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <circleGeometry args={[22, 48]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.92} />
          </mesh>
        </group>
      ) : (
        <mesh position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[26, 64]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.9} />
        </mesh>
      )}

      {/* Distant Chongli Snow Mountains & Pine Trees */}
      {backdrop !== 'studio_clean' && (
        <group>
          {mountains.map((m, idx) => (
            <mesh key={idx} position={m.pos}>
              <coneGeometry args={[m.r, m.h, 6]} />
              <meshStandardMaterial color={m.c} roughness={0.92} flatShading />
            </mesh>
          ))}
          {trees.map((tp, idx) => (
            <group key={idx} position={tp}>
              <mesh position={[0, 0.45, 0]}>
                <cylinderGeometry args={[0.07, 0.1, 0.9, 6]} />
                <meshStandardMaterial color="#4b3621" roughness={0.9} />
              </mesh>
              <mesh position={[0, 1.35, 0]}>
                <coneGeometry args={[0.62, 1.6, 7]} />
                <meshStandardMaterial color="#1e4d3b" roughness={0.9} flatShading />
              </mesh>
              <mesh position={[0, 2.05, 0]}>
                <coneGeometry args={[0.45, 1.2, 7]} />
                <meshStandardMaterial color="#e2e8f0" roughness={0.85} flatShading />
              </mesh>
            </group>
          ))}
          <Sparkles
            count={110}
            scale={[10, 6, 10]}
            size={2.6}
            speed={0.45}
            opacity={0.75}
            color="#ffffff"
          />
        </group>
      )}

      <ContactShadows
        position={[0, 0.005, 0]}
        opacity={0.5}
        scale={6}
        blur={2.2}
        far={3}
      />
    </>
  );
};

interface ShowcaseSceneProps {
  onCanvasReady?: (canvas: HTMLCanvasElement) => void;
}

export const ShowcaseScene: React.FC<ShowcaseSceneProps> = ({ onCanvasReady }) => {
  const profile = useGameStore((s) => s.profile);
  const cameraPreset = useGameStore((s) => s.cameraPreset);
  const cameraPresetNonce = useGameStore((s) => s.cameraPresetNonce);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{ preserveDrawingBuffer: true, antialias: true }}
      camera={{ position: CAMERA_TARGETS.full.pos, fov: 38, near: 0.1, far: 100 }}
      onCreated={({ gl }) => {
        onCanvasReady?.(gl.domElement);
      }}
      className="w-full h-full"
    >
      <ChongliEnvironment backdrop={profile.showcaseBackdrop} />
      <RiderModel profile={profile} />
      <OrbitControls
        ref={controlsRef}
        target={CAMERA_TARGETS.full.target}
        enablePan={false}
        minDistance={1.1}
        maxDistance={6.2}
        minPolarAngle={0.22}
        maxPolarAngle={Math.PI / 2 - 0.03}
        enableDamping
        dampingFactor={0.08}
      />
      <CameraRig
        preset={cameraPreset}
        nonce={cameraPresetNonce}
        controlsRef={controlsRef}
      />
    </Canvas>
  );
};
