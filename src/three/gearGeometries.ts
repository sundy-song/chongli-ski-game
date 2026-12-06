import * as THREE from 'three';
import type { GearSilhouette } from '../types';

const geometryCache = new Map<string, THREE.BufferGeometry>();

function normalizeTopPlanarUvs(geo: THREE.BufferGeometry): void {
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  if (!bb) return;
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (!uv) return;
  const spanX = Math.max(0.001, bb.max.x - bb.min.x);
  const spanZ = Math.max(0.001, bb.max.z - bb.min.z);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const u = (x - bb.min.x) / spanX;
    const v = 1 - (z - bb.min.z) / spanZ;
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
}

/**
 * 5大版型高精雕刻单板几何体（正统燕尾/方向性/宽短鲸/双向对称/竞技刻刀），带归一化板面UV
 */
export function getSnowboardGeometry(
  silhouette: GearSilhouette | undefined,
  length = 1.56,
  width = 0.26
): THREE.BufferGeometry {
  const type =
    silhouette === 'swallowtail_powder' ||
    silhouette === 'directional_freeride' ||
    silhouette === 'volume_shifted' ||
    silhouette === 'alpine_carver'
      ? silhouette
      : 'true_twin';
  const key = `sb:${type}:${length.toFixed(2)}:${width.toFixed(3)}`;
  const cached = geometryCache.get(key);
  if (cached) return cached;

  const shape = new THREE.Shape();
  const halfW = width * 0.5;
  const waistW =
    type === 'alpine_carver'
      ? halfW * 0.78
      : type === 'volume_shifted'
      ? halfW * 0.91
      : halfW * 0.85;
  const halfL = length * 0.5;

  if (type === 'swallowtail_powder') {
    const noseSpan = halfL * 0.68;
    const tailSpan = halfL * 0.68;
    const notchDepth = halfL * 0.24;
    shape.moveTo(-waistW, 0);
    // Pointed wide floaty powder nose at +Y (becomes +Z or -Z after rotateX)
    shape.quadraticCurveTo(-halfW * 1.06, noseSpan * 0.65, -halfW * 1.02, noseSpan);
    shape.bezierCurveTo(-halfW * 0.85, halfL * 0.96, -halfW * 0.28, halfL * 1.06, 0, halfL * 1.07);
    shape.bezierCurveTo(halfW * 0.28, halfL * 1.06, halfW * 0.85, halfL * 0.96, halfW * 1.02, noseSpan);
    shape.quadraticCurveTo(halfW * 1.06, noseSpan * 0.65, waistW, 0);
    // Swallowtail prongs + unmistakable deep V notch at tail
    shape.quadraticCurveTo(halfW * 0.96, -tailSpan * 0.7, halfW * 0.86, -halfL);
    shape.lineTo(halfW * 0.56, -halfL * 1.02);
    shape.lineTo(0, -halfL + notchDepth);
    shape.lineTo(-halfW * 0.56, -halfL * 1.02);
    shape.lineTo(-halfW * 0.86, -halfL);
    shape.quadraticCurveTo(-halfW * 0.96, -tailSpan * 0.7, -waistW, 0);
  } else if (type === 'alpine_carver') {
    const strait = halfL * 0.78;
    shape.moveTo(-waistW, 0);
    shape.quadraticCurveTo(-halfW, strait * 0.7, -halfW * 0.95, strait);
    shape.lineTo(-halfW * 0.58, halfL);
    shape.lineTo(halfW * 0.58, halfL);
    shape.lineTo(halfW * 0.95, strait);
    shape.quadraticCurveTo(halfW, strait * 0.7, waistW, 0);
    shape.quadraticCurveTo(halfW * 0.92, -strait * 0.75, halfW * 0.76, -halfL);
    shape.lineTo(-halfW * 0.76, -halfL);
    shape.quadraticCurveTo(-halfW * 0.92, -strait * 0.75, -waistW, 0);
  } else if (type === 'volume_shifted') {
    const stub = halfL * 0.62;
    const tip = halfL * 0.92;
    shape.moveTo(-waistW, 0);
    shape.quadraticCurveTo(-halfW * 1.08, stub * 0.65, -halfW * 1.04, stub);
    shape.lineTo(-halfW * 0.54, tip);
    shape.lineTo(halfW * 0.54, tip);
    shape.lineTo(halfW * 1.04, stub);
    shape.quadraticCurveTo(halfW * 1.08, stub * 0.65, waistW, 0);
    shape.quadraticCurveTo(halfW * 1.0, -stub * 0.65, halfW * 0.94, -stub);
    shape.lineTo(halfW * 0.58, -tip * 0.94);
    shape.lineTo(-halfW * 0.58, -tip * 0.94);
    shape.lineTo(-halfW * 0.94, -stub);
    shape.quadraticCurveTo(-halfW * 1.0, -stub * 0.65, -waistW, 0);
  } else if (type === 'directional_freeride') {
    const noseStraight = halfL * 0.68;
    const tailStraight = halfL * 0.66;
    shape.moveTo(-waistW, 0);
    shape.quadraticCurveTo(-halfW * 1.03, noseStraight * 0.65, -halfW * 1.0, noseStraight);
    shape.absarc(0, noseStraight, halfW * 1.0, Math.PI, 0, true);
    shape.quadraticCurveTo(halfW * 1.03, noseStraight * 0.65, waistW, 0);
    shape.quadraticCurveTo(halfW * 0.95, -tailStraight * 0.65, halfW * 0.92, -tailStraight);
    shape.absarc(0, -tailStraight, halfW * 0.92, 0, Math.PI, true);
    shape.quadraticCurveTo(-halfW * 0.95, -tailStraight * 0.65, -waistW, 0);
  } else {
    // Symmetric True Twin
    const straightHalf = halfL * 0.68;
    shape.moveTo(-waistW, 0);
    shape.quadraticCurveTo(-halfW, straightHalf * 0.65, -halfW, straightHalf);
    shape.absarc(0, straightHalf, halfW, Math.PI, 0, true);
    shape.quadraticCurveTo(halfW, straightHalf * 0.65, waistW, 0);
    shape.quadraticCurveTo(halfW, -straightHalf * 0.65, halfW, -straightHalf);
    shape.absarc(0, -straightHalf, halfW, 0, Math.PI, true);
    shape.quadraticCurveTo(-halfW, -straightHalf * 0.65, -waistW, 0);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.015,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 18,
  });
  geo.center();
  geo.rotateX(-Math.PI / 2);
  normalizeTopPlanarUvs(geo);

  // Subtle tip & tail rocker curl
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    const absZ = Math.abs(z);
    if (absZ > length * 0.31) {
      const t = (absZ - length * 0.31) / (length * 0.19);
      const lift = type === 'swallowtail_powder' && z > 0 ? 0.072 : 0.052;
      pos.setY(i, pos.getY(i) + Math.min(1.3, t * t) * lift);
    }
  }
  geo.computeVertexNormals();
  geometryCache.set(key, geo);
  return geo;
}

/**
 * 4大版型双板几何体（竞技小回转/全能全山/双翘公园/胖腰粉雪），带归一化UV与钢刃倒角
 */
export function getSkiGeometry(
  silhouette: GearSilhouette | undefined,
  length = 1.66,
  baseWidth = 0.11
): THREE.BufferGeometry {
  const type =
    silhouette === 'race_slalom' ||
    silhouette === 'twin_tip_park' ||
    silhouette === 'powder_fat'
      ? silhouette
      : 'all_mountain';
  const key = `sk:${type}:${length.toFixed(2)}:${baseWidth.toFixed(3)}`;
  const cached = geometryCache.get(key);
  if (cached) return cached;

  const wMul =
    type === 'powder_fat' ? 1.24 : type === 'race_slalom' ? 0.92 : type === 'twin_tip_park' ? 1.06 : 1.0;
  const halfW = baseWidth * wMul * 0.5;
  const waistW = type === 'race_slalom' ? halfW * 0.72 : halfW * 0.82;
  const halfL = length * 0.5;

  const shape = new THREE.Shape();
  shape.moveTo(-waistW, 0);
  shape.quadraticCurveTo(-halfW * 1.05, halfL * 0.56, -halfW * 1.08, halfL * 0.84);
  shape.quadraticCurveTo(-halfW * 0.82, halfL, 0, halfL + (type === 'powder_fat' ? 0.075 : 0.055));
  shape.quadraticCurveTo(halfW * 0.82, halfL, halfW * 1.08, halfL * 0.84);
  shape.quadraticCurveTo(halfW * 1.05, halfL * 0.56, waistW, 0);

  if (type === 'twin_tip_park') {
    shape.quadraticCurveTo(halfW * 1.02, -halfL * 0.56, halfW * 1.02, -halfL * 0.84);
    shape.quadraticCurveTo(halfW * 0.78, -halfL, 0, -halfL - 0.045);
    shape.quadraticCurveTo(-halfW * 0.78, -halfL, -halfW * 1.02, -halfL * 0.84);
    shape.quadraticCurveTo(-halfW * 1.02, -halfL * 0.56, -waistW, 0);
  } else {
    const tailHalfW = type === 'race_slalom' ? halfW * 0.88 : halfW * 0.92;
    shape.quadraticCurveTo(tailHalfW, -halfL * 0.62, tailHalfW * 0.94, -halfL * 0.93);
    shape.quadraticCurveTo(0, -halfL - 0.015, -tailHalfW * 0.94, -halfL * 0.93);
    shape.quadraticCurveTo(-tailHalfW, -halfL * 0.62, -waistW, 0);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geo.center();
  geo.rotateX(-Math.PI / 2);
  normalizeTopPlanarUvs(geo);

  // Authentic nose & tail tip rocker (Note: tip faces -Z in RealisticRiderModel vs +Z on canvas rotate, symmetric curvature handles cleanly)
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    const nz = z / halfL;
    let rocker = 0;
    if (nz < -0.72) {
      const t = (-0.72 - nz) / 0.28;
      rocker = t * t * (type === 'powder_fat' ? 0.095 : 0.075);
    } else if (nz > 0.76) {
      const t = (nz - 0.76) / 0.24;
      rocker = t * t * (type === 'twin_tip_park' ? 0.068 : 0.032);
    }
    pos.setY(i, pos.getY(i) + rocker);
  }
  geo.computeVertexNormals();
  geometryCache.set(key, geo);
  return geo;
}

/**
 * 5大版型滑雪头盔外壳（雕刻耳部减切弧 + 空气导流脊背）
 */
export function getHelmetShellGeometry(silhouette: GearSilhouette | undefined): THREE.BufferGeometry {
  const type =
    silhouette === 'brim_park' ||
    silhouette === 'visor_shield' ||
    silhouette === 'fis_race' ||
    silhouette === 'backcountry_light'
      ? silhouette
      : 'aero_vent';
  const key = `hm:${type}`;
  const cached = geometryCache.get(key);
  if (cached) return cached;

  const arcLen = type === 'fis_race' ? Math.PI * 0.72 : Math.PI * 0.525;
  const geo = new THREE.SphereGeometry(0.148, 32, 24, 0, Math.PI * 2, 0, arcLen);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Sleek oval alpine shell proportion + subtle rear spoiler elongation
    x *= 0.99;
    y *= 0.93;
    z *= 1.07;

    if (z > 0.02 && y < 0.06) {
      z += (1 - Math.abs(x) / 0.15) * 0.014;
    }

    // Dual subtle longitudinal aerodynamic channels for aero_vent
    if (type === 'aero_vent' && y > 0.06 && Math.abs(Math.abs(x) - 0.036) < 0.018) {
      y -= 0.0045;
    }

    // Subtle ear-cut arch clearance on non-FIS helmets
    if (type !== 'fis_race' && Math.abs(x) > 0.115 && y < -0.02 && Math.abs(z) < 0.065) {
      y += 0.014;
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  geometryCache.set(key, geo);
  return geo;
}

/**
 * 3大曲率防风雪镜镜片网格（自带精准鼻梁拱形镂空缺口，杜绝方块生硬感）
 */
export function getGoggleLensGeometry(
  shape: 'spherical' | 'cylindrical' | 'toric'
): THREE.BufferGeometry {
  const key = `gg-lens:${shape}`;
  const cached = geometryCache.get(key);
  if (cached) return cached;

  const segU = 28;
  const segV = 14;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const halfW = 0.092;
  const halfH = shape === 'spherical' ? 0.044 : shape === 'toric' ? 0.042 : 0.038;
  const wrapAngle = shape === 'spherical' ? 0.88 : shape === 'toric' ? 0.84 : 0.82;
  const vertCurve = shape === 'spherical' ? 0.016 : shape === 'toric' ? 0.010 : 0.002;

  for (let iv = 0; iv <= segV; iv++) {
    const tv = iv / segV; // 0 (bottom) .. 1 (top)
    const nv = tv * 2 - 1; // -1 .. +1
    for (let iu = 0; iu <= segU; iu++) {
      const tu = iu / segU; // 0 (left) .. 1 (right)
      const nu = tu * 2 - 1; // -1 .. +1

      const theta = nu * wrapAngle;
      const x = Math.sin(theta) * (halfW / Math.sin(wrapAngle));

      // Rounded frame corners & unmistakable anatomical nose-bridge cutout
      const cornerDrop = Math.pow(Math.max(0, Math.abs(nu) - 0.55) / 0.45, 2) * 0.22;
      const noseArch = Math.exp(-Math.pow(nu / 0.24, 2)) * 0.46;

      const yTop = (1 - cornerDrop * 0.55) * halfH;
      const yBot = (-1 + cornerDrop * 0.5 + noseArch) * halfH;
      const y = THREE.MathUtils.lerp(yBot, yTop, tv);

      // Wrap around front face arc (+Z local before mirror/rotation)
      const rHoriz = halfW / Math.sin(wrapAngle);
      const zHoriz = (Math.cos(theta) - Math.cos(wrapAngle)) * rHoriz * 0.42;
      const zVert = (1 - nv * nv) * vertCurve;
      const z = zHoriz + zVert;

      positions.push(x, y, z);
      uvs.push(tu, tv);
    }
  }

  const stride = segU + 1;
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * stride + iu;
      const b = iv * stride + iu + 1;
      const c = (iv + 1) * stride + iu;
      const d = (iv + 1) * stride + iu + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geometryCache.set(key, geo);
  return geo;
}

/**
 * 雪杖杆身几何（支持标准直杖与竞速大回转 S 型空气动力学弯杖）
 */
export function getPoleShaftGeometry(length: number, curved: boolean): THREE.BufferGeometry {
  const key = `pole:${curved ? 'gs' : 'st'}:${length.toFixed(2)}`;
  const cached = geometryCache.get(key);
  if (cached) return cached;

  if (!curved) {
    const geo = new THREE.CylinderGeometry(0.0085, 0.0062, length, 12);
    geo.translate(0, -length * 0.5, 0);
    geometryCache.set(key, geo);
    return geo;
  }

  // Authentic Giant Slalom aerodynamic S-bend shaft via CatmullRomCurve3
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, -length * 0.2, 0.008),
    new THREE.Vector3(0, -length * 0.45, 0.044),
    new THREE.Vector3(0, -length * 0.72, 0.022),
    new THREE.Vector3(0, -length, 0),
  ]);
  const geo = new THREE.TubeGeometry(curve, 24, 0.0076, 10, false);
  geometryCache.set(key, geo);
  return geo;
}
