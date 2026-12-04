import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { ChibiRiderModel } from './ChibiRiderModel';
import { useGameStore, type CameraPreset } from '../../store/useGameStore';
import type { ShowcaseBackdrop } from '../../types';

const CAMERA_TARGETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  full: { pos: [0.26, 1.14, 3.12], target: [0, 0.78, 0] },
  head: { pos: [0.16, 1.26, 1.18], target: [0, 1.18, 0] },
  board: { pos: [1.08, 0.46, 1.38], target: [0.04, 0.24, 0] },
  back: { pos: [-0.22, 1.12, -3.08], target: [0, 0.78, 0] },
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
    camera.position.lerp(desiredPos.current, 0.12);
    controlsRef.current.target.lerp(desiredTarget.current, 0.12);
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

const StudioEnvironmentLighting: React.FC<{ backdrop: ShowcaseBackdrop }> = ({ backdrop }) => {
  const bgColors: Record<ShowcaseBackdrop, string> = {
    blindbox_pastel: '#e6effc',
    chongli_summit: '#72b4f5',
    lodge_deck: '#3b2442',
    studio_clean: '#f1f5f9',
  };

  const mountains = useMemo(
    () => [
      { pos: [-8, 1.5, -12] as [number, number, number], r: 5.5, h: 6.5, c: '#e2efff' },
      { pos: [0, 2.1, -15] as [number, number, number], r: 7.5, h: 8.2, c: '#f5f9ff' },
      { pos: [9, 1.7, -11] as [number, number, number], r: 5.8, h: 6.8, c: '#d8e6f8' },
      { pos: [-14, 1.0, -7] as [number, number, number], r: 4.2, h: 4.8, c: '#e8eff9' },
      { pos: [13, 1.1, -6] as [number, number, number], r: 4.6, h: 5.2, c: '#e8eff9' },
    ],
    []
  );

  const trees = useMemo(
    () =>
      [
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
        args={[
          bgColors[backdrop],
          backdrop === 'chongli_summit' || backdrop === 'lodge_deck' ? 10 : 12,
          28,
        ]}
      />

      {/* Fast Frame-1 Studio Softbox Lighting (Zero PMREM delay across all devices) */}
      <hemisphereLight
        args={[
          backdrop === 'lodge_deck' ? '#fed7aa' : '#ffffff',
          backdrop === 'lodge_deck' ? '#4c1d95' : '#cbd5e1',
          backdrop === 'lodge_deck' ? 0.95 : 1.25,
        ]}
      />
      <ambientLight
        intensity={backdrop === 'lodge_deck' ? 0.35 : 0.48}
        color={backdrop === 'lodge_deck' ? '#fed7aa' : '#f8fafc'}
      />
      <directionalLight
        position={[4.2, 7.5, 6.2]}
        intensity={backdrop === 'lodge_deck' ? 1.75 : 1.45}
        color={backdrop === 'lodge_deck' ? '#fb923c' : '#fffcf5'}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
      />
      <directionalLight
        position={[-4.8, 4.2, 3.5]}
        intensity={0.78}
        color="#dbeafe"
      />
      <directionalLight
        position={[0, 4.5, -5.5]}
        intensity={0.95}
        color={backdrop === 'lodge_deck' ? '#fde047' : '#e0f2fe'}
      />

      {/* Pedestal / Ground per Backdrop */}
      {backdrop === 'blindbox_pastel' && (
        <group>
          <mesh position={[0, -0.06, 0]} receiveShadow>
            <cylinderGeometry args={[1.38, 1.52, 0.12, 64]} />
            <meshPhysicalMaterial
              color="#ffffff"
              roughness={0.22}
              metalness={0.05}
              clearcoat={0.65}
            />
          </mesh>
          <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.28, 1.35, 64]} />
            <meshBasicMaterial color="#60a5fa" transparent opacity={0.55} />
          </mesh>
          <mesh position={[0, -0.14, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <circleGeometry args={[20, 64]} />
            <meshStandardMaterial color="#dce8fc" roughness={0.95} />
          </mesh>
          <Sparkles
            count={45}
            scale={[4.8, 3.2, 4.8]}
            position={[0, 1.1, 0]}
            size={2.2}
            speed={0.3}
            opacity={0.65}
            color="#ffffff"
          />
        </group>
      )}

      {backdrop === 'studio_clean' && (
        <group>
          <mesh position={[0, -0.05, 0]} receiveShadow>
            <cylinderGeometry args={[1.4, 1.55, 0.1, 64]} />
            <meshPhysicalMaterial color="#ffffff" roughness={0.3} clearcoat={0.4} />
          </mesh>
          <mesh position={[0, -0.11, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <circleGeometry args={[20, 64]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.9} />
          </mesh>
        </group>
      )}

      {backdrop === 'lodge_deck' && (
        <group>
          <mesh position={[0, -0.04, 0]} receiveShadow>
            <cylinderGeometry args={[2.3, 2.45, 0.08, 48]} />
            <meshStandardMaterial color="#714b38" roughness={0.78} />
          </mesh>
          <mesh position={[0, -0.09, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <circleGeometry args={[24, 48]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.92} />
          </mesh>
        </group>
      )}

      {backdrop === 'chongli_summit' && (
        <mesh position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[26, 64]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.88} />
        </mesh>
      )}

      {(backdrop === 'chongli_summit' || backdrop === 'lodge_deck') && (
        <group>
          {mountains.map((m, idx) => (
            <mesh key={idx} position={m.pos}>
              <coneGeometry args={[m.r, m.h, 6]} />
              <meshStandardMaterial color={m.c} roughness={0.9} flatShading />
            </mesh>
          ))}
          {trees.map((tp, idx) => (
            <group key={idx} position={tp}>
              <mesh position={[0, 0.45, 0]}>
                <cylinderGeometry args={[0.07, 0.1, 0.9, 6]} />
                <meshStandardMaterial color="#5b422d" roughness={0.9} />
              </mesh>
              <mesh position={[0, 1.35, 0]}>
                <coneGeometry args={[0.62, 1.6, 7]} />
                <meshStandardMaterial color="#1e5c45" roughness={0.88} flatShading />
              </mesh>
              <mesh position={[0, 2.05, 0]}>
                <coneGeometry args={[0.45, 1.2, 7]} />
                <meshStandardMaterial color="#f1f5f9" roughness={0.85} flatShading />
              </mesh>
            </group>
          ))}
          <Sparkles
            count={90}
            scale={[9, 5.5, 9]}
            size={2.5}
            speed={0.4}
            opacity={0.75}
            color="#ffffff"
          />
        </group>
      )}

      <ContactShadows
        position={[0, 0.005, 0]}
        frames={1}
        opacity={0.4}
        scale={5.2}
        blur={2.4}
        far={2.6}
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
      gl={{
        preserveDrawingBuffer: true,
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.06,
      }}
      camera={{ position: CAMERA_TARGETS.full.pos, fov: 38, near: 0.1, far: 100 }}
      onCreated={({ gl }) => {
        onCanvasReady?.(gl.domElement);
      }}
      className="w-full h-full"
    >
      <StudioEnvironmentLighting backdrop={profile.showcaseBackdrop} />
      <ChibiRiderModel profile={profile} />
      <OrbitControls
        ref={controlsRef}
        target={CAMERA_TARGETS.full.target}
        enablePan={false}
        minDistance={0.95}
        maxDistance={5.4}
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
