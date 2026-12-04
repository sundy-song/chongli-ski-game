import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { ThaiwooWorldMesh } from './ThaiwooWorldMesh';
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

/** Bright alpine gradient sky dome framing the mountain diorama */
const AlpineSkyDome: React.FC = () => {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uZenith: { value: new THREE.Color('#4f94e8') },
          uMid: { value: new THREE.Color('#a6d1fa') },
          uHorizon: { value: new THREE.Color('#eef6ff') },
        },
        vertexShader: `
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform vec3 uZenith;
          uniform vec3 uMid;
          uniform vec3 uHorizon;
          varying vec3 vWorldPos;
          void main() {
            float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
            vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
            col = mix(col, uZenith, smoothstep(0.28, 0.85, h));
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    []
  );

  return (
    <mesh material={material}>
      <sphereGeometry args={[95, 24, 16]} />
    </mesh>
  );
};

/** Soft drifting winter cloud puffs high above the summit skyline */
const AlpineClouds: React.FC = () => {
  const groupRef = useRef<THREE.Group>(null);
  const clusters = useMemo(
    () => [
      { pos: [-14, 15.2, -16] as [number, number, number], s: 1.25 },
      { pos: [12, 16.4, -18] as [number, number, number], s: 1.4 },
      { pos: [0, 17.0, -24] as [number, number, number], s: 1.55 },
      { pos: [-22, 14.4, -8] as [number, number, number], s: 1.1 },
    ],
    []
  );

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    groupRef.current.position.x = Math.sin(clock.elapsedTime * 0.04) * 1.6;
  });

  return (
    <group ref={groupRef}>
      {clusters.map((c, idx) => (
        <group key={idx} position={c.pos} scale={c.s}>
          <mesh position={[0, 0, 0]} scale={[1.6, 0.65, 1.0]}>
            <sphereGeometry args={[1.4, 12, 10]} />
            <meshStandardMaterial color="#ffffff" transparent opacity={0.76} roughness={1} />
          </mesh>
          <mesh position={[1.3, -0.15, 0.2]} scale={[1.2, 0.55, 0.9]}>
            <sphereGeometry args={[1.1, 12, 10]} />
            <meshStandardMaterial color="#f8fbff" transparent opacity={0.68} roughness={1} />
          </mesh>
          <mesh position={[-1.25, -0.2, -0.15]} scale={[1.2, 0.52, 0.85]}>
            <sphereGeometry args={[1.05, 12, 10]} />
            <meshStandardMaterial color="#f8fbff" transparent opacity={0.68} roughness={1} />
          </mesh>
        </group>
      ))}
    </group>
  );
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
  { id: 'lm-2160', label: '2160 峰顶', wx: 447, wz: -961, stemH: 1.05, accent: '#f59e0b' },
  { id: 'lm-greatwall', label: '古长城 2122m', mobileLabel: '古长城', wx: -915, wz: -720, stemH: 0.9, accent: '#e2e8f0' },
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
  { id: 'lm-village', label: '第一雪滩 · 太舞小镇', mobileLabel: '第一雪滩 · 小镇', wx: 430, wz: 1020, stemH: 0.9, accent: '#fbbf24' },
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
      camera={{ position: [-3.0, 15.2, 29.0], fov: 42, near: 0.1, far: 160 }}
      className="w-full h-full"
    >
      <color attach="background" args={['#dbeeff']} />
      <fog attach="fog" args={['#dbeeff', 46, 115]} />

      <AlpineSkyDome />
      <AlpineClouds />

      {/* Crisp alpine studio-daylight rig */}
      <hemisphereLight args={['#e0f2fe', '#64748b', 0.85]} />
      <directionalLight
        position={[18, 26, 20]}
        intensity={1.85}
        color="#fff8ec"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-16, 14, -14]} intensity={0.55} color="#93c5fd" />

      <ThaiwooWorldMesh
        mode="map"
        selectedTrailId={selectedTrailId}
        onSelectTrail={onSelectTrail}
      />

      <ContactShadows
        position={[-0.9, -1.62, -1.4]}
        opacity={0.38}
        scale={42}
        blur={2.2}
        far={6}
        frames={1}
        color="#1e3a5f"
      />

      {/* Sleek Fixed Screen-Size Micro-Pills + 3D Pin Stems (toggleable, non-overlapping) */}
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
                } pointer-events-none items-center gap-1 px-2 py-0.5 rounded-full bg-slate-900/85 text-white border border-white/30 backdrop-blur-md shadow-md text-[10px] font-bold whitespace-nowrap leading-tight`}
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
