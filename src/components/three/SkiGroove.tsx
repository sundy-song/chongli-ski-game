import React, { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export interface GrooveSample {
  x: number;
  y: number;
  z: number;
  yaw: number;
  depth: number;
}

const MAX = 72;

/** Two fading grooves. Deeper samples are wider, so a slow press leaves a clearer trench. */
export const SkiGroove: React.FC<{
  samples: React.MutableRefObject<GrooveSample[]>;
}> = ({ samples }) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX * 2 * 6 * 3), 3));
    g.setDrawRange(0, 0);
    return g;
  }, []);

  useFrame(() => {
    const pts = samples.current;
    const attr = geo.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    let n = 0;
    const write = (x: number, y: number, z: number) => {
      arr[n++] = x;
      arr[n++] = y;
      arr[n++] = z;
    };
    for (let i = 0; i < pts.length - 1 && i < MAX - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      for (const side of [-1, 1]) {
        const spanA = 0.04 + a.depth * 0.025;
        const spanB = 0.04 + b.depth * 0.025;
        const off = side * 0.17;
        const rax = Math.cos(a.yaw);
        const raz = -Math.sin(a.yaw);
        const rbx = Math.cos(b.yaw);
        const rbz = -Math.sin(b.yaw);
        const yA = a.y + 0.1;
        const yB = b.y + 0.1;
        write(a.x + rax * (off - spanA), yA, a.z + raz * (off - spanA));
        write(a.x + rax * (off + spanA), yA, a.z + raz * (off + spanA));
        write(b.x + rbx * (off - spanB), yB, b.z + rbz * (off - spanB));
        write(a.x + rax * (off + spanA), yA, a.z + raz * (off + spanA));
        write(b.x + rbx * (off + spanB), yB, b.z + rbz * (off + spanB));
        write(b.x + rbx * (off - spanB), yB, b.z + rbz * (off - spanB));
      }
    }
    attr.needsUpdate = true;
    geo.setDrawRange(0, n / 3);
    geo.computeBoundingSphere();
  });

  return (
    <mesh geometry={geo} frustumCulled={false}>
      <meshBasicMaterial color="#24384a" transparent opacity={0.92} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  );
};
