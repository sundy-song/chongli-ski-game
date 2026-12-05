import React, { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { GRID, GRID_SPAN_X, GRID_SPAN_Z, sampleElevation, BASE_ELEVATION } from '../../three/thaiwooTerrain';

function buildField() {
  const positions: number[] = [];
  const colors: number[] = [];
  const lines: number[] = [];
  const push = (x: number, z: number, dense: boolean) => {
    const elev = sampleElevation(x, z);
    const y = (elev - BASE_ELEVATION) * 1.35;
    positions.push(x, y, z);
    const snow = (elev - GRID.minElevationM) / Math.max(1, GRID.maxElevationM - GRID.minElevationM);
    const c = dense ? 0.72 + snow * 0.28 : 0.28 + snow * 0.25;
    colors.push(c * 0.85, c * 0.92, c);
    return { x, y, z };
  };

  const cells: { x: number; y: number; z: number }[][] = [];
  const n = 36;
  for (let iz = 0; iz <= n; iz++) {
    const row: { x: number; y: number; z: number }[] = [];
    for (let ix = 0; ix <= n; ix++) {
      const u = ix / n;
      const v = iz / n;
      const edge = Math.min(u, v, 1 - u, 1 - v);
      const dense = edge > 0.18;
      if (!dense && (ix + iz) % 2 === 1) {
        row.push({ x: NaN, y: 0, z: 0 });
        continue;
      }
      const x = GRID.minX + u * GRID_SPAN_X;
      const z = GRID.minZ + v * GRID_SPAN_Z;
      row.push(push(x, z, dense));
    }
    cells.push(row);
  }
  for (let iz = 0; iz < n; iz++) {
    for (let ix = 0; ix < n; ix++) {
      const a = cells[iz][ix];
      const b = cells[iz][ix + 1];
      const c = cells[iz + 1][ix];
      if (Number.isFinite(a.x) && Number.isFinite(b.x)) lines.push(a.x, a.y, a.z, b.x, b.y, b.z);
      if (Number.isFinite(a.x) && Number.isFinite(c.x)) lines.push(a.x, a.y, a.z, c.x, c.y, c.z);
    }
  }
  return {
    points: new Float32Array(positions),
    pointColors: new Float32Array(colors),
    lines: new Float32Array(lines),
  };
}

const Field: React.FC = () => {
  const field = useMemo(() => buildField(), []);
  const pointGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(field.points, 3));
    g.setAttribute('color', new THREE.BufferAttribute(field.pointColors, 3));
    g.computeBoundingSphere();
    return g;
  }, [field]);
  const lineGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(field.lines, 3));
    g.computeBoundingSphere();
    return g;
  }, [field]);
  const center = pointGeo.boundingSphere?.center ?? new THREE.Vector3();

  return (
    <group position={[-center.x, -center.y * 0.4, -center.z]}>
      <points geometry={pointGeo}>
        <pointsMaterial size={7} vertexColors sizeAttenuation={false} />
      </points>
      <lineSegments geometry={lineGeo}>
        <lineBasicMaterial color="#8ea4b8" transparent opacity={0.35} />
      </lineSegments>
    </group>
  );
};

export const TerrainAtlas: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <div className="absolute inset-0 bg-[#070b10] text-[#e7eef5]">
    <Canvas camera={{ position: [0, 900, 1400], fov: 42, near: 1, far: 8000 }} className="absolute inset-0">
      <color attach="background" args={['#070b10']} />
      <Field />
      <OrbitControls enablePan autoRotate autoRotateSpeed={0.35} />
    </Canvas>
    <div className="absolute top-8 left-8 z-10 max-w-md pointer-events-none">
      <div className="text-[11px] tracking-[0.42em] text-[#d7b56a]">太舞 · 真实高程</div>
      <h2 className="mt-2 text-3xl font-serif tracking-[0.2em]">雪场网格</h2>
      <p className="mt-3 text-sm leading-relaxed text-white/70">
        用太舞 DEM 采样。主滑区点更密，外缘只留疏网，方便看出山势。
      </p>
      <div className="mt-3 text-xs text-white/50">
        {GRID.minElevationM}–{GRID.maxElevationM} m · {GRID.cols}×{GRID.rows} 源格网
      </div>
    </div>
    <button
      onClick={onBack}
      className="absolute bottom-8 left-8 z-10 border border-[#d7b56a]/70 px-5 py-2 text-sm tracking-[0.35em] text-[#f4e7c8]"
    >
      返回
    </button>
  </div>
);
