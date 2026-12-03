import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { GearItem, RiderProfile } from '../../types';
import { getGearById } from '../../data/catalog';
import {
  getBoardTopsheetTexture,
  getGoggleLensTexture,
  getJacketTexture,
} from '../../three/gearTextures';

interface RiderModelProps {
  profile: RiderProfile;
  /** 在滑雪模式中可关闭轻微呼吸动画并由物理引擎接管倾斜角 */
  inGameMode?: boolean;
  carveLean?: number; // -1 ~ 1 左右压刃倾角
  crouchFactor?: number; // 0 ~ 1 蹲姿蓄力
}

function getFinishParams(finish?: string): { roughness: number; metalness: number } {
  switch (finish) {
    case 'glossy':
      return { roughness: 0.16, metalness: 0.2 };
    case 'metallic':
      return { roughness: 0.25, metalness: 0.78 };
    case 'mirror_iridium':
      return { roughness: 0.06, metalness: 0.92 };
    case 'satin':
      return { roughness: 0.42, metalness: 0.12 };
    case 'goretex_shell':
      return { roughness: 0.62, metalness: 0.05 };
    default:
      return { roughness: 0.78, metalness: 0.04 };
  }
}

/** 构造真实圆头翘尾单板几何体 */
function createSnowboardGeometry(length: number, width: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const halfW = width / 2;
  const waistW = halfW * 0.87;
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
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
  });
  geo.center();
  // Rotate so topsheet faces +Y and length aligns along Z
  geo.rotateX(-Math.PI / 2);

  // Subtle nose & tail rocker bend
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    const absZ = Math.abs(z);
    if (absZ > length * 0.32) {
      const t = (absZ - length * 0.32) / (length * 0.18);
      pos.setY(i, pos.getY(i) + t * t * 0.045);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/** 构造单只双板雪板几何体 */
function createSkiGeometry(length: number, width: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const halfW = width / 2;
  const waistW = halfW * 0.82;
  const halfL = length / 2;

  shape.moveTo(-waistW, 0);
  shape.quadraticCurveTo(-halfW, halfL * 0.55, -halfW, halfL * 0.85);
  shape.quadraticCurveTo(-halfW * 0.8, halfL, 0, halfL + 0.06);
  shape.quadraticCurveTo(halfW * 0.8, halfL, halfW, halfL * 0.85);
  shape.quadraticCurveTo(halfW, halfL * 0.55, waistW, 0);
  shape.quadraticCurveTo(halfW, -halfL * 0.6, halfW * 0.9, -halfL * 0.92);
  shape.quadraticCurveTo(0, -halfL - 0.02, -halfW * 0.9, -halfL * 0.92);
  shape.quadraticCurveTo(-halfW, -halfL * 0.6, -waistW, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.015,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  geo.center();
  geo.rotateX(-Math.PI / 2);

  // Tip rise
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    if (z > length * 0.36) {
      const t = (z - length * 0.36) / (length * 0.16);
      pos.setY(i, pos.getY(i) + t * t * 0.065);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/** 单板固定器组件（含底座、高背、双绑带或快穿轮廓） */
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
      {/* Baseplate */}
      <mesh position={[0, 0.02, 0]} castShadow>
        <boxGeometry args={[0.14, 0.025, 0.28]} />
        <meshStandardMaterial color={primary} roughness={0.45} metalness={0.2} />
      </mesh>
      {/* Highback */}
      <mesh position={[0, 0.14, -0.13]} rotation={[-0.18, 0, 0]} castShadow>
        <boxGeometry args={[0.13, 0.22, 0.024]} />
        <meshStandardMaterial color={primary} roughness={0.35} metalness={0.18} />
      </mesh>
      {/* Highback accent */}
      <mesh position={[0, 0.19, -0.145]} rotation={[-0.18, 0, 0]}>
        <boxGeometry args={[0.09, 0.05, 0.01]} />
        <meshStandardMaterial color={secondary} roughness={0.35} />
      </mesh>
      {/* Heel cup */}
      <mesh position={[0, 0.06, -0.11]} castShadow>
        <boxGeometry args={[0.145, 0.06, 0.04]} />
        <meshStandardMaterial color={secondary} roughness={0.3} metalness={0.5} />
      </mesh>
      {!isStepOn && (
        <>
          {/* Ankle strap */}
          <mesh position={[0, 0.11, 0.01]} rotation={[0.25, 0, 0]} castShadow>
            <boxGeometry args={[0.155, 0.04, 0.07]} />
            <meshStandardMaterial color={secondary} roughness={0.5} />
          </mesh>
          {/* Toe strap */}
          <mesh position={[0, 0.065, 0.115]} castShadow>
            <boxGeometry args={[0.148, 0.032, 0.045]} />
            <meshStandardMaterial color={accent} roughness={0.5} />
          </mesh>
        </>
      )}
    </group>
  );
};

/** 双板雪杖组件 */
const SkiPoleMesh: React.FC<{
  item?: GearItem;
  length: number;
}> = ({ item, length }) => {
  const primary = item?.visual.primaryColor ?? '#ef4444';
  const secondary = item?.visual.secondaryColor ?? '#18181b';
  const accent = item?.visual.accentColor ?? '#fde047';

  return (
    <group>
      {/* Grip */}
      <mesh position={[0, 0, 0]} castShadow>
        <cylinderGeometry args={[0.017, 0.015, 0.14, 12]} />
        <meshStandardMaterial color={secondary} roughness={0.75} />
      </mesh>
      {/* Trigger strap accent */}
      <mesh position={[0, 0.03, 0.02]}>
        <boxGeometry args={[0.018, 0.06, 0.025]} />
        <meshStandardMaterial color={accent} roughness={0.4} />
      </mesh>
      {/* Main Shaft */}
      <mesh position={[0, -length / 2, 0]} castShadow>
        <cylinderGeometry args={[0.0085, 0.006, length, 10]} />
        <meshStandardMaterial color={primary} roughness={0.28} metalness={0.68} />
      </mesh>
      {/* Lower accent band */}
      <mesh position={[0, -length * 0.72, 0]}>
        <cylinderGeometry args={[0.009, 0.0085, 0.12, 10]} />
        <meshStandardMaterial color={accent} roughness={0.3} metalness={0.4} />
      </mesh>
      {/* Snow Basket */}
      <mesh position={[0, -length + 0.06, 0]} castShadow>
        <cylinderGeometry args={[0.042, 0.048, 0.01, 16]} />
        <meshStandardMaterial color={secondary} roughness={0.6} />
      </mesh>
    </group>
  );
};

export const RiderModel: React.FC<RiderModelProps> = ({
  profile,
  inGameMode = false,
  carveLean = 0,
  crouchFactor = 0,
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);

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

  // Height scaling (reference 175cm = 1.0)
  const heightScale = profile.heightCm / 175;
  const isFemale = profile.gender === 'female';
  const shoulderScale = isFemale ? 0.89 : 1.02;
  const hipScale = isFemale ? 1.04 : 0.98;
  const isBaggyPants = pants?.id.includes('baggy');
  const pantWidthScale = isBaggyPants ? 1.18 : 1.0;

  // Procedural brand textures
  const jacketTex = useMemo(() => (jacket ? getJacketTexture(jacket) : null), [jacket]);
  const sbTex = useMemo(() => (snowboard ? getBoardTopsheetTexture(snowboard) : null), [snowboard]);
  const skiTex = useMemo(() => (skis ? getBoardTopsheetTexture(skis) : null), [skis]);
  const goggleTex = useMemo(() => (goggles ? getGoggleLensTexture(goggles) : null), [goggles]);

  // Geometries scaled cleanly to rider height
  const snowboardLength = Math.max(1.42, Math.min(1.66, (profile.heightCm - 20) / 100));
  const skiLength = Math.max(1.52, Math.min(1.85, (profile.heightCm - 8) / 100));
  const poleLength = Math.max(1.05, Math.min(1.32, (profile.heightCm * 0.68) / 100));

  const sbGeometry = useMemo(
    () => createSnowboardGeometry(snowboardLength, 0.275),
    [snowboardLength]
  );
  const skiGeometry = useMemo(
    () => createSkiGeometry(skiLength, 0.115),
    [skiLength]
  );

  // Subtle idle breathing / dynamic carving tilt
  useFrame((state) => {
    if (!bodyRef.current) return;
    if (inGameMode) {
      bodyRef.current.rotation.z = THREE.MathUtils.lerp(
        bodyRef.current.rotation.z,
        -carveLean * 0.34,
        0.15
      );
      bodyRef.current.position.y = THREE.MathUtils.lerp(
        bodyRef.current.position.y,
        -crouchFactor * 0.14,
        0.15
      );
    } else {
      const t = state.clock.elapsedTime;
      bodyRef.current.position.y = Math.sin(t * 1.8) * 0.008;
      bodyRef.current.rotation.z = pose === 'carving_action' ? 0.16 : 0;
    }
  });

  // Stance rotation for snowboarder
  const stanceSign = profile.stance === 'goofy' ? -1 : 1;
  const holdingGear = !inGameMode && pose === 'idle_holding_gear';
  const isVictory = !inGameMode && pose === 'victory_chill';
  const isCarvingPose = pose === 'carving_action';

  // Rider body yaw: snowboarders stand sideways on the board when strapped in
  const riderYaw =
    isSnowboard && !holdingGear ? (inGameMode ? stanceSign * 1.18 : stanceSign * 0.45) : 0;

  const boardYaw =
    isSnowboard && !holdingGear ? (inGameMode ? 0 : stanceSign * -1.1) : 0;

  const jacketFinish = getFinishParams(jacket?.visual.finish);
  const pantsFinish = getFinishParams(pants?.visual.finish);
  const helmetFinish = getFinishParams(helmet?.visual.finish);
  const bootFinish = getFinishParams(activeBoots?.visual.finish);

  const pantsPrimary = pants?.visual.primaryColor ?? '#1a1c1f';
  const helmetPrimary = helmet?.visual.primaryColor ?? '#1b1d20';
  const helmetAccent = helmet?.visual.secondaryColor ?? '#2f343a';
  const bootPrimary = activeBoots?.visual.primaryColor ?? '#1a1c1f';
  const bootSecondary = activeBoots?.visual.secondaryColor ?? '#333840';
  const bootAccent = activeBoots?.visual.accentColor ?? '#a87c4f';

  // Knee bend & arm posing
  const kneeBend = isCarvingPose ? 0.28 : 0.08;
  const torsoLean = isCarvingPose ? 0.18 : 0.04;

  return (
    <group ref={rootRef} scale={[heightScale, heightScale, heightScale]}>
      <group ref={bodyRef}>
        {/* ====== SNOWBOARD UNDER FEET (STRAPPED IN) ====== */}
        {isSnowboard && !holdingGear && (
          <group position={[0, 0.025, 0]} rotation={[0, boardYaw, 0]}>
            <mesh geometry={sbGeometry} castShadow receiveShadow>
              <meshStandardMaterial
                map={sbTex ?? undefined}
                roughness={0.22}
                metalness={0.12}
              />
            </mesh>
            {/* Front & Back Bindings */}
            <SnowboardBindingMesh
              item={bindings}
              position={[0, 0.012, 0.27 * stanceSign]}
              rotationY={Math.PI / 2 + 0.22 * stanceSign}
            />
            <SnowboardBindingMesh
              item={bindings}
              position={[0, 0.012, -0.27 * stanceSign]}
              rotationY={Math.PI / 2 - 0.15 * stanceSign}
            />
          </group>
        )}

        {/* ====== TWIN SKIS UNDER FEET (STRAPPED IN) ====== */}
        {!isSnowboard && !holdingGear && (
          <group position={[0, 0.02, 0]}>
            {[-0.145, 0.145].map((xPos, idx) => (
              <group key={idx} position={[xPos, 0, 0]}>
                <mesh geometry={skiGeometry} castShadow receiveShadow>
                  <meshStandardMaterial
                    map={skiTex ?? undefined}
                    roughness={0.2}
                    metalness={0.18}
                  />
                </mesh>
                {/* Alpine ski binding block */}
                <mesh position={[0, 0.03, -0.02]} castShadow>
                  <boxGeometry args={[0.075, 0.04, 0.34]} />
                  <meshStandardMaterial color="#18181b" roughness={0.35} metalness={0.5} />
                </mesh>
                <mesh position={[0, 0.045, 0.12]}>
                  <boxGeometry args={[0.06, 0.03, 0.08]} />
                  <meshStandardMaterial
                    color={skis?.visual.accentColor ?? '#ffffff'}
                    roughness={0.3}
                    metalness={0.4}
                  />
                </mesh>
              </group>
            ))}
          </group>
        )}

        {/* ====== ARTICULATED RIDER BODY ====== */}
        <group position={[0, holdingGear ? 0 : 0.045, 0]} rotation={[0, riderYaw, 0]}>
          {/* === LEGS & BOOTS === */}
          {[-1, 1].map((side) => {
            const xOffset = isSnowboard && !holdingGear ? side * 0.25 : side * 0.145;
            return (
              <group key={side} position={[xOffset, 0, 0]}>
                {/* Ski / Snowboard Boot */}
                <group position={[0, 0.08, 0.03]}>
                  {/* Boot sole */}
                  <mesh position={[0, -0.055, 0.01]} castShadow>
                    <boxGeometry args={[0.115, 0.035, 0.27]} />
                    <meshStandardMaterial color={bootAccent} roughness={0.85} />
                  </mesh>
                  {/* Boot lower foot */}
                  <mesh position={[0, -0.01, 0.02]} castShadow>
                    <boxGeometry args={[0.11, 0.085, 0.25]} />
                    <meshStandardMaterial
                      color={bootPrimary}
                      roughness={bootFinish.roughness}
                      metalness={bootFinish.metalness}
                    />
                  </mesh>
                  {/* Boot upper cuff */}
                  <mesh position={[0, 0.095, -0.02]} rotation={[0.12, 0, 0]} castShadow>
                    <cylinderGeometry args={[0.062, 0.058, 0.18, 14]} />
                    <meshStandardMaterial
                      color={bootPrimary}
                      roughness={bootFinish.roughness}
                      metalness={bootFinish.metalness}
                    />
                  </mesh>
                  {/* BOA Dial (Snowboard) or Buckles (Ski Boot) */}
                  {isSnowboard ? (
                    <mesh position={[0, 0.11, 0.042]} rotation={[Math.PI / 2, 0, 0]}>
                      <cylinderGeometry args={[0.018, 0.018, 0.018, 12]} />
                      <meshStandardMaterial color={bootSecondary} roughness={0.3} metalness={0.6} />
                    </mesh>
                  ) : (
                    <>
                      {[0.03, 0.09, 0.145].map((by, bi) => (
                        <mesh key={bi} position={[side * 0.045, by, 0.02]}>
                          <boxGeometry args={[0.024, 0.016, 0.055]} />
                          <meshStandardMaterial color={bootSecondary} roughness={0.25} metalness={0.8} />
                        </mesh>
                      ))}
                    </>
                  )}
                </group>

                {/* Lower Leg (Snow Pants Calf) */}
                <mesh
                  position={[0, 0.34, kneeBend * 0.08]}
                  rotation={[-kneeBend * 0.5, 0, 0]}
                  castShadow
                >
                  <cylinderGeometry
                    args={[0.082 * pantWidthScale, 0.092 * pantWidthScale, 0.42, 16]}
                  />
                  <meshStandardMaterial
                    color={pantsPrimary}
                    roughness={pantsFinish.roughness}
                    metalness={pantsFinish.metalness}
                  />
                </mesh>

                {/* Upper Leg (Snow Pants Thigh) */}
                <mesh
                  position={[0, 0.69 - kneeBend * 0.04, kneeBend * 0.06]}
                  rotation={[kneeBend * 0.65, 0, 0]}
                  castShadow
                >
                  <cylinderGeometry
                    args={[0.1 * pantWidthScale, 0.084 * pantWidthScale, 0.42, 16]}
                  />
                  <meshStandardMaterial
                    color={pantsPrimary}
                    roughness={pantsFinish.roughness}
                    metalness={pantsFinish.metalness}
                  />
                </mesh>
              </group>
            );
          })}

          {/* === HIPS / PELVIS === */}
          <mesh
            position={[0, 0.89 - kneeBend * 0.06, 0]}
            scale={[hipScale, 1, 0.78]}
            castShadow
          >
            <cylinderGeometry args={[0.175 * pantWidthScale, 0.19 * pantWidthScale, 0.18, 18]} />
            <meshStandardMaterial
              color={pantsPrimary}
              roughness={pantsFinish.roughness}
              metalness={pantsFinish.metalness}
            />
          </mesh>

          {/* === UPPER BODY / JACKET === */}
          <group
            position={[0, 0.94 - kneeBend * 0.06, 0]}
            rotation={[torsoLean, 0, 0]}
          >
            {/* Torso Shell Jacket */}
            <mesh position={[0, 0.25, 0]} scale={[shoulderScale, 1, 0.72]} castShadow>
              <cylinderGeometry args={[0.215, 0.195, 0.54, 20]} />
              <meshStandardMaterial
                map={jacketTex ?? undefined}
                color={jacketTex ? '#ffffff' : jacket?.visual.primaryColor ?? '#e8b923'}
                roughness={jacketFinish.roughness}
                metalness={jacketFinish.metalness}
              />
            </mesh>

            {/* Jacket Collar / Hood bunched behind neck */}
            <mesh position={[0, 0.52, -0.04]} castShadow>
              <torusGeometry args={[0.095, 0.045, 10, 18]} />
              <meshStandardMaterial
                color={jacket?.visual.secondaryColor ?? jacket?.visual.primaryColor ?? '#1c1f24'}
                roughness={jacketFinish.roughness}
              />
            </mesh>

            {/* Balaclava / Face Mask */}
            <mesh position={[0, 0.62, 0]} castShadow>
              <sphereGeometry args={[0.105, 18, 18]} />
              <meshStandardMaterial color="#1f242c" roughness={0.9} />
            </mesh>

            {/* === HELMET === */}
            <group position={[0, 0.66, -0.005]}>
              {/* Main Helmet Dome */}
              <mesh castShadow>
                <sphereGeometry args={[0.132, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.66]} />
                <meshStandardMaterial
                  color={helmetPrimary}
                  roughness={helmetFinish.roughness}
                  metalness={helmetFinish.metalness}
                />
              </mesh>
              {/* Helmet Side Ear Pads */}
              {[-0.118, 0.118].map((ex, i) => (
                <mesh key={i} position={[ex, -0.045, -0.01]} castShadow>
                  <boxGeometry args={[0.025, 0.075, 0.075]} />
                  <meshStandardMaterial color="#181a1f" roughness={0.85} />
                </mesh>
              ))}
              {/* Subtle Front Brim (Oakley MOD5 / Smith Vantage style) */}
              <mesh position={[0, 0.045, 0.115]} rotation={[0.22, 0, 0]} castShadow>
                <boxGeometry args={[0.14, 0.018, 0.045]} />
                <meshStandardMaterial
                  color={helmetPrimary}
                  roughness={helmetFinish.roughness}
                />
              </mesh>
              {/* Top Air Vent Strip */}
              <mesh position={[0, 0.125, 0.01]}>
                <boxGeometry args={[0.04, 0.012, 0.12]} />
                <meshStandardMaterial color={helmetAccent} roughness={0.4} />
              </mesh>

              {/* === GOGGLES === */}
              <group position={[0, -0.012, 0.005]}>
                {/* Woven Goggle Strap */}
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.135, 0.135, 0.044, 24, 1, true]} />
                  <meshStandardMaterial
                    color={goggles?.visual.primaryColor ?? '#181a1d'}
                    roughness={0.85}
                    side={THREE.DoubleSide}
                  />
                </mesh>
                {/* Goggle Frame Backing */}
                <mesh position={[0, 0, 0.095]} scale={[1.15, 0.62, 0.72]} castShadow>
                  <sphereGeometry args={[0.088, 20, 16, -Math.PI * 0.42, Math.PI * 0.84, Math.PI * 0.22, Math.PI * 0.56]} />
                  <meshStandardMaterial
                    color={goggles?.visual.primaryColor ?? '#181a1d'}
                    roughness={0.5}
                  />
                </mesh>
                {/* Mirror Iridium Reflective Lens */}
                <mesh position={[0, 0, 0.105]} scale={[1.14, 0.58, 0.68]} castShadow>
                  <sphereGeometry args={[0.089, 24, 18, -Math.PI * 0.39, Math.PI * 0.78, Math.PI * 0.25, Math.PI * 0.5]} />
                  <meshStandardMaterial
                    map={goggleTex ?? undefined}
                    roughness={0.07}
                    metalness={0.92}
                  />
                </mesh>
              </group>
            </group>

            {/* === LEFT & RIGHT ARMS === */}
            {[-1, 1].map((side) => {
              const isRight = side === 1;
              let armRotZ = side * 0.22;
              let armRotX = -0.15;

              if (holdingGear && isRight) {
                // Right arm holds the upright snowboard/skis
                armRotZ = 0.34;
                armRotX = -0.58;
              } else if (isVictory && isRight) {
                // Raised peace/victory salute
                armRotZ = 2.45;
                armRotX = -0.25;
              } else if (isCarvingPose) {
                armRotZ = side * 0.68;
                armRotX = -0.35;
              } else if (!isSnowboard) {
                // Holding ski poles ready
                armRotZ = side * 0.28;
                armRotX = -0.52;
              }

              return (
                <group
                  key={side}
                  position={[side * 0.235 * shoulderScale, 0.45, 0]}
                  rotation={[armRotX, 0, armRotZ]}
                >
                  {/* Shoulder Cap */}
                  <mesh castShadow>
                    <sphereGeometry args={[0.072, 14, 14]} />
                    <meshStandardMaterial
                      color={jacket?.visual.secondaryColor ?? jacket?.visual.primaryColor ?? '#1e2022'}
                      roughness={jacketFinish.roughness}
                    />
                  </mesh>
                  {/* Upper Arm */}
                  <mesh position={[0, -0.15, 0]} castShadow>
                    <cylinderGeometry args={[0.062, 0.056, 0.28, 14]} />
                    <meshStandardMaterial
                      color={jacket?.visual.primaryColor ?? '#e8b923'}
                      roughness={jacketFinish.roughness}
                    />
                  </mesh>
                  {/* Forearm */}
                  <group position={[0, -0.29, 0]} rotation={[-0.38, 0, 0]}>
                    <mesh position={[0, -0.12, 0]} castShadow>
                      <cylinderGeometry args={[0.054, 0.048, 0.24, 14]} />
                      <meshStandardMaterial
                        color={jacket?.visual.primaryColor ?? '#e8b923'}
                        roughness={jacketFinish.roughness}
                      />
                    </mesh>
                    {/* Insulated Ski Glove */}
                    <mesh position={[0, -0.27, 0.01]} castShadow>
                      <boxGeometry args={[0.075, 0.11, 0.085]} />
                      <meshStandardMaterial color="#18191c" roughness={0.8} />
                    </mesh>

                    {/* Ski Poles attached to hands when Skiing & Strapped In */}
                    {!isSnowboard && !holdingGear && (
                      <group position={[0, -0.28, 0.03]} rotation={[0.75, 0, -side * 0.15]}>
                        <SkiPoleMesh item={skiPoles} length={poleLength} />
                      </group>
                    )}
                  </group>
                </group>
              );
            })}
          </group>

          {/* ====== HOLDING GEAR POSE: UPRIGHT BOARD / SKIS NEXT TO RIDER ====== */}
          {holdingGear && isSnowboard && (
            <group position={[0.42, snowboardLength * 0.5, 0.14]} rotation={[Math.PI / 2, -0.18, -0.12]}>
              <mesh geometry={sbGeometry} castShadow receiveShadow>
                <meshStandardMaterial
                  map={sbTex ?? undefined}
                  roughness={0.22}
                  metalness={0.12}
                />
              </mesh>
              <SnowboardBindingMesh
                item={bindings}
                position={[0, 0.015, 0.26]}
                rotationY={Math.PI / 2 + 0.2}
              />
              <SnowboardBindingMesh
                item={bindings}
                position={[0, 0.015, -0.26]}
                rotationY={Math.PI / 2 - 0.15}
              />
            </group>
          )}

          {holdingGear && !isSnowboard && (
            <group position={[0.38, skiLength * 0.5, 0.12]} rotation={[Math.PI / 2, -0.15, -0.08]}>
              {[-0.065, 0.065].map((sx, idx) => (
                <mesh key={idx} position={[sx, 0, 0]} geometry={skiGeometry} castShadow receiveShadow>
                  <meshStandardMaterial
                    map={skiTex ?? undefined}
                    roughness={0.2}
                    metalness={0.18}
                  />
                </mesh>
              ))}
              {/* Poles leaning beside skis */}
              <group position={[0.16, 0.02, -0.2]} rotation={[-Math.PI / 2, 0, 0]}>
                <SkiPoleMesh item={skiPoles} length={poleLength} />
              </group>
            </group>
          )}
        </group>
      </group>
    </group>
  );
};
