import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { RiderAvatar } from './RiderAvatar';
import { ColdSmokeAtmosphere } from './ColdSmokeAtmosphere';
import { useGameStore, type CameraPreset } from '../../store/useGameStore';
import { SKY_THEMES, type SkyThemeConfig } from '../../three/coldsmoke/skyThemes';
import {
  createColdSmokeTreeMaterial,
  getColdSmokeTreeGeometries,
  updateColdSmokeTreeUniforms,
  type ColdSmokeTreeVariant,
} from '../../three/coldsmoke/coldSmokeTrees';
import type { ShowcaseBackdrop, WeatherMode } from '../../types';

const CAMERA_TARGETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  full: { pos: [0.35, 1.15, 3.05], target: [0, 0.84, 0] },
  head: { pos: [0.18, 1.45, 1.15], target: [0, 1.38, 0] },
  board: { pos: [1.08, 0.44, 1.38], target: [0.04, 0.22, 0] },
  back: { pos: [-0.24, 1.15, -3.05], target: [0, 0.84, 0] },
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
    const ctrl = controlsRef.current;
    ctrl.target.lerp(desiredTarget.current, 0.14);

    // Orbit around target on spherical arc so opposite presets (e.g. 'back') never cross target center
    const curOff = camera.position.clone().sub(ctrl.target);
    const dstOff = desiredPos.current.clone().sub(desiredTarget.current);
    const curSph = new THREE.Spherical().setFromVector3(curOff);
    const dstSph = new THREE.Spherical().setFromVector3(dstOff);
    let dTheta = dstSph.theta - curSph.theta;
    if (dTheta > Math.PI) dTheta -= Math.PI * 2;
    if (dTheta < -Math.PI) dTheta += Math.PI * 2;
    // Nudge exact PI ambiguity consistently to the right orbit
    if (Math.abs(Math.abs(dTheta) - Math.PI) < 0.05) dTheta = Math.PI;
    curSph.radius = THREE.MathUtils.lerp(curSph.radius, dstSph.radius, 0.14);
    curSph.phi = THREE.MathUtils.lerp(curSph.phi, dstSph.phi, 0.14);
    curSph.theta += dTheta * 0.14;
    camera.position.copy(ctrl.target).add(new THREE.Vector3().setFromSpherical(curSph));
    ctrl.update();

    if (
      camera.position.distanceTo(desiredPos.current) < 0.03 &&
      ctrl.target.distanceTo(desiredTarget.current) < 0.03
    ) {
      animatingRef.current = false;
    }
  });

  return null;
};

const BACKDROP_THEME_MAP: Record<ShowcaseBackdrop, { theme: SkyThemeConfig; weather: WeatherMode }> = {
  lodge_deck: { theme: SKY_THEMES.sunset, weather: 'light' },
  chongli_summit: { theme: SKY_THEMES.day, weather: 'light' },
  blindbox_pastel: { theme: SKY_THEMES.night, weather: 'light' },
  studio_clean: { theme: SKY_THEMES.dusk, weather: 'clear' },
};

const ShowcaseStage: React.FC<{ backdrop: ShowcaseBackdrop }> = ({ backdrop }) => {
  const cfg = BACKDROP_THEME_MAP[backdrop] ?? BACKDROP_THEME_MAP.lodge_deck;

  // Sculpted 180-segment multi-ridge snowy alpine amphitheater ring around the pedestal
  const amphitheaterGeo = useMemo(() => {
    const segs = 180;
    const innerR = 11.5;
    const outerR = 30.0;
    const pos: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];

    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const ridgeH =
        2.8 +
        Math.abs(Math.sin(a * 5 + 0.5)) * 2.1 +
        Math.abs(Math.sin(a * 9 - 0.7)) * 1.05 +
        Math.sin(a * 17 + 1.1) * 0.45 +
        Math.cos(a * 29) * 0.22;
      const yCrest = Math.max(1.2, Math.min(6.8, ridgeH));

      pos.push(Math.cos(a) * innerR, -0.18, Math.sin(a) * innerR);
      col.push(0.45, 0.56, 0.72);

      pos.push(Math.cos(a) * outerR, yCrest, Math.sin(a) * outerR);
      col.push(0.92, 0.96, 1.0);
    }

    for (let i = 0; i < segs; i++) {
      const a0 = i * 2;
      const a1 = a0 + 1;
      const b0 = a0 + 2;
      const b1 = a0 + 3;
      idx.push(a0, a1, b0);
      idx.push(b0, a1, b1);
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, []);

  const treeGeos = useMemo(() => getColdSmokeTreeGeometries('hero'), []);
  const treeMat = useMemo(() => {
    const m = createColdSmokeTreeMaterial(cfg.theme, false);
    m.uniforms.uFogDensity.value = 0.0003;
    return m;
  }, [cfg.theme]);

  useEffect(() => {
    return () => {
      treeMat.dispose();
    };
  }, [treeMat]);

  useFrame(({ clock }) => {
    updateColdSmokeTreeUniforms(treeMat, cfg.theme, clock.getElapsedTime(), false);
    treeMat.uniforms.uFogDensity.value = 0.0003;
  });

  const trees = useMemo(
    () =>
      [
        [-1.75, -0.14, -2.75, 0.25, 0.4, 'spruceTall'],
        [-2.75, -0.14, -3.55, 0.30, 1.9, 'spruceBroad'],
        [-3.65, -0.12, -4.40, 0.24, 3.2, 'birchWinter'],
        [1.82, -0.14, -2.85, 0.24, 2.7, 'spruceTall'],
        [2.85, -0.14, -3.70, 0.31, 4.1, 'spruceBroad'],
        [3.70, -0.12, -4.45, 0.26, 5.2, 'larchCopper'],
      ] as [number, number, number, number, number, ColdSmokeTreeVariant][],
    []
  );

  return (
    <>
      <ColdSmokeAtmosphere theme={cfg.theme} weather={cfg.weather} scaleMode="showcase" />

      {/* 3-Point Studio Lookbook Lighting Rig */}
      <directionalLight position={[2.4, 3.2, 4.8]} intensity={2.1} color="#fff8ee" />
      <directionalLight position={[-3.5, 2.0, 3.2]} intensity={1.05} color="#c7e2ff" />
      <directionalLight position={[-1.5, 3.5, -3.5]} intensity={1.6} color="#ffd08a" />

      {/* Obsidian & Hairline Gold Alpine Pedestal */}
      <group>
        <mesh position={[0, -0.055, 0]} receiveShadow>
          <cylinderGeometry args={[1.45, 1.62, 0.11, 64]} />
          <meshPhysicalMaterial
            color="#0b111c"
            roughness={0.28}
            metalness={0.35}
            clearcoat={0.7}
          />
        </mesh>
        <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.38, 1.43, 64]} />
          <meshBasicMaterial color="#ffd08a" transparent opacity={0.78} />
        </mesh>
        {/* Subtle floating cloud-mist collar around pedestal */}
        <mesh position={[0, -0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.65, 5.4, 64]} />
          <meshBasicMaterial
            color={backdrop === 'studio_clean' ? '#0b1220' : cfg.theme.horizonColor}
            transparent
            opacity={backdrop === 'studio_clean' ? 0.25 : 0.16}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0, -0.14, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[28, 64]} />
          <meshStandardMaterial
            color={backdrop === 'studio_clean' ? '#070b12' : '#d6e4f5'}
            roughness={0.92}
          />
        </mesh>
      </group>

      {backdrop !== 'studio_clean' && (
        <group>
          <mesh geometry={amphitheaterGeo} receiveShadow>
            <meshStandardMaterial vertexColors roughness={0.88} flatShading side={THREE.DoubleSide} />
          </mesh>
          {trees.map(([tx, ty, tz, s, rotY, variant], idx) => (
            <mesh
              key={idx}
              geometry={treeGeos[variant]}
              material={treeMat}
              position={[tx, ty, tz]}
              rotation={[0, rotY, 0]}
              scale={[s, s, s]}
            />
          ))}
        </group>
      )}

      <ContactShadows
        position={[0, 0.005, 0]}
        frames={1}
        resolution={256}
        opacity={0.48}
        scale={5.2}
        blur={2.2}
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
      dpr={[1, 1.75]}
      gl={{
        preserveDrawingBuffer: true,
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
      }}
      camera={{ position: CAMERA_TARGETS.full.pos, fov: 38, near: 0.1, far: 120 }}
      onCreated={({ gl }) => {
        onCanvasReady?.(gl.domElement);
      }}
      className="w-full h-full"
    >
      <ShowcaseStage backdrop={profile.showcaseBackdrop} />
      <RiderAvatar profile={profile} />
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
