import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  BASE_ELEVATION,
  COMPILED_TRAILS,
  createThaiwooSolidSkirtGeometry,
  createThaiwooTerrainGeometry,
  DAOQU_PARK_CENTER,
  DIFFICULTY_COLOR,
  getThaiwooSurfaceTexture,
  getThaiwooTrees,
  GREAT_WALL_RIDGE_XZ,
  INBOW_PARK_CENTER,
  MOGUL_ZONE_CENTER,
  sampleLocalY,
  thaiwooMountain,
  type ThaiwooLiftData,
} from '../../three/thaiwooTerrain';

interface ThaiwooWorldMeshProps {
  mode: 'map' | 'play';
  selectedTrailId?: string;
  onSelectTrail?: (trailId: string) => void;
}

/** Instanced 3-Species Volumetric Chongli Woodland (Spruce/Pine + Golden Birch + Freeride Copper Larch) */
const InstancedForest: React.FC<{
  mode: 'map' | 'play';
  xzScale: number;
  yScale: number;
}> = ({ mode, xzScale, yScale }) => {
  const trees = useMemo(() => getThaiwooTrees(), []);
  const pines = useMemo(() => trees.filter((t) => t.species === 'pine'), [trees]);
  const birches = useMemo(() => trees.filter((t) => t.species === 'birch'), [trees]);
  const larches = useMemo(() => trees.filter((t) => t.species === 'larch'), [trees]);

  const mapTreeBoost = mode === 'map' ? 3.2 : 1.0;
  const tScale = xzScale * mapTreeBoost;

  const pineTrunkRef = useRef<THREE.InstancedMesh>(null);
  const pineLowRef = useRef<THREE.InstancedMesh>(null);
  const pineMidRef = useRef<THREE.InstancedMesh>(null);
  const pineTopRef = useRef<THREE.InstancedMesh>(null);
  const pineSnowRef = useRef<THREE.InstancedMesh>(null);

  const birchTrunkRef = useRef<THREE.InstancedMesh>(null);
  const birchLowRef = useRef<THREE.InstancedMesh>(null);
  const birchTopRef = useRef<THREE.InstancedMesh>(null);

  const larchTrunkRef = useRef<THREE.InstancedMesh>(null);
  const larchConeRef = useRef<THREE.InstancedMesh>(null);
  const larchTipRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();

    pines.forEach((t, i) => {
      const k = t.scale * tScale;
      const px = t.x * xzScale;
      const py = t.y * yScale;
      const pz = t.z * xzScale;
      const rot = (i * 1.73) % (Math.PI * 2);
      const lean = ((i % 5) - 2) * 0.045;

      dummy.position.set(px, py + 1.3 * k, pz);
      dummy.scale.set(k * (0.92 + (i % 4) * 0.06), k, k * (0.92 + (i % 3) * 0.05));
      dummy.rotation.set(lean, rot, -lean * 0.6);
      dummy.updateMatrix();
      pineTrunkRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(px, py + 2.7 * k, pz);
      dummy.rotation.set(lean, rot + 0.4, -lean * 0.4);
      dummy.scale.set(k * 1.05, k * 0.72, k * 1.05);
      dummy.updateMatrix();
      pineLowRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(px, py + 4.35 * k, pz);
      dummy.rotation.set(lean * 0.6, rot + 1.1, lean * 0.3);
      dummy.scale.set(k * 0.82, k * 0.62, k * 0.82);
      dummy.updateMatrix();
      pineMidRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(px, py + 5.7 * k, pz);
      dummy.rotation.set(0, rot + 0.2, 0);
      dummy.scale.set(k * 0.55, k * 0.5, k * 0.55);
      dummy.updateMatrix();
      pineTopRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(px, py + 3.55 * k, pz);
      dummy.rotation.set(0, rot, 0);
      dummy.scale.set(k * 0.95, k * 0.22, k * 0.95);
      dummy.updateMatrix();
      pineSnowRef.current?.setMatrixAt(i, dummy.matrix);
    });

    birches.forEach((t, i) => {
      const k = t.scale * tScale;
      const px = t.x * xzScale;
      const py = t.y * yScale;
      const pz = t.z * xzScale;
      const rot = (i * 2.19) % (Math.PI * 2);

      dummy.position.set(px, py + 2.0 * k, pz);
      dummy.scale.set(k, k, k);
      dummy.rotation.set(0, rot, 0);
      dummy.updateMatrix();
      birchTrunkRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(px, py + 4.4 * k, pz);
      dummy.scale.set(k * 1.05, k * 0.95, k * 1.05);
      dummy.updateMatrix();
      birchLowRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(px, py + 5.8 * k, pz);
      dummy.scale.set(k * 0.8, k * 0.78, k * 0.8);
      dummy.updateMatrix();
      birchTopRef.current?.setMatrixAt(i, dummy.matrix);
    });

    larches.forEach((t, i) => {
      const k = t.scale * tScale;
      const px = t.x * xzScale;
      const py = t.y * yScale;
      const pz = t.z * xzScale;
      const rot = (i * 1.37) % (Math.PI * 2);

      dummy.position.set(px, py + 1.4 * k, pz);
      dummy.scale.set(k, k, k);
      dummy.rotation.set(0, rot, 0);
      dummy.updateMatrix();
      larchTrunkRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(px, py + 4.3 * k, pz);
      dummy.updateMatrix();
      larchConeRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(px, py + 6.6 * k, pz);
      dummy.updateMatrix();
      larchTipRef.current?.setMatrixAt(i, dummy.matrix);
    });

    [
      pineTrunkRef,
      pineLowRef,
      pineMidRef,
      pineTopRef,
      pineSnowRef,
      birchTrunkRef,
      birchLowRef,
      birchTopRef,
      larchTrunkRef,
      larchConeRef,
      larchTipRef,
    ].forEach((r) => {
      if (r.current) r.current.instanceMatrix.needsUpdate = true;
    });
  }, [pines, birches, larches, xzScale, yScale, tScale]);

  return (
    <group>
      {pines.length > 0 && (
        <>
          <instancedMesh ref={pineTrunkRef} args={[undefined, undefined, pines.length]}>
            <cylinderGeometry args={[0.3, 0.45, 2.8, 5]} />
            <meshStandardMaterial color="#5c4033" roughness={0.92} />
          </instancedMesh>
          <instancedMesh ref={pineLowRef} args={[undefined, undefined, pines.length]}>
            <coneGeometry args={[3.15, 2.6, 8]} />
            <meshStandardMaterial color="#16382c" roughness={0.9} flatShading />
          </instancedMesh>
          <instancedMesh ref={pineMidRef} args={[undefined, undefined, pines.length]}>
            <coneGeometry args={[2.35, 2.3, 8]} />
            <meshStandardMaterial color="#1f4d3c" roughness={0.86} flatShading />
          </instancedMesh>
          <instancedMesh ref={pineTopRef} args={[undefined, undefined, pines.length]}>
            <coneGeometry args={[1.35, 1.8, 7]} />
            <meshStandardMaterial color="#e4edf4" roughness={0.58} flatShading />
          </instancedMesh>
          <instancedMesh ref={pineSnowRef} args={[undefined, undefined, pines.length]}>
            <coneGeometry args={[2.7, 0.7, 8]} />
            <meshStandardMaterial color="#f4f7fb" roughness={0.55} flatShading />
          </instancedMesh>
        </>
      )}

      {birches.length > 0 && (
        <>
          <instancedMesh ref={birchTrunkRef} args={[undefined, undefined, birches.length]}>
            <cylinderGeometry args={[0.2, 0.3, 4.0, 5]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.82} />
          </instancedMesh>
          <instancedMesh ref={birchLowRef} args={[undefined, undefined, birches.length]}>
            <dodecahedronGeometry args={[2.1, 0]} />
            <meshStandardMaterial color="#d4b27c" roughness={0.86} flatShading />
          </instancedMesh>
          <instancedMesh ref={birchTopRef} args={[undefined, undefined, birches.length]}>
            <dodecahedronGeometry args={[1.65, 0]} />
            <meshStandardMaterial color="#ead4a8" roughness={0.84} flatShading />
          </instancedMesh>
        </>
      )}

      {larches.length > 0 && (
        <>
          <instancedMesh ref={larchTrunkRef} args={[undefined, undefined, larches.length]}>
            <cylinderGeometry args={[0.26, 0.4, 2.8, 5]} />
            <meshStandardMaterial color="#5b3a29" roughness={0.92} />
          </instancedMesh>
          <instancedMesh ref={larchConeRef} args={[undefined, undefined, larches.length]}>
            <coneGeometry args={[2.45, 5.2, 7]} />
            <meshStandardMaterial color="#c85c32" roughness={0.86} flatShading />
          </instancedMesh>
          <instancedMesh ref={larchTipRef} args={[undefined, undefined, larches.length]}>
            <coneGeometry args={[1.4, 2.5, 7]} />
            <meshStandardMaterial color="#f8d9c0" roughness={0.82} flatShading />
          </instancedMesh>
        </>
      )}
    </group>
  );
};

/** Heroic Ming Dynasty Great Wall & 5 Beacon Watchtowers along real 2122m ridge crest */
const GreatWallRidgeMesh: React.FC<{
  mode: 'map' | 'play';
  xzScale: number;
  yScale: number;
}> = ({ mode, xzScale, yScale }) => {
  const bScale = mode === 'map' ? 0.036 : 1;

  const { segments, towers } = useMemo(() => {
    const pts = GREAT_WALL_RIDGE_XZ.map(
      ([x, z]) => new THREE.Vector3(x * xzScale, sampleLocalY(x, z) * yScale, z * xzScale)
    );
    const segs: {
      pos: [number, number, number];
      rotY: number;
      rotX: number;
      len: number;
    }[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dz = b.z - a.z;
      const horiz = Math.hypot(dx, dz) || 1;
      const len = Math.hypot(dx, dy, dz);
      segs.push({
        pos: [(a.x + b.x) / 2, (a.y + b.y) / 2 + 2.4 * bScale, (a.z + b.z) / 2],
        rotY: Math.atan2(dx, dz),
        rotX: -Math.atan2(dy, horiz),
        len,
      });
    }

    const curve = new THREE.CatmullRomCurve3(pts);
    const tws = [0.02, 0.26, 0.5, 0.74, 0.98].map((t) => curve.getPointAt(t));
    return { segments: segs, towers: tws };
  }, [xzScale, yScale, bScale]);

  return (
    <group>
      {segments.map((sg, idx) => (
        <group key={idx} position={sg.pos} rotation={[sg.rotX, sg.rotY, 0, 'YXZ']}>
          {/* Stone masonry wall */}
          <mesh>
            <boxGeometry args={[4.0 * bScale, 5.6 * bScale, sg.len + 2.0 * bScale]} />
            <meshStandardMaterial color="#788291" roughness={0.92} flatShading />
          </mesh>
          {/* Snow-drifted wall parapet */}
          <mesh position={[0, 3.2 * bScale, 0]}>
            <boxGeometry args={[4.4 * bScale, 1.3 * bScale, sg.len + 2.0 * bScale]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.84} />
          </mesh>
        </group>
      ))}

      {/* 5 Ming Watchtowers */}
      {towers.map((tw, idx) => (
        <group key={idx} position={[tw.x, tw.y + 4.5 * bScale, tw.z]}>
          {/* Lower tapered tower masonry */}
          <mesh>
            <boxGeometry args={[10.5 * bScale, 9.2 * bScale, 10.5 * bScale]} />
            <meshStandardMaterial color="#788291" roughness={0.9} flatShading />
          </mesh>
          {/* Dark embrasure band */}
          <mesh position={[0, 2.2 * bScale, 0]}>
            <boxGeometry args={[10.9 * bScale, 2.0 * bScale, 10.9 * bScale]} />
            <meshStandardMaterial color="#1e293b" roughness={0.85} />
          </mesh>
          {/* Crenellated cornice */}
          <mesh position={[0, 4.8 * bScale, 0]}>
            <boxGeometry args={[11.8 * bScale, 1.5 * bScale, 11.8 * bScale]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.88} />
          </mesh>
          {/* Snow cap */}
          <mesh position={[0, 5.9 * bScale, 0]}>
            <boxGeometry args={[12.0 * bScale, 1.0 * bScale, 12.0 * bScale]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.82} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** Inbow Park, Daoqu Park 3D kickers/rails & Freestyle Moguls Zone */
const OfficialParksAndMoguls: React.FC<{
  mode: 'map' | 'play';
  xzScale: number;
  yScale: number;
}> = ({ mode, xzScale, yScale }) => {
  const bScale = mode === 'map' ? 0.036 : 1;

  const parkObstacles = useMemo(() => {
    const list: { x: number; y: number; z: number; kind: 'kicker' | 'rail'; rotY: number }[] = [];
    const centers = [
      { ...INBOW_PARK_CENTER, rot: -0.2 },
      { ...DAOQU_PARK_CENTER, rot: 0.45 },
    ];
    centers.forEach((c) => {
      [-42, -14, 14, 42].forEach((dz, i) => {
        const ox = c.x + dz * 0.22;
        const oz = c.z + dz;
        list.push({
          x: ox * xzScale,
          y: sampleLocalY(ox, oz) * yScale,
          z: oz * xzScale,
          kind: i % 2 === 0 ? 'kicker' : 'rail',
          rotY: c.rot,
        });
      });
    });
    return list;
  }, [xzScale, yScale]);

  const moguls = useMemo(() => {
    const arr: { x: number; y: number; z: number }[] = [];
    for (let row = -3; row <= 3; row++) {
      for (let col = -1; col <= 1; col++) {
        const mx = MOGUL_ZONE_CENTER.x + col * 14 + (row % 2) * 7;
        const mz = MOGUL_ZONE_CENTER.z + row * 24;
        arr.push({
          x: mx * xzScale,
          y: sampleLocalY(mx, mz) * yScale,
          z: mz * xzScale,
        });
      }
    }
    return arr;
  }, [xzScale, yScale]);

  return (
    <group>
      {parkObstacles.map((ob, idx) => (
        <group key={idx} position={[ob.x, ob.y, ob.z]} rotation={[0, ob.rotY, 0]}>
          {ob.kind === 'kicker' ? (
            <group>
              <mesh position={[0, 1.4 * bScale, 0]} rotation={[0.26, 0, 0]}>
                <boxGeometry args={[8.5 * bScale, 2.4 * bScale, 10 * bScale]} />
                <meshStandardMaterial color="#e0f2fe" roughness={0.65} />
              </mesh>
              <mesh position={[0, 2.5 * bScale, 4.4 * bScale]}>
                <boxGeometry args={[8.8 * bScale, 0.8 * bScale, 1.2 * bScale]} />
                <meshStandardMaterial color="#f97316" emissive="#ea580c" emissiveIntensity={0.25} />
              </mesh>
            </group>
          ) : (
            <mesh position={[0, 1.7 * bScale, 0]}>
              <boxGeometry args={[1.6 * bScale, 1.2 * bScale, 15 * bScale]} />
              <meshStandardMaterial color="#f59e0b" metalness={0.45} roughness={0.3} />
            </mesh>
          )}
        </group>
      ))}

      {/* Sculpted Mogul Bumps between 4C & 4B */}
      {moguls.map((m, idx) => (
        <mesh
          key={idx}
          position={[m.x, m.y + 0.32 * bScale, m.z]}
          scale={[1.45, 0.62, 1.25]}
        >
          <sphereGeometry args={[3.4 * bScale, 10, 8]} />
          <meshStandardMaterial color="#dbeafe" roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
};

/** Single Lift with Steel Towers, Haul Cable & Animated Gondola Cabins / Chairlifts */
const AnimatedLiftMesh: React.FC<{
  lift: ThaiwooLiftData;
  mode: 'map' | 'play';
  xzScale: number;
  yScale: number;
}> = ({ lift, mode, xzScale, yScale }) => {
  const cabinRefs = useRef<(THREE.Group | null)[]>([]);
  const isGondola = lift.type === 'gondola';
  const propScale = mode === 'map' ? 0.038 : 1;

  const { curve, cableGeo, towers } = useMemo(() => {
    const towerH = (isGondola ? 12 : 9) * propScale;
    const pts = lift.points.map(
      (p) =>
        new THREE.Vector3(
          p.x * xzScale,
          sampleLocalY(p.x, p.z) * yScale + towerH,
          p.z * xzScale
        )
    );
    const crv = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.2);
    const geo = new THREE.TubeGeometry(crv, 48, 0.34 * propScale, 5, false);

    const pylonCount = Math.max(5, Math.min(11, lift.points.length));
    const tws: { x: number; groundY: number; topY: number; z: number }[] = [];
    for (let i = 0; i < pylonCount; i++) {
      const t = i / (pylonCount - 1);
      const pt = crv.getPointAt(t);
      const gx = pt.x / xzScale;
      const gz = pt.z / xzScale;
      const gy = sampleLocalY(gx, gz) * yScale;
      tws.push({ x: pt.x, groundY: gy, topY: pt.y, z: pt.z });
    }
    return { curve: crv, cableGeo: geo, towers: tws };
  }, [lift, isGondola, xzScale, yScale, propScale]);

  const carrierCount = isGondola ? 8 : 6;

  useFrame(({ clock }) => {
    const tBase = clock.elapsedTime * (isGondola ? 0.028 : 0.022);
    for (let i = 0; i < carrierCount; i++) {
      const grp = cabinRefs.current[i];
      if (!grp) continue;
      const u = (tBase + i / carrierCount) % 1;
      const pos = curve.getPointAt(u);
      grp.position.set(pos.x, pos.y - (isGondola ? 2.4 : 1.9) * propScale, pos.z);
    }
  });

  return (
    <group>
      <mesh geometry={cableGeo}>
        <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
      </mesh>

      {towers.map((tw, idx) => {
        const h = Math.max(2 * propScale, tw.topY - tw.groundY);
        return (
          <group key={idx} position={[tw.x, tw.groundY + h / 2, tw.z]}>
            <mesh>
              <cylinderGeometry args={[0.45 * propScale, 0.72 * propScale, h, 6]} />
              <meshStandardMaterial color="#64748b" metalness={0.55} roughness={0.45} />
            </mesh>
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[3.4 * propScale, 0.55 * propScale, 0.8 * propScale]} />
              <meshStandardMaterial color={lift.color} roughness={0.4} />
            </mesh>
          </group>
        );
      })}

      {Array.from({ length: carrierCount }).map((_, idx) => (
        <group
          key={idx}
          ref={(el) => {
            cabinRefs.current[idx] = el;
          }}
        >
          {isGondola ? (
            <group>
              <mesh position={[0, 1.3 * propScale, 0]}>
                <cylinderGeometry args={[0.14 * propScale, 0.14 * propScale, 2.2 * propScale, 6]} />
                <meshStandardMaterial color="#475569" metalness={0.6} />
              </mesh>
              <mesh>
                <boxGeometry args={[3.2 * propScale, 2.8 * propScale, 2.8 * propScale]} />
                <meshPhysicalMaterial
                  color={idx % 2 === 0 ? '#ef4444' : '#f8fafc'}
                  roughness={0.22}
                  clearcoat={0.6}
                />
              </mesh>
            </group>
          ) : (
            <group>
              <mesh position={[0, 1.0 * propScale, 0]}>
                <cylinderGeometry args={[0.1 * propScale, 0.1 * propScale, 1.8 * propScale, 6]} />
                <meshStandardMaterial color="#475569" metalness={0.6} />
              </mesh>
              <mesh>
                <boxGeometry args={[2.8 * propScale, 1.5 * propScale, 1.6 * propScale]} />
                <meshStandardMaterial color={lift.color} roughness={0.38} />
              </mesh>
            </group>
          )}
        </group>
      ))}
    </group>
  );
};

/** Thaiwoo Iconic Landmarks: 2160 Summit Glass Lodge, 4索中站, 2nd Snow Beach & 16-Building European Base Village */
const ThaiwooLandmarksMesh: React.FC<{
  mode: 'map' | 'play';
  xzScale: number;
  yScale: number;
}> = ({ mode, xzScale, yScale }) => {
  const bScale = mode === 'map' ? 0.036 : 1;
  const village = thaiwooMountain.landmarks.find((l) => l.kind === 'base_village');
  const summit = thaiwooMountain.landmarks.find((l) => l.kind === 'summit_lodge');
  const mid = thaiwooMountain.landmarks.find((l) => l.kind === 'mid_lodge');
  const beach2 = thaiwooMountain.landmarks.find((l) => l.kind === 'second_beach');

  // 16 European/North-American chalets + clocktower wing + Eagle Nest International Youth Hostel
  const villageChalets = useMemo(
    () => [
      { dx: -92, dz: -6, w: 28, h: 12, d: 18, c: '#0369a1' },
      { dx: -64, dz: 14, w: 30, h: 14, d: 20, c: '#c2410c' },
      { dx: -32, dz: 10, w: 26, h: 13, d: 18, c: '#b45309' },
      { dx: 0, dz: 12, w: 46, h: 17, d: 24, c: '#1e3a8a', tower: true },
      { dx: 42, dz: 14, w: 30, h: 14, d: 18, c: '#9f1239' },
      { dx: 76, dz: 20, w: 26, h: 12, d: 18, c: '#047857' },
      { dx: -82, dz: 44, w: 26, h: 13, d: 18, c: '#7c2d12' },
      { dx: -50, dz: 48, w: 32, h: 15, d: 20, c: '#b91c1c' },
      { dx: -16, dz: 52, w: 28, h: 14, d: 18, c: '#0f766e' },
      { dx: 20, dz: 50, w: 34, h: 16, d: 20, c: '#b45309' },
      { dx: 56, dz: 48, w: 28, h: 14, d: 18, c: '#1d4ed8' },
      { dx: 92, dz: 54, w: 30, h: 13, d: 20, c: '#9f1239' },
      { dx: -36, dz: 84, w: 32, h: 14, d: 22, c: '#334155' },
      { dx: 12, dz: 86, w: 36, h: 15, d: 22, c: '#c2410c' },
      { dx: 54, dz: 82, w: 28, h: 13, d: 20, c: '#0369a1' },
      // Eagle Nest International Youth Hostel complex
      { dx: 132, dz: 92, w: 42, h: 16, d: 24, c: '#0f766e', hostel: true },
    ],
    []
  );

  return (
    <group>
      {/* 2160 Summit Glass & Copper Lodge + 4索/10索 Upper Terminals */}
      {summit && (
        <group
          position={[
            summit.position.x * xzScale,
            sampleLocalY(summit.position.x, summit.position.z) * yScale,
            summit.position.z * xzScale,
          ]}
        >
          {/* Wide timber observation deck */}
          <mesh position={[0, 1.5 * bScale, 0]}>
            <boxGeometry args={[48 * bScale, 3.0 * bScale, 34 * bScale]} />
            <meshStandardMaterial color="#78350f" roughness={0.85} />
          </mesh>
          {/* Main panoramic dark-glass & timber hall */}
          <mesh position={[0, 8.5 * bScale, 0]}>
            <boxGeometry args={[36 * bScale, 12 * bScale, 24 * bScale]} />
            <meshPhysicalMaterial color="#1e293b" roughness={0.22} clearcoat={0.75} />
          </mesh>
          {/* Glowing panoramic windows on 4 sides */}
          <mesh position={[0, 7.8 * bScale, 12.2 * bScale]}>
            <boxGeometry args={[30 * bScale, 5.8 * bScale, 0.8 * bScale]} />
            <meshStandardMaterial color="#fde68a" emissive="#fbbf24" emissiveIntensity={0.8} />
          </mesh>
          <mesh position={[0, 7.8 * bScale, -12.2 * bScale]}>
            <boxGeometry args={[28 * bScale, 5.2 * bScale, 0.8 * bScale]} />
            <meshStandardMaterial color="#fde68a" emissive="#fbbf24" emissiveIntensity={0.65} />
          </mesh>
          {/* Octagonal copper roof crest + snow cap */}
          <mesh position={[0, 17.5 * bScale, 0]} rotation={[0, Math.PI / 8, 0]}>
            <coneGeometry args={[26 * bScale, 8 * bScale, 8]} />
            <meshStandardMaterial color="#b45309" roughness={0.68} />
          </mesh>
          <mesh position={[0, 19.2 * bScale, 0]} rotation={[0, Math.PI / 8, 0]}>
            <coneGeometry args={[21 * bScale, 5.5 * bScale, 8]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.82} />
          </mesh>
          {/* 10索 Upper Terminal Shed */}
          <mesh position={[-34 * bScale, 5.0 * bScale, -8 * bScale]}>
            <boxGeometry args={[18 * bScale, 9 * bScale, 18 * bScale]} />
            <meshStandardMaterial color="#dc2626" roughness={0.5} />
          </mesh>
        </group>
      )}

      {/* 4索中站 · 中站餐厅 (2003m) + Gondola Midstation Bay */}
      {mid && (
        <group
          position={[
            mid.position.x * xzScale,
            sampleLocalY(mid.position.x, mid.position.z) * yScale,
            mid.position.z * xzScale,
          ]}
        >
          <mesh position={[0, 5.5 * bScale, 0]}>
            <boxGeometry args={[28 * bScale, 10 * bScale, 18 * bScale]} />
            <meshStandardMaterial color="#78350f" roughness={0.8} />
          </mesh>
          <mesh position={[0, 12.5 * bScale, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[21 * bScale, 6.5 * bScale, 4]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.84} />
          </mesh>
          <mesh position={[0, 5.2 * bScale, 9.2 * bScale]}>
            <boxGeometry args={[20 * bScale, 4.6 * bScale, 0.8 * bScale]} />
            <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={0.75} />
          </mesh>
          {/* Gondola red station hall */}
          <mesh position={[18 * bScale, 4.5 * bScale, -4 * bScale]}>
            <boxGeometry args={[14 * bScale, 8 * bScale, 16 * bScale]} />
            <meshStandardMaterial color="#b91c1c" roughness={0.55} />
          </mesh>
        </group>
      )}

      {/* 第二雪滩 (1705m) Lodge + 9索 Lower Terminal */}
      {beach2 && (
        <group
          position={[
            beach2.position.x * xzScale,
            sampleLocalY(beach2.position.x, beach2.position.z) * yScale,
            beach2.position.z * xzScale,
          ]}
        >
          <mesh position={[0, 5.0 * bScale, 0]}>
            <boxGeometry args={[24 * bScale, 9 * bScale, 16 * bScale]} />
            <meshStandardMaterial color="#0369a1" roughness={0.75} />
          </mesh>
          <mesh position={[0, 11 * bScale, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[17 * bScale, 5.5 * bScale, 4]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.85} />
          </mesh>
          <mesh position={[0, 4.6 * bScale, 8.2 * bScale]}>
            <boxGeometry args={[15 * bScale, 3.8 * bScale, 0.7 * bScale]} />
            <meshStandardMaterial color="#fef08a" emissive="#f59e0b" emissiveIntensity={0.55} />
          </mesh>
        </group>
      )}

      {/* 第一雪滩太舞北美风情小镇 (16 buildings) & 鹰巢国际青年旅舍 */}
      {village &&
        villageChalets.map((ch, idx) => {
          const cx = village.position.x + ch.dx;
          const cz = village.position.z + ch.dz;
          const cy = sampleLocalY(cx, cz) * yScale;
          return (
            <group key={idx} position={[cx * xzScale, cy, cz * xzScale]}>
              <mesh position={[0, (ch.h / 2) * bScale, 0]}>
                <boxGeometry args={[ch.w * bScale, ch.h * bScale, ch.d * bScale]} />
                <meshStandardMaterial color={ch.c} roughness={0.74} />
              </mesh>
              <mesh position={[0, (ch.h + 3.8) * bScale, 0]} rotation={[0, Math.PI / 4, 0]}>
                <coneGeometry args={[Math.max(ch.w, ch.d) * 0.73 * bScale, 7.6 * bScale, 4]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.84} />
              </mesh>
              <mesh position={[0, (ch.h * 0.48) * bScale, (ch.d / 2 + 0.35) * bScale]}>
                <boxGeometry args={[ch.w * 0.68 * bScale, ch.h * 0.38 * bScale, 0.7 * bScale]} />
                <meshStandardMaterial color="#fef3c7" emissive="#f59e0b" emissiveIntensity={0.55} />
              </mesh>
              {ch.tower && (
                <group position={[0, (ch.h + 7) * bScale, 0]}>
                  <mesh>
                    <boxGeometry args={[10 * bScale, 14 * bScale, 10 * bScale]} />
                    <meshStandardMaterial color="#334155" roughness={0.65} />
                  </mesh>
                  <mesh position={[0, 10 * bScale, 0]}>
                    <coneGeometry args={[7.5 * bScale, 8 * bScale, 4]} />
                    <meshStandardMaterial color="#f59e0b" metalness={0.35} roughness={0.4} />
                  </mesh>
                </group>
              )}
              {ch.hostel && (
                <mesh position={[0, (ch.h * 0.6) * bScale, -(ch.d / 2 + 0.3) * bScale]}>
                  <boxGeometry args={[ch.w * 0.55 * bScale, 4 * bScale, 0.7 * bScale]} />
                  <meshStandardMaterial color="#a7f3d0" emissive="#10b981" emissiveIntensity={0.4} />
                </mesh>
              )}
            </group>
          );
        })}
    </group>
  );
};

function cloudDiscTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const g = ctx.createRadialGradient(128, 128, 16, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.5, 'rgba(232,240,248,0.5)');
  g.addColorStop(1, 'rgba(232,240,248,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Valley cloud deck under the Thaiwoo ridges. The piste itself stays above it. */
const CloudSea: React.FC = () => {
  const tex = useMemo(() => cloudDiscTexture(), []);
  if (!tex) return null;
  return (
    <group>
      <mesh position={[-40, 470, 80]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2200, 48]} />
        <meshBasicMaterial map={tex} transparent depthWrite={false} opacity={0.86} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[220, 500, -160]} rotation={[-Math.PI / 2, 0, 0.3]}>
        <circleGeometry args={[640, 32]} />
        <meshBasicMaterial map={tex} transparent depthWrite={false} opacity={0.45} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

/** Distant Chongli snow-peak horizon ring for 1:1 scale play mode */
const SurroundingAlpineRing: React.FC = () => {
  const geo = useMemo(() => {
    const segs = 48;
    const innerR = 1620;
    const outerR = 2580;
    const pos: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];

    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const peakNoise =
        Math.sin(a * 5 + 0.4) * 140 +
        Math.cos(a * 9 - 0.8) * 90 +
        Math.sin(a * 17) * 45;
      const innerY = Math.max(0, sampleLocalY(Math.cos(a) * 1050, Math.sin(a) * 1150) - 40);
      const ridgeY = 290 + peakNoise;

      pos.push(Math.cos(a) * innerR, innerY, Math.sin(a) * innerR);
      col.push(0.84, 0.91, 0.99);

      pos.push(Math.cos(a) * outerR, ridgeY, Math.sin(a) * outerR);
      col.push(0.95, 0.98, 1.0);
    }

    for (let i = 0; i < segs; i++) {
      const a0 = i * 2;
      const a1 = a0 + 1;
      const b0 = a0 + 2;
      const b1 = a0 + 3;
      idx.push(a0, a1, b0);
      idx.push(b0, a1, b1);
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, []);

  return (
    <mesh geometry={geo}>
      <meshStandardMaterial vertexColors roughness={0.9} flatShading side={THREE.DoubleSide} />
    </mesh>
  );
};

export const ThaiwooWorldMesh: React.FC<ThaiwooWorldMeshProps> = ({
  mode,
  selectedTrailId,
  onSelectTrail,
}) => {
  const xzScale = mode === 'map' ? 0.01 : 1;
  const yScale = mode === 'map' ? 0.0135 : 1;

  const terrainGeo = useMemo(
    () => createThaiwooTerrainGeometry(200, 200, xzScale, yScale),
    [xzScale, yScale]
  );
  const skirtGeo = useMemo(
    () => (mode === 'map' ? createThaiwooSolidSkirtGeometry(200, 200, xzScale, yScale, -1.6) : null),
    [mode, xzScale, yScale]
  );
  const terrainTex = useMemo(() => getThaiwooSurfaceTexture(), []);

  const mapTrailRibbons = useMemo(() => {
    if (mode !== 'map') return [];
    return COMPILED_TRAILS.map((ct) => {
      const pts = ct.samples.map(
        (s) =>
          new THREE.Vector3(
            s.x * xzScale,
            s.y * yScale + (ct.data.id === selectedTrailId ? 0.17 : 0.08),
            s.z * xzScale
          )
      );
      const curve = new THREE.CatmullRomCurve3(pts);
      const isSelected = ct.data.id === selectedTrailId;
      const isExpert = ct.data.difficulty === 'expert';
      const geo = new THREE.TubeGeometry(
        curve,
        64,
        isSelected ? 0.13 : isExpert ? 0.072 : 0.058,
        7,
        false
      );
      const rimGeo =
        isExpert && !isSelected ? new THREE.TubeGeometry(curve, 64, 0.095, 7, false) : null;
      return {
        id: ct.data.id,
        color: DIFFICULTY_COLOR[ct.data.difficulty],
        isSelected,
        isExpert,
        geo,
        rimGeo,
        startPos: pts[0],
      };
    });
  }, [mode, selectedTrailId, xzScale, yScale]);

  return (
    <group>
      {/* Real Bicubic DEM Thaiwoo Mountain Terrain + 2048px James-Niehues Surface Illustration */}
      <mesh geometry={terrainGeo} receiveShadow>
        <meshStandardMaterial map={terrainTex} roughness={0.48} metalness={0.03} />
      </mesh>

      {/* Watertight Geological Strata Diorama Cutaway Plinth (eliminates any floating slab gap) */}
      {mode === 'map' && skirtGeo && (
        <mesh geometry={skirtGeo} receiveShadow castShadow>
          <meshStandardMaterial vertexColors roughness={0.88} metalness={0.05} />
        </mesh>
      )}

      {/* Distant Surrounding Chongli Peaks Ring in Play Mode */}
      {mode === 'play' && <SurroundingAlpineRing />}
      {mode === 'play' && <CloudSea />}

      {/* Volumetric 3-Species Chongli Forest */}
      <InstancedForest mode={mode} xzScale={xzScale} yScale={yScale} />

      {/* Ming Dynasty Great Wall & 5 Watchtowers along 2122m ridge crest */}
      <GreatWallRidgeMesh mode={mode} xzScale={xzScale} yScale={yScale} />

      {/* Official Terrain Parks & Moguls Zone */}
      <OfficialParksAndMoguls mode={mode} xzScale={xzScale} yScale={yScale} />

      {/* 4 Main Cable Lifts */}
      {thaiwooMountain.lifts.map((lift) => (
        <AnimatedLiftMesh
          key={lift.id}
          lift={lift}
          mode={mode}
          xzScale={xzScale}
          yScale={yScale}
        />
      ))}

      {/* 6 Base Magic Carpets */}
      {thaiwooMountain.magicCarpets.map((mc) => {
        const p0 = mc.points[0];
        const p1 = mc.points[mc.points.length - 1];
        const mx = ((p0.x + p1.x) / 2) * xzScale;
        const mz = ((p0.z + p1.z) / 2) * xzScale;
        const my = sampleLocalY((p0.x + p1.x) / 2, (p0.z + p1.z) / 2) * yScale + 0.35 * xzScale;
        const len = Math.hypot(p1.x - p0.x, p1.z - p0.z) * xzScale;
        const yaw = Math.atan2(p1.x - p0.x, p1.z - p0.z);
        return (
          <mesh key={mc.id} position={[mx, my, mz]} rotation={[0, yaw, 0]}>
            <boxGeometry args={[3.2 * xzScale, 0.5 * xzScale, len]} />
            <meshStandardMaterial color="#38bdf8" roughness={0.6} />
          </mesh>
        );
      })}

      {/* Thaiwoo Iconic Architecture: 2160 Summit, 4索中站, 2nd Snow Beach & 16-Building Base Town */}
      <ThaiwooLandmarksMesh mode={mode} xzScale={xzScale} yScale={yScale} />

      {/* Interactive 3D Trail Ribbons (Official 4-tier Green / Blue / Black / Double-Black) */}
      {mode === 'map' &&
        mapTrailRibbons.map((rb) => (
          <group key={rb.id}>
            {rb.rimGeo && (
              <mesh geometry={rb.rimGeo}>
                <meshBasicMaterial
                  color="#f59e0b"
                  transparent
                  opacity={0.78}
                  side={THREE.BackSide}
                />
              </mesh>
            )}
            <mesh
              geometry={rb.geo}
              onClick={(e) => {
                e.stopPropagation();
                onSelectTrail?.(rb.id);
              }}
              onPointerOver={() => {
                document.body.style.cursor = 'pointer';
              }}
              onPointerOut={() => {
                document.body.style.cursor = 'auto';
              }}
            >
              <meshStandardMaterial
                color={rb.isSelected ? '#facc15' : rb.color}
                emissive={rb.isSelected ? '#f59e0b' : rb.isExpert ? '#1e293b' : rb.color}
                emissiveIntensity={rb.isSelected ? 0.85 : rb.isExpert ? 0.18 : 0.3}
                roughness={0.3}
              />
            </mesh>
            {rb.isSelected && (
              <mesh position={[rb.startPos.x, rb.startPos.y + 0.45, rb.startPos.z]}>
                <octahedronGeometry args={[0.26, 0]} />
                <meshStandardMaterial color="#facc15" emissive="#f59e0b" emissiveIntensity={0.9} />
              </mesh>
            )}
          </group>
        ))}

      <group name={`elev-${BASE_ELEVATION}`} />
    </group>
  );
};
