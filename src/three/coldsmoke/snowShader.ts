import * as THREE from 'three';

export interface SnowShaderUniforms {
  uSunDir: { value: THREE.Vector3 };
  uShadowTint: { value: THREE.Color };
  uGlintColor: { value: THREE.Color };
  uGlintIntensity: { value: number };
  uCorduroyStrength: { value: number };
  uIsPlayMode: { value: number };
  uPisteMask: { value: THREE.Texture | null };
  uGridBounds: { value: THREE.Vector4 };
}

let dummyMaskTex: THREE.DataTexture | null = null;
function getDummyPisteMask(): THREE.DataTexture {
  if (dummyMaskTex) return dummyMaskTex;
  const data = new Uint8Array([0, 128, 255, 255]);
  dummyMaskTex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
  dummyMaskTex.needsUpdate = true;
  return dummyMaskTex;
}

export function createSnowShaderUniforms(): SnowShaderUniforms {
  return {
    uSunDir: { value: new THREE.Vector3(-0.3, 0.25, -0.9).normalize() },
    uShadowTint: { value: new THREE.Color('#6588c2') },
    uGlintColor: { value: new THREE.Color('#ffe3b3') },
    uGlintIntensity: { value: 1.25 },
    uCorduroyStrength: { value: 0.35 },
    uIsPlayMode: { value: 0 },
    uPisteMask: { value: getDummyPisteMask() },
    uGridBounds: { value: new THREE.Vector4(-1100, -1400, 2200, 2600) },
  };
}

/**
 * Injects Cold Smoke screen-stable micro-crystal snow glints (Wang & Bowles 2016),
 * glacial blue shadow scattering, sculpted off-piste drifts, and directional
 * snowcat corduroy ribs (aligned along each piste's trail direction) into MeshStandardMaterial.
 */
export function applyColdSmokeSnowShader(
  material: THREE.MeshStandardMaterial,
  uniforms: SnowShaderUniforms,
  cacheKey = 'coldsmoke-snow-v2'
): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSunDir = uniforms.uSunDir;
    shader.uniforms.uShadowTint = uniforms.uShadowTint;
    shader.uniforms.uGlintColor = uniforms.uGlintColor;
    shader.uniforms.uGlintIntensity = uniforms.uGlintIntensity;
    shader.uniforms.uCorduroyStrength = uniforms.uCorduroyStrength;
    shader.uniforms.uIsPlayMode = uniforms.uIsPlayMode;
    shader.uniforms.uPisteMask = uniforms.uPisteMask;
    shader.uniforms.uGridBounds = uniforms.uGridBounds;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vSnowWorldPos;
varying vec3 vSnowWorldNormal;`
      )
      .replace(
        '#include <fog_vertex>',
        `vSnowWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
vSnowWorldNormal = normalize((modelMatrix * vec4(objectNormal, 0.0)).xyz + vec3(0.0, 1e-5, 0.0));
#include <fog_vertex>`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vSnowWorldPos;
varying vec3 vSnowWorldNormal;
uniform vec3 uSunDir;
uniform vec3 uShadowTint;
uniform vec3 uGlintColor;
uniform float uGlintIntensity;
uniform float uCorduroyStrength;
uniform float uIsPlayMode;
uniform sampler2D uPisteMask;
uniform vec4 uGridBounds;

float snowHash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec4 snowHash42(vec2 p) {
  return vec4(
    snowHash12(p + vec2(0.0, 0.0)),
    snowHash12(p + vec2(37.0, 17.0)),
    snowHash12(p + vec2(11.0, 79.0)),
    snowHash12(p + vec2(53.0, 29.0))
  );
}
float snowValNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(snowHash12(i), snowHash12(i + vec2(1.0, 0.0)), u.x),
    mix(snowHash12(i + vec2(0.0, 1.0)), snowHash12(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
vec3 sparkCell(vec2 wxz, vec2 cell, vec3 N, vec3 Hh, vec2 ja, vec2 jb, float idet) {
  vec2 g = wxz / cell;
  vec2 id = floor(g);
  vec4 r = snowHash42(id);
  vec2 tilt = (r.xz - 0.5) * (0.28 + 2.1 * r.y * r.y);
  vec3 nf = normalize(N + vec3(tilt.x, 0.0, tilt.y) + vec3(0.0, 1e-5, 0.0));
  float d = max(dot(nf, Hh), 0.0);
  vec2 w = (g - id - 0.5 - (r.yw - 0.5) * 0.4) * cell;
  vec2 px = vec2(w.x * jb.y - w.y * jb.x, w.y * ja.x - w.x * ja.y) * idet;
  float shape = clamp(1.0 - dot(px, px) / (1.15 + 1.5 * r.w), 0.0, 1.0);
  vec3 prism = mix(vec3(1.0), 0.58 + 0.65 * cos(6.2832 * (r.z + vec3(0.0, 0.33, 0.67))), 0.38 * r.x);
  return prism * (pow(max(d, 0.0001), 320.0) * shape * shape);
}`
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
{
  float snowMask = smoothstep(0.55, 0.85, diffuseColor.b) * smoothstep(0.45, 0.8, diffuseColor.g);
  float camDist = length(cameraPosition - vSnowWorldPos);
  vec3 L = normalize(uSunDir + vec3(0.0, 1e-5, 0.0));
  vec3 V = normalize(cameraPosition - vSnowWorldPos + vec3(0.0, 1e-5, 0.0));
  vec3 worldN = normalize(vSnowWorldNormal + vec3(0.0, 1e-5, 0.0));

  // Cool glacial sky-blue tint in snow shadows
  reflectedLight.indirectDiffuse *= mix(vec3(1.0), mix(vec3(1.0), uShadowTint * 1.48, 0.42), snowMask);

  // Play Mode: Sculpted Cold Smoke groomed corduroy & wind-worked off-piste drifts
  if (uIsPlayMode > 0.5 && snowMask > 0.25) {
    vec2 maskUv = vec2(
      clamp((vSnowWorldPos.x - uGridBounds.x) / max(uGridBounds.z, 1.0), 0.0, 1.0),
      1.0 - clamp((vSnowWorldPos.z - uGridBounds.y) / max(uGridBounds.w, 1.0), 0.0, 1.0)
    );
    vec4 pMask = texture2D(uPisteMask, maskUv);
    float groom = pMask.r;
    vec2 tDir = normalize(pMask.gb * 2.0 - 1.0 + vec2(1e-5, 0.0));
    vec2 acrossDir = vec2(-tDir.y, tDir.x);
    float across = dot(vSnowWorldPos.xz, acrossDir);

    if (groom > 0.04 && camDist < 105.0 && uCorduroyStrength > 0.01) {
      float gk = groom * (1.0 - smoothstep(26.0, 102.0, camDist)) * uCorduroyStrength * snowMask;
      float fw = abs(dFdx(across)) + abs(dFdy(across));

      // Crisp snowcat groomer corduroy ribs (0.28m macro + 0.095m fine) + 4.4m pass lane seams
      float P = 0.28;
      float tRib = fract(across / P) * 2.0 - 1.0;
      float ribSlope = -tRib * 0.55 * smoothstep(0.65 * P, 0.16 * P, fw);

      float Pf = 0.095;
      float tfRib = fract(across / Pf) * 2.0 - 1.0;
      ribSlope += -tfRib * 0.28 * smoothstep(0.60 * Pf, 0.16 * Pf, fw);

      float laneU = across / 4.4;
      float laneIdx = floor(laneU);
      float laneF = fract(laneU);
      float laneRand = fract(sin(laneIdx * 12.9898 + 4.1) * 43758.547);
      float seam = (smoothstep(0.0, 0.025, laneF) - smoothstep(0.025, 0.06, laneF) - smoothstep(0.94, 0.975, laneF) + smoothstep(0.975, 1.0, laneF)) * 0.72 * smoothstep(0.45, 0.10, fw);
      ribSlope += seam + (laneRand - 0.5) * 0.12;

      float sunAcross = dot(vec3(acrossDir.x, 0.0, acrossDir.y), L);
      float troughOcc = 1.0 - 0.16 * (1.0 - abs(tRib)) * gk;
      float ribShade = (1.0 + ribSlope * gk * (0.42 * sunAcross + 0.26)) * troughOcc;
      reflectedLight.directDiffuse *= clamp(ribShade, 0.68, 1.28);
      reflectedLight.indirectDiffuse *= clamp(troughOcc + (laneRand - 0.5) * 0.04 * gk, 0.78, 1.08);
    }

    // Off-piste wind pillows & sastrugi relief outside groomed trails
    float offPiste = (1.0 - groom) * snowMask * (1.0 - smoothstep(65.0, 210.0, camDist));
    if (offPiste > 0.02) {
      float dr1 = snowValNoise(vSnowWorldPos.xz * 0.14);
      float dr2 = snowValNoise(vec2(vSnowWorldPos.x * 0.42, vSnowWorldPos.z * 0.18) + vec2(3.1, 7.7));
      float dGx = (snowValNoise(vSnowWorldPos.xz * 0.14 + vec2(0.08, 0.0)) - dr1) / 0.08;
      float dGz = (snowValNoise(vSnowWorldPos.xz * 0.14 + vec2(0.0, 0.08)) - dr1) / 0.08;
      vec3 driftN = normalize(worldN + vec3(-dGx * 0.35, 0.0, -dGz * 0.35) + vec3(0.0, 1e-5, 0.0));
      float dLit = clamp(dot(driftN, L) / max(dot(worldN, L), 0.18), 0.78, 1.18);
      reflectedLight.directDiffuse *= mix(1.0, dLit * (0.94 + 0.12 * dr2), offPiste * 0.75);
    }
  }

  // Forward scattering crest glow when looking toward low alpine sun
  float fwdMu = clamp(dot(-V, L) * 0.5 + 0.5, 0.0, 1.0);
  float fres = pow(max(1.0 - max(dot(worldN, V), 0.0), 0.0001), 5.0);
  float fwdGlow = pow(max(fwdMu, 0.0001), 6.0) * (0.22 + 0.78 * fres) * clamp(dot(worldN, L) * 3.5 + 0.5, 0.0, 1.0);
  reflectedLight.directDiffuse += uGlintColor * fwdGlow * 0.08 * snowMask;

  // Wang & Bowles (2016) screen-stable snow micro-crystal glints
  if (uGlintIntensity > 0.02 && snowMask > 0.35 && camDist < 120.0) {
    vec2 ja = dFdx(vSnowWorldPos.xz);
    vec2 jb = dFdy(vSnowWorldPos.xz);
    float det = ja.x * jb.y - ja.y * jb.x;
    if (abs(det) > 1e-7) {
      float idet = 1.0 / det;
      vec3 Hh = normalize(L + V + vec3(0.0, 1e-5, 0.0));
      vec2 cell = vec2(max(0.045, camDist * 0.008));
      vec3 sp = sparkCell(vSnowWorldPos.xz, cell, worldN, Hh, ja, jb, idet)
              + sparkCell(vSnowWorldPos.xz + vec2(0.031, 0.053), cell * 1.37, worldN, Hh, ja, jb, idet) * 0.65;
      sp = min(sp, vec3(3.2));
      float glintFade = (1.0 - smoothstep(45.0, 118.0, camDist)) * snowMask * uGlintIntensity;
      reflectedLight.directSpecular += sp * uGlintColor * glintFade * 1.05;
    }
  }
}`
      );
  };
  material.customProgramCacheKey = () => cacheKey;
}
