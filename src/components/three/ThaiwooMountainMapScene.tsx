import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { ThaiwooWorldMesh } from './ThaiwooWorldMesh';
import { ColdSmokeAtmosphere } from './ColdSmokeAtmosphere';
import { useGameStore } from '../../store/useGameStore';
import { SKY_THEMES } from '../../three/coldsmoke/skyThemes';
import { getCompiledTrail, sampleLocalY } from '../../three/thaiwooTerrain';

interface MapCameraRigProps {
  selectedTrailId: string;
  focusNonce: number;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}

const DEFAULT_POS = new THREE.Vector3(-3.0, 15.2, 29.0);
const DEFAULT_TARGET = new THREE.Vector3(-0.8, 1.4, -0.4);

const MapCameraRig: React.FC<MapCameraRigProps> = ({
  selectedTrailId,
  focusNonce,
  controlsRef,
}) => {
  const { camera } = useThree();
  const animating = useRef(false);
  const desiredPos = useRef(DEFAULT_POS.clone());
  const desiredTarget = useRef(DEFAULT_TARGET.clone());

  useEffect(() => {
    if (focusNonce === 0) {
      desiredPos.current.copy(DEFAULT_POS);
      desiredTarget.current.copy(DEFAULT_TARGET);
      animating.current = true;
      return;
    }

    const ct = getCompiledTrail(selectedTrailId);
    const mid = ct.samples[Math.floor(ct.samples.length * 0.48)];
    const tx = mid.x * 0.01;
    const ty = mid.y * 0.0135;
    const tz = mid.z * 0.01;

    desiredTarget.current.set(tx, ty + 0.3, tz);
    desiredPos.current.set(tx + 2.6, ty + 6.8, tz + 10.6);
    animating.current = true;
  }, [selectedTrailId, focusNonce]);

  useFrame(() => {
    if (!animating.current || !controlsRef.current) return;
    camera.position.lerp(desiredPos.current, 0.08);
    controlsRef.current.target.lerp(desiredTarget.current, 0.08);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(desiredPos.current) < 0.08 &&
      controlsRef.current.target.distanceTo(desiredTarget.current) < 0.08
    ) {
      animating.current = false;
    }
  });

  return null;
};

interface MapLandmarkPin {
  id: string;
  label: string;
  mobileLabel?: string;
  pos: [number, number, number];
  tipY: number;
  stemH: number;
  accent: string;
  hideOnMobile?: boolean;
}

const PIN_SPECS: {
  id: string;
  label: string;
  mobileLabel?: string;
  wx: number;
  wz: number;
  stemH: number;
  accent: string;
  hideOnMobile?: boolean;
}[] = [
  { id: 'lm-2160', label: '2160 峰顶', wx: 447, wz: -961, stemH: 1.05, accent: '#ffd08a' },
  {
    id: 'lm-greatwall',
    label: '古长城 2122m',
    mobileLabel: '古长城',
    wx: -915,
    wz: -720,
    stemH: 0.9,
    accent: '#e2e8f0',
  },
  { id: 'lm-midstation', label: '4索中站 2003m', wx: 460, wz: -260, stemH: 0.9, accent: '#fb7185' },
  { id: 'lm-10bot', label: '10索下站', wx: -225, wz: -120, stemH: 0.85, accent: '#38bdf8' },
  { id: 'lm-9top', label: '9索上站', wx: -881, wz: -37, stemH: 0.85, accent: '#34d399' },
  {
    id: 'lm-freeride',
    label: '极限野雪区',
    wx: 245,
    wz: 200,
    stemH: 0.8,
    accent: '#fb923c',
    hideOnMobile: true,
  },
  { id: 'lm-inbow', label: '一步公园', wx: 90, wz: 625, stemH: 0.8, accent: '#38bdf8' },
  {
    id: 'lm-village',
    label: '第一雪滩 · 太舞小镇',
    mobileLabel: '第一雪滩 · 小镇',
    wx: 430,
    wz: 1020,
    stemH: 0.9,
    accent: '#ffd08a',
  },
];

interface ThaiwooMountainMapSceneProps {
  selectedTrailId: string;
  focusNonce: number;
  showLandmarks?: boolean;
  onSelectTrail: (trailId: string) => void;
}

export const ThaiwooMountainMapScene: React.FC<ThaiwooMountainMapSceneProps> = ({
  selectedTrailId,
  focusNonce,
  showLandmarks = true,
  onSelectTrail,
}) => {
  const skyTheme = useGameStore((s) => s.skyTheme);
  const weather = useGameStore((s) => s.weather);
  const activeTheme = SKY_THEMES[skyTheme];
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const labelPins = useMemo<MapLandmarkPin[]>(
    () =>
      PIN_SPECS.map((sp) => {
        const groundY = sampleLocalY(sp.wx, sp.wz) * 0.0135;
        return {
          id: sp.id,
          label: sp.label,
          mobileLabel: sp.mobileLabel,
          pos: [sp.wx * 0.01, groundY, sp.wz * 0.01],
          tipY: sp.stemH,
          stemH: sp.stemH,
          accent: sp.accent,
          hideOnMobile: sp.hideOnMobile,
        };
      }),
    []
  );

  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.04,
      }}
      camera={{ position: [-3.0, 15.2, 29.0], fov: 42, near: 0.1, far: 180 }}
      className="w-full h-full"
    >
      <ColdSmokeAtmosphere theme={activeTheme} weather={weather} scaleMode="diorama" />

      <ThaiwooWorldMesh
        mode="map"
        selectedTrailId={selectedTrailId}
        theme={activeTheme}
        onSelectTrail={onSelectTrail}
      />

      <ContactShadows
        position={[-0.9, -1.62, -1.4]}
        opacity={0.45}
        scale={42}
        blur={2.2}
        far={6}
        frames={1}
        color="#05080d"
      />

      {/* Sleek Fixed Screen-Size Cold Smoke Micro-Pills + 3D Pin Stems */}
      {showLandmarks &&
        labelPins.map((pin) => (
          <group key={pin.id} position={pin.pos}>
            <mesh position={[0, pin.stemH / 2, 0]}>
              <cylinderGeometry args={[0.018, 0.018, pin.stemH, 6]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.78} />
            </mesh>
            <mesh position={[0, 0.05, 0]}>
              <sphereGeometry args={[0.075, 10, 8]} />
              <meshStandardMaterial
                color={pin.accent}
                emissive={pin.accent}
                emissiveIntensity={0.65}
              />
            </mesh>
            <Html position={[0, pin.tipY + 0.14, 0]} center zIndexRange={[5, 0]}>
              <div
                className={`${
                  pin.hideOnMobile ? 'hidden sm:inline-flex' : 'inline-flex'
                } pointer-events-none items-center gap-1 px-2 py-0.5 rounded-full bg-slate-900/85 text-white border border-white/25 backdrop-blur-md shadow-lg text-[10px] font-medium whitespace-nowrap leading-tight`}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: pin.accent }}
                />
                {pin.mobileLabel ? (
                  <>
                    <span className="sm:hidden">{pin.mobileLabel}</span>
                    <span className="hidden sm:inline">{pin.label}</span>
                  </>
                ) : (
                  <span>{pin.label}</span>
                )}
              </div>
            </Html>
          </group>
        ))}

      <OrbitControls
        ref={controlsRef}
        target={[-0.8, 1.4, -0.4]}
        minDistance={5.5}
        maxDistance={44}
        minPolarAngle={0.22}
        maxPolarAngle={Math.PI / 2 - 0.14}
        enableDamping
        dampingFactor={0.08}
      />

      <MapCameraRig
        selectedTrailId={selectedTrailId}
        focusNonce={focusNonce}
        controlsRef={controlsRef}
      />
    </Canvas>
  );
};
