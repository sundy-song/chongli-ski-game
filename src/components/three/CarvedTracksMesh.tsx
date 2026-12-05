import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { sampleLocalY } from '../../three/thaiwooTerrain';

export interface CarvedTracksMeshProps {
  discipline: 'ski' | 'snowboard';
  runNonce: number;
  trackerRef: React.MutableRefObject<{
    x: number;
    z: number;
    yaw: number;
    lean: number;
    skidIntensity?: number;
    airborne: boolean;
    speedMps: number;
  }>;
  shadowTint: string;
}

const MAX_SEGMENTS = 380;

interface RingTrack {
  geo: THREE.BufferGeometry;
  posArr: Float32Array;
  colArr: Float32Array;
  head: number;
  count: number;
  lastX: number;
  lastZ: number;
  hasLast: boolean;
}

function createRingTrack(): RingTrack {
  const verts = (MAX_SEGMENTS + 1) * 2;
  const posArr = new Float32Array(verts * 3);
  const normArr = new Float32Array(verts * 3);
  for (let i = 0; i < verts; i++) {
    normArr[i * 3 + 1] = 1;
  }
  const colArr = new Float32Array(verts * 3);
  const indices: number[] = [];
  for (let i = 0; i < MAX_SEGMENTS; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, c, b);
    indices.push(b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  geo.setIndex(indices);
  geo.setDrawRange(0, 0);
  return {
    geo,
    posArr,
    colArr,
    head: 0,
    count: 0,
    lastX: 0,
    lastZ: 0,
    hasLast: false,
  };
}

function pushTrackSample(
  tr: RingTrack,
  wx: number,
  wz: number,
  rx: number,
  rz: number,
  halfWidth: number,
  grooveCol: THREE.Color,
  bermCol: THREE.Color
): void {
  const idx = tr.head * 2 * 3;
  const lx = wx - rx * halfWidth;
  const lz = wz - rz * halfWidth;
  const rrx = wx + rx * halfWidth;
  const rrz = wz + rz * halfWidth;

  const ly = sampleLocalY(lx, lz) + 0.045;
  const ry = sampleLocalY(rrx, rrz) + 0.045;

  tr.posArr[idx] = lx;
  tr.posArr[idx + 1] = ly;
  tr.posArr[idx + 2] = lz;

  tr.posArr[idx + 3] = rrx;
  tr.posArr[idx + 4] = ry;
  tr.posArr[idx + 5] = rrz;

  // Center/trough tint vs outer sunlit snow berm
  const mixL = grooveCol;
  const mixR = bermCol;
  tr.colArr[idx] = mixL.r;
  tr.colArr[idx + 1] = mixL.g;
  tr.colArr[idx + 2] = mixL.b;
  tr.colArr[idx + 3] = mixR.r;
  tr.colArr[idx + 4] = mixR.g;
  tr.colArr[idx + 5] = mixR.b;

  tr.head++;
  if (tr.head >= MAX_SEGMENTS) tr.head = MAX_SEGMENTS;
  tr.count = Math.min(MAX_SEGMENTS - 1, tr.head - 1);

  tr.geo.attributes.position.needsUpdate = true;
  tr.geo.attributes.color.needsUpdate = true;
  tr.geo.setDrawRange(0, Math.max(0, tr.count * 6));
}

/**
 * Dynamic ring-buffer carved ski & snowboard trench trails on Thaiwoo DEM snow
 */
export const CarvedTracksMesh: React.FC<CarvedTracksMeshProps> = ({
  discipline,
  runNonce,
  trackerRef,
  shadowTint,
}) => {
  const tracks = useMemo(() => [createRingTrack(), createRingTrack()], []);
  const grooveCol = useRef(new THREE.Color(shadowTint));
  const bermCol = useRef(new THREE.Color(shadowTint));

  useEffect(() => {
    grooveCol.current.set(shadowTint).multiplyScalar(0.56);
    bermCol.current.set(shadowTint).multiplyScalar(0.88);
  }, [shadowTint]);

  useEffect(() => {
    for (const tr of tracks) {
      tr.head = 0;
      tr.count = 0;
      tr.hasLast = false;
      tr.geo.setDrawRange(0, 0);
    }
  }, [runNonce, discipline, tracks]);

  useFrame(() => {
    const p = trackerRef.current;
    if (p.airborne || p.speedMps < 1.2) {
      // Break strip when jumping so airborne paths don't string across sky
      tracks[0].hasLast = false;
      tracks[1].hasLast = false;
      return;
    }

    const fwdX = Math.sin(p.yaw);
    const fwdZ = Math.cos(p.yaw);
    const rx = fwdZ;
    const rz = -fwdX;

    const mainTr = tracks[0];
    if (mainTr.hasLast) {
      const dist = Math.hypot(p.x - mainTr.lastX, p.z - mainTr.lastZ);
      if (dist < 0.75) return;
      if (dist > 14 && mainTr.head > 1) {
        // Skip connecting long jump gap by dropping zero-width seam
        pushTrackSample(
          mainTr,
          p.x,
          p.z,
          rx,
          rz,
          0.001,
          grooveCol.current,
          bermCol.current
        );
      }
    }

    if (discipline === 'snowboard') {
      if (tracks[0].head >= MAX_SEGMENTS - 2) {
        // Shift buffer left cleanly when full
        tracks[0].posArr.copyWithin(0, 6);
        tracks[0].colArr.copyWithin(0, 6);
        tracks[0].head = MAX_SEGMENTS - 2;
      }
      const skidW = (p.skidIntensity ?? 0) * 0.42;
      const width = 0.14 + Math.min(0.14, Math.abs(p.lean) * 0.14) + skidW;
      pushTrackSample(
        tracks[0],
        p.x,
        p.z,
        rx,
        rz,
        width,
        grooveCol.current,
        bermCol.current
      );
      tracks[0].lastX = p.x;
      tracks[0].lastZ = p.z;
      tracks[0].hasLast = true;
    } else {
      for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
        const side = sideIdx === 0 ? -0.155 : 0.155;
        const tr = tracks[sideIdx];
        if (tr.head >= MAX_SEGMENTS - 2) {
          tr.posArr.copyWithin(0, 6);
          tr.colArr.copyWithin(0, 6);
          tr.head = MAX_SEGMENTS - 2;
        }
        pushTrackSample(
          tr,
          p.x + rx * side,
          p.z + rz * side,
          rx,
          rz,
          0.068,
          grooveCol.current,
          bermCol.current
        );
        tr.lastX = p.x;
        tr.lastZ = p.z;
        tr.hasLast = true;
      }
    }
  });

  return (
    <group>
      <mesh geometry={tracks[0].geo} frustumCulled={false}>
        <meshBasicMaterial
          vertexColors
          transparent
          opacity={0.26}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-1}
          side={THREE.DoubleSide}
        />
      </mesh>
      {discipline === 'ski' && (
        <mesh geometry={tracks[1].geo} frustumCulled={false}>
          <meshBasicMaterial
            vertexColors
            transparent
            opacity={0.26}
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-1}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
    </group>
  );
};
