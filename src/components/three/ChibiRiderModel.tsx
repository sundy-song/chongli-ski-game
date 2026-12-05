import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { ChibiAppearance, GearItem, RiderProfile } from '../../types';
import { getCharacterById } from '../../data/characters';
import { getGearById } from '../../data/catalog';
import { getChibiFaceTexture } from '../../three/chibiTextures';
import {
  getBoardTopsheetTexture,
  getGoggleLensTexture,
  getJacketTexture,
} from '../../three/gearTextures';
import { skiMountShift, skiStancePose, type AlpineTechnique } from '../../three/alpineSki';

interface ChibiRiderModelProps {
  profile: RiderProfile;
  inGameMode?: boolean;
  carveLean?: number;
  crouchFactor?: number;
  alpineTechnique?: AlpineTechnique;
  downed?: boolean;
  mogulPump?: number;
  motionRef?: React.MutableRefObject<{ speed: number }>;
}

function getFinishParams(finish?: string): { roughness: number; metalness: number } {
  switch (finish) {
    case 'glossy':
      return { roughness: 0.18, metalness: 0.22 };
    case 'metallic':
      return { roughness: 0.26, metalness: 0.78 };
    case 'mirror_iridium':
      return { roughness: 0.08, metalness: 0.9 };
    case 'satin':
      return { roughness: 0.42, metalness: 0.12 };
    case 'goretex_shell':
      return { roughness: 0.58, metalness: 0.06 };
    default:
      return { roughness: 0.72, metalness: 0.04 };
  }
}

/** Sculpted plump blind-box chibi head geometry (phiStart = -PI/2 -> +Z center UV=0.5) */
function createChibiHeadGeometry(radius: number): THREE.SphereGeometry {
  const geo = new THREE.SphereGeometry(radius, 36, 28, -Math.PI / 2, Math.PI * 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const ny = y / radius;
    const nz = z / radius;

    if (ny < 0.1 && ny > -0.78) {
      const cheekWeight = Math.sin(((0.1 - ny) / 0.88) * Math.PI);
      x *= 1 + cheekWeight * 0.085;
      if (nz > 0) z *= 1 + cheekWeight * 0.04;
    }
    z *= 0.93;
    if (ny < -0.55) {
      y += (-0.55 - ny) * radius * 0.12;
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Sculpted puffer/shell jacket torso via LatheGeometry (phiStart = PI -> +Z center UV=0.5) */
function createChibiTorsoGeometry(
  height: number,
  shoulderScale: number
): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    let r = 0.18;
    if (t < 0.14) {
      r = 0.165 + (t / 0.14) * 0.032;
    } else if (t < 0.68) {
      r = 0.197 - ((t - 0.14) / 0.54) * 0.024;
    } else {
      const u = (t - 0.68) / 0.32;
      r = 0.173 * (1 - u * u * 0.54);
    }
    pts.push(new THREE.Vector2(r, t * height));
  }
  const geo = new THREE.LatheGeometry(pts, 28, Math.PI, Math.PI * 2);
  geo.scale(shoulderScale, 1, 0.8);
  geo.computeVertexNormals();
  return geo;
}

/** Rounded twin-tip snowboard geometry */
function createSnowboardGeometry(length: number, width: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const halfW = width / 2;
  const waistW = halfW * 0.86;
  const straightHalf = length * 0.34;
  const tipRadius = halfW;

  shape.moveTo(-waistW, 0);
  shape.quadraticCurveTo(-halfW, straightHalf * 0.65, -halfW, straightHalf);
  shape.absarc(0, straightHalf, tipRadius, Math.PI, 0, true);
  shape.quadraticCurveTo(halfW, straightHalf * 0.65, waistW, 0);
  shape.quadraticCurveTo(halfW, -straightHalf * 0.65, halfW, -straightHalf);
  shape.absarc(0, -straightHalf, tipRadius, 0, Math.PI, true);
  shape.quadraticCurveTo(-halfW, -straightHalf * 0.65, -waistW, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  geo.center();
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    const absZ = Math.abs(z);
    if (absZ > length * 0.32) {
      const t = (absZ - length * 0.32) / (length * 0.18);
      pos.setY(i, pos.getY(i) + t * t * 0.048);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/** Alpine ski with GS sidecut, tip/tail rocker and a little camber */
function createSkiGeometry(length: number, width: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const halfW = width / 2;
  const waistW = halfW * 0.62;
  const halfL = length / 2;
  const tailW = halfW * 0.88;

  shape.moveTo(-waistW, 0);
  shape.bezierCurveTo(-halfW * 0.92, halfL * 0.28, -halfW, halfL * 0.7, -halfW * 0.7, halfL * 0.94);
  shape.quadraticCurveTo(0, halfL + 0.07, halfW * 0.7, halfL * 0.94);
  shape.bezierCurveTo(halfW, halfL * 0.7, halfW * 0.92, halfL * 0.28, waistW, 0);
  shape.bezierCurveTo(tailW, -halfL * 0.42, tailW * 0.9, -halfL * 0.8, tailW * 0.5, -halfL * 0.97);
  shape.quadraticCurveTo(0, -halfL - 0.012, -tailW * 0.5, -halfL * 0.97);
  shape.bezierCurveTo(-tailW * 0.9, -halfL * 0.8, -tailW, -halfL * 0.42, -waistW, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 2,
  });
  geo.center();
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    const nz = z / (length * 0.5);
    let lift = (1 - nz * nz) * 0.011;
    if (z > length * 0.32) {
      const t = (z - length * 0.32) / (length * 0.18);
      lift += t * t * 0.07;
    } else if (z < -length * 0.4) {
      const t = (-z - length * 0.4) / (length * 0.12);
      lift += t * t * 0.02;
    }
    pos.setY(i, pos.getY(i) + lift);
  }
  geo.computeVertexNormals();
  return geo;
}

const SnowboardBindingMesh: React.FC<{
  item?: GearItem;
  position: [number, number, number];
  rotationY: number;
}> = ({ item, position, rotationY }) => {
  const primary = item?.visual.primaryColor ?? '#1a1b1e';
  const secondary = item?.visual.secondaryColor ?? '#475569';
  const accent = item?.visual.accentColor ?? '#f8fafc';
  const isStepOn = item?.id.includes('stepon');

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.016, 0]} castShadow>
        <boxGeometry args={[0.135, 0.022, 0.23]} />
        <meshStandardMaterial color={primary} roughness={0.4} metalness={0.22} />
      </mesh>
      <mesh position={[0, 0.115, -0.105]} rotation={[-0.18, 0, 0]} castShadow>
        <boxGeometry args={[0.125, 0.185, 0.02]} />
        <meshStandardMaterial color={primary} roughness={0.35} metalness={0.18} />
      </mesh>
      <mesh position={[0, 0.15, -0.12]} rotation={[-0.18, 0, 0]}>
        <boxGeometry args={[0.084, 0.044, 0.01]} />
        <meshStandardMaterial color={secondary} roughness={0.32} />
      </mesh>
      <mesh position={[0, 0.048, -0.088]} castShadow>
        <boxGeometry args={[0.14, 0.048, 0.036]} />
        <meshStandardMaterial color={secondary} roughness={0.28} metalness={0.5} />
      </mesh>
      {!isStepOn && (
        <>
          <mesh position={[0, 0.09, 0.01]} rotation={[0.25, 0, 0]} castShadow>
            <boxGeometry args={[0.145, 0.034, 0.056]} />
            <meshStandardMaterial color={secondary} roughness={0.48} />
          </mesh>
          <mesh position={[0, 0.052, 0.088]} castShadow>
            <boxGeometry args={[0.138, 0.028, 0.04]} />
            <meshStandardMaterial color={accent} roughness={0.45} />
          </mesh>
        </>
      )}
    </group>
  );
};

const SkiPoleMesh: React.FC<{ item?: GearItem; length: number }> = ({ item, length }) => {
  const primary = item?.visual.primaryColor ?? '#ef4444';
  const secondary = item?.visual.secondaryColor ?? '#18181b';
  const accent = item?.visual.accentColor ?? '#fde047';

  return (
    <group>
      <mesh position={[0, 0, 0]} castShadow>
        <cylinderGeometry args={[0.018, 0.015, 0.13, 12]} />
        <meshStandardMaterial color={secondary} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.028, 0.02]}>
        <boxGeometry args={[0.018, 0.055, 0.024]} />
        <meshStandardMaterial color={accent} roughness={0.4} />
      </mesh>
      <mesh position={[0, -length / 2, 0]} castShadow>
        <cylinderGeometry args={[0.0085, 0.006, length, 10]} />
        <meshStandardMaterial color={primary} roughness={0.26} metalness={0.68} />
      </mesh>
      <mesh position={[0, -length * 0.72, 0]}>
        <cylinderGeometry args={[0.0095, 0.009, 0.11, 10]} />
        <meshStandardMaterial color={accent} roughness={0.3} metalness={0.4} />
      </mesh>
      <mesh position={[0, -length + 0.06, 0]} castShadow>
        <cylinderGeometry args={[0.042, 0.048, 0.01, 16]} />
        <meshStandardMaterial color={secondary} roughness={0.55} />
      </mesh>
    </group>
  );
};

/** 3D Sculpted Chibi Hair Component covering all 16 styles cleanly under hats/helmets */
const ChibiHairMesh: React.FC<{
  appearance: ChibiAppearance;
  headR: number;
  inHelmet: boolean;
}> = ({ appearance, headR, inHelmet }) => {
  const style = appearance.hairStyle;
  const hairMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: appearance.hairColor,
        roughness: 0.44,
        metalness: 0.02,
        sheen: 0.45,
        sheenRoughness: 0.5,
        sheenColor: new THREE.Color('#ffffff'),
      }),
    [appearance.hairColor]
  );

  const highlightMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: appearance.hairHighlightColor ?? appearance.hairColor,
        roughness: 0.42,
        sheen: 0.45,
      }),
    [appearance.hairHighlightColor, appearance.hairColor]
  );

  const isLong = style === 'long_wavy' || style === 'side_braid';
  const isBob = style === 'bob_bangs' || style === 'wolf_mullet';
  const isTwinBuns = style === 'twin_buns' || style === 'afro_puff';
  const isTwinTails = style === 'twin_tails';
  const isHighPony = style === 'high_ponytail' || style === 'silver_bun';
  const isCurly = style === 'curly_fluffy';

  return (
    <group>
      {/* Back / side scalp hair shell */}
      <mesh position={[0, 0.015, -0.025]} scale={[1.04, 0.98, 1.03]} castShadow material={hairMat}>
        <sphereGeometry args={[headR * 1.03, 28, 22, -Math.PI / 2, Math.PI * 2, 0, Math.PI * 0.72]} />
      </mesh>

      {/* Fluffy Bangs peeking gracefully below beanie/helmet rim without covering eyes */}
      <group position={[0, headR * 0.39, headR * 0.78]}>
        {style === 'curtain_part' || style === 'slick_back' ? (
          <>
            <mesh position={[-0.092, 0.006, 0.01]} rotation={[0.3, 0.25, 0.36]} scale={[1, 0.72, 0.58]} castShadow material={hairMat}>
              <sphereGeometry args={[0.072, 14, 12]} />
            </mesh>
            <mesh position={[0.092, 0.006, 0.01]} rotation={[0.3, -0.25, -0.36]} scale={[1, 0.72, 0.58]} castShadow material={hairMat}>
              <sphereGeometry args={[0.072, 14, 12]} />
            </mesh>
          </>
        ) : (
          [-0.105, -0.052, 0, 0.052, 0.105].map((bx, idx) => (
            <mesh
              key={idx}
              position={[bx, idx % 2 === 0 ? -0.004 : 0.005, 0.018 - Math.abs(bx) * 0.22]}
              rotation={[0.45, -bx * 1.5, 0]}
              scale={[0.85, 1.15, 0.54]}
              castShadow
              material={idx === 2 && appearance.hairHighlightColor ? highlightMat : hairMat}
            >
              <coneGeometry args={[0.038, 0.092, 12]} />
            </mesh>
          ))
        )}
      </group>

      {/* Cute cheek-framing side hair locks */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * (headR * 0.89), -0.045, headR * 0.3]}
          rotation={[0.06, 0, side * -0.14]}
          scale={[0.62, isBob || isLong ? 1.8 : 1.08, 0.78]}
          castShadow
          material={hairMat}
        >
          <sphereGeometry args={[0.058, 14, 14]} />
        </mesh>
      ))}

      {isBob && (
        <group position={[0, -0.085, -0.035]}>
          <mesh scale={[1.18, 0.86, 1.05]} castShadow material={hairMat}>
            <sphereGeometry args={[headR * 0.96, 22, 16, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.55]} />
          </mesh>
        </group>
      )}

      {isLong && (
        <group position={[0, -0.16, -0.12]}>
          <mesh scale={[1.08, 1.5, 0.68]} castShadow material={hairMat}>
            <sphereGeometry args={[headR * 0.88, 22, 18]} />
          </mesh>
          {style === 'side_braid' && (
            <group position={[0.14, -0.12, 0.08]}>
              {[0, -0.065, -0.13].map((by, i) => (
                <mesh key={i} position={[i * 0.01, by, 0.02]} castShadow material={i === 1 ? highlightMat : hairMat}>
                  <sphereGeometry args={[0.042 - i * 0.004, 12, 12]} />
                </mesh>
              ))}
            </group>
          )}
        </group>
      )}

      {isTwinBuns && !inHelmet && (
        <>
          {[-1, 1].map((side) => (
            <mesh
              key={side}
              position={[side * (headR * 0.9), headR * 0.48, -0.04]}
              castShadow
              material={highlightMat}
            >
              <sphereGeometry args={[0.086, 18, 16]} />
            </mesh>
          ))}
        </>
      )}

      {isTwinTails && (
        <>
          {[-1, 1].map((side) => (
            <group key={side} position={[side * (headR * 0.94), 0.02, -0.06]} rotation={[0.1, 0, side * 0.28]}>
              <mesh position={[0, -0.12, 0]} scale={[0.72, 1.55, 0.72]} castShadow material={hairMat}>
                <sphereGeometry args={[0.072, 14, 14]} />
              </mesh>
            </group>
          ))}
        </>
      )}

      {isHighPony && !inHelmet && (
        <group position={[0, headR * 0.32, -headR * 0.98]}>
          <mesh castShadow material={hairMat}>
            <sphereGeometry args={[0.078, 16, 14]} />
          </mesh>
          {style === 'high_ponytail' && (
            <mesh position={[0, -0.13, -0.04]} rotation={[0.3, 0, 0]} scale={[0.7, 1.55, 0.7]} castShadow material={highlightMat}>
              <sphereGeometry args={[0.07, 14, 14]} />
            </mesh>
          )}
        </group>
      )}

      {(isCurly || style === 'dread_beanie') && (
        <group>
          {[-0.2, -0.14, 0.14, 0.2].map((cx, i) => (
            <mesh
              key={i}
              position={[cx, 0.005 - Math.abs(cx) * 0.25, 0.11]}
              castShadow
              material={i % 2 === 0 ? hairMat : highlightMat}
            >
              <sphereGeometry args={[0.042, 10, 10]} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
};

export const ChibiRiderModel: React.FC<ChibiRiderModelProps> = ({
  profile,
  inGameMode = false,
  carveLean = 0,
  crouchFactor = 0,
  alpineTechnique = 'parallel',
  downed = false,
  mogulPump = 0,
  motionRef,
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const leftSkiRef = useRef<THREE.Group>(null);
  const rightSkiRef = useRef<THREE.Group>(null);
  const poleRefs = useRef<(THREE.Group | null)[]>([]);

  const character = getCharacterById(profile.characterId);
  const appearance = character.appearance;

  const jacket = getGearById(profile.loadout.jacketId);
  const pants = getGearById(profile.loadout.pantsId);
  const helmet = getGearById(profile.loadout.helmetId);
  const goggles = getGearById(profile.loadout.gogglesId);
  const snowboard = getGearById(profile.loadout.snowboardId);
  const bindings = getGearById(profile.loadout.snowboardBindingsId);
  const sbBoots = getGearById(profile.loadout.snowboardBootsId);
  const skis = getGearById(profile.loadout.skisId);
  const skiBoots = getGearById(profile.loadout.skiBootsId);
  const skiPoles = getGearById(profile.loadout.skiPolesId);

  const isSnowboard = profile.discipline === 'snowboard';
  const activeBoots = isSnowboard ? sbBoots : skiBoots;
  const pose = inGameMode ? 'carving_action' : profile.showcasePose;

  // True designer-toy blindbox proportions
  const isKid = character.ageGroup === 'kid';
  const isFemale = profile.gender === 'female';
  const heightScale = 0.72 + ((profile.heightCm - 125) / 75) * 0.34;
  const headR = isKid ? 0.262 : 0.248;
  const shoulderScale = isKid ? 0.88 : isFemale ? 0.91 : 1.02;
  const hipScale = isFemale ? 1.02 : 0.96;
  const isBaggyPants = pants?.id.includes('baggy');
  const pantWidthScale = isBaggyPants ? 1.12 : 1.0;

  // Textures & geometries
  const faceTex = useMemo(() => getChibiFaceTexture(appearance), [appearance]);
  const jacketTex = useMemo(() => (jacket ? getJacketTexture(jacket) : null), [jacket]);
  const sbTex = useMemo(() => (snowboard ? getBoardTopsheetTexture(snowboard) : null), [snowboard]);
  const skiTex = useMemo(() => (skis ? getBoardTopsheetTexture(skis) : null), [skis]);
  const goggleTex = useMemo(() => (goggles ? getGoggleLensTexture(goggles) : null), [goggles]);

  const headGeo = useMemo(() => createChibiHeadGeometry(headR), [headR]);
  const torsoGeo = useMemo(() => createChibiTorsoGeometry(0.39, shoulderScale), [shoulderScale]);

  const snowboardLength = Math.max(1.12, Math.min(1.52, (profile.heightCm - 22) / 106));
  const skiLength = Math.max(1.22, Math.min(1.68, (profile.heightCm - 10) / 106));
  const poleLength = Math.max(0.84, Math.min(1.16, (profile.heightCm * 0.62) / 100));

  const sbGeometry = useMemo(
    () => createSnowboardGeometry(snowboardLength, 0.255),
    [snowboardLength]
  );
  const skiGeometry = useMemo(
    () => createSkiGeometry(skiLength, 0.11),
    [skiLength]
  );

  const skiPose =
    inGameMode && profile.discipline !== 'snowboard' ? skiStancePose(alpineTechnique, carveLean) : null;

  useFrame((state) => {
    if (!bodyRef.current) return;
    if (inGameMode) {
      const pump =
        mogulPump > 0.2 ? Math.sin(state.clock.elapsedTime * 9.5) * mogulPump * 0.07 : 0;
      bodyRef.current.rotation.z = THREE.MathUtils.lerp(
        bodyRef.current.rotation.z,
        downed ? 0.4 : -carveLean * (skiPose ? 0.22 + Math.abs(skiPose.edge) : 0.34),
        0.16
      );
      bodyRef.current.rotation.x = THREE.MathUtils.lerp(
        bodyRef.current.rotation.x,
        downed ? 0.22 : 0,
        0.14
      );
      bodyRef.current.position.y = THREE.MathUtils.lerp(
        bodyRef.current.position.y,
        -crouchFactor * 0.1 - (skiPose?.knee ?? 0) * 0.05 + pump,
        0.16
      );
      if (leftSkiRef.current && rightSkiRef.current && skiPose) {
        const splay = downed ? 0.7 : 1;
        const leftYaw = skiPose.leftYaw * splay;
        const rightYaw = skiPose.rightYaw * splay;
        leftSkiRef.current.rotation.y = THREE.MathUtils.lerp(
          leftSkiRef.current.rotation.y,
          leftYaw,
          0.2
        );
        rightSkiRef.current.rotation.y = THREE.MathUtils.lerp(
          rightSkiRef.current.rotation.y,
          rightYaw,
          0.2
        );
        const tech = alpineTechnique ?? 'parallel';
        leftSkiRef.current.position.x = THREE.MathUtils.lerp(
          leftSkiRef.current.position.x,
          skiMountShift(tech, leftSkiRef.current.rotation.y, -0.13),
          0.2
        );
        rightSkiRef.current.position.x = THREE.MathUtils.lerp(
          rightSkiRef.current.position.x,
          skiMountShift(tech, rightSkiRef.current.rotation.y, 0.13),
          0.2
        );
        leftSkiRef.current.rotation.z = THREE.MathUtils.lerp(
          leftSkiRef.current.rotation.z,
          downed ? 0.4 : -skiPose.edge,
          0.18
        );
        rightSkiRef.current.rotation.z = THREE.MathUtils.lerp(
          rightSkiRef.current.rotation.z,
          downed ? -0.4 : -skiPose.edge,
          0.18
        );
      }
      if (inGameMode && !isSnowboard) {
        const slow = (motionRef?.current.speed ?? 4) < 3.4;
        const plant = slow ? Math.sin(state.clock.elapsedTime * 3.4) : 0;
        poleRefs.current.forEach((pole, idx) => {
          if (!pole) return;
          const reach = slow ? 1.15 + plant * 0.28 * (idx === 0 ? 1 : -1) : 0.72;
          pole.rotation.x = THREE.MathUtils.lerp(pole.rotation.x, reach, 0.2);
        });
      }
    } else {
      const t = state.clock.elapsedTime;
      bodyRef.current.position.y = Math.sin(t * 2.1) * 0.008;
      bodyRef.current.rotation.z = pose === 'carving_action' ? 0.14 : Math.sin(t * 1.1) * 0.015;
      bodyRef.current.rotation.x = 0;
    }
  });

  const stanceSign = profile.stance === 'goofy' ? -1 : 1;
  const holdingGear = !inGameMode && pose === 'idle_holding_gear';
  const isVictory = !inGameMode && pose === 'victory_chill';
  const isCarvingPose = pose === 'carving_action';

  const riderYaw =
    isSnowboard && !holdingGear ? (inGameMode ? stanceSign * 1.12 : stanceSign * 0.4) : 0;
  const boardYaw =
    isSnowboard && !holdingGear ? (inGameMode ? 0 : stanceSign * -1.06) : 0;

  const jacketFinish = getFinishParams(jacket?.visual.finish);
  const pantsFinish = getFinishParams(pants?.visual.finish);
  const helmetFinish = getFinishParams(helmet?.visual.finish);
  const bootFinish = getFinishParams(activeBoots?.visual.finish);

  const pantsPrimary = pants?.visual.primaryColor ?? '#1a1c1f';
  const helmetPrimary = helmet?.visual.primaryColor ?? '#F4F5F7';
  const helmetAccent = helmet?.visual.secondaryColor ?? '#2f343a';
  const bootPrimary = activeBoots?.visual.primaryColor ?? '#1a1c1f';
  const bootSecondary = activeBoots?.visual.secondaryColor ?? '#333840';
  const bootAccent = activeBoots?.visual.accentColor ?? '#a87c4f';

  const kneeBend = downed ? 0.2 : skiPose ? skiPose.knee : isCarvingPose ? 0.24 : 0.05;
  const torsoLean = downed ? 0.55 : skiPose ? skiPose.torso : isCarvingPose ? 0.13 : 0.03;

  const showHelmet = profile.headwearMode === 'helmet';
  const goggleOnEyes = profile.gogglePosition === 'eyes' || inGameMode;

  return (
    <group ref={rootRef} scale={[heightScale, heightScale, heightScale]}>
      <group ref={bodyRef}>
        {/* ====== SNOWBOARD UNDER FEET ====== */}
        {isSnowboard && !holdingGear && (
          <group position={[0, 0.024, 0]} rotation={[0, boardYaw, 0]}>
            <mesh geometry={sbGeometry} castShadow receiveShadow>
              <meshPhysicalMaterial
                map={sbTex ?? undefined}
                roughness={0.22}
                metalness={0.1}
                clearcoat={0.72}
                clearcoatRoughness={0.18}
              />
            </mesh>
            <SnowboardBindingMesh
              item={bindings}
              position={[0, 0.012, 0.2 * stanceSign]}
              rotationY={Math.PI / 2 + 0.22 * stanceSign}
            />
            <SnowboardBindingMesh
              item={bindings}
              position={[0, 0.012, -0.2 * stanceSign]}
              rotationY={Math.PI / 2 - 0.15 * stanceSign}
            />
          </group>
        )}

        {/* ====== TWIN SKIS UNDER FEET ====== */}
        {!isSnowboard && !holdingGear && (
          <group position={[0, 0.02, 0]}>
            {[-0.13, 0.13].map((xPos, idx) => (
              <group key={idx} ref={idx === 0 ? leftSkiRef : rightSkiRef} position={[xPos, 0, 0]}>
                <mesh position={[0, -0.012, 0.02]}>
                  <boxGeometry args={[0.07, 0.005, skiLength * 0.86]} />
                  <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.22} />
                </mesh>
                <mesh geometry={skiGeometry} castShadow receiveShadow>
                  <meshPhysicalMaterial
                    map={skiTex ?? undefined}
                    roughness={0.18}
                    metalness={0.2}
                    clearcoat={0.8}
                    clearcoatRoughness={0.16}
                  />
                </mesh>
                <mesh position={[0, 0.01, 0]}>
                  <boxGeometry args={[0.05, 0.008, skiLength * 0.46]} />
                  <meshStandardMaterial color="#18181b" metalness={0.55} roughness={0.35} />
                </mesh>
                <mesh position={[0, 0.032, skiLength * 0.16]} rotation={[0.2, 0, 0]} castShadow>
                  <boxGeometry args={[0.072, 0.03, 0.055]} />
                  <meshStandardMaterial color="#27272a" metalness={0.62} roughness={0.32} />
                </mesh>
                <mesh position={[0, 0.04, -skiLength * 0.12]} castShadow>
                  <boxGeometry args={[0.064, 0.048, 0.05]} />
                  <meshStandardMaterial
                    color={skis?.visual.accentColor ?? '#e11d48'}
                    metalness={0.45}
                    roughness={0.3}
                  />
                </mesh>
                <mesh position={[0, 0.028, -skiLength * 0.02]}>
                  <boxGeometry args={[0.058, 0.016, 0.16]} />
                  <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.35} />
                </mesh>
              </group>
            ))}
          </group>
        )}

        {/* ====== PLUMP CHIBI BODY ====== */}
        <group position={[0, holdingGear ? 0 : 0.04, 0]} rotation={[0, riderYaw, 0]}>
          {/* === SEAMLESS TAPERED LEGS & CHUNKY BOOTS === */}
          {[-1, 1].map((side) => {
            const footX = isSnowboard && !holdingGear ? side * 0.175 : side * 0.125;
            const thighTiltZ = isSnowboard && !holdingGear ? side * 0.16 : side * 0.06;
            return (
              <group key={side} position={[footX, 0, 0]}>
                {/* Plump Snow Boot */}
                <group position={[0, 0.068, 0.022]}>
                  <mesh position={[0, -0.05, 0.015]} castShadow>
                    <boxGeometry args={[0.112, 0.03, 0.215]} />
                    <meshStandardMaterial color={bootAccent} roughness={0.82} />
                  </mesh>
                  <mesh position={[0, -0.01, 0.02]} scale={[1.02, 0.85, 1.5]} castShadow>
                    <sphereGeometry args={[0.065, 16, 14]} />
                    <meshStandardMaterial
                      color={bootPrimary}
                      roughness={bootFinish.roughness}
                      metalness={bootFinish.metalness}
                    />
                  </mesh>
                  <mesh position={[0, 0.068, -0.012]} rotation={[0.1, 0, 0]} castShadow>
                    <cylinderGeometry args={[0.062, 0.058, 0.125, 16]} />
                    <meshStandardMaterial
                      color={bootPrimary}
                      roughness={bootFinish.roughness}
                      metalness={bootFinish.metalness}
                    />
                  </mesh>
                  {isSnowboard ? (
                    <mesh position={[0, 0.082, 0.042]} rotation={[Math.PI / 2, 0, 0]}>
                      <cylinderGeometry args={[0.017, 0.017, 0.017, 14]} />
                      <meshStandardMaterial color={bootSecondary} roughness={0.28} metalness={0.65} />
                    </mesh>
                  ) : (
                    [0.02, 0.06, 0.102].map((by, bi) => (
                      <mesh key={bi} position={[side * 0.046, by, 0.016]}>
                        <boxGeometry args={[0.022, 0.014, 0.046]} />
                        <meshStandardMaterial color={bootSecondary} roughness={0.22} metalness={0.82} />
                      </mesh>
                    ))
                  )}
                </group>

                {/* Lower Leg (Smooth Capsule Snow Pants - zero sharp edges!) */}
                <mesh
                  position={[-side * 0.016, 0.255, kneeBend * 0.05]}
                  rotation={[-kneeBend * 0.42, 0, -thighTiltZ * 0.45]}
                  castShadow
                >
                  <capsuleGeometry args={[0.08 * pantWidthScale, 0.13, 8, 16]} />
                  <meshStandardMaterial
                    color={pantsPrimary}
                    roughness={pantsFinish.roughness}
                    metalness={pantsFinish.metalness}
                  />
                </mesh>

                {/* Upper Leg (Smooth Capsule angling smoothly into hip socket!) */}
                <mesh
                  position={[-side * 0.052, 0.46 - kneeBend * 0.02, kneeBend * 0.03]}
                  rotation={[kneeBend * 0.55, 0, -thighTiltZ]}
                  castShadow
                >
                  <capsuleGeometry args={[0.086 * pantWidthScale, 0.135, 8, 16]} />
                  <meshStandardMaterial
                    color={pantsPrimary}
                    roughness={pantsFinish.roughness}
                    metalness={pantsFinish.metalness}
                  />
                </mesh>
              </group>
            );
          })}

          {/* === SEAMLESS ROUNDED HIPS / PELVIS === */}
          <mesh position={[0, 0.58 - kneeBend * 0.04, 0]} scale={[hipScale, 0.82, 0.85]} castShadow>
            <sphereGeometry args={[0.178 * pantWidthScale, 20, 16]} />
            <meshStandardMaterial
              color={pantsPrimary}
              roughness={pantsFinish.roughness}
              metalness={pantsFinish.metalness}
            />
          </mesh>

          {/* === UPPER BODY: PUFFY BRAND JACKET + SCULPTED CHIBI HEAD === */}
          <group position={[0, 0.62 - kneeBend * 0.04, 0]} rotation={[torsoLean, 0, 0]}>
            {/* Sculpted Puffer/Shell Jacket Torso */}
            <mesh geometry={torsoGeo} castShadow receiveShadow>
              <meshPhysicalMaterial
                map={jacketTex ?? undefined}
                color={jacketTex ? '#ffffff' : jacket?.visual.primaryColor ?? '#e8b923'}
                roughness={jacketFinish.roughness}
                metalness={jacketFinish.metalness}
                sheen={0.22}
                sheenRoughness={0.6}
              />
            </mesh>

            {/* Cozy Scarf / High Collar Puff */}
            <mesh position={[0, 0.385, -0.015]} rotation={[Math.PI / 2 - 0.14, 0, 0]} castShadow>
              <torusGeometry args={[0.092, 0.046, 12, 24]} />
              <meshStandardMaterial
                color={jacket?.visual.secondaryColor ?? jacket?.visual.primaryColor ?? '#1c1f24'}
                roughness={jacketFinish.roughness}
              />
            </mesh>

            {/* Skin Neck */}
            <mesh position={[0, 0.42, 0.005]} castShadow>
              <cylinderGeometry args={[0.056, 0.068, 0.085, 16]} />
              <meshPhysicalMaterial
                color={appearance.skinTone}
                roughness={0.72}
                sheen={0.25}
              />
            </mesh>

            {/* ====== SCULPTED Q-STYLE CHIBI HEAD ====== */}
            <group
              position={[0, inGameMode ? 0.78 : 0.645, 0.015]}
              scale={inGameMode ? [0.5, 0.46, 0.5] : 1}
            >
              <mesh geometry={headGeo} castShadow receiveShadow>
                <meshPhysicalMaterial
                  map={faceTex}
                  roughness={0.72}
                  metalness={0.01}
                  sheen={0.28}
                  sheenRoughness={0.65}
                  sheenColor="#fff1f2"
                />
              </mesh>

              {/* Cute 3D Button Nose */}
              <mesh position={[0, -0.028, headR * 0.94]} scale={[1.2, 0.88, 0.85]} castShadow>
                <sphereGeometry args={[0.018, 12, 10]} />
                <meshPhysicalMaterial
                  color={appearance.blushColor}
                  roughness={0.65}
                  sheen={0.2}
                />
              </mesh>

              {/* 3D Plump Ears + Inner Blush + Accessories */}
              {[-1, 1].map((side) => (
                <group key={side} position={[side * (headR * 0.98), -0.025, -0.01]}>
                  <mesh scale={[0.68, 1, 0.78]} castShadow>
                    <sphereGeometry args={[0.042, 14, 12]} />
                    <meshPhysicalMaterial color={appearance.skinTone} roughness={0.72} />
                  </mesh>
                  <mesh position={[side * 0.006, 0, 0.014]} scale={[0.5, 0.65, 0.4]}>
                    <sphereGeometry args={[0.026, 10, 10]} />
                    <meshStandardMaterial color={appearance.blushColor} roughness={0.8} />
                  </mesh>
                  {appearance.earAccessory === 'pearl_drop' && (
                    <mesh position={[side * 0.005, -0.044, 0.005]}>
                      <sphereGeometry args={[0.014, 12, 10]} />
                      <meshPhysicalMaterial color="#FFFDF9" roughness={0.18} clearcoat={0.8} />
                    </mesh>
                  )}
                  {appearance.earAccessory === 'silver_hoop' && (
                    <mesh position={[side * 0.004, -0.045, 0]} rotation={[0, Math.PI / 2, 0]}>
                      <torusGeometry args={[0.016, 0.0038, 8, 16]} />
                      <meshStandardMaterial color="#E2E8F0" metalness={0.88} roughness={0.15} />
                    </mesh>
                  )}
                  {appearance.earAccessory === 'star_stud' && (
                    <mesh position={[side * 0.01, -0.036, 0.008]} rotation={[0, 0, Math.PI / 4]}>
                      <octahedronGeometry args={[0.013, 0]} />
                      <meshStandardMaterial color="#FACC15" metalness={0.65} roughness={0.22} />
                    </mesh>
                  )}
                </group>
              ))}

              {/* 3D Lollipop Stick */}
              {appearance.mouthStyle === 'lollipop_chill' && (
                <group position={[0.022, -0.095, headR * 0.88]} rotation={[0.45, 0.35, -0.42]}>
                  <mesh position={[0, -0.03, 0.03]}>
                    <cylinderGeometry args={[0.0045, 0.0045, 0.11, 8]} />
                    <meshStandardMaterial color="#FFFFFF" roughness={0.3} />
                  </mesh>
                </group>
              )}

              {/* 3D Silver Mustache */}
              {appearance.facialExtras.includes('silver_mustache') && (
                <group position={[0, -0.062, headR * 0.9]}>
                  {[-1, 1].map((side) => (
                    <mesh
                      key={side}
                      position={[side * 0.032, 0, 0]}
                      rotation={[0, 0, side * -0.22]}
                      scale={[1.5, 0.72, 0.72]}
                      castShadow
                    >
                      <sphereGeometry args={[0.024, 12, 10]} />
                      <meshStandardMaterial color="#F1F5F9" roughness={0.65} />
                    </mesh>
                  ))}
                </group>
              )}

              {/* 3D Round Glasses / Cool Shades (when goggles aren't over eyes) */}
              {!goggleOnEyes && appearance.facialExtras.includes('round_glasses') && (
                <group position={[0, -0.005, headR * 0.92]}>
                  {[-0.065, 0.065].map((gx, i) => (
                    <mesh key={i} position={[gx, 0, 0]}>
                      <torusGeometry args={[0.042, 0.0045, 8, 24]} />
                      <meshStandardMaterial color="#D4AF37" metalness={0.88} roughness={0.18} />
                    </mesh>
                  ))}
                  <mesh position={[0, 0.002, 0]}>
                    <boxGeometry args={[0.044, 0.005, 0.005]} />
                    <meshStandardMaterial color="#D4AF37" metalness={0.88} roughness={0.18} />
                  </mesh>
                </group>
              )}

              {!goggleOnEyes && appearance.facialExtras.includes('cool_shades') && (
                <group position={[0, -0.004, headR * 0.93]}>
                  {[-0.066, 0.066].map((gx, i) => (
                    <mesh key={i} position={[gx, 0, 0]} scale={[1.18, 0.78, 0.4]}>
                      <boxGeometry args={[0.075, 0.062, 0.02]} />
                      <meshPhysicalMaterial color="#0F172A" metalness={0.8} roughness={0.08} clearcoat={1} />
                    </mesh>
                  ))}
                  <mesh position={[0, 0.012, 0]}>
                    <boxGeometry args={[0.048, 0.01, 0.012]} />
                    <meshStandardMaterial color="#1E293B" metalness={0.7} roughness={0.2} />
                  </mesh>
                </group>
              )}

              {/* 16 Sculpted 3D Hairstyles */}
              <ChibiHairMesh appearance={appearance} headR={headR} inHelmet={showHelmet} />

              {/* ====== HEADWEAR: CUTE KNIT BEANIE vs BRAND SKI HELMET ====== */}
              {!showHelmet ? (
                <group position={[0, 0.072, -0.008]}>
                  <mesh scale={[1.05, 0.95, 1.04]} castShadow>
                    <sphereGeometry args={[headR * 1.04, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
                    <meshPhysicalMaterial
                      color={appearance.headwearColor}
                      roughness={0.88}
                      sheen={0.55}
                      sheenRoughness={0.7}
                    />
                  </mesh>
                  <mesh
                    position={[0, 0.014, 0]}
                    rotation={[Math.PI / 2 - 0.14, 0, 0]}
                    scale={[1.04, 1.04, 0.75]}
                    castShadow
                  >
                    <torusGeometry args={[headR * 0.98, 0.042, 14, 32]} />
                    <meshPhysicalMaterial
                      color={appearance.headwearColor}
                      roughness={0.9}
                      sheen={0.5}
                    />
                  </mesh>

                  {appearance.defaultHeadwear === 'cat_beanie' &&
                    [-1, 1].map((side) => (
                      <mesh
                        key={side}
                        position={[side * (headR * 0.62), headR * 0.86, 0.01]}
                        rotation={[0.08, 0, side * -0.35]}
                        scale={[0.9, 1.15, 0.72]}
                        castShadow
                      >
                        <coneGeometry args={[0.068, 0.125, 16]} />
                        <meshPhysicalMaterial
                          color={appearance.headwearColor}
                          roughness={0.88}
                          sheen={0.55}
                        />
                      </mesh>
                    ))}

                  {appearance.defaultHeadwear === 'patch_beanie' && (
                    <group position={[0, 0.028, headR * 1.01]}>
                      <mesh position={[0, 0.012, 0.008]} rotation={[Math.PI / 2, 0, 0]}>
                        <cylinderGeometry args={[0.03, 0.03, 0.012, 18]} />
                        <meshStandardMaterial color="#FACC15" roughness={0.45} />
                      </mesh>
                      <mesh position={[-0.072, 0.02, -0.006]} rotation={[Math.PI / 2, 0, 0.3]}>
                        <cylinderGeometry args={[0.022, 0.022, 0.012, 14]} />
                        <meshStandardMaterial color="#FFFFFF" roughness={0.45} />
                      </mesh>
                      <mesh position={[0.072, 0.016, -0.006]} rotation={[Math.PI / 2, 0, -0.3]}>
                        <cylinderGeometry args={[0.024, 0.024, 0.012, 6]} />
                        <meshStandardMaterial color={appearance.headwearAccent} roughness={0.4} />
                      </mesh>
                    </group>
                  )}

                  {appearance.defaultHeadwear === 'pom_beanie' && (
                    <mesh position={[0, headR * 1.02, -0.02]} castShadow>
                      <sphereGeometry args={[0.068, 18, 16]} />
                      <meshPhysicalMaterial
                        color={appearance.headwearAccent}
                        roughness={0.92}
                        sheen={0.7}
                      />
                    </mesh>
                  )}

                  {appearance.defaultHeadwear === 'earflap_hat' && (
                    <>
                      {[-1, 1].map((side) => (
                        <mesh
                          key={side}
                          position={[side * (headR * 1.02), -0.07, 0.01]}
                          rotation={[0, 0, side * -0.15]}
                          scale={[0.55, 1.35, 0.85]}
                          castShadow
                        >
                          <sphereGeometry args={[0.056, 14, 12]} />
                          <meshPhysicalMaterial color={appearance.headwearAccent} roughness={0.9} />
                        </mesh>
                      ))}
                      <mesh position={[0, headR * 0.98, -0.01]} castShadow>
                        <sphereGeometry args={[0.055, 14, 12]} />
                        <meshPhysicalMaterial color={appearance.headwearAccent} roughness={0.92} />
                      </mesh>
                    </>
                  )}
                </group>
              ) : (
                /* ====== REAL BRAND CHIBI SKI HELMET ====== */
                <group position={[0, 0.068, -0.008]}>
                  <mesh scale={[1.07, 0.94, 1.05]} castShadow>
                    <sphereGeometry args={[headR * 1.08, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
                    <meshPhysicalMaterial
                      color={helmetPrimary}
                      roughness={helmetFinish.roughness}
                      metalness={helmetFinish.metalness}
                      clearcoat={0.35}
                    />
                  </mesh>
                  {/* Contrast edge trim ring so light helmets pop cleanly against bright sky */}
                  <mesh position={[0, -0.015, 0]} rotation={[Math.PI / 2 - 0.14, 0, 0]}>
                    <torusGeometry args={[headR * 1.07, 0.01, 10, 32]} />
                    <meshStandardMaterial color={helmetAccent} roughness={0.45} />
                  </mesh>
                  {[-1, 1].map((side) => (
                    <mesh
                      key={side}
                      position={[side * (headR * 1.04), -0.075, -0.015]}
                      scale={[0.52, 1.08, 0.9]}
                      castShadow
                    >
                      <sphereGeometry args={[0.055, 14, 12]} />
                      <meshStandardMaterial color="#181a1f" roughness={0.85} />
                    </mesh>
                  ))}
                  <mesh position={[0, 0.062, headR * 1.01]} rotation={[0.25, 0, 0]} castShadow>
                    <boxGeometry args={[0.17, 0.018, 0.052]} />
                    <meshStandardMaterial color={helmetAccent} roughness={helmetFinish.roughness} />
                  </mesh>
                  <mesh position={[0, headR * 0.94, 0.015]}>
                    <boxGeometry args={[0.055, 0.016, 0.14]} />
                    <meshStandardMaterial color={helmetAccent} roughness={0.38} />
                  </mesh>
                </group>
              )}

              {/* ====== DUAL-POSITION REAL BRAND SKI GOGGLES (CENTERED STRICTLY AT +Z) ====== */}
              <group
                position={[
                  0,
                  goggleOnEyes ? -0.008 : 0.145,
                  goggleOnEyes ? 0.008 : 0.024,
                ]}
                rotation={[goggleOnEyes ? 0 : -0.44, 0, 0]}
              >
                {/* Horizontal Elastic Brand Strap around head/helmet */}
                <mesh>
                  <cylinderGeometry
                    args={[
                      headR * (showHelmet ? 1.12 : 1.06),
                      headR * (showHelmet ? 1.12 : 1.06),
                      0.048,
                      32,
                      1,
                      true,
                    ]}
                  />
                  <meshStandardMaterial
                    color={goggles?.visual.primaryColor ?? '#181a1d'}
                    roughness={0.85}
                    side={THREE.DoubleSide}
                  />
                </mesh>

                {/* Goggle Frame Backing (phiStart = PI/2 - arc/2 -> centered at +Z!) */}
                <mesh position={[0, 0, headR * 0.62]} scale={[1.22, 0.65, 0.7]} castShadow>
                  <sphereGeometry
                    args={[
                      headR * 0.68,
                      24,
                      16,
                      Math.PI * 0.08,
                      Math.PI * 0.84,
                      Math.PI * 0.22,
                      Math.PI * 0.56,
                    ]}
                  />
                  <meshStandardMaterial
                    color={goggles?.visual.primaryColor ?? '#181a1d'}
                    roughness={0.48}
                  />
                </mesh>

                {/* Mirror Iridium Clearcoat Lens (centered at +Z!) */}
                <mesh position={[0, 0, headR * 0.66]} scale={[1.2, 0.6, 0.66]} castShadow>
                  <sphereGeometry
                    args={[
                      headR * 0.69,
                      24,
                      18,
                      Math.PI * 0.11,
                      Math.PI * 0.78,
                      Math.PI * 0.25,
                      Math.PI * 0.5,
                    ]}
                  />
                  <meshPhysicalMaterial
                    map={goggleTex ?? undefined}
                    roughness={0.07}
                    metalness={0.86}
                    clearcoat={1}
                    clearcoatRoughness={0.05}
                  />
                </mesh>
              </group>
            </group>

            {/* === PLUMP ARMS & CUTE SKI MITTENS === */}
            {[-1, 1].map((side) => {
              const isRight = side === 1;
              let armRotZ = side * 0.3;
              let armRotX = -0.14;

              if (holdingGear && isRight) {
                armRotZ = 0.42;
                armRotX = -0.52;
              } else if (isVictory && isRight) {
                armRotZ = 2.25;
                armRotX = -0.22;
              } else if (isVictory && !isRight) {
                armRotZ = -0.42;
                armRotX = 0.08;
              } else if (skiPose) {
                armRotZ = side * skiPose.arm;
                armRotX = -0.2 - skiPose.knee * 0.28;
              } else if (isCarvingPose) {
                armRotZ = side * 0.68;
                armRotX = -0.3;
              } else if (!isSnowboard) {
                armRotZ = side * 0.34;
                armRotX = -0.48;
              }

              return (
                <group
                  key={side}
                  position={[side * 0.19 * shoulderScale, 0.33, 0]}
                  rotation={[armRotX, 0, armRotZ]}
                >
                  <mesh castShadow>
                    <sphereGeometry args={[0.066, 16, 14]} />
                    <meshStandardMaterial
                      color={jacket?.visual.secondaryColor ?? jacket?.visual.primaryColor ?? '#1e2022'}
                      roughness={jacketFinish.roughness}
                    />
                  </mesh>
                  <mesh position={[0, -0.085, 0]} castShadow>
                    <cylinderGeometry args={[0.058, 0.054, 0.165, 14]} />
                    <meshStandardMaterial
                      color={jacket?.visual.primaryColor ?? '#e8b923'}
                      roughness={jacketFinish.roughness}
                    />
                  </mesh>
                  <group position={[0, -0.165, 0]} rotation={[-0.36, 0, 0]}>
                    <mesh position={[0, -0.07, 0]} castShadow>
                      <cylinderGeometry args={[0.052, 0.046, 0.14, 14]} />
                      <meshStandardMaterial
                        color={jacket?.visual.primaryColor ?? '#e8b923'}
                        roughness={jacketFinish.roughness}
                      />
                    </mesh>
                    <group position={[0, -0.16, 0.01]}>
                      <mesh scale={[1, 1.18, 0.92]} castShadow>
                        <sphereGeometry args={[0.052, 14, 14]} />
                        <meshStandardMaterial color="#1e293b" roughness={0.75} />
                      </mesh>
                      <mesh position={[-side * 0.035, 0.01, 0.018]} rotation={[0, 0, side * 0.45]} castShadow>
                        <sphereGeometry args={[0.022, 10, 10]} />
                        <meshStandardMaterial color="#334155" roughness={0.75} />
                      </mesh>
                    </group>

                    {!isSnowboard && !holdingGear && (
                      <group
                        ref={(node) => {
                          poleRefs.current[side > 0 ? 1 : 0] = node;
                        }}
                        position={[0, -0.175, 0.02]}
                        rotation={[0.72, 0, -side * 0.15]}
                      >
                        <SkiPoleMesh item={skiPoles} length={poleLength} />
                      </group>
                    )}
                  </group>
                </group>
              );
            })}
          </group>

          {/* ====== HOLDING GEAR POSE ====== */}
          {holdingGear && isSnowboard && (
            <group position={[0.35, snowboardLength * 0.48, 0.1]} rotation={[Math.PI / 2, -0.16, -0.1]}>
              <mesh geometry={sbGeometry} castShadow receiveShadow>
                <meshPhysicalMaterial
                  map={sbTex ?? undefined}
                  roughness={0.22}
                  metalness={0.1}
                  clearcoat={0.72}
                />
              </mesh>
              <SnowboardBindingMesh
                item={bindings}
                position={[0, 0.014, 0.2]}
                rotationY={Math.PI / 2 + 0.2}
              />
              <SnowboardBindingMesh
                item={bindings}
                position={[0, 0.014, -0.2]}
                rotationY={Math.PI / 2 - 0.15}
              />
            </group>
          )}

          {holdingGear && !isSnowboard && (
            <group position={[0.33, skiLength * 0.48, 0.1]} rotation={[Math.PI / 2, -0.14, -0.08]}>
              {[-0.058, 0.058].map((sx, idx) => (
                <mesh key={idx} position={[sx, 0, 0]} geometry={skiGeometry} castShadow receiveShadow>
                  <meshPhysicalMaterial
                    map={skiTex ?? undefined}
                    roughness={0.2}
                    metalness={0.16}
                    clearcoat={0.72}
                  />
                </mesh>
              ))}
              <group position={[0.14, 0.02, -0.18]} rotation={[-Math.PI / 2, 0, 0]}>
                <SkiPoleMesh item={skiPoles} length={poleLength} />
              </group>
            </group>
          )}
        </group>
      </group>
    </group>
  );
};
