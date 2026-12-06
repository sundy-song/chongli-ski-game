import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { ChibiAppearance, RiderProfile } from '../../types';
import { getGearById } from '../../data/catalog';
import { getCharacterById } from '../../data/characters';
import { getBoardTopsheetTexture } from '../../three/gearTextures';
import { getSkiGeometry, getSnowboardGeometry } from '../../three/gearGeometries';
import { loadRealisticRiderAsset, type LoadedRiderAsset } from '../../three/alpine/riderLoader';
import {
  BONES,
  computeRiderSkinMatrices,
  solveBoardPose,
  solveSkiPose,
  type SolvedRig,
} from '../../three/alpine/skierSolver';
import { ChibiRiderModel } from './ChibiRiderModel';
import {
  CraftedGogglesMesh,
  CraftedHelmetMesh,
  CraftedSkiBindingMesh,
  CraftedSkiPoleMesh,
  CraftedSnowboardBindingMesh,
} from './CraftedGearMeshes';

function jacketPatternToInt(pattern?: string): number {
  switch (pattern) {
    case 'baffle_quilt':
      return 2;
    case 'camo':
    case 'topographic':
      return 3;
    case 'chevron_alpine':
    case 'racing_stripe':
      return 4;
    case 'gradient_aurora':
    case 'carbon_weave':
      return 5;
    case 'colorblock':
    case 'geometric_art':
      return 1;
    default:
      return 0;
  }
}

function jacketFinishRoughness(finish?: string): number {
  switch (finish) {
    case 'glossy':
    case 'metallic':
      return 0.24;
    case 'satin':
      return 0.42;
    case 'goretex_shell':
      return 0.62;
    default:
      return 0.78;
  }
}

function pantsBaggyFactor(silhouette?: string, id?: string): number {
  if (silhouette === 'baggy_cargo' || id?.includes('baggy')) return 1.0;
  if (silhouette === 'alpine_tailored') return -0.25;
  return 0.0;
}

export interface RealisticRiderModelProps {
  profile: RiderProfile;
  carveLean?: number;
  edgeAngle?: number;
  boardSlipRad?: number;
  comFwd?: number;
  wedgeFactor?: number;
  stumbleFactor?: number;
  crouchFactor?: number;
  airborne?: boolean;
  speedKmh?: number;
  inGameMode?: boolean;
  headlampIntensity?: number;
}

const IDENTITY_M4 = new THREE.Matrix4();

function buildTaperedStrandGeo(
  points: [number, number, number][],
  rStart: number,
  rEnd: number,
  tubularSegs = 14,
  radialSegs = 8
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const verts: number[] = [];
  const norms: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    const pt = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    let r = THREE.MathUtils.lerp(rStart, rEnd, Math.pow(t, 0.82));
    if (i === tubularSegs) r = Math.max(0.0015, rEnd * 0.42);

    for (let j = 0; j <= radialSegs; j++) {
      const ang = (j / radialSegs) * Math.PI * 2;
      const cos = -Math.cos(ang);
      const sin = Math.sin(ang);
      const nx = cos * N.x + sin * B.x;
      const ny = cos * N.y + sin * B.y;
      const nz = cos * N.z + sin * B.z;
      verts.push(pt.x + r * nx, pt.y + r * ny, pt.z + r * nz);
      norms.push(nx, ny, nz);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norms, 3));
  geo.setIndex(indices);
  return geo;
}

/**
 * Distinct 3D hair cascades, buns, pigtails, beanie toppers (cat ears / pom-poms / patches / earflaps),
 * and ear accessories mounted rigidly on the head bone so male, female, and youth riders
 * remain unmistakably recognizable even within the same MBTI group.
 */
const RealisticHairAndHeadwear: React.FC<{
  appearance: ChibiAppearance;
  isFemale: boolean;
  isKid: boolean;
  headwearMode: 'beanie' | 'helmet';
}> = ({ appearance, isFemale, isKid, headwearMode }) => {
  const hairCol = appearance.hairColor;
  const hiCol = appearance.hairHighlightColor ?? hairCol;
  const accentCol = appearance.headwearAccent;
  const hatCol = appearance.headwearColor;
  const style = appearance.hairStyle;

  const hairMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: hairCol, roughness: 0.78, metalness: 0.04 }),
    [hairCol]
  );
  const hiMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: hiCol, roughness: 0.78, metalness: 0.04 }),
    [hiCol]
  );
  const hatMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: hatCol, roughness: 0.85, metalness: 0.02 }),
    [hatCol]
  );
  const accentMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: accentCol, roughness: 0.55, metalness: 0.12 }),
    [accentCol]
  );

  useEffect(() => {
    return () => {
      hairMat.dispose();
      hiMat.dispose();
      hatMat.dispose();
      accentMat.dispose();
    };
  }, [hairMat, hiMat, hatMat, accentMat]);

  const showLongBack =
    style === 'long_wavy' || style === 'side_braid' || style === 'wolf_mullet';
  const showTwinBuns = style === 'twin_buns';
  const showTwinTails = style === 'twin_tails';
  const showPonytail = style === 'high_ponytail' || style === 'afro_puff';
  const showBob = style === 'bob_bangs' || (isFemale && style === 'curtain_part');
  const showSilverBun = style === 'silver_bun';
  const showSideLocks =
    isFemale ||
    isKid ||
    showLongBack ||
    showTwinBuns ||
    showTwinTails ||
    showPonytail ||
    showBob;

  const hairStrands = useMemo(() => {
    const list: { geo: THREE.BufferGeometry; useHi: boolean }[] = [];

    // Slender cheek/collar framing strands tucked behind goggle strap (clear of goggles z < -0.055)
    if (showSideLocks && !showTwinBuns && !showBob) {
      const tipY = showLongBack || showTwinTails ? -0.135 : -0.105;
      for (const side of [-1, 1]) {
        list.push({
          geo: buildTaperedStrandGeo(
            [
              [side * 0.094, 0.055, 0.005],
              [side * 0.104, -0.025, -0.018],
              [side * 0.092, tipY, -0.010],
            ],
            0.017,
            0.005
          ),
          useHi: false,
        });
      }
    }

    // Sleek overlapping nape strands hugging the collar closely
    if (showLongBack) {
      const cols = [-0.072, -0.036, 0, 0.036, 0.072];
      cols.forEach((xOff, idx) => {
        const zMid = 0.124 + (idx % 2 === 0 ? 0.006 : 0.0);
        const zBot = 0.118 + (2 - Math.abs(idx - 2)) * 0.006;
        const yBot = -0.132 - (idx % 2) * 0.006;
        list.push({
          geo: buildTaperedStrandGeo(
            [
              [xOff * 0.85, 0.075, 0.105],
              [xOff * 0.98, -0.025, zMid],
              [xOff, yBot, zBot],
            ],
            0.024,
            0.008
          ),
          useHi: idx % 2 === 1,
        });
      });
    }

    // Chin-length sleek bob (cheek curve + 3 short nape strands)
    if (showBob) {
      for (const side of [-1, 1]) {
        list.push({
          geo: buildTaperedStrandGeo(
            [
              [side * 0.096, 0.058, 0.025],
              [side * 0.106, -0.010, 0.010],
              [side * 0.086, -0.068, 0.012],
            ],
            0.020,
            0.009
          ),
          useHi: false,
        });
      }
      [-0.045, 0, 0.045].forEach((xOff, idx) => {
        list.push({
          geo: buildTaperedStrandGeo(
            [
              [xOff * 0.9, 0.055, 0.108],
              [xOff, -0.005, 0.118],
              [xOff * 0.95, -0.055, 0.110],
            ],
            0.020,
            0.009
          ),
          useHi: idx === 1,
        });
      });
    }

    // Bouncy tapered twin pigtails
    if (showTwinTails) {
      for (const side of [-1, 1]) {
        list.push({
          geo: buildTaperedStrandGeo(
            [
              [side * 0.096, 0.045, 0.055],
              [side * 0.112, -0.040, 0.068],
              [side * 0.108, -0.125, 0.078],
            ],
            0.020,
            0.006
          ),
          useHi: false,
        });
      }
    }

    // Sweeping high ponytail + 2 slim highlight wisps
    if (showPonytail) {
      list.push({
        geo: buildTaperedStrandGeo(
          [
            [0, 0.105, 0.108],
            [0, 0.065, 0.158],
            [0, -0.035, 0.175],
            [0, -0.125, 0.165],
          ],
          0.028,
          0.008,
          16,
          10
        ),
        useHi: false,
      });
      for (const side of [-1, 1]) {
        list.push({
          geo: buildTaperedStrandGeo(
            [
              [side * 0.016, 0.102, 0.112],
              [side * 0.032, 0.048, 0.156],
              [side * 0.026, -0.098, 0.162],
            ],
            0.015,
            0.005
          ),
          useHi: true,
        });
      }
    }

    return list;
  }, [showSideLocks, showTwinBuns, showLongBack, showBob, showTwinTails, showPonytail]);

  useEffect(() => {
    return () => {
      hairStrands.forEach((s) => s.geo.dispose());
    };
  }, [hairStrands]);

  return (
    <group>
      {/* Sculpted Tapered Hair Strands (zero goggle/collar intersection) */}
      {hairStrands.map((strand, i) => (
        <mesh
          key={`strand-${i}`}
          geometry={strand.geo}
          material={strand.useHi ? hiMat : hairMat}
          castShadow
        />
      ))}

      {/* Compact high-rear space buns + delicate ribbon rings (e.g., 小豆丁) */}
      {showTwinBuns && (
        <>
          {[-1, 1].map((side) => (
            <group key={side} position={[side * 0.088, 0.145, 0.048]}>
              <mesh scale={[0.95, 0.96, 0.88]} castShadow material={hairMat}>
                <sphereGeometry args={[0.038, 16, 14]} />
              </mesh>
              <mesh
                position={[-side * 0.018, -0.010, -0.006]}
                rotation={[0.25, 0, side * 0.55]}
                material={accentMat}
              >
                <torusGeometry args={[0.027, 0.006, 8, 18]} />
              </mesh>
            </group>
          ))}
        </>
      )}

      {/* Twin pigtail hair ties */}
      {showTwinTails && (
        <>
          {[-1, 1].map((side) => (
            <mesh
              key={`tie-${side}`}
              position={[side * 0.094, 0.045, 0.052]}
              rotation={[0.3, 0, side * 0.45]}
              material={accentMat}
            >
              <torusGeometry args={[0.020, 0.005, 8, 14]} />
            </mesh>
          ))}
        </>
      )}

      {/* High ponytail tie */}
      {showPonytail && (
        <mesh position={[0, 0.105, 0.105]} rotation={[0.55, 0, 0]} material={accentMat}>
          <torusGeometry args={[0.024, 0.006, 8, 16]} />
        </mesh>
      )}

      {/* Senior graceful low nape bun */}
      {showSilverBun && (
        <group position={[0, 0.035, 0.115]}>
          <mesh scale={[1.05, 0.85, 0.80]} castShadow material={hairMat}>
            <sphereGeometry args={[0.040, 16, 14]} />
          </mesh>
          <mesh position={[0, 0.016, -0.012]} rotation={[0.4, 0, 0]} material={accentMat}>
            <torusGeometry args={[0.028, 0.006, 8, 16]} />
          </mesh>
        </group>
      )}

      {/* Flush Beanie Accents sized to measured beanie dome (crown Y=0.200, cuff Z=-0.106) */}
      {headwearMode === 'beanie' && (
        <group>
          {appearance.defaultHeadwear === 'cat_beanie' && (
            <>
              {[-1, 1].map((side) => (
                <group
                  key={`cat-${side}`}
                  position={[side * 0.064, 0.188, 0.005]}
                  rotation={[0.06, side * 0.16, -side * 0.30]}
                >
                  <mesh castShadow material={hatMat}>
                    <coneGeometry args={[0.030, 0.060, 4]} />
                  </mesh>
                  <mesh position={[0, -0.003, -0.010]} scale={[0.56, 0.65, 0.4]} material={accentMat}>
                    <coneGeometry args={[0.024, 0.046, 4]} />
                  </mesh>
                </group>
              ))}
            </>
          )}

          {appearance.defaultHeadwear === 'pom_beanie' && (
            <mesh position={[0, 0.214, 0.006]} castShadow material={accentMat}>
              <sphereGeometry args={[0.036, 14, 12]} />
            </mesh>
          )}

          {appearance.defaultHeadwear === 'earflap_hat' && (
            <>
              {[-1, 1].map((side) => (
                <group key={`flap-${side}`} position={[side * 0.096, 0.015, 0.012]}>
                  <mesh scale={[0.26, 0.90, 0.58]} rotation={[0, 0, side * 0.14]} material={hatMat}>
                    <sphereGeometry args={[0.044, 12, 10]} />
                  </mesh>
                  <mesh position={[side * 0.005, -0.056, -0.004]} material={accentMat}>
                    <sphereGeometry args={[0.014, 10, 10]} />
                  </mesh>
                </group>
              ))}
            </>
          )}

          {appearance.defaultHeadwear === 'patch_beanie' && (
            <mesh position={[0.038, 0.120, -0.104]} rotation={[-0.22, 0.28, 0]} material={accentMat}>
              <boxGeometry args={[0.032, 0.018, 0.006]} />
            </mesh>
          )}
        </group>
      )}

      {/* Subtle ear accessories flush at temple edge */}
      {appearance.earAccessory !== 'none' && (
        <>
          {[-1, 1].map((side) => (
            <mesh
              key={`ear-${side}`}
              position={[side * 0.106, 0.005, 0.002]}
              material={accentMat}
            >
              {appearance.earAccessory === 'silver_hoop' ? (
                <torusGeometry args={[0.012, 0.003, 6, 14]} />
              ) : (
                <sphereGeometry args={[0.010, 10, 10]} />
              )}
            </mesh>
          ))}
        </>
      )}
    </group>
  );
};

export const RealisticRiderModel: React.FC<RealisticRiderModelProps> = ({
  profile,
  carveLean = 0,
  edgeAngle,
  boardSlipRad = 0,
  comFwd = 0,
  wedgeFactor = 0,
  stumbleFactor = 0,
  crouchFactor = 0,
  airborne = false,
  speedKmh = 0,
  inGameMode = false,
  headlampIntensity = 0,
}) => {
  const [asset, setAsset] = useState<LoadedRiderAsset | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    loadRealisticRiderAsset()
      .then((a) => {
        if (alive) setAsset(a);
      })
      .catch(() => {
        if (alive) setLoadFailed(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  const character = getCharacterById(profile.characterId);
  const isFemale = profile.gender === 'female';
  const isKid = character.ageGroup === 'kid';

  const jacketGear = getGearById(profile.loadout.jacketId);
  const pantsGear = getGearById(profile.loadout.pantsId);
  const helmetGear = getGearById(profile.loadout.helmetId);
  const gogglesGear = getGearById(profile.loadout.gogglesId);
  const boardGear = getGearById(
    profile.discipline === 'snowboard'
      ? profile.loadout.snowboardId
      : profile.loadout.skisId
  );
  const bindingsGear = getGearById(profile.loadout.snowboardBindingsId);
  const sbBootsGear = getGearById(profile.loadout.snowboardBootsId);
  const skiBootsGear = getGearById(profile.loadout.skiBootsId);
  const bootGear = profile.discipline === 'snowboard' ? sbBootsGear : skiBootsGear;
  const polesGear = getGearById(profile.loadout.skiPolesId);

  const jacketColorHex = jacketGear?.visual.primaryColor ?? '#f24b0a';
  const jacketSecColorHex = jacketGear?.visual.secondaryColor ?? jacketColorHex;
  const accentColorHex = jacketGear?.visual.accentColor ?? jacketGear?.visual.secondaryColor ?? '#1d4ed8';
  const pantsColorHex = pantsGear?.visual.primaryColor ?? '#1e293b';
  const pantsSecColorHex = pantsGear?.visual.secondaryColor ?? pantsColorHex;
  const bootColorHex = bootGear?.visual.primaryColor ?? '#1a1c1f';
  const bootAccentHex = bootGear?.visual.accentColor ?? bootGear?.visual.secondaryColor ?? '#f59e0b';
  const goggleLensHex = gogglesGear?.visual.lensSpec?.mirrorColor ?? gogglesGear?.visual.secondaryColor ?? '#f97316';
  const beanieColorHex = character.appearance.headwearColor;
  const packAccentHex = isFemale || isKid ? character.appearance.headwearAccent : '#f04a10';

  const jacketPatternNum = jacketPatternToInt(jacketGear?.visual.pattern);
  const jacketRoughNum = jacketFinishRoughness(jacketGear?.visual.finish);
  const pantsBaggyNum = pantsBaggyFactor(pantsGear?.visual.silhouette, pantsGear?.id);

  const boardTex = useMemo(() => {
    const resolvedGear =
      boardGear ??
      getGearById(profile.discipline === 'snowboard' ? 'sb-burton-custom' : 'sk-atomic-redster-g9');
    return resolvedGear ? getBoardTopsheetTexture(resolvedGear) : undefined;
  }, [boardGear, profile.discipline]);

  const shaderUniformsRef = useRef({
    uJacketCol: { value: new THREE.Color(jacketColorHex) },
    uJacketSecCol: { value: new THREE.Color(jacketSecColorHex) },
    uAccentCol: { value: new THREE.Color(accentColorHex) },
    uJacketPattern: { value: jacketPatternNum },
    uJacketRough: { value: jacketRoughNum },
    uPantsCol: { value: new THREE.Color(pantsColorHex) },
    uPantsSecCol: { value: new THREE.Color(pantsSecColorHex) },
    uPantsBaggy: { value: pantsBaggyNum },
    uBootCol: { value: new THREE.Color(bootColorHex) },
    uBootAccentCol: { value: new THREE.Color(bootAccentHex) },
    uGoggleLensCol: { value: new THREE.Color(goggleLensHex) },
    uBeanieCol: { value: new THREE.Color(beanieColorHex) },
    uGaiterCol: { value: new THREE.Color('#202632') },
    uPackBaseCol: { value: new THREE.Color('#0c111a') },
    uPackAccentCol: { value: new THREE.Color(packAccentHex) },
    uTintStrength: { value: 0.92 },
    uFem: { value: isFemale ? 1 : 0 },
    uKid: { value: isKid ? 1 : 0 },
    uChestBindInv: { value: new THREE.Matrix4() },
    uHeadBindInv: { value: new THREE.Matrix4() },
  });

  useEffect(() => {
    const u = shaderUniformsRef.current;
    u.uJacketCol.value.set(jacketColorHex).convertSRGBToLinear();
    u.uJacketSecCol.value.set(jacketSecColorHex).convertSRGBToLinear();
    u.uAccentCol.value.set(accentColorHex).convertSRGBToLinear();
    u.uJacketPattern.value = jacketPatternNum;
    u.uJacketRough.value = jacketRoughNum;
    u.uPantsCol.value.set(pantsColorHex).convertSRGBToLinear();
    u.uPantsSecCol.value.set(pantsSecColorHex).convertSRGBToLinear();
    u.uPantsBaggy.value = pantsBaggyNum;
    u.uBootCol.value.set(bootColorHex).convertSRGBToLinear();
    u.uBootAccentCol.value.set(bootAccentHex).convertSRGBToLinear();
    u.uGoggleLensCol.value.set(goggleLensHex).convertSRGBToLinear();
    u.uBeanieCol.value.set(beanieColorHex).convertSRGBToLinear();
    u.uPackAccentCol.value.set(packAccentHex).convertSRGBToLinear();

    if (isFemale || isKid) {
      u.uGaiterCol.value
        .set('#f5f2ee')
        .lerp(new THREE.Color(character.appearance.headwearAccent), 0.14)
        .convertSRGBToLinear();
      u.uPackBaseCol.value.set('#1e2636').convertSRGBToLinear();
    } else {
      u.uGaiterCol.value.set('#161b24').convertSRGBToLinear();
      u.uPackBaseCol.value.set('#0b1018').convertSRGBToLinear();
    }
    u.uFem.value = isFemale ? 1 : 0;
    u.uKid.value = isKid ? 1 : 0;
  }, [
    jacketColorHex,
    jacketSecColorHex,
    accentColorHex,
    jacketPatternNum,
    jacketRoughNum,
    pantsColorHex,
    pantsSecColorHex,
    pantsBaggyNum,
    bootColorHex,
    bootAccentHex,
    goggleLensHex,
    beanieColorHex,
    packAccentHex,
    isFemale,
    isKid,
    character.appearance.headwearAccent,
  ]);

  const skinnedBundle = useMemo(() => {
    if (!asset) return null;

    const geo = asset.geometry.clone();
    const bones: THREE.Bone[] = [];
    const boneInverses: THREE.Matrix4[] = [];
    for (let i = 0; i < 28; i++) {
      const bone = new THREE.Bone();
      bone.matrixAutoUpdate = false;
      bones.push(bone);
      boneInverses.push(IDENTITY_M4.clone());
    }
    const skeleton = new THREE.Skeleton(bones, boneInverses);

    if (asset.bindAInverses[BONES.chest]) {
      shaderUniformsRef.current.uChestBindInv.value.copy(asset.bindAInverses[BONES.chest]!);
    }
    if (asset.bindAInverses[BONES.head]) {
      shaderUniformsRef.current.uHeadBindInv.value.copy(asset.bindAInverses[BONES.head]!);
    }

    const mat = new THREE.MeshStandardMaterial({
      map: asset.albedoMap,
      normalMap: asset.normalMap,
      normalScale: new THREE.Vector2(1.45, 1.45),
      roughnessMap: asset.ormMap,
      metalnessMap: asset.ormMap,
      aoMap: asset.ormMap,
      aoMapIntensity: 0.55,
      vertexColors: true,
      roughness: 0.96,
      metalness: 0.92,
    });

    const uRef = shaderUniformsRef.current;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uJacketCol = uRef.uJacketCol;
      shader.uniforms.uJacketSecCol = uRef.uJacketSecCol;
      shader.uniforms.uAccentCol = uRef.uAccentCol;
      shader.uniforms.uJacketPattern = uRef.uJacketPattern;
      shader.uniforms.uJacketRough = uRef.uJacketRough;
      shader.uniforms.uPantsCol = uRef.uPantsCol;
      shader.uniforms.uPantsSecCol = uRef.uPantsSecCol;
      shader.uniforms.uPantsBaggy = uRef.uPantsBaggy;
      shader.uniforms.uBootCol = uRef.uBootCol;
      shader.uniforms.uBootAccentCol = uRef.uBootAccentCol;
      shader.uniforms.uGoggleLensCol = uRef.uGoggleLensCol;
      shader.uniforms.uBeanieCol = uRef.uBeanieCol;
      shader.uniforms.uGaiterCol = uRef.uGaiterCol;
      shader.uniforms.uPackBaseCol = uRef.uPackBaseCol;
      shader.uniforms.uPackAccentCol = uRef.uPackAccentCol;
      shader.uniforms.uTintStrength = uRef.uTintStrength;
      shader.uniforms.uFem = uRef.uFem;
      shader.uniforms.uKid = uRef.uKid;
      shader.uniforms.uChestBindInv = uRef.uChestBindInv;
      shader.uniforms.uHeadBindInv = uRef.uHeadBindInv;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec3 vRestPos;
uniform float uFem;
uniform float uKid;
uniform float uPantsBaggy;`
        )
        .replace(
          '#include <begin_vertex>',
          `vRestPos = position;
#include <begin_vertex>
{
  // Anatomical silhouette shaping + tailored vs baggy snow pants cut
  float ry = position.y;
  float torsoMask = 1.0 - smoothstep(0.16, 0.24, abs(position.x));
  float slim = max(uFem, uKid * 0.92);

  float shBand = smoothstep(1.22, 1.38, ry) * (1.0 - smoothstep(1.44, 1.56, ry));
  float maleMask = (1.0 - uFem) * (1.0 - uKid);
  transformed.x *= mix(1.0, 0.80, shBand * slim);
  transformed.x *= mix(1.0, 1.06, shBand * maleMask);
  transformed.y -= smoothstep(0.10, 0.24, abs(position.x)) * 0.026 * shBand * uFem;

  float waistBand = exp(-pow((ry - 1.11) / 0.115, 2.0));
  transformed.x *= mix(1.0, 0.74, waistBand * uFem * torsoMask);
  transformed.z = mix(transformed.z, -0.09 + (transformed.z + 0.09) * 0.85, waistBand * uFem * torsoMask);
  transformed.x *= mix(1.0, 0.87, waistBand * uKid * torsoMask);

  float hipBand = exp(-pow((ry - 0.94) / 0.105, 2.0));
  transformed.x *= mix(1.0, 1.10, hipBand * uFem * torsoMask);

  float legBand = smoothstep(0.18, 0.34, ry) * (1.0 - smoothstep(0.84, 0.98, ry));
  float legCx = sign(position.x) * 0.125;
  transformed.x = mix(transformed.x, legCx + (transformed.x - legCx) * 0.82, legBand * slim);
  transformed.x = mix(transformed.x, legCx + (transformed.x - legCx) * 1.04, legBand * maleMask);
  transformed.x = mix(transformed.x, legCx + (transformed.x - legCx) * (1.0 + uPantsBaggy * 0.14), legBand);

  float headMask = smoothstep(1.43, 1.51, ry) * step(position.z, -0.06);
  vec3 headAnchor = vec3(0.0, 1.56, -0.295);
  transformed = mix(transformed, headAnchor + (transformed - headAnchor) * 1.18, headMask * uKid);
}`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec3 vRestPos;
uniform vec3 uJacketCol;
uniform vec3 uJacketSecCol;
uniform vec3 uAccentCol;
uniform float uJacketPattern;
uniform float uJacketRough;
uniform vec3 uPantsCol;
uniform vec3 uPantsSecCol;
uniform vec3 uBootCol;
uniform vec3 uBootAccentCol;
uniform vec3 uGoggleLensCol;
uniform vec3 uBeanieCol;
uniform vec3 uGaiterCol;
uniform vec3 uPackBaseCol;
uniform vec3 uPackAccentCol;
uniform float uTintStrength;
uniform mat4 uChestBindInv;
uniform mat4 uHeadBindInv;`
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
float csIsGogLens = 0.0;
float csIsPack = 0.0;
float csIsJacket = 0.0;
{
  vec3 sc = diffuseColor.rgb;
  vec3 ts = pow(max(sc, vec3(0.0001)), vec3(0.454545));
  float mx = max(ts.r, max(ts.g, ts.b));
  float mn = min(ts.r, min(ts.g, ts.b));
  float sat = (mx - mn) / max(mx, 0.001);

  vec3 tl = (uChestBindInv * vec4(vRestPos, 1.0)).xyz;
  vec3 hd3 = (uHeadBindInv * vec4(vRestPos, 1.0)).xyz - vec3(0.0, 0.065, 0.0);

  // 1. Technical alpine freeride backpack shell
  float isBrownPack = step(0.095, tl.z)
    * smoothstep(0.38, 0.48, ts.r)
    * smoothstep(0.82, 0.72, ts.r)
    * smoothstep(0.14, 0.22, ts.b)
    * smoothstep(0.50, 0.40, ts.r - ts.b);
  csIsPack = isBrownPack;

  // 2. Head styling: per-character knit beanie + goggle strap + mirror goggles + neck gaiter
  float inHead = step(length(hd3), 0.19);
  float beanieCut = mix(0.020, -0.028, smoothstep(-0.02, 0.05, hd3.z));
  float gogStrap = inHead * smoothstep(0.018, 0.012, abs(hd3.y - 0.002))
    * step(-0.03, hd3.z) * smoothstep(0.32, 0.22, mx);
  float isBeanie = inHead * smoothstep(beanieCut - 0.005, beanieCut + 0.007, hd3.y)
    * smoothstep(0.32, 0.22, mx) * (1.0 - gogStrap);
  float isGogLens = inHead * step(hd3.z, -0.055)
    * smoothstep(-0.088, -0.082, hd3.y)
    * smoothstep(0.018, 0.012, hd3.y)
    * step(abs(hd3.x), 0.088)
    * smoothstep(0.22, 0.28, ts.r)
    * smoothstep(0.62, 0.54, ts.r)
    * step(abs(ts.r - ts.b), 0.09);
  float isGaiter = inHead * smoothstep(beanieCut + 0.002, beanieCut - 0.010, hd3.y)
    * step(-0.145, hd3.y)
    * smoothstep(0.26, 0.18, mx)
    * (1.0 - isGogLens) * (1.0 - gogStrap);
  csIsGogLens = isGogLens;
  float headFeatureMask = clamp(isBeanie + gogStrap + isGogLens + isGaiter, 0.0, 1.0);

  // 3. Outerwear recoloring + crafted pattern overlays (yoke/baffle/camo/chevron/aurora)
  float orangeMask = smoothstep(0.16, 0.45, ts.r - ts.b)
    * smoothstep(0.35, 0.62, sat)
    * smoothstep(0.06, 0.25, ts.r - ts.g * 1.15)
    * (1.0 - isBrownPack) * (1.0 - headFeatureMask);
  float blueMask = smoothstep(0.06, 0.22, ts.b - ts.r * 1.2)
    * smoothstep(0.32, 0.62, sat)
    * (1.0 - isBrownPack) * (1.0 - headFeatureMask);
  csIsJacket = clamp(orangeMask + blueMask * 0.7, 0.0, 1.0);
  float lum = dot(sc, vec3(0.299, 0.587, 0.114));
  float pantMask = (1.0 - smoothstep(0.14, 0.28, sat))
    * smoothstep(0.018, 0.06, lum)
    * (1.0 - smoothstep(0.16, 0.34, lum))
    * step(0.23, vRestPos.y)
    * (1.0 - isBrownPack) * (1.0 - headFeatureMask);
  float bootMask = (1.0 - smoothstep(0.16, 0.25, vRestPos.y))
    * (1.0 - isBrownPack) * (1.0 - headFeatureMask);

  vec3 baseJCol = uJacketCol;
  float jPatShade = 1.0;
  if (uJacketPattern > 0.5 && uJacketPattern < 1.5) {
    float yoke = smoothstep(0.14, 0.21, tl.y);
    baseJCol = mix(baseJCol, uJacketSecCol, yoke * 0.85);
  } else if (uJacketPattern > 1.5 && uJacketPattern < 2.5) {
    float baf = 0.5 + 0.5 * cos(tl.y * 56.0);
    jPatShade = 0.78 + 0.28 * baf;
  } else if (uJacketPattern > 2.5 && uJacketPattern < 3.5) {
    float cam = sin(vRestPos.x * 16.0 + vRestPos.y * 11.0) * cos(vRestPos.z * 14.0 - vRestPos.y * 8.0);
    baseJCol = mix(baseJCol, uJacketSecCol, smoothstep(0.05, 0.38, cam) * 0.78);
  } else if (uJacketPattern > 3.5 && uJacketPattern < 4.5) {
    float chev = smoothstep(0.025, 0.006, abs(tl.y - 0.04 + abs(tl.x) * 0.65));
    baseJCol = mix(baseJCol, uJacketSecCol, chev * 0.9);
  } else if (uJacketPattern > 4.5) {
    float gradT = clamp((vRestPos.y - 0.95) * 2.2, 0.0, 1.0);
    float tw = 0.92 + 0.08 * step(0.5, fract((vRestPos.x + vRestPos.y) * 58.0));
    baseJCol = mix(uJacketCol, uJacketSecCol, gradT * 0.75) * tw;
  }

  float jRatio = lum / max(0.24, dot(baseJCol, vec3(0.299, 0.587, 0.114)));
  vec3 reJ = mix(baseJCol * clamp(jRatio * 0.96, 0.44, 1.55), baseJCol, 0.38) * jPatShade;
  vec3 reA = uAccentCol * clamp(lum / 0.22, 0.48, 1.45);
  vec3 pMixCol = mix(uPantsCol, uPantsSecCol, smoothstep(0.16, 0.22, abs(vRestPos.x)) * 0.45);
  vec3 reP = mix(sc, pMixCol * clamp(lum / 0.09, 0.55, 1.48), 0.72);
  float buckleBand = smoothstep(0.015, 0.005, abs(vRestPos.y - 0.14));
  vec3 reB = mix(uBootCol * clamp(lum / 0.08, 0.55, 1.45), uBootAccentCol, buckleBand * 0.65);

  sc = mix(sc, reJ, orangeMask * uTintStrength);
  sc = mix(sc, reA, blueMask * uTintStrength);
  sc = mix(sc, reP, pantMask * 0.76);
  sc = mix(sc, reB, bootMask * 0.78);

  // Subtle frost dusting on lower pant cuffs
  float cuffWave = 0.5 + 0.5 * sin(vRestPos.x * 26.0 + vRestPos.z * 22.0);
  float cuffSnow = smoothstep(0.32, 0.17, vRestPos.y) * smoothstep(0.10, 0.17, vRestPos.y) * smoothstep(0.35, 0.85, cuffWave);
  sc = mix(sc, vec3(0.76, 0.82, 0.90), cuffSnow * 0.20 * (1.0 - isBrownPack));

  // Per-character ribbed knit beanie
  if (isBeanie > 0.02) {
    float bLum = dot(ts, vec3(0.30, 0.59, 0.11));
    float bRib = clamp(0.46 + bLum * 3.6, 0.38, 1.15);
    sc = mix(sc, uBeanieCol * bRib, isBeanie);
  }
  if (gogStrap > 0.02) {
    float sStripe = smoothstep(0.004, 0.0015, abs(hd3.y - 0.002));
    vec3 sCol = mix(vec3(0.020, 0.022, 0.028), vec3(0.38, 0.40, 0.44), sStripe * 0.65);
    sc = mix(sc, sCol, gogStrap);
  }
  if (isGaiter > 0.02) {
    float gLum = 0.78 + 0.28 * dot(ts, vec3(0.30, 0.59, 0.11));
    sc = mix(sc, uGaiterCol * gLum, isGaiter);
  }
  if (isGogLens > 0.02) {
    sc = mix(sc, uGoggleLensCol * 0.48 + vec3(0.10, 0.04, 0.01), isGogLens);
  }
  if (isBrownPack > 0.05) {
    float rip = (step(0.82, fract(tl.x * 95.0)) + step(0.82, fract(tl.y * 95.0))) * 0.5;
    vec3 pAlb = uPackBaseCol * (0.92 + 0.18 * rip);
    float lidD = abs(tl.y - 0.055 + 0.14 * tl.x * tl.x);
    float lidZip = smoothstep(0.0055, 0.0020, lidD) * step(abs(tl.x), 0.105);
    float pipeL = smoothstep(0.0032, 0.0010, abs(lidD - 0.009)) * step(abs(tl.x), 0.098);
    pAlb = mix(pAlb, vec3(0.008, 0.009, 0.012), lidZip);
    pAlb = mix(pAlb, mix(vec3(0.50, 0.54, 0.60), uPackAccentCol, 0.35), pipeL * 0.72);

    vec2 pkB = abs(vec2(tl.x, tl.y + 0.095)) - vec2(0.068, 0.072);
    float pkEdge = abs(length(max(pkB, vec2(0.0))) + min(max(pkB.x, pkB.y), 0.0));
    float pkSeam = smoothstep(0.0045, 0.0015, pkEdge);
    float inPk = step(length(max(pkB, vec2(0.0))) + min(max(pkB.x, pkB.y), 0.0), 0.0);
    pAlb = mix(pAlb, uPackBaseCol * 1.32, inPk * 0.65);
    pAlb = mix(pAlb, vec3(0.008, 0.010, 0.014), pkSeam * 0.85);

    float cZip = smoothstep(0.0035, 0.0012, abs(tl.x)) * step(-0.155, tl.y) * step(tl.y, -0.035);
    float zPull = smoothstep(0.009, 0.004, length(vec2(tl.x, tl.y + 0.045)));
    pAlb = mix(pAlb, vec3(0.010, 0.010, 0.012), cZip);
    pAlb = mix(pAlb, uPackAccentCol, zPull);

    float stD = abs(abs(tl.x) - 0.078);
    float strap = smoothstep(0.012, 0.008, stD) * step(-0.22, tl.y) * step(tl.y, 0.14);
    float bkl = smoothstep(0.015, 0.010, stD) * smoothstep(0.016, 0.011, abs(tl.y + 0.01));
    pAlb = mix(pAlb, uPackBaseCol * 0.6, strap * 0.9);
    pAlb = mix(pAlb, vec3(0.14, 0.16, 0.19), bkl);

    sc = mix(sc, pAlb, isBrownPack);
  }
  diffuseColor.rgb = sc;
}`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, uJacketRough, csIsJacket * 0.68);
roughnessFactor = mix(roughnessFactor, 0.12, csIsGogLens);
roughnessFactor = mix(roughnessFactor, 0.86, csIsPack);`
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `#include <metalnessmap_fragment>
metalnessFactor = mix(metalnessFactor, 0.88, csIsGogLens);
metalnessFactor = mix(metalnessFactor, 0.04, csIsPack);`
        )
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
{
  float nvR = clamp(dot(geometryNormal, geometryViewDir), 0.0, 1.0);
  float fresR = pow(max(1.0 - nvR, 0.0001), 3.0);
  reflectedLight.indirectDiffuse += vec3(0.13, 0.17, 0.24) * max(-geometryNormal.y, 0.0) * diffuseColor.rgb * 1.4;
  reflectedLight.indirectDiffuse += vec3(0.18, 0.22, 0.28) * fresR * 0.35 * diffuseColor.rgb;
  reflectedLight.directSpecular += uGoggleLensCol * fresR * csIsGogLens * 1.15;
}`
        );
    };
    mat.customProgramCacheKey = () => 'realistic-rider-pbr-v5';

    const mesh = new THREE.SkinnedMesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.bindMode = THREE.DetachedBindMode;
    mesh.bind(skeleton, IDENTITY_M4);

    return { mesh, bones, skeleton, geo, mat };
  }, [asset]);

  useEffect(() => {
    if (!skinnedBundle) return;
    return () => {
      skinnedBundle.geo.dispose();
      skinnedBundle.mat.dispose();
      skinnedBundle.skeleton.dispose();
    };
  }, [skinnedBundle]);

  const boardGroupRef = useRef<THREE.Group>(null);
  const skiLeftRef = useRef<THREE.Group>(null);
  const skiRightRef = useRef<THREE.Group>(null);
  const poleLeftRef = useRef<THREE.Group>(null);
  const poleRightRef = useRef<THREE.Group>(null);
  const headAttachRef = useRef<THREE.Group>(null);
  const lampTargetRef = useRef<THREE.Object3D>(new THREE.Object3D());
  const poseStateRef = useRef({ lean: 0, crouch: 0.24 });

  const outMats = useMemo(
    () => Array.from({ length: 28 }, () => new THREE.Matrix4()),
    []
  );

  const boardLenScale =
    boardGear?.visual.silhouette === 'volume_shifted'
      ? 1.48
      : boardGear?.visual.silhouette === 'alpine_carver'
      ? 1.62
      : 1.56;
  const boardGeometry = useMemo(
    () => getSnowboardGeometry(boardGear?.visual.silhouette, boardLenScale, 0.26),
    [boardGear?.visual.silhouette, boardLenScale]
  );

  const skiGeometry = useMemo(
    () => getSkiGeometry(boardGear?.visual.silhouette, 1.66, 0.11),
    [boardGear?.visual.silhouette]
  );

  useFrame(({ clock }) => {
    if (!asset || !skinnedBundle) return;
    const t = clock.getElapsedTime();
    const breath = Math.sin(t * 1.9);

    const rawEdgeInput = edgeAngle !== undefined ? edgeAngle : carveLean * 0.82;
    let targetLean = carveLean * 0.82;
    let targetEdge = rawEdgeInput * 0.88;
    let targetCrouch = crouchFactor;
    const air = airborne ? 1 : 0;
    const grab = inGameMode && airborne && Math.abs(carveLean) > 0.15 ? 0.85 : 0;
    let tuck = 0;
    const victory = !inGameMode && profile.showcasePose === 'victory_chill' ? 0.65 : 0;
    const relaxed = !inGameMode && profile.showcasePose !== 'carving_action';

    if (!inGameMode) {
      switch (profile.showcasePose) {
        case 'carving_action':
          targetLean = Math.sin(t * 1.1) * 0.42;
          targetEdge = targetLean * 0.78;
          targetCrouch = 0.52;
          tuck = 0.25;
          break;
        case 'strapped_in_ready':
          targetLean = Math.sin(t * 0.8) * 0.08;
          targetEdge = targetLean * 0.65;
          targetCrouch = 0.34;
          break;
        case 'idle_holding_gear':
          targetLean = Math.sin(t * 0.65) * 0.05;
          targetEdge = targetLean * 0.4;
          targetCrouch = 0.14;
          break;
        case 'victory_chill':
        default:
          targetLean = Math.sin(t * 0.7) * 0.04;
          targetEdge = targetLean * 0.4;
          targetCrouch = 0.14;
          break;
      }
    } else {
      const fwdPress = Math.max(0, comFwd);
      const backPress = Math.max(0, -comFwd);
      tuck = !airborne
        ? Math.max(fwdPress * 0.88, crouchFactor > 0.55 ? (crouchFactor - 0.55) / 0.45 : 0)
        : 0;
      targetCrouch = Math.min(0.92, Math.max(crouchFactor, 0.22 + fwdPress * 0.48 + backPress * 0.28));
      targetLean = THREE.MathUtils.clamp(
        carveLean * 0.72 + rawEdgeInput * 0.24 - Math.sin(boardSlipRad) * 0.14,
        -0.92,
        0.92
      );
    }

    poseStateRef.current.lean += (targetLean - poseStateRef.current.lean) * 0.18;
    poseStateRef.current.crouch += (targetCrouch - poseStateRef.current.crouch) * 0.18;

    const input = {
      discipline: profile.discipline,
      goofy: profile.stance === 'goofy',
      fem: isFemale ? 1 : 0,
      kid: isKid ? 1 : 0,
      relaxed,
      lean: poseStateRef.current.lean,
      edge: targetEdge * (profile.discipline === 'snowboard' ? 0.85 : 0.72),
      crouch: poseStateRef.current.crouch,
      tuck,
      air: inGameMode ? air : 0,
      grab,
      headYaw: !inGameMode
        ? Math.sin(t * 0.55) * 0.06
        : THREE.MathUtils.clamp(-boardSlipRad * 0.35 + Math.sin(t * 0.55) * 0.03, -0.35, 0.35),
      victory,
      breath,
      comFwd: inGameMode ? comFwd : 0,
      wedge: inGameMode && profile.discipline === 'ski' ? wedgeFactor : 0,
      stumble: inGameMode ? stumbleFactor : 0,
    };

    const solved: SolvedRig =
      profile.discipline === 'snowboard' ? solveBoardPose(input) : solveSkiPose(input);

    computeRiderSkinMatrices(solved, asset.bindAInverses, asset.jointsA, outMats);

    for (let b = 0; b < 28; b++) {
      skinnedBundle.bones[b].matrixWorld.copy(outMats[b]);
    }
    skinnedBundle.skeleton.update();

    const applyBoneAttach = (ref: React.RefObject<THREE.Group | null>, matArr: number[] | null | undefined) => {
      if (!ref.current || !matArr) return;
      ref.current.matrixAutoUpdate = false;
      ref.current.matrix.fromArray(matArr);
      ref.current.matrixWorldNeedsUpdate = true;
    };

    if (profile.discipline === 'snowboard') {
      applyBoneAttach(boardGroupRef, solved.boardMatrix);
    } else {
      applyBoneAttach(skiLeftRef, solved.F[BONES.footL]);
      applyBoneAttach(skiRightRef, solved.F[BONES.footR]);
      applyBoneAttach(poleLeftRef, solved.F[BONES.poleL]);
      applyBoneAttach(poleRightRef, solved.F[BONES.poleR]);
    }
    applyBoneAttach(headAttachRef, solved.F[BONES.head]);
  });

  if (loadFailed) {
    return (
      <ChibiRiderModel
        profile={profile}
        carveLean={carveLean}
        crouchFactor={crouchFactor}
        inGameMode={inGameMode}
      />
    );
  }

  if (!skinnedBundle) {
    return null;
  }

  const heightScale = Math.max(0.72, Math.min(1.16, profile.heightCm / 174));
  const headAccScale = isKid ? 1.17 : 1.0;
  const heroYaw = !inGameMode
    ? Math.PI + (profile.discipline === 'snowboard' ? (profile.stance === 'goofy' ? -1.22 : 1.22) : 0.22)
    : Math.PI;

  return (
    <group rotation={[0, heroYaw, 0]} scale={[heightScale, heightScale, heightScale]}>
      <primitive object={skinnedBundle.mesh} />

      {/* Snowboard & Crafted Bindings (5 silhouettes × 4 binding archetypes) */}
      {profile.discipline === 'snowboard' && (
        <group ref={boardGroupRef}>
          <mesh
            geometry={boardGeometry}
            position={[0, 0.01, 0]}
            rotation={[0, profile.stance === 'goofy' ? Math.PI : 0, 0]}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial
              map={boardTex}
              roughness={0.22}
              clearcoat={0.88}
              clearcoatRoughness={0.12}
            />
          </mesh>
          {[-0.26, 0.26].map((zOff, idx) => (
            <CraftedSnowboardBindingMesh
              key={idx}
              item={bindingsGear}
              position={[0, 0.018, zOff]}
              rotationY={-Math.PI / 2 + (idx === 0 ? -0.26 : 0.15)}
              scale={1}
            />
          ))}
        </group>
      )}

      {/* Twin-Tip / Slalom / Powder Skis, Crafted Bindings & Carbon/GS Poles */}
      {profile.discipline === 'ski' && (
        <>
          <group ref={skiLeftRef}>
            <mesh geometry={skiGeometry} position={[0, 0.01, -0.05]} castShadow receiveShadow>
              <meshPhysicalMaterial map={boardTex} roughness={0.2} clearcoat={0.88} />
            </mesh>
            <CraftedSkiBindingMesh accentColor={boardGear?.visual.accentColor ?? accentColorHex} />
          </group>

          <group ref={skiRightRef}>
            <mesh geometry={skiGeometry} position={[0, 0.01, -0.05]} castShadow receiveShadow>
              <meshPhysicalMaterial map={boardTex} roughness={0.2} clearcoat={0.88} />
            </mesh>
            <CraftedSkiBindingMesh accentColor={boardGear?.visual.accentColor ?? accentColorHex} />
          </group>

          {[poleLeftRef, poleRightRef].map((pRef, idx) => (
            <group key={idx} ref={pRef}>
              <CraftedSkiPoleMesh item={polesGear} length={1.06} />
            </group>
          ))}
        </>
      )}

      {/* Distinct 3D Hairstyles, Crafted Multi-Silhouette Helmet, Iridescent Goggles & Headlamp */}
      <group ref={headAttachRef}>
        <group scale={[headAccScale, headAccScale, headAccScale]}>
          <RealisticHairAndHeadwear
            appearance={character.appearance}
            isFemale={isFemale}
            isKid={isKid}
            headwearMode={profile.headwearMode}
          />

          {profile.headwearMode === 'helmet' && (
            <group position={[0, 0.076, -0.004]}>
              <CraftedHelmetMesh item={helmetGear} scale={1.0} facingSign={-1} />
            </group>
          )}

          {!(
            profile.headwearMode === 'helmet' &&
            helmetGear?.visual.silhouette === 'visor_shield'
          ) && (
            <group position={[0, 0.028, -0.008]}>
              <CraftedGogglesMesh
                item={gogglesGear}
                inHelmet={profile.headwearMode === 'helmet'}
                onEyes={true}
                strapRadius={0.116}
                lensScale={1.0}
                facingSign={-1}
              />
            </group>
          )}

          {headlampIntensity > 0.05 && (
            <group position={[0, 0.132, -0.136]}>
              <mesh>
                <boxGeometry args={[0.055, 0.028, 0.028]} />
                <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.3} />
              </mesh>
              <mesh position={[0, 0, -0.016]}>
                <circleGeometry args={[0.014, 12]} />
                <meshBasicMaterial color="#fef9c3" />
              </mesh>
              <primitive object={lampTargetRef.current} position={[0, -2.5, -18]} />
              <spotLight
                position={[0, 0, -0.04]}
                target={lampTargetRef.current}
                angle={0.55}
                penumbra={0.88}
                intensity={headlampIntensity * 82}
                distance={75}
                decay={1.4}
                color="#fff4d6"
              />
            </group>
          )}
        </group>
      </group>
    </group>
  );
};
