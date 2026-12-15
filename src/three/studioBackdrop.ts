import * as THREE from 'three';

export interface StudioBackdropHandle {
  group: THREE.Group;
  dispose: () => void;
}

export function createStudioBackdrop(): StudioBackdropHandle {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  // Curved cyclorama sweep: floor -> cove -> vertical wall
  // Profile along (z, y) from front floor to top wall
  const profilePoints: Array<{ z: number; y: number; color: THREE.Color }> = [];
  const floorColorFront = new THREE.Color('#c6cbd1');
  const floorColorMid = new THREE.Color('#adb3ba');
  const coveColor = new THREE.Color('#7c848d');
  const wallColorMid = new THREE.Color('#475059');
  const wallColorTop = new THREE.Color('#13171c');

  // Floor segments from z = +11 back to z = -2.2
  const floorSteps = 14;
  for (let i = 0; i <= floorSteps; i++) {
    const t = i / floorSteps;
    const z = 11 - t * 13.2;
    const col = floorColorFront.clone().lerp(floorColorMid, t);
    profilePoints.push({ z, y: 0, color: col });
  }

  // Smooth quarter-circle cove from z = -2.2, y = 0 to z = -4.2, y = 2.0
  const coveRadius = 2.0;
  const coveCenterZ = -2.2;
  const coveCenterY = coveRadius;
  const coveSteps = 16;
  for (let i = 1; i <= coveSteps; i++) {
    const t = i / coveSteps;
    const angle = -Math.PI / 2 - (t * Math.PI) / 2; // -90deg -> -180deg
    const z = coveCenterZ + Math.cos(angle) * coveRadius;
    const y = coveCenterY + Math.sin(angle) * coveRadius;
    const col = floorColorMid.clone().lerp(coveColor, Math.pow(t, 0.85));
    profilePoints.push({ z, y, color: col });
  }

  // Back wall rising from y = 2.0 up to y = 7.5
  const wallSteps = 14;
  for (let i = 1; i <= wallSteps; i++) {
    const t = i / wallSteps;
    const y = 2.0 + t * 5.5;
    const col =
      t < 0.35
        ? coveColor.clone().lerp(wallColorMid, t / 0.35)
        : wallColorMid.clone().lerp(wallColorTop, (t - 0.35) / 0.65);
    profilePoints.push({ z: -4.2, y, color: col });
  }

  const width = 34;
  const xSegs = 28;
  const ySegs = profilePoints.length - 1;

  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy < profilePoints.length; iy++) {
    const pt = profilePoints[iy];
    const v = iy / ySegs;
    for (let ix = 0; ix <= xSegs; ix++) {
      const u = ix / xSegs;
      const x = (u - 0.5) * width;
      positions.push(x, pt.y, pt.z);
      // Slight radial darkening toward outer edges of studio
      const edgeFade = 1 - Math.min(0.28, Math.pow(Math.abs(u - 0.5) * 1.4, 2) * 0.25);
      colors.push(
        pt.color.r * edgeFade,
        pt.color.g * edgeFade,
        pt.color.b * edgeFade
      );
      uvs.push(u, v);
    }
  }

  for (let iy = 0; iy < ySegs; iy++) {
    for (let ix = 0; ix < xSegs; ix++) {
      const a = iy * (xSegs + 1) + ix;
      const b = a + 1;
      const c = (iy + 1) * (xSegs + 1) + ix;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const cycGeo = new THREE.BufferGeometry();
  cycGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  cycGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  cycGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  cycGeo.setIndex(indices);
  cycGeo.computeVertexNormals();
  geometries.push(cycGeo);

  const cycMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.78,
    metalness: 0.04,
  });
  materials.push(cycMat);

  const cycMesh = new THREE.Mesh(cycGeo, cycMat);
  cycMesh.receiveShadow = true;
  group.add(cycMesh);

  // Subtle architectural wing walls on left & right (matching the 00:00 room perspective lines)
  const wingGeo = new THREE.PlaneGeometry(14, 7.5);
  geometries.push(wingGeo);

  const wingCanvas = document.createElement('canvas');
  wingCanvas.width = 64;
  wingCanvas.height = 256;
  const wCtx = wingCanvas.getContext('2d')!;
  const wGrad = wCtx.createLinearGradient(0, 0, 0, 256);
  wGrad.addColorStop(0, '#12161b');
  wGrad.addColorStop(0.55, '#4b545e');
  wGrad.addColorStop(1, '#9ca3ac');
  wCtx.fillStyle = wGrad;
  wCtx.fillRect(0, 0, 64, 256);
  const wingTex = new THREE.CanvasTexture(wingCanvas);
  wingTex.colorSpace = THREE.SRGBColorSpace;

  const wingMat = new THREE.MeshStandardMaterial({
    map: wingTex,
    roughness: 0.85,
    metalness: 0.05,
  });
  materials.push(wingMat);

  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.position.set(-7.8, 3.7, 2.2);
  leftWing.rotation.y = Math.PI / 2 - 0.14;
  leftWing.receiveShadow = true;
  group.add(leftWing);

  const rightWing = new THREE.Mesh(wingGeo, wingMat);
  rightWing.position.set(7.8, 3.7, 2.2);
  rightWing.rotation.y = -Math.PI / 2 + 0.14;
  rightWing.receiveShadow = true;
  group.add(rightWing);

  // Subtle architectural floor seam lines matching 00:00 perspective
  const seamMat = new THREE.MeshBasicMaterial({
    color: 0x626a73,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  materials.push(seamMat);

  for (const xPos of [-6.9, 6.9]) {
    const seamGeo = new THREE.PlaneGeometry(0.025, 13.5);
    geometries.push(seamGeo);
    const seam = new THREE.Mesh(seamGeo, seamMat);
    seam.rotation.x = -Math.PI / 2;
    seam.position.set(xPos, 0.003, 3.5);
    group.add(seam);
  }

  return {
    group,
    dispose: () => {
      wingTex.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
