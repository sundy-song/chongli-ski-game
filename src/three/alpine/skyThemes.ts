import * as THREE from 'three';
import type { SkyThemeId } from '../../types';

export interface SkyThemeConfig {
  id: SkyThemeId;
  label: string;
  shortLabel: string;
  clockMin: number;
  sunDir: [number, number, number];
  sunElevRad: number;
  sunColor: string;
  sunIntensity: number;
  discColor: string;
  zenithColor: string;
  midSkyColor: string;
  horizonColor: string;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  cloudSeaTop: string;
  cloudSeaBottom: string;
  cloudSeaOpacity: number;
  auroraStrength: number;
  nebulaStrength: number;
  starStrength: number;
  moonStrength: number;
  headlampStrength: number;
  snowShadowTint: string;
  glintColor: string;
  glintIntensity: number;
  bloomStrength: number;
  exposure: number;
}

function sunVec(azRad: number, elevRad: number): [number, number, number] {
  const c = Math.cos(elevRad);
  const v = new THREE.Vector3(Math.sin(azRad) * c, Math.sin(elevRad), -Math.cos(azRad) * c).normalize();
  return [v.x, v.y, v.z];
}

export const SKY_THEMES: Record<SkyThemeId, SkyThemeConfig> = {
  day: {
    id: 'day',
    label: '雪山晴昼',
    shortLabel: '白天',
    clockMin: 620,
    sunDir: sunVec(-0.28, 0.24),
    sunElevRad: 0.24,
    sunColor: '#fff5e4',
    sunIntensity: 1.95,
    discColor: '#ffffff',
    zenithColor: '#25589c',
    midSkyColor: '#69a2de',
    horizonColor: '#dbeafe',
    hemiSky: '#c7e2ff',
    hemiGround: '#7596bd',
    hemiIntensity: 0.9,
    fogColor: '#c8def6',
    fogNear: 380,
    fogFar: 3200,
    cloudSeaTop: '#f5f9ff',
    cloudSeaBottom: '#7ea2cc',
    cloudSeaOpacity: 0.94,
    auroraStrength: 0.08,
    nebulaStrength: 0.14,
    starStrength: 0.05,
    moonStrength: 0.12,
    headlampStrength: 0,
    snowShadowTint: '#78a5db',
    glintColor: '#ffffff',
    glintIntensity: 1.15,
    bloomStrength: 0.28,
    exposure: 1.05,
  },
  golden: {
    id: 'golden',
    label: '鎏金下午',
    shortLabel: '傍晚',
    clockMin: 969,
    sunDir: sunVec(-0.36, 0.115),
    sunElevRad: 0.115,
    sunColor: '#ffd49b',
    sunIntensity: 2.05,
    discColor: '#fff4d8',
    zenithColor: '#1b3b72',
    midSkyColor: '#567eb5',
    horizonColor: '#f6d2a4',
    hemiSky: '#b7cde8',
    hemiGround: '#5f6f8e',
    hemiIntensity: 0.8,
    fogColor: '#cfbca8',
    fogNear: 380,
    fogFar: 3800,
    cloudSeaTop: '#ffe4c4',
    cloudSeaBottom: '#6f6c88',
    cloudSeaOpacity: 0.95,
    auroraStrength: 0.14,
    nebulaStrength: 0.22,
    starStrength: 0.16,
    moonStrength: 0.3,
    headlampStrength: 0,
    snowShadowTint: '#6588c2',
    glintColor: '#ffe3b3',
    glintIntensity: 1.35,
    bloomStrength: 0.36,
    exposure: 1.08,
  },
  sunset: {
    id: 'sunset',
    label: '落日熔金',
    shortLabel: '日落',
    clockMin: 1110,
    sunDir: sunVec(-0.42, 0.042),
    sunElevRad: 0.042,
    sunColor: '#ff9a52',
    sunIntensity: 1.9,
    discColor: '#ffcf86',
    zenithColor: '#131d47',
    midSkyColor: '#4e3c6b',
    horizonColor: '#f59c62',
    hemiSky: '#7c70a8',
    hemiGround: '#3d3759',
    hemiIntensity: 0.68,
    fogColor: '#8d6473',
    fogNear: 300,
    fogFar: 2700,
    cloudSeaTop: '#f8ad78',
    cloudSeaBottom: '#43385c',
    cloudSeaOpacity: 0.96,
    auroraStrength: 0.22,
    nebulaStrength: 0.32,
    starStrength: 0.34,
    moonStrength: 0.55,
    headlampStrength: 0.15,
    snowShadowTint: '#555d94',
    glintColor: '#ffba73',
    glintIntensity: 1.45,
    bloomStrength: 0.44,
    exposure: 1.06,
  },
  dusk: {
    id: 'dusk',
    label: '暮色蓝调',
    shortLabel: '黄昏',
    clockMin: 1220,
    sunDir: sunVec(-0.46, -0.025),
    sunElevRad: -0.025,
    sunColor: '#e87958',
    sunIntensity: 0.95,
    discColor: '#ffa87a',
    zenithColor: '#090e26',
    midSkyColor: '#1e2752',
    horizonColor: '#7c4c63',
    hemiSky: '#4f6299',
    hemiGround: '#1e2742',
    hemiIntensity: 0.65,
    fogColor: '#313757',
    fogNear: 240,
    fogFar: 2400,
    cloudSeaTop: '#7e6c8c',
    cloudSeaBottom: '#1c223b',
    cloudSeaOpacity: 0.95,
    auroraStrength: 0.62,
    nebulaStrength: 0.68,
    starStrength: 0.78,
    moonStrength: 0.85,
    headlampStrength: 0.65,
    snowShadowTint: '#364473',
    glintColor: '#c7d2fe',
    glintIntensity: 0.85,
    bloomStrength: 0.46,
    exposure: 1.02,
  },
  night: {
    id: 'night',
    label: '极光夜滑',
    shortLabel: '夜晚',
    clockMin: 1425,
    sunDir: sunVec(0.32, 0.28), // Moonlight key light
    sunElevRad: -0.18,
    sunColor: '#9fc5ff',
    sunIntensity: 0.82,
    discColor: '#e2eeff',
    zenithColor: '#030612',
    midSkyColor: '#0a142e',
    horizonColor: '#1c2d4f',
    hemiSky: '#2e497a',
    hemiGround: '#0e1629',
    hemiIntensity: 0.58,
    fogColor: '#0e1930',
    fogNear: 200,
    fogFar: 2100,
    cloudSeaTop: '#2b3b5e',
    cloudSeaBottom: '#0b1224',
    cloudSeaOpacity: 0.96,
    auroraStrength: 1.0,
    nebulaStrength: 0.95,
    starStrength: 1.0,
    moonStrength: 1.0,
    headlampStrength: 1.0,
    snowShadowTint: '#1f335c',
    glintColor: '#bae6fd',
    glintIntensity: 0.75,
    bloomStrength: 0.5,
    exposure: 1.0,
  },
  dawn: {
    id: 'dawn',
    label: '微光破晓',
    shortLabel: '黎明',
    clockMin: 299,
    sunDir: sunVec(0.45, -0.015),
    sunElevRad: -0.015,
    sunColor: '#f6a89c',
    sunIntensity: 1.05,
    discColor: '#ffd4be',
    zenithColor: '#0d183b',
    midSkyColor: '#2d3b6e',
    horizonColor: '#ad7a91',
    hemiSky: '#6e7db5',
    hemiGround: '#2b3654',
    hemiIntensity: 0.72,
    fogColor: '#4e5575',
    fogNear: 260,
    fogFar: 2500,
    cloudSeaTop: '#c4a1b5',
    cloudSeaBottom: '#2b3659',
    cloudSeaOpacity: 0.95,
    auroraStrength: 0.45,
    nebulaStrength: 0.52,
    starStrength: 0.6,
    moonStrength: 0.65,
    headlampStrength: 0.45,
    snowShadowTint: '#46588c',
    glintColor: '#fbcfe8',
    glintIntensity: 0.95,
    bloomStrength: 0.4,
    exposure: 1.04,
  },
  sunrise: {
    id: 'sunrise',
    label: '日照金山',
    shortLabel: '日出',
    clockMin: 360,
    sunDir: sunVec(0.38, 0.068),
    sunElevRad: 0.068,
    sunColor: '#ffc685',
    sunIntensity: 1.92,
    discColor: '#fff2cc',
    zenithColor: '#19356e',
    midSkyColor: '#567eb8',
    horizonColor: '#ffd1a8',
    hemiSky: '#a8c6ed',
    hemiGround: '#596b8f',
    hemiIntensity: 0.82,
    fogColor: '#d9c2b2',
    fogNear: 320,
    fogFar: 2900,
    cloudSeaTop: '#ffe3c9',
    cloudSeaBottom: '#5c6b94',
    cloudSeaOpacity: 0.95,
    auroraStrength: 0.12,
    nebulaStrength: 0.18,
    starStrength: 0.14,
    moonStrength: 0.25,
    headlampStrength: 0,
    snowShadowTint: '#5e7fba',
    glintColor: '#ffe4b5',
    glintIntensity: 1.35,
    bloomStrength: 0.38,
    exposure: 1.08,
  },
};

export const SKY_THEME_ORDER: SkyThemeId[] = [
  'day',
  'golden',
  'sunset',
  'dusk',
  'night',
  'dawn',
  'sunrise',
];

const KEYFRAMES: SkyThemeConfig[] = [
  SKY_THEMES.dawn,
  SKY_THEMES.sunrise,
  SKY_THEMES.day,
  SKY_THEMES.golden,
  SKY_THEMES.sunset,
  SKY_THEMES.dusk,
  SKY_THEMES.night,
].sort((a, b) => a.clockMin - b.clockMin);

const tmpC1 = new THREE.Color();
const tmpC2 = new THREE.Color();
function lerpHex(a: string, b: string, t: number): string {
  tmpC1.set(a);
  tmpC2.set(b);
  tmpC1.lerp(tmpC2, t);
  return `#${tmpC1.getHexString()}`;
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Smoothly samples interpolated atmospheric theme along 1440-minute mountain clock */
export function sampleCycleTheme(clockMinutes: number): SkyThemeConfig {
  const m = ((clockMinutes % 1440) + 1440) % 1440;
  let a = KEYFRAMES[KEYFRAMES.length - 1];
  let b = KEYFRAMES[0];
  let t = 0;

  for (let i = 0; i < KEYFRAMES.length; i++) {
    const cur = KEYFRAMES[i];
    const nxt = KEYFRAMES[(i + 1) % KEYFRAMES.length];
    const cMin = cur.clockMin;
    const nMin = nxt.clockMin <= cMin ? nxt.clockMin + 1440 : nxt.clockMin;
    const checkM = m < cMin ? m + 1440 : m;
    if (checkM >= cMin && checkM <= nMin) {
      a = cur;
      b = nxt;
      t = (checkM - cMin) / Math.max(1, nMin - cMin);
      break;
    }
  }

  const sd = new THREE.Vector3(...a.sunDir)
    .lerp(new THREE.Vector3(...b.sunDir), t)
    .normalize();

  return {
    id: t < 0.5 ? a.id : b.id,
    label: t < 0.5 ? a.label : b.label,
    shortLabel: t < 0.5 ? a.shortLabel : b.shortLabel,
    clockMin: m,
    sunDir: [sd.x, sd.y, sd.z],
    sunElevRad: lerpNum(a.sunElevRad, b.sunElevRad, t),
    sunColor: lerpHex(a.sunColor, b.sunColor, t),
    sunIntensity: lerpNum(a.sunIntensity, b.sunIntensity, t),
    discColor: lerpHex(a.discColor, b.discColor, t),
    zenithColor: lerpHex(a.zenithColor, b.zenithColor, t),
    midSkyColor: lerpHex(a.midSkyColor, b.midSkyColor, t),
    horizonColor: lerpHex(a.horizonColor, b.horizonColor, t),
    hemiSky: lerpHex(a.hemiSky, b.hemiSky, t),
    hemiGround: lerpHex(a.hemiGround, b.hemiGround, t),
    hemiIntensity: lerpNum(a.hemiIntensity, b.hemiIntensity, t),
    fogColor: lerpHex(a.fogColor, b.fogColor, t),
    fogNear: lerpNum(a.fogNear, b.fogNear, t),
    fogFar: lerpNum(a.fogFar, b.fogFar, t),
    cloudSeaTop: lerpHex(a.cloudSeaTop, b.cloudSeaTop, t),
    cloudSeaBottom: lerpHex(a.cloudSeaBottom, b.cloudSeaBottom, t),
    cloudSeaOpacity: lerpNum(a.cloudSeaOpacity, b.cloudSeaOpacity, t),
    auroraStrength: lerpNum(a.auroraStrength, b.auroraStrength, t),
    nebulaStrength: lerpNum(a.nebulaStrength, b.nebulaStrength, t),
    starStrength: lerpNum(a.starStrength, b.starStrength, t),
    moonStrength: lerpNum(a.moonStrength, b.moonStrength, t),
    headlampStrength: lerpNum(a.headlampStrength, b.headlampStrength, t),
    snowShadowTint: lerpHex(a.snowShadowTint, b.snowShadowTint, t),
    glintColor: lerpHex(a.glintColor, b.glintColor, t),
    glintIntensity: lerpNum(a.glintIntensity, b.glintIntensity, t),
    bloomStrength: lerpNum(a.bloomStrength, b.bloomStrength, t),
    exposure: lerpNum(a.exposure, b.exposure, t),
  };
}
