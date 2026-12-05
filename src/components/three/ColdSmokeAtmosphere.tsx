import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { WeatherMode } from '../../types';
import type { SkyThemeConfig } from '../../three/coldsmoke/skyThemes';
import { getSoftParticleTexture } from '../../three/coldsmoke/particleTexture';

interface ColdSmokeAtmosphereProps {
  theme: SkyThemeConfig;
  weather: WeatherMode;
  scaleMode: 'world' | 'diorama' | 'showcase';
  focusPos?: [number, number, number];
}

const SKY_VERT = `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAG = `
  uniform vec3 uZenith;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uSunDir;
  uniform vec3 uDiscCol;
  uniform float uTime;
  uniform float uAurora;
  uniform float uNebula;
  uniform float uStars;
  uniform float uMoon;
  uniform float uWeatherK;

  varying vec3 vDir;

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453);
    float b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);
    float c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
    float d = fract(sin(dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise2(p);
      p = rot * p * 2.04 + 1.7;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vDir);
    float y = max(dir.y, -0.12);
    float h = clamp(y, 0.0, 1.0);

    vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.24, h));
    col = mix(col, uZenith, smoothstep(0.24, 0.82, h));

    // Overcast storm dimming during heavy snow
    vec3 stormSky = mix(uMid * 0.65, uHorizon * 0.72, 1.0 - h);
    col = mix(col, stormSky, uWeatherK * 0.62);

    // Sun Mie glow, starburst spokes & sharp solar disc
    vec3 sd = normalize(uSunDir + vec3(0.0, 1e-5, 0.0));
    float mu = max(dot(dir, sd), 0.0);
    float sunVis = (1.0 - uMoon * 0.78) * (1.0 - uWeatherK * 0.68);
    col += uDiscCol * pow(max(mu, 0.0001), 10.0) * 0.36 * sunVis;
    col += uDiscCol * pow(max(mu, 0.0001), 64.0) * 0.72 * sunVis;
    col += uDiscCol * smoothstep(0.9991, 0.99985, mu) * 2.6 * sunVis;

    // 6-ray sunburst streaks around sun
    vec3 upRef = abs(sd.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
    vec3 sX = normalize(cross(upRef, sd));
    vec3 sY = cross(sd, sX);
    float ax = dot(dir - sd * mu, sX);
    float ay = dot(dir - sd * mu, sY);
    float ang = atan(ay, ax + 1e-6);
    float rays = pow(max(abs(cos(ang * 3.0)), 0.0001), 14.0) * pow(max(mu, 0.0001), 18.0) * 0.45;
    col += uDiscCol * rays * sunVis;

    // Crescent / gibbous Moon
    if (uMoon > 0.02) {
      vec3 mDir = normalize(vec3(-0.34, 0.36, -0.87));
      float mDot = dot(dir, mDir);
      float mGlow = pow(max(mDot, 0.0001), 42.0) * 0.32 * uMoon;
      float disc = smoothstep(0.99945, 0.99975, mDot);
      col += vec3(0.75, 0.86, 1.0) * mGlow;
      col += vec3(0.95, 0.98, 1.0) * disc * 2.1 * uMoon * (1.0 - uWeatherK * 0.75);
    }

    // Starfield
    if (uStars > 0.02 && y > 0.02) {
      vec3 grid = floor(dir * 260.0);
      float rnd = hash31(grid);
      if (rnd > 0.992) {
        vec3 center = normalize(grid + 0.5);
        float d = length(dir - center) * 260.0;
        float twinkle = 0.65 + 0.35 * sin(uTime * 2.4 + rnd * 90.0);
        float starB = smoothstep(0.42, 0.0, d) * twinkle * smoothstep(0.02, 0.25, y);
        col += mix(vec3(0.8, 0.9, 1.0), vec3(1.0, 0.9, 0.78), fract(rnd * 17.0)) * starB * 1.45 * uStars * (1.0 - uWeatherK * 0.85);
      }
    }

    // Domain-warped volumetric Aurora & Rose-Teal Cosmic Nebula (as in Cold Smoke night.jpg)
    if ((uAurora > 0.02 || uNebula > 0.02) && y > 0.0) {
      vec2 suv = dir.xz / (dir.y + 0.36);
      vec2 wq = vec2(fbm(suv * 1.2 + uTime * 0.014), fbm(suv * 1.2 + vec2(5.2, 1.3) - uTime * 0.011));
      float band = fbm(suv * 1.65 + wq * 2.4 + vec2(0.0, uTime * 0.008));
      float ribbon = smoothstep(0.46, 0.86, band) * smoothstep(0.02, 0.22, y) * (1.0 - smoothstep(0.55, 0.98, y));

      vec3 aurTeal = vec3(0.18, 0.92, 0.80);
      vec3 nebRose = vec3(0.95, 0.44, 0.65);
      vec3 cosmicCol = mix(aurTeal, nebRose, smoothstep(0.25, 0.78, wq.x));
      col += cosmicCol * ribbon * (uAurora * 0.85 + uNebula * 0.35) * (1.0 - uWeatherK * 0.8);
    }

    col = min(col, vec3(4.5));
    gl_FragColor = vec4(col, 1.0);
  }
`;

const CLOUD_SEA_VERT = `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  uniform float uTime;
  void main() {
    vUv = uv;
    vec3 pos = position;
    float billow = sin(pos.x * 0.004 + uTime * 0.16) * cos(pos.z * 0.0045 - uTime * 0.12);
    pos.y += billow * 16.0;
    vec4 wp = modelMatrix * vec4(pos, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const CLOUD_SEA_FRAG = `
  uniform vec3 uTopCol;
  uniform vec3 uBottomCol;
  uniform vec3 uSunDir;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uCityGlow;
  varying vec2 vUv;
  varying vec3 vWorldPos;

  float hash2(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x),
      mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.03 + 3.1;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 p = vUv * 12.0 + vec2(uTime * 0.012, -uTime * 0.008);
    float d = fbm(p);
    float ridge = smoothstep(0.28, 0.78, d);
    float radialFade = 1.0 - smoothstep(0.32, 0.5, length(vUv - 0.5));
    vec3 col = mix(uBottomCol, uTopCol, ridge);

    // Subtle warm city horizon glow rising through night clouds
    vec2 cityPos = vec2(0.45, 0.16);
    float cityDist = length(vUv - cityPos);
    col += vec3(1.0, 0.72, 0.42) * exp(-cityDist * 10.0) * uCityGlow * 0.7;

    // Silver-lining sun scattering along forward view
    vec3 vd = normalize(vWorldPos + vec3(0.0, 1e-5, 0.0));
    float fwd = pow(max(dot(vd, normalize(uSunDir + vec3(0.0, 1e-5, 0.0))), 0.0001), 6.0);
    col += uTopCol * fwd * 0.35;
    col = min(col, vec3(4.5));

    gl_FragColor = vec4(col, uOpacity * radialFade * (0.45 + 0.55 * ridge));
  }
`;

export const ColdSmokeAtmosphere: React.FC<ColdSmokeAtmosphereProps> = ({
  theme,
  weather,
  scaleMode,
  focusPos = [0, 0, 0],
}) => {
  const { scene } = useThree();
  const weatherK = weather === 'heavy' ? 1 : weather === 'light' ? 0.15 : 0;

  // Dynamic sky & cloud shader materials (zero re-creation on theme change)
  const skyUniforms = useRef({
    uZenith: { value: new THREE.Color(theme.zenithColor) },
    uMid: { value: new THREE.Color(theme.midSkyColor) },
    uHorizon: { value: new THREE.Color(theme.horizonColor) },
    uSunDir: { value: new THREE.Vector3(...theme.sunDir) },
    uDiscCol: { value: new THREE.Color(theme.discColor) },
    uTime: { value: 0 },
    uAurora: { value: theme.auroraStrength },
    uNebula: { value: theme.nebulaStrength },
    uStars: { value: theme.starStrength },
    uMoon: { value: theme.moonStrength },
    uWeatherK: { value: weatherK },
  });

  const cloudUniforms = useRef({
    uTopCol: { value: new THREE.Color(theme.cloudSeaTop) },
    uBottomCol: { value: new THREE.Color(theme.cloudSeaBottom) },
    uSunDir: { value: new THREE.Vector3(...theme.sunDir) },
    uTime: { value: 0 },
    uOpacity: { value: theme.cloudSeaOpacity },
    uCityGlow: { value: theme.headlampStrength },
  });

  const skyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: skyUniforms.current,
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG,
      }),
    []
  );

  const cloudMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: cloudUniforms.current,
        vertexShader: CLOUD_SEA_VERT,
        fragmentShader: CLOUD_SEA_FRAG,
      }),
    []
  );

  // Far alpine cloud-sea spire towers (Cold Smoke signature background city!)
  const cityTowers = useMemo(() => {
    const arr: { x: number; z: number; h: number; w: number }[] = [];
    for (let i = 0; i < 38; i++) {
      const a = (i - 19) * 0.025 - 0.35;
      const r = 2150 + ((i * 73) % 450);
      const h = 38 + ((i * 137) % 195) * (Math.abs(i - 19) < 7 ? 1.5 : 0.75);
      const w = 16 + ((i * 29) % 24);
      arr.push({
        x: Math.sin(a) * r,
        z: -Math.cos(a) * r,
        h,
        w,
      });
    }
    return arr;
  }, []);

  // Weather snow & diamond-dust points buffer
  const snowPointsRef = useRef<THREE.Points>(null);
  const snowSpriteTex = useMemo(() => getSoftParticleTexture(), []);
  const snowCount = weather === 'clear' ? 0 : weather === 'light' ? 280 : 1200;
  const snowPositions = useMemo(() => {
    const count = 1200;
    const pos = new Float32Array(count * 3);
    const span = scaleMode === 'world' ? 140 : 28;
    const hSpan = scaleMode === 'world' ? 52 : 16;
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * span;
      pos[i * 3 + 1] = Math.random() * hSpan;
      pos[i * 3 + 2] = (Math.random() - 0.5) * span;
    }
    return pos;
  }, [scaleMode]);

  const lightningRef = useRef(0);
  const lightningLightRef = useRef<THREE.DirectionalLight>(null);

  useFrame(({ clock, gl }, rawDt) => {
    const dt = Math.min(0.05, rawDt);
    const t = clock.getElapsedTime();

    skyUniforms.current.uZenith.value.set(theme.zenithColor);
    skyUniforms.current.uMid.value.set(theme.midSkyColor);
    skyUniforms.current.uHorizon.value.set(theme.horizonColor);
    skyUniforms.current.uSunDir.value.set(...theme.sunDir);
    skyUniforms.current.uDiscCol.value.set(theme.discColor);
    skyUniforms.current.uTime.value = t;
    skyUniforms.current.uAurora.value = theme.auroraStrength;
    skyUniforms.current.uNebula.value = theme.nebulaStrength;
    skyUniforms.current.uStars.value = theme.starStrength;
    skyUniforms.current.uMoon.value = theme.moonStrength;
    skyUniforms.current.uWeatherK.value = weatherK;

    cloudUniforms.current.uTopCol.value.set(theme.cloudSeaTop);
    cloudUniforms.current.uBottomCol.value.set(theme.cloudSeaBottom);
    cloudUniforms.current.uSunDir.value.set(...theme.sunDir);
    cloudUniforms.current.uTime.value = t;
    cloudUniforms.current.uOpacity.value = theme.cloudSeaOpacity;
    cloudUniforms.current.uCityGlow.value = theme.headlampStrength;

    gl.toneMappingExposure = theme.exposure;

    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.set(theme.fogColor);
      if (scaleMode === 'world') {
        scene.fog.near = weather === 'heavy' ? 110 : theme.fogNear;
        scene.fog.far = weather === 'heavy' ? 880 : theme.fogFar;
      } else if (scaleMode === 'showcase') {
        scene.fog.near = weather === 'heavy' ? 14 : 18;
        scene.fog.far = weather === 'heavy' ? 36 : 46;
      } else {
        scene.fog.near = weather === 'heavy' ? 28 : 48;
        scene.fog.far = weather === 'heavy' ? 82 : 125;
      }
    }

    // Subtle distant thundercloud flash during heavy snowstorm
    if (weather === 'heavy') {
      if (lightningRef.current > 0) {
        lightningRef.current = Math.max(0, lightningRef.current - dt * 5.2);
      } else if (Math.random() < dt * 0.14) {
        lightningRef.current = 1.0;
      }
    } else {
      lightningRef.current = 0;
    }
    if (lightningLightRef.current) {
      lightningLightRef.current.intensity = lightningRef.current * 1.3;
    }

    // Animate snow crystals & falling flakes around focusPos
    if (snowPointsRef.current) {
      snowPointsRef.current.geometry.setDrawRange(0, snowCount);
      if (snowCount > 0) {
        const arr = snowPointsRef.current.geometry.attributes.position.array as Float32Array;
        const span = scaleMode === 'world' ? 140 : 28;
        const half = span * 0.5;
        const hSpan = scaleMode === 'world' ? 52 : 16;
        const fallRate = (weather === 'heavy' ? 11.5 : 2.1) * (scaleMode === 'world' ? 1 : 0.3);
        const driftX = (weather === 'heavy' ? 6.5 : 1.1) * (scaleMode === 'world' ? 1 : 0.3);

        for (let i = 0; i < snowCount; i++) {
          const idx = i * 3;
          arr[idx] += (driftX + Math.sin(t * 1.4 + i) * 0.4) * dt;
          arr[idx + 1] -= fallRate * (0.75 + (i % 5) * 0.1) * dt;
          if (arr[idx + 1] < 0) arr[idx + 1] += hSpan;
          if (arr[idx] > half) arr[idx] -= span;
          if (arr[idx] < -half) arr[idx] += span;
        }
        snowPointsRef.current.geometry.attributes.position.needsUpdate = true;
        snowPointsRef.current.position.set(
          focusPos[0],
          Math.max(scaleMode === 'world' ? -5 : 0, focusPos[1] - (scaleMode === 'world' ? 12 : 2)),
          focusPos[2]
        );
      }
    }
  });

  const skyRadius = scaleMode === 'world' ? 4600 : scaleMode === 'diorama' ? 105 : 64;
  const sunLightPos: [number, number, number] =
    scaleMode === 'world'
      ? [theme.sunDir[0] * 1200, Math.max(180, Math.abs(theme.sunDir[1]) * 950 + 180), theme.sunDir[2] * 1200]
      : [theme.sunDir[0] * 28, Math.max(10, Math.abs(theme.sunDir[1]) * 26 + 10), theme.sunDir[2] * 28];

  return (
    <>
      <color attach="background" args={[theme.horizonColor]} />
      <fog
        attach="fog"
        args={[
          theme.fogColor,
          scaleMode === 'world' ? theme.fogNear : scaleMode === 'showcase' ? 18 : 48,
          scaleMode === 'world' ? theme.fogFar : scaleMode === 'showcase' ? 46 : 125,
        ]}
      />

      {/* Atmospheric Physical Sky + Sun + Moon + Stars + Animated Aurora */}
      <mesh material={skyMat} renderOrder={-10}>
        <sphereGeometry args={[skyRadius, 32, 20]} />
      </mesh>

      {/* Main Dynamic Lighting Rig */}
      <hemisphereLight args={[theme.hemiSky, theme.hemiGround, theme.hemiIntensity]} />
      <directionalLight
        position={sunLightPos}
        intensity={theme.sunIntensity * (weather === 'heavy' ? 0.55 : 1)}
        color={theme.sunColor}
        castShadow={scaleMode !== 'showcase'}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={scaleMode === 'world' ? -220 : -20}
        shadow-camera-right={scaleMode === 'world' ? 220 : 20}
        shadow-camera-top={scaleMode === 'world' ? 220 : 20}
        shadow-camera-bottom={scaleMode === 'world' ? -220 : -20}
        shadow-bias={-0.0005}
      />
      <directionalLight
        position={[-sunLightPos[0], sunLightPos[1] * 0.7, -sunLightPos[2]]}
        intensity={0.45 + theme.auroraStrength * 0.25}
        color={theme.hemiSky}
      />
      <directionalLight ref={lightningLightRef} position={[400, 900, -400]} intensity={0} color="#dbeafe" />

      {/* Valley Cloud Sea + Far City Silhouettes in Play World Mode */}
      {scaleMode === 'world' && (
        <group>
          <mesh
            position={[0, -95, -500]}
            rotation={[-Math.PI / 2, 0, 0]}
            material={cloudMat}
          >
            <planeGeometry args={[7600, 7600, 64, 64]} />
          </mesh>
          <group position={[0, -85, 0]}>
            {cityTowers.map((tw, idx) => (
              <mesh key={idx} position={[tw.x, tw.h / 2, tw.z]}>
                <boxGeometry args={[tw.w, tw.h, tw.w]} />
                <meshStandardMaterial
                  color={theme.headlampStrength > 0.4 ? '#1e293b' : '#475569'}
                  emissive={theme.headlampStrength > 0.35 ? '#fbbf24' : '#000000'}
                  emissiveIntensity={theme.headlampStrength * 0.42}
                  roughness={0.5}
                />
              </mesh>
            ))}
          </group>
        </group>
      )}

      {/* Subtle Cloud Sea Collar underneath Diorama Map */}
      {scaleMode === 'diorama' && (
        <mesh position={[-0.8, -1.78, -0.5]} rotation={[-Math.PI / 2, 0, 0]} material={cloudMat}>
          <planeGeometry args={[72, 72, 24, 24]} />
        </mesh>
      )}

      {/* Weather Snow / Diamond Dust */}
      <points ref={snowPointsRef} visible={snowCount > 0} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[snowPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={snowSpriteTex}
          color={weather === 'light' ? theme.glintColor : '#f8fafc'}
          size={
            weather === 'heavy'
              ? scaleMode === 'world'
                ? 0.58
                : 0.14
              : scaleMode === 'world'
                ? 0.3
                : 0.08
          }
          transparent
          alphaTest={0.01}
          opacity={weather === 'heavy' ? 0.85 : 0.7}
          depthWrite={false}
        />
      </points>
    </>
  );
};
