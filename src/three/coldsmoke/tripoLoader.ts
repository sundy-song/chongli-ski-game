import * as THREE from 'three';

export interface TripoBindaData {
  binda: (number[] | null)[];
  joints: Record<string, [number, number, number]>;
}

export interface LoadedTripoAsset {
  geometry: THREE.BufferGeometry;
  bindA: (THREE.Matrix4 | null)[];
  bindAInverses: (THREE.Matrix4 | null)[];
  jointsA: Record<string, [number, number, number]>;
  albedoMap: THREE.Texture;
  normalMap: THREE.Texture;
  ormMap: THREE.Texture;
}

let cachedPromise: Promise<LoadedTripoAsset> | null = null;

function loadUnflippedTexture(url: string, isSRGB: boolean): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (tex) => {
        // CRITICAL: Cold Smoke UVs use top-left origin without Y-flip
        tex.flipY = false;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err)
    );
  });
}

/**
 * Loads and caches Cold Smoke's 22,300-triangle, 28-bone Tripo3D freeride rider asset.
 * Uses identity skeleton bind matrices and solves crease-helper half-bones at runtime
 * via BINDA + jointsA for pinch-free dual-style ski & snowboard articulation.
 */
export function loadColdSmokeTripoAsset(): Promise<LoadedTripoAsset> {
  if (cachedPromise) return cachedPromise;

  cachedPromise = (async () => {
    const [binResp, metaResp, albedoMap, normalMap, ormMap] = await Promise.all([
      fetch('/assets/coldsmoke/tripo-mesh.bin'),
      fetch('/assets/coldsmoke/tripo-binda.json'),
      loadUnflippedTexture('/assets/coldsmoke/tripo-albedo.jpg', true),
      loadUnflippedTexture('/assets/coldsmoke/tripo-normal.jpg', false),
      loadUnflippedTexture('/assets/coldsmoke/tripo-orm.jpg', false),
    ]);

    if (!binResp.ok || !metaResp.ok) {
      throw new Error('Failed to fetch extracted Cold Smoke Tripo assets');
    }

    const buf = await binResp.arrayBuffer();
    const meta = (await metaResp.json()) as TripoBindaData;

    const dv = new DataView(buf);
    const nv = dv.getUint32(0, true);
    const ni = dv.getUint32(4, true);

    const positions = new Float32Array(nv * 3);
    const normals = new Float32Array(nv * 3);
    const uvs = new Float32Array(nv * 2);
    const skinIndices = new Uint16Array(nv * 4);
    const skinWeights = new Float32Array(nv * 4);
    const aoColors = new Float32Array(nv * 3);
    const indices = new Uint16Array(ni);

    let o = 8;
    for (let i = 0; i < nv; i++) {
      const px = dv.getInt16(o, true) / 10000;
      const py = dv.getInt16(o + 2, true) / 10000;
      const pz = dv.getInt16(o + 4, true) / 10000;

      let nx = dv.getInt8(o + 6) / 127;
      let ny = dv.getInt8(o + 7) / 127;
      let nz = dv.getInt8(o + 8) / 127;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl;
      ny /= nl;
      nz /= nl;

      const u = dv.getUint16(o + 9, true) / 65535;
      const v = dv.getUint16(o + 11, true) / 65535;

      const b0 = dv.getUint8(o + 13);
      const b1 = dv.getUint8(o + 14);
      const rawW0 = dv.getUint8(o + 15) / 255;
      const b2 = dv.getUint8(o + 16);
      const w2 = (dv.getUint8(o + 17) / 255) * 0.99;
      const ao = 0.68 + 0.32 * (dv.getUint8(o + 18) / 255);
      o += 19;

      // Exact Cold Smoke 3-bone partition formula
      const w0 = rawW0 * (1 - w2);
      const w1 = (1 - rawW0) * (1 - w2);

      const p3 = i * 3;
      positions[p3] = px;
      positions[p3 + 1] = py;
      positions[p3 + 2] = pz;

      normals[p3] = nx;
      normals[p3 + 1] = ny;
      normals[p3 + 2] = nz;

      aoColors[p3] = ao;
      aoColors[p3 + 1] = ao;
      aoColors[p3 + 2] = ao;

      const p2 = i * 2;
      uvs[p2] = u;
      uvs[p2 + 1] = v;

      const p4 = i * 4;
      skinIndices[p4] = b0;
      skinIndices[p4 + 1] = b1;
      skinIndices[p4 + 2] = b2;
      skinIndices[p4 + 3] = 0;

      skinWeights[p4] = w0;
      skinWeights[p4 + 1] = w1;
      skinWeights[p4 + 2] = w2;
      skinWeights[p4 + 3] = 0;
    }

    for (let i = 0; i < ni; i++, o += 2) {
      indices[i] = dv.getUint16(o, true);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geometry.setAttribute('uv2', new THREE.BufferAttribute(uvs.slice(), 2));
    geometry.setAttribute('color', new THREE.BufferAttribute(aoColors, 3));
    geometry.setAttribute('skinIndex', new THREE.BufferAttribute(skinIndices, 4));
    geometry.setAttribute('skinWeight', new THREE.BufferAttribute(skinWeights, 4));
    geometry.setIndex(new THREE.BufferAttribute(indices, 1));
    geometry.computeBoundingSphere();

    const bindA = meta.binda.map((arr) =>
      arr ? new THREE.Matrix4().fromArray(arr) : null
    );
    const bindAInverses = bindA.map((m) => (m ? m.clone().invert() : null));

    return {
      geometry,
      bindA,
      bindAInverses,
      jointsA: meta.joints,
      albedoMap,
      normalMap,
      ormMap,
    };
  })();

  return cachedPromise;
}
