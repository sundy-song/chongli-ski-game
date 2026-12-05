import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { RiderProfile } from '../../types';
import { getGearById } from '../../data/catalog';
import { getBoardTopsheetTexture } from '../../three/gearTextures';
import { loadColdSmokeTripoAsset, type LoadedTripoAsset } from '../../three/coldsmoke/tripoLoader';
import {
  BONES,
  computeTripoSkinMatrices,
  solveBoardPose,
  solveSkiPose,
  type SolvedRig,
} from '../../three/coldsmoke/skierSolver';
import { ChibiRiderModel } from './ChibiRiderModel';

export interface ColdSmokeRiderModelProps {
  profile: RiderProfile;
  carveLean?: number;
  edgeAngle?: number;
  boardSlipRad?: number;
  comFwd?: number;
  crouchFactor?: number;
  airborne?: boolean;
  speedKmh?: number;
  inGameMode?: boolean;
  headlampIntensity?: number;
}

const IDENTITY_M4 = new THREE.Matrix4();

export const ColdSmokeRiderModel: React.FC<ColdSmokeRiderModelProps> = ({
  profile,
  carveLean = 0,
  edgeAngle,
  boardSlipRad = 0,
  comFwd = 0,
  crouchFactor = 0,
  airborne = false,
  speedKmh = 0,
  inGameMode = false,
  headlampIntensity = 0,
}) => {
  const [asset, setAsset] = useState<LoadedTripoAsset | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    loadColdSmokeTripoAsset()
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

  const jacketGear = getGearById(profile.loadout.jacketId);
  const pantsGear = getGearById(profile.loadout.pantsId);
  const helmetGear = getGearById(profile.loadout.helmetId);
  const gogglesGear = getGearById(profile.loadout.gogglesId);
  const boardGear = getGearById(
    profile.discipline === 'snowboard'
      ? profile.loadout.snowboardId
      : profile.loadout.skisId
  );
  const polesGear = getGearById(profile.loadout.skiPolesId);

  const jacketColorHex = jacketGear?.visual.primaryColor ?? '#f24b0a';
  const accentColorHex = jacketGear?.visual.accentColor ?? jacketGear?.visual.secondaryColor ?? '#1d4ed8';
  const pantsColorHex = pantsGear?.visual.primaryColor ?? '#1e293b';
  const helmetColorHex = helmetGear?.visual.primaryColor ?? '#f8fafc';
  const helmetAccentHex = helmetGear?.visual.accentColor ?? helmetGear?.visual.secondaryColor ?? '#f59e0b';
  const goggleLensHex = gogglesGear?.visual.lensSpec?.mirrorColor ?? gogglesGear?.visual.secondaryColor ?? '#f97316';
  const goggleFrameHex = gogglesGear?.visual.primaryColor ?? '#1e293b';
  const poleColorHex = polesGear?.visual.primaryColor ?? '#18181b';
  const boardPrimaryHex = boardGear?.visual.primaryColor ?? '#0f172a';

  const boardTex = useMemo(() => {
    const resolvedGear =
      boardGear ??
      getGearById(profile.discipline === 'snowboard' ? 'sb-burton-custom' : 'sk-atomic-redster-g9');
    return resolvedGear ? getBoardTopsheetTexture(resolvedGear) : undefined;
  }, [boardGear, profile.discipline]);

  // Dynamic Cold Smoke PBR shader uniforms: 64-MBTI kit recoloring + ballistic pack + ribbed beanie + iridium goggles + rim
  const shaderUniformsRef = useRef({
    uJacketCol: { value: new THREE.Color(jacketColorHex) },
    uAccentCol: { value: new THREE.Color(accentColorHex) },
    uPantsCol: { value: new THREE.Color(pantsColorHex) },
    uGoggleLensCol: { value: new THREE.Color(goggleLensHex) },
    uTintStrength: { value: 0.92 },
    uChestBindInv: { value: new THREE.Matrix4() },
    uHeadBindInv: { value: new THREE.Matrix4() },
  });

  useEffect(() => {
    shaderUniformsRef.current.uJacketCol.value.set(jacketColorHex).convertSRGBToLinear();
    shaderUniformsRef.current.uAccentCol.value.set(accentColorHex).convertSRGBToLinear();
    shaderUniformsRef.current.uPantsCol.value.set(pantsColorHex).convertSRGBToLinear();
    shaderUniformsRef.current.uGoggleLensCol.value.set(goggleLensHex).convertSRGBToLinear();
  }, [jacketColorHex, accentColorHex, pantsColorHex, goggleLensHex]);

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
      shader.uniforms.uAccentCol = uRef.uAccentCol;
      shader.uniforms.uPantsCol = uRef.uPantsCol;
      shader.uniforms.uGoggleLensCol = uRef.uGoggleLensCol;
      shader.uniforms.uTintStrength = uRef.uTintStrength;
      shader.uniforms.uChestBindInv = uRef.uChestBindInv;
      shader.uniforms.uHeadBindInv = uRef.uHeadBindInv;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec3 vRestPos;`
        )
        .replace(
          '#include <begin_vertex>',
          `vRestPos = position;
#include <begin_vertex>`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec3 vRestPos;
uniform vec3 uJacketCol;
uniform vec3 uAccentCol;
uniform vec3 uPantsCol;
uniform vec3 uGoggleLensCol;
uniform float uTintStrength;
uniform mat4 uChestBindInv;
uniform mat4 uHeadBindInv;`
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
float csIsGogLens = 0.0;
float csIsPack = 0.0;
{
  // Convert linear diffuse back to sRGB for exact Cold Smoke 08_skier.js material masks
  vec3 sc = diffuseColor.rgb;
  vec3 ts = pow(max(sc, vec3(0.0001)), vec3(0.454545));
  float mx = max(ts.r, max(ts.g, ts.b));
  float mn = min(ts.r, min(ts.g, ts.b));
  float sat = (mx - mn) / max(mx, 0.001);

  vec3 tl = (uChestBindInv * vec4(vRestPos, 1.0)).xyz;
  vec3 hd3 = (uHeadBindInv * vec4(vRestPos, 1.0)).xyz - vec3(0.0, 0.065, 0.0);

  // 1. Cold Smoke ballistic charcoal-navy technical backpack overriding raw brown Tripo pack
  float isBrownPack = step(0.095, tl.z)
    * smoothstep(0.38, 0.48, ts.r)
    * smoothstep(0.82, 0.72, ts.r)
    * smoothstep(0.14, 0.22, ts.b)
    * smoothstep(0.50, 0.40, ts.r - ts.b);
  csIsPack = isBrownPack;

  // 2. Head styling: ribbed beanie + striped goggle strap + iridium mirror goggles + cool slate gaiter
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

  // 3. Brand jacket primary, accent trim & trousers recoloring (excluding pack & head goggles/beanie)
  float orangeMask = smoothstep(0.16, 0.45, ts.r - ts.b)
    * smoothstep(0.35, 0.62, sat)
    * smoothstep(0.06, 0.25, ts.r - ts.g * 1.15)
    * (1.0 - isBrownPack) * (1.0 - inHead);
  float blueMask = smoothstep(0.06, 0.22, ts.b - ts.r * 1.2)
    * smoothstep(0.32, 0.62, sat)
    * (1.0 - isBrownPack) * (1.0 - inHead);
  float lum = dot(sc, vec3(0.299, 0.587, 0.114));
  float pantMask = (1.0 - smoothstep(0.14, 0.28, sat))
    * smoothstep(0.018, 0.06, lum)
    * (1.0 - smoothstep(0.16, 0.34, lum))
    * (1.0 - isBrownPack) * (1.0 - inHead);

  float jRatio = lum / max(0.24, dot(uJacketCol, vec3(0.299, 0.587, 0.114)));
  vec3 reJ = mix(uJacketCol * clamp(jRatio * 0.96, 0.44, 1.55), uJacketCol, 0.36);
  vec3 reA = uAccentCol * clamp(lum / 0.22, 0.48, 1.45);
  vec3 reP = mix(sc, uPantsCol * clamp(lum / 0.09, 0.55, 1.48), 0.65);

  sc = mix(sc, reJ, orangeMask * uTintStrength);
  sc = mix(sc, reA, blueMask * uTintStrength);
  sc = mix(sc, reP, pantMask * 0.72);

  // Subtle smooth frost dusting on lower pant cuffs (no high-frequency grain noise on boots)
  float cuffWave = 0.5 + 0.5 * sin(vRestPos.x * 26.0 + vRestPos.z * 22.0);
  float cuffSnow = smoothstep(0.32, 0.17, vRestPos.y) * smoothstep(0.10, 0.17, vRestPos.y) * smoothstep(0.35, 0.85, cuffWave);
  sc = mix(sc, vec3(0.76, 0.82, 0.90), cuffSnow * 0.24 * (1.0 - isBrownPack));

  // Ribbed knit beanie matching rider's jacket accent palette
  if (isBeanie > 0.02) {
    float bLum = dot(ts, vec3(0.30, 0.59, 0.11));
    float bRib = clamp(0.42 + bLum * 3.8, 0.35, 1.15);
    vec3 bCol = mix(uJacketCol, uAccentCol, 0.15) * bRib;
    sc = mix(sc, bCol, isBeanie);
  }
  if (gogStrap > 0.02) {
    float sStripe = smoothstep(0.004, 0.0015, abs(hd3.y - 0.002));
    vec3 sCol = mix(vec3(0.020, 0.022, 0.028), vec3(0.38, 0.40, 0.44), sStripe * 0.65);
    sc = mix(sc, sCol, gogStrap);
  }
  if (isGaiter > 0.02) {
    sc = mix(sc, vec3(0.18, 0.21, 0.26), isGaiter);
  }
  if (isGogLens > 0.02) {
    sc = mix(sc, uGoggleLensCol * 0.48 + vec3(0.10, 0.04, 0.01), isGogLens);
  }
  if (isBrownPack > 0.05) {
    float rip = (step(0.82, fract(tl.x * 95.0)) + step(0.82, fract(tl.y * 95.0))) * 0.5;
    vec3 pAlb = vec3(0.024, 0.030, 0.044) * (0.90 + 0.18 * rip);
    float lidD = abs(tl.y - 0.055 + 0.14 * tl.x * tl.x);
    float lidZip = smoothstep(0.0055, 0.0020, lidD) * step(abs(tl.x), 0.105);
    float pipeL = smoothstep(0.0032, 0.0010, abs(lidD - 0.009)) * step(abs(tl.x), 0.098);
    pAlb = mix(pAlb, vec3(0.008, 0.009, 0.012), lidZip);
    pAlb = mix(pAlb, vec3(0.48, 0.52, 0.58), pipeL * 0.72);

    vec2 pkB = abs(vec2(tl.x, tl.y + 0.095)) - vec2(0.068, 0.072);
    float pkEdge = abs(length(max(pkB, vec2(0.0))) + min(max(pkB.x, pkB.y), 0.0));
    float pkSeam = smoothstep(0.0045, 0.0015, pkEdge);
    float inPk = step(length(max(pkB, vec2(0.0))) + min(max(pkB.x, pkB.y), 0.0), 0.0);
    pAlb = mix(pAlb, vec3(0.036, 0.045, 0.062), inPk * 0.65);
    pAlb = mix(pAlb, vec3(0.008, 0.010, 0.014), pkSeam * 0.85);

    float cZip = smoothstep(0.0035, 0.0012, abs(tl.x)) * step(-0.155, tl.y) * step(tl.y, -0.035);
    float zPull = smoothstep(0.009, 0.004, length(vec2(tl.x, tl.y + 0.045)));
    pAlb = mix(pAlb, vec3(0.010, 0.010, 0.012), cZip);
    pAlb = mix(pAlb, vec3(0.88, 0.22, 0.02), zPull);

    float stD = abs(abs(tl.x) - 0.078);
    float strap = smoothstep(0.012, 0.008, stD) * step(-0.22, tl.y) * step(tl.y, 0.14);
    float bkl = smoothstep(0.015, 0.010, stD) * smoothstep(0.016, 0.011, abs(tl.y + 0.01));
    pAlb = mix(pAlb, vec3(0.014, 0.017, 0.024), strap * 0.9);
    pAlb = mix(pAlb, vec3(0.14, 0.16, 0.19), bkl);

    sc = mix(sc, pAlb, isBrownPack);
  }
  diffuseColor.rgb = sc;
}`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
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
  // Cold Smoke snow-bounce underfill + crisp silhouette rim + iridium goggle sheen
  float nvR = clamp(dot(geometryNormal, geometryViewDir), 0.0, 1.0);
  float fresR = pow(max(1.0 - nvR, 0.0001), 3.0);
  reflectedLight.indirectDiffuse += vec3(0.13, 0.17, 0.24) * max(-geometryNormal.y, 0.0) * diffuseColor.rgb * 1.4;
  reflectedLight.indirectDiffuse += vec3(0.18, 0.22, 0.28) * fresR * 0.35 * diffuseColor.rgb;
  reflectedLight.directSpecular += uGoggleLensCol * fresR * csIsGogLens * 1.15;
}`
        );
    };
    mat.customProgramCacheKey = () => 'coldsmoke-tripo-recolor-v2';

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

  // Rigid attachment refs aligned to solved skeleton frames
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

  // Curved twin-tip snowboard & ski geometry builders
  const boardGeometry = useMemo(() => {
    const len = 1.56;
    const width = 0.26;
    const thick = 0.014;
    const geo = new THREE.BoxGeometry(width, thick, len, 6, 1, 32);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const nz = Math.abs(vz) / (len * 0.5);
      const waist = 1 - 0.08 * Math.cos(Math.min(1, nz) * Math.PI * 0.5);
      const rocker = nz > 0.72 ? Math.pow((nz - 0.72) / 0.28, 2) * 0.07 : 0;
      pos.setX(i, vx * waist);
      pos.setY(i, vy + rocker);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  const skiGeometry = useMemo(() => {
    const len = 1.66;
    const width = 0.11;
    const thick = 0.013;
    const geo = new THREE.BoxGeometry(width, thick, len, 4, 1, 32);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const nz = vz / (len * 0.5); // -1 is tip (-z)
      const waist = 1 - 0.12 * Math.cos(Math.min(1, Math.abs(nz)) * Math.PI * 0.5);
      let rocker = 0;
      if (nz < -0.74) rocker = Math.pow((-0.74 - nz) / 0.26, 2) * 0.085;
      else if (nz > 0.84) rocker = Math.pow((nz - 0.84) / 0.16, 2) * 0.035;
      pos.setX(i, vx * waist);
      pos.setY(i, vy + rocker);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      boardGeometry.dispose();
      skiGeometry.dispose();
    };
  }, [boardGeometry, skiGeometry]);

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
    const victory = 0;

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
      // Weight forward lowers stance into speed tuck; weight back + board slip lowers into athletic brake bend
      const fwdPress = Math.max(0, comFwd);
      const backPress = Math.max(0, -comFwd);
      tuck = !airborne
        ? Math.max(fwdPress * 0.88, crouchFactor > 0.55 ? (crouchFactor - 0.55) / 0.45 : 0)
        : 0;
      targetCrouch = Math.min(0.92, Math.max(crouchFactor, 0.22 + fwdPress * 0.48 + backPress * 0.28));
      // Slight counter-lean when carving vs skidding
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
    };

    const solved: SolvedRig =
      profile.discipline === 'snowboard' ? solveBoardPose(input) : solveSkiPose(input);

    computeTripoSkinMatrices(solved, asset.bindAInverses, asset.jointsA, outMats);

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
  const heroYaw = !inGameMode
    ? Math.PI + (profile.discipline === 'snowboard' ? (profile.stance === 'goofy' ? -1.22 : 1.22) : 0.22)
    : Math.PI;

  return (
    <group rotation={[0, heroYaw, 0]} scale={[heightScale, heightScale, heightScale]}>
      <primitive object={skinnedBundle.mesh} />

      {/* Brand Snowboard + Bindings */}
      {profile.discipline === 'snowboard' && (
        <group ref={boardGroupRef}>
          <mesh geometry={boardGeometry} position={[0, 0.01, 0]} castShadow receiveShadow>
            <meshPhysicalMaterial
              map={boardTex}
              roughness={0.22}
              clearcoat={0.85}
              clearcoatRoughness={0.14}
            />
          </mesh>
          {[-0.26, 0.26].map((zOff, idx) => (
            <group
              key={idx}
              position={[0, 0.032, zOff]}
              rotation={[0, idx === 0 ? -0.26 : 0.15, 0]}
            >
              <mesh castShadow>
                <boxGeometry args={[0.14, 0.04, 0.22]} />
                <meshStandardMaterial color={boardPrimaryHex} roughness={0.4} metalness={0.3} />
              </mesh>
              <mesh position={[0.06, 0.07, 0]} rotation={[0, 0, -0.2]}>
                <boxGeometry args={[0.025, 0.13, 0.14]} />
                <meshStandardMaterial color={accentColorHex} roughness={0.35} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* Brand Twin-Tip Skis & Carbon Poles */}
      {profile.discipline === 'ski' && (
        <>
          <group ref={skiLeftRef}>
            <mesh geometry={skiGeometry} position={[0, 0.01, -0.05]} castShadow receiveShadow>
              <meshPhysicalMaterial map={boardTex} roughness={0.2} clearcoat={0.85} />
            </mesh>
            <mesh position={[0, 0.03, -0.02]} castShadow>
              <boxGeometry args={[0.085, 0.04, 0.28]} />
              <meshStandardMaterial color="#0f172a" metalness={0.45} roughness={0.3} />
            </mesh>
          </group>

          <group ref={skiRightRef}>
            <mesh geometry={skiGeometry} position={[0, 0.01, -0.05]} castShadow receiveShadow>
              <meshPhysicalMaterial map={boardTex} roughness={0.2} clearcoat={0.85} />
            </mesh>
            <mesh position={[0, 0.03, -0.02]} castShadow>
              <boxGeometry args={[0.085, 0.04, 0.28]} />
              <meshStandardMaterial color="#0f172a" metalness={0.45} roughness={0.3} />
            </mesh>
          </group>

          {[poleLeftRef, poleRightRef].map((pRef, idx) => (
            <group key={idx} ref={pRef}>
              <mesh position={[0, -0.49, 0]} castShadow>
                <cylinderGeometry args={[0.0085, 0.007, 1.06, 8]} />
                <meshStandardMaterial color={poleColorHex} metalness={0.6} roughness={0.28} />
              </mesh>
              <mesh position={[0, 0.01, 0]}>
                <cylinderGeometry args={[0.018, 0.016, 0.15, 8]} />
                <meshStandardMaterial color={jacketColorHex} roughness={0.5} />
              </mesh>
              <mesh position={[0, -0.96, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.042, 0.042, 0.012, 12]} />
                <meshStandardMaterial color="#334155" roughness={0.6} />
              </mesh>
            </group>
          ))}
        </>
      )}

      {/* Optional Hard Helmet Overlay + Color-Matched Mirrors + Night Headlamp */}
      <group ref={headAttachRef}>
        {profile.headwearMode === 'helmet' && (
          <group position={[0, 0.068, -0.012]}>
            <mesh scale={[1.0, 0.94, 1.08]} castShadow>
              <sphereGeometry args={[0.148, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
              <meshPhysicalMaterial
                color={helmetColorHex}
                roughness={0.22}
                clearcoat={0.9}
                clearcoatRoughness={0.1}
              />
            </mesh>
            <mesh position={[0, 0.055, 0.005]} scale={[1.02, 0.9, 1.09]}>
              <boxGeometry args={[0.048, 0.03, 0.28]} />
              <meshStandardMaterial color={helmetAccentHex} roughness={0.35} />
            </mesh>
            <mesh
              position={[0, -0.015, -0.118]}
              rotation={[-0.08, 0, 0]}
              scale={[1.05, 0.56, 0.72]}
            >
              <cylinderGeometry args={[0.105, 0.105, 0.095, 20, 1, false, -0.75, 1.5]} />
              <meshPhysicalMaterial
                color={goggleLensHex}
                emissive={goggleLensHex}
                emissiveIntensity={0.14}
                metalness={0.85}
                roughness={0.12}
                clearcoat={1.0}
              />
            </mesh>
            <mesh position={[0, -0.015, -0.105]} scale={[1.07, 0.59, 0.74]}>
              <cylinderGeometry args={[0.106, 0.106, 0.085, 20, 1, true, -0.82, 1.64]} />
              <meshStandardMaterial color={goggleFrameHex} roughness={0.5} side={THREE.DoubleSide} />
            </mesh>
          </group>
        )}

        {headlampIntensity > 0.05 && (
          <group position={[0, 0.115, -0.128]}>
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
  );
};
