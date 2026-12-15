import * as THREE from 'three';
import { RackCategory } from '../data/catalog';

export interface GarmentRackHandle {
  group: THREE.Group;
  railY: number;
  railWidth: number;
  hitBox: THREE.Mesh;
  dispose: () => void;
}

function createRadialShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    4,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0, 'rgba(12, 16, 20, 0.42)');
  grad.addColorStop(0.5, 'rgba(12, 16, 20, 0.16)');
  grad.addColorStop(1, 'rgba(12, 16, 20, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createWallLabelTexture(
  category: RackCategory,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Twin circle "loops" emblem
  ctx.strokeStyle = 'rgba(22, 27, 34, 0.42)';
  ctx.fillStyle = 'rgba(22, 27, 34, 0.18)';
  ctx.lineWidth = 3;

  ctx.beginPath();
  ctx.arc(244, 148, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(294, 148, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Editorial label: "man /" + "clothing" or "woman /" + "clothing"
  ctx.fillStyle = 'rgba(18, 22, 28, 0.56)';
  ctx.font = '500 94px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  const topLine = category === 'man' ? 'man /' : 'woman /';
  ctx.fillText(topLine, 220, 178);
  ctx.fillText('clothing', 220, 278);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createGarmentRack(
  category: RackCategory,
  maxAnisotropy = 4
): GarmentRackHandle {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const railWidth = 3.46; // matches 10 hanging garments comfortably
  const halfW = railWidth / 2;
  const railY = 1.88;
  const tubeRadius = 0.021;

  // Brushed chrome material (matching the sculpted metal rack in 00:01-00:03)
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#dce1e8'),
    metalness: 0.96,
    roughness: 0.13,
    clearcoat: 0.35,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.45,
  });
  materials.push(chromeMat);

  // Teardrop / bulbous floor bases (LatheGeometry)
  const baseProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.148, 0.035),
    new THREE.Vector2(0.152, 0.085),
    new THREE.Vector2(0.134, 0.155),
    new THREE.Vector2(0.098, 0.235),
    new THREE.Vector2(0.062, 0.315),
    new THREE.Vector2(0.036, 0.385),
    new THREE.Vector2(tubeRadius * 1.15, 0.44),
    new THREE.Vector2(0.0, 0.44),
  ];
  const baseGeo = new THREE.LatheGeometry(baseProfile, 40);
  baseGeo.computeVertexNormals();
  geometries.push(baseGeo);

  const leftBase = new THREE.Mesh(baseGeo, chromeMat);
  leftBase.position.set(-halfW, 0, 0);
  leftBase.castShadow = true;
  leftBase.receiveShadow = true;
  group.add(leftBase);

  const rightBase = new THREE.Mesh(baseGeo, chromeMat);
  rightBase.position.set(halfW, 0, 0);
  rightBase.castShadow = true;
  rightBase.receiveShadow = true;
  group.add(rightBase);

  // Continuous curved chrome rail arch
  const cornerR = 0.18;
  const railPath = new THREE.CurvePath<THREE.Vector3>();
  // Left vertical
  railPath.add(
    new THREE.LineCurve3(
      new THREE.Vector3(-halfW, 0.42, 0),
      new THREE.Vector3(-halfW, railY - cornerR, 0)
    )
  );
  // Left top corner
  railPath.add(
    new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-halfW, railY - cornerR, 0),
      new THREE.Vector3(-halfW, railY, 0),
      new THREE.Vector3(-halfW + cornerR, railY, 0)
    )
  );
  // Horizontal rail
  railPath.add(
    new THREE.LineCurve3(
      new THREE.Vector3(-halfW + cornerR, railY, 0),
      new THREE.Vector3(halfW - cornerR, railY, 0)
    )
  );
  // Right top corner
  railPath.add(
    new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(halfW - cornerR, railY, 0),
      new THREE.Vector3(halfW, railY, 0),
      new THREE.Vector3(halfW, railY - cornerR, 0)
    )
  );
  // Right vertical
  railPath.add(
    new THREE.LineCurve3(
      new THREE.Vector3(halfW, railY - cornerR, 0),
      new THREE.Vector3(halfW, 0.42, 0)
    )
  );

  const railGeo = new THREE.TubeGeometry(railPath, 96, tubeRadius, 18, false);
  geometries.push(railGeo);
  const railMesh = new THREE.Mesh(railGeo, chromeMat);
  railMesh.castShadow = true;
  group.add(railMesh);

  // Contact shadows beneath bases & center rack shadow
  const shadowTex = createRadialShadowTexture();
  textures.push(shadowTex);

  const baseShadowGeo = new THREE.PlaneGeometry(0.68, 0.68);
  geometries.push(baseShadowGeo);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  materials.push(shadowMat);

  for (const xPos of [-halfW, halfW]) {
    const sMesh = new THREE.Mesh(baseShadowGeo, shadowMat);
    sMesh.rotation.x = -Math.PI / 2;
    sMesh.position.set(xPos, 0.005, 0);
    group.add(sMesh);
  }

  const rackFloorShadowGeo = new THREE.PlaneGeometry(railWidth + 0.6, 1.35);
  geometries.push(rackFloorShadowGeo);
  const rackFloorShadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.35,
  });
  materials.push(rackFloorShadowMat);
  const centerShadow = new THREE.Mesh(rackFloorShadowGeo, rackFloorShadowMat);
  centerShadow.rotation.x = -Math.PI / 2;
  centerShadow.position.set(0, 0.004, 0.05);
  group.add(centerShadow);

  // Floating studio wall typography behind rack ("man / clothing" or "woman / clothing")
  const labelTex = createWallLabelTexture(category, maxAnisotropy);
  textures.push(labelTex);
  const labelGeo = new THREE.PlaneGeometry(2.8, 1.85);
  geometries.push(labelGeo);
  const labelMat = new THREE.MeshBasicMaterial({
    map: labelTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.92,
  });
  materials.push(labelMat);
  const labelMesh = new THREE.Mesh(labelGeo, labelMat);
  labelMesh.position.set(-0.08, 2.25, -0.52);
  group.add(labelMesh);

  // Invisible hit box for clicking the whole rack in Store overview
  const hitGeo = new THREE.BoxGeometry(railWidth + 0.4, 2.1, 0.9);
  geometries.push(hitGeo);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  materials.push(hitMat);
  const hitBox = new THREE.Mesh(hitGeo, hitMat);
  hitBox.position.set(0, 1.05, 0);
  hitBox.userData = { rackCategory: category };
  group.add(hitBox);

  return {
    group,
    railY,
    railWidth: railWidth - cornerR * 2.4,
    hitBox,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
