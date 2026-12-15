import * as THREE from 'three';
import { GarmentItem } from '../data/catalog';
import { NormalizedGarmentModel } from './garmentModels';
import {
  createGarmentTexture,
  getFabricBumpTexture,
} from './garmentTextures';

export interface GarmentMeshHandle {
  root: THREE.Group;
  garmentPivot: THREE.Group;
  hitMesh: THREE.Mesh;
  bottomAnchor: THREE.Object3D;
  item: GarmentItem;
  baseX: number;
  dispose: () => void;
}

function createSculptedHanger(
  geometries: THREE.BufferGeometry[],
  hookMat: THREE.Material,
  bodyMat: THREE.Material
): THREE.Group {
  const hanger = new THREE.Group();

  // Metal hook curving over the chrome rail
  const hookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.01, 0),
    new THREE.Vector3(0, 0.055, 0),
    new THREE.Vector3(-0.022, 0.085, 0),
    new THREE.Vector3(0.0, 0.112, 0),
    new THREE.Vector3(0.024, 0.094, 0),
    new THREE.Vector3(0.02, 0.068, 0),
  ]);
  const hookGeo = new THREE.TubeGeometry(hookCurve, 22, 0.0042, 8, false);
  geometries.push(hookGeo);
  const hook = new THREE.Mesh(hookGeo, hookMat);
  hanger.add(hook);

  // Molded matte-black arched shoulder frame
  const frameCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.20, -0.072, 0),
    new THREE.Vector3(-0.09, -0.014, 0),
    new THREE.Vector3(0, 0.012, 0),
    new THREE.Vector3(0.09, -0.014, 0),
    new THREE.Vector3(0.20, -0.072, 0),
  ]);
  const frameGeo = new THREE.TubeGeometry(frameCurve, 26, 0.008, 10, false);
  geometries.push(frameGeo);
  const frame = new THREE.Mesh(frameGeo, bodyMat);
  frame.castShadow = true;
  hanger.add(frame);

  return hanger;
}

export function createGarmentMesh(
  item: GarmentItem,
  modelProto: NormalizedGarmentModel,
  baseX: number,
  maxAnisotropy = 4
): GarmentMeshHandle {
  const root = new THREE.Group();
  root.position.set(baseX, 0, 0);

  const garmentPivot = new THREE.Group();
  root.add(garmentPivot);

  const localGeometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const bumpMap = getFabricBumpTexture(maxAnisotropy);
  const torsoMap = createGarmentTexture(item, maxAnisotropy);

  const fabricMat = new THREE.MeshStandardMaterial({
    map: torsoMap,
    bumpMap,
    bumpScale: 0.003,
    roughness: item.roughness ?? 0.78,
    metalness: item.metalness ?? 0.05,
    side: THREE.DoubleSide,
  });
  materials.push(fabricMat);

  const hookMat = new THREE.MeshStandardMaterial({
    color: '#c8cfd6',
    metalness: 0.92,
    roughness: 0.2,
  });
  const hangerMat = new THREE.MeshStandardMaterial({
    color: '#14171b',
    roughness: 0.55,
    metalness: 0.15,
  });
  materials.push(hookMat, hangerMat);

  // Hanger sits so hook apex clears rail
  const hanger = createSculptedHanger(localGeometries, hookMat, hangerMat);
  hanger.position.y = -0.095;
  garmentPivot.add(hanger);

  // Target garment height in meters based on silhouette
  const isLong = item.silhouette === 'long-hoodie';
  const isCropped = item.silhouette === 'cropped-top';
  const isHoodie = modelProto.type === 'hoodie';

  const targetHeight = isLong
    ? 0.92
    : isCropped
    ? 0.58
    : isHoodie
    ? 0.84
    : 0.74;

  // Slightly narrow shoulder span for crisp hanging drape along the rail
  const scaleX = targetHeight * (isHoodie ? 0.82 : 0.86);
  const scaleY = targetHeight;
  const scaleZ = targetHeight * 0.92;

  const modelGroup = new THREE.Group();
  // Hoodie collar sits slightly lower than top of hood, so raise hood slightly over hanger
  modelGroup.position.set(0, isHoodie ? -0.035 : -0.095, 0);
  modelGroup.scale.set(scaleX, scaleY, scaleZ);

  // Share the normalized GLB BufferGeometries across instances for low GPU memory
  for (const geom of modelProto.geometries) {
    const mesh = new THREE.Mesh(geom, fabricMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    modelGroup.add(mesh);
  }
  garmentPivot.add(modelGroup);

  // Sculptural 3D harness & trailing straps overlay for HARNESS TEE & ROSE CORSET TEE
  if (item.silhouette === 'harness-tee') {
    const strapMat = new THREE.MeshStandardMaterial({
      color: item.accentColor,
      roughness: 0.45,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });
    materials.push(strapMat);

    const frontCurve1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.085, -0.13, 0.085),
      new THREE.Vector3(-0.04, -0.25, 0.105),
      new THREE.Vector3(0.065, -0.35, 0.10),
      new THREE.Vector3(0.14, -0.49, 0.092),
    ]);
    const strapGeo1 = new THREE.TubeGeometry(frontCurve1, 24, 0.013, 8, false);
    strapGeo1.scale(1, 1, 0.45);
    localGeometries.push(strapGeo1);
    garmentPivot.add(new THREE.Mesh(strapGeo1, strapMat));

    const frontCurve2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.09, -0.135, 0.085),
      new THREE.Vector3(0.03, -0.27, 0.105),
      new THREE.Vector3(-0.12, -0.37, 0.095),
      new THREE.Vector3(0.08, -0.45, 0.102),
    ]);
    const strapGeo2 = new THREE.TubeGeometry(frontCurve2, 24, 0.012, 8, false);
    strapGeo2.scale(1, 1, 0.45);
    localGeometries.push(strapGeo2);
    garmentPivot.add(new THREE.Mesh(strapGeo2, strapMat));

    const ringGeo = new THREE.TorusGeometry(0.017, 0.0035, 8, 18);
    localGeometries.push(ringGeo);
    const ring = new THREE.Mesh(ringGeo, hookMat);
    ring.position.set(0.02, -0.36, 0.108);
    garmentPivot.add(ring);

    const ribbonGeo1 = new THREE.BoxGeometry(0.022, 0.52, 0.006);
    localGeometries.push(ribbonGeo1);
    const ribbon1 = new THREE.Mesh(ribbonGeo1, strapMat);
    ribbon1.position.set(0.025, -0.64, 0.104);
    ribbon1.rotation.z = 0.03;
    ribbon1.castShadow = true;
    garmentPivot.add(ribbon1);

    const ribbonGeo2 = new THREE.BoxGeometry(0.02, 0.4, 0.006);
    localGeometries.push(ribbonGeo2);
    const ribbon2 = new THREE.Mesh(ribbonGeo2, strapMat);
    ribbon2.position.set(-0.085, -0.61, 0.096);
    ribbon2.rotation.z = -0.04;
    ribbon2.castShadow = true;
    garmentPivot.add(ribbon2);
  }

  // Invisible raycast hit mesh for fast reliable hover/click
  const hitGeo = new THREE.BoxGeometry(0.38, targetHeight + 0.14, 0.62);
  localGeometries.push(hitGeo);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  materials.push(hitMat);
  const hitMesh = new THREE.Mesh(hitGeo, hitMat);
  hitMesh.position.set(0, -0.1 - targetHeight * 0.5, 0);
  hitMesh.userData = { garmentId: item.id, rackCategory: item.category };
  garmentPivot.add(hitMesh);

  // Bottom anchor for floating yellow tag projection
  const bottomAnchor = new THREE.Object3D();
  bottomAnchor.position.set(0, -0.16 - targetHeight, 0.08);
  garmentPivot.add(bottomAnchor);

  return {
    root,
    garmentPivot,
    hitMesh,
    bottomAnchor,
    item,
    baseX,
    dispose: () => {
      localGeometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
