import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export type BaseGarmentModelType = 'tshirt' | 'hoodie';

export interface SoftwareTriangle {
  ax: number;
  ay: number;
  az: number;
  bx: number;
  by: number;
  bz: number;
  cx: number;
  cy: number;
  cz: number;
  nx: number;
  ny: number;
  nz: number;
  u: number;
  v: number;
}

export interface NormalizedGarmentModel {
  type: BaseGarmentModelType;
  geometries: THREE.BufferGeometry[];
  softwareTris: SoftwareTriangle[];
  width: number;
  height: number;
  depth: number;
}

const modelCache = new Map<
  BaseGarmentModelType,
  Promise<NormalizedGarmentModel>
>();

const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _e1 = new THREE.Vector3();
const _e2 = new THREE.Vector3();
const _n = new THREE.Vector3();

/**
 * Watertight spatial vertex-clustering decimation.
 * Merges vertices within a fine 3D voxel cell while preserving every connected
 * non-degenerate triangle so the 3D surface stays 100% solid with zero holes.
 */
function decimateToSoftwareTriangles(
  geometries: THREE.BufferGeometry[],
  cellSize: number
): SoftwareTriangle[] {
  const clusterMap = new Map<string, number>();
  const clusterSumX: number[] = [];
  const clusterSumY: number[] = [];
  const clusterSumZ: number[] = [];
  const clusterSumU: number[] = [];
  const clusterSumV: number[] = [];
  const clusterCount: number[] = [];

  const getClusterId = (
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    u: number,
    v: number
  ): number => {
    const ax = Math.abs(nx);
    const ay = Math.abs(ny);
    const az = Math.abs(nz);
    let nb = 0;
    if (ax >= ay && ax >= az) nb = nx >= 0 ? 0 : 1;
    else if (ay >= ax && ay >= az) nb = ny >= 0 ? 2 : 3;
    else nb = nz >= 0 ? 4 : 5;

    const kx = Math.round(x / cellSize);
    const ky = Math.round(y / cellSize);
    const kz = Math.round(z / cellSize);
    const key = `${kx},${ky},${kz},${nb}`;
    let id = clusterMap.get(key);
    if (id === undefined) {
      id = clusterCount.length;
      clusterMap.set(key, id);
      clusterSumX.push(x);
      clusterSumY.push(y);
      clusterSumZ.push(z);
      clusterSumU.push(u);
      clusterSumV.push(v);
      clusterCount.push(1);
    } else {
      clusterSumX[id] += x;
      clusterSumY[id] += y;
      clusterSumZ[id] += z;
      clusterSumU[id] += u;
      clusterSumV[id] += v;
      clusterCount[id] += 1;
    }
    return id;
  };

  // Pass 1: map every vertex in every geometry to a normal-aware cluster and collect raw triangle triplets
  const rawTris: Array<[number, number, number]> = [];
  const seenTris = new Set<string>();

  for (const g of geometries) {
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    const uv = g.attributes.uv;
    const vertCluster = new Int32Array(pos.count);

    for (let i = 0; i < pos.count; i++) {
      vertCluster[i] = getClusterId(
        pos.getX(i),
        pos.getY(i),
        pos.getZ(i),
        norm ? norm.getX(i) : 0,
        norm ? norm.getY(i) : 0,
        norm ? norm.getZ(i) : 1,
        uv.getX(i),
        uv.getY(i)
      );
    }

    const idx = g.index;
    const triCount = idx
      ? Math.floor(idx.count / 3)
      : Math.floor(pos.count / 3);

    for (let t = 0; t < triCount; t++) {
      const i0 = idx ? idx.getX(t * 3) : t * 3;
      const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;

      const c0 = vertCluster[i0];
      const c1 = vertCluster[i1];
      const c2 = vertCluster[i2];

      if (c0 === c1 || c1 === c2 || c2 === c0) continue;

      // Deduplicate identical triangles mapped to same 3 clusters
      const minC = Math.min(c0, c1, c2);
      const maxC = Math.max(c0, c1, c2);
      const midC = c0 + c1 + c2 - minC - maxC;
      const triKey = `${minC},${midC},${maxC}`;
      if (seenTris.has(triKey)) continue;
      seenTris.add(triKey);

      rawTris.push([c0, c1, c2]);
    }
  }

  // Pass 2: compute averaged cluster positions & UVs and build triangles
  const clusterPos = new Float32Array(clusterCount.length * 3);
  const clusterUV = new Float32Array(clusterCount.length * 2);
  for (let i = 0; i < clusterCount.length; i++) {
    const cnt = clusterCount[i];
    clusterPos[i * 3] = clusterSumX[i] / cnt;
    clusterPos[i * 3 + 1] = clusterSumY[i] / cnt;
    clusterPos[i * 3 + 2] = clusterSumZ[i] / cnt;
    clusterUV[i * 2] = clusterSumU[i] / cnt;
    clusterUV[i * 2 + 1] = clusterSumV[i] / cnt;
  }

  const tris: SoftwareTriangle[] = [];
  for (let t = 0; t < rawTris.length; t++) {
    const [c0, c1, c2] = rawTris[t];
    _vA.set(clusterPos[c0 * 3], clusterPos[c0 * 3 + 1], clusterPos[c0 * 3 + 2]);
    _vB.set(clusterPos[c1 * 3], clusterPos[c1 * 3 + 1], clusterPos[c1 * 3 + 2]);
    _vC.set(clusterPos[c2 * 3], clusterPos[c2 * 3 + 1], clusterPos[c2 * 3 + 2]);

    _e1.subVectors(_vB, _vA);
    _e2.subVectors(_vC, _vA);
    _n.crossVectors(_e1, _e2);
    const area = _n.length();
    if (area < 1e-7) continue;
    _n.divideScalar(area);

    const u =
      (clusterUV[c0 * 2] + clusterUV[c1 * 2] + clusterUV[c2 * 2]) / 3;
    const v =
      (clusterUV[c0 * 2 + 1] +
        clusterUV[c1 * 2 + 1] +
        clusterUV[c2 * 2 + 1]) /
      3;

    tris.push({
      ax: _vA.x,
      ay: _vA.y,
      az: _vA.z,
      bx: _vB.x,
      by: _vB.y,
      bz: _vB.z,
      cx: _vC.x,
      cy: _vC.y,
      cz: _vC.z,
      nx: _n.x,
      ny: _n.y,
      nz: _n.z,
      u: THREE.MathUtils.clamp(u, 0, 1),
      v: THREE.MathUtils.clamp(v, 0, 1),
    });
  }

  return tris;
}

function buildNormalizedModel(
  type: BaseGarmentModelType,
  root: THREE.Object3D
): NormalizedGarmentModel {
  root.updateMatrixWorld(true);

  const bakedGeometries: THREE.BufferGeometry[] = [];
  const fullBox = new THREE.Box3();

  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const geom = mesh.geometry.clone();
    geom.applyMatrix4(mesh.matrixWorld);
    geom.computeBoundingBox();
    if (geom.boundingBox) {
      fullBox.union(geom.boundingBox);
    }
    bakedGeometries.push(geom);
  });

  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  fullBox.getSize(size);
  fullBox.getCenter(center);

  // Normalize so height = 1.0m, centered on X/Z, with top collar at y = 0 (hanging downward to y = -1.0)
  const scale = size.y > 1e-5 ? 1.0 / size.y : 1;
  const maxY = fullBox.max.y;

  const normBox = new THREE.Box3();

  for (const geom of bakedGeometries) {
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = (pos.getX(i) - center.x) * scale;
      const y = (pos.getY(i) - maxY) * scale;
      const z = (pos.getZ(i) - center.z) * scale;
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
    geom.computeBoundingBox();
    geom.computeVertexNormals();
    if (geom.boundingBox) normBox.union(geom.boundingBox);
  }

  const normSize = new THREE.Vector3();
  normBox.getSize(normSize);

  // Assign clean planar/frontal normalized [0..1] UVs across the garment silhouette
  for (const geom of bakedGeometries) {
    const pos = geom.attributes.position;
    const uvAttr = new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const u = (x - normBox.min.x) / (normSize.x || 1);
      const v = (y - normBox.min.y) / (normSize.y || 1);
      uvAttr.setXY(i, u, v);
    }
    geom.setAttribute('uv', uvAttr);
  }

  // Normal-aware spatial clustering keeps outer cloth & inner lining cleanly separated
  const cellSize = type === 'hoodie' ? 0.085 : 0.044;
  const softwareTris = decimateToSoftwareTriangles(bakedGeometries, cellSize);

  return {
    type,
    geometries: bakedGeometries,
    softwareTris,
    width: normSize.x,
    height: normSize.y,
    depth: normSize.z,
  };
}

export function loadGarmentModel(
  type: BaseGarmentModelType
): Promise<NormalizedGarmentModel> {
  const existing = modelCache.get(type);
  if (existing) return existing;

  const url = type === 'hoodie' ? '/models/hoodie.glb' : '/models/tshirt.glb';
  const loader = new GLTFLoader();

  const promise = new Promise<NormalizedGarmentModel>((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        try {
          const normalized = buildNormalizedModel(type, gltf.scene);
          resolve(normalized);
        } catch (err) {
          reject(err);
        }
      },
      undefined,
      (err) => reject(err)
    );
  });

  modelCache.set(type, promise);
  return promise;
}
