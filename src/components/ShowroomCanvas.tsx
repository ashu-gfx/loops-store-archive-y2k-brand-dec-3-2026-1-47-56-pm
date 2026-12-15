import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import gsap from 'gsap';
import {
  GarmentItem,
  MAN_GARMENTS,
  RackCategory,
  WOMAN_GARMENTS,
} from '../data/catalog';
import { createStudioBackdrop } from '../three/studioBackdrop';
import { createGarmentRack } from '../three/garmentRack';
import { createGarmentMesh, GarmentMeshHandle } from '../three/garmentMesh';
import { loadGarmentModel } from '../three/garmentModels';
import { disposeAllGarmentTextures } from '../three/garmentTextures';
import { ShowroomSoftware3D } from './ShowroomSoftware3D';

export type ViewMode = 'store' | 'man' | 'woman';

interface ShowroomCanvasProps {
  entered: boolean;
  viewMode: ViewMode;
  activeGarmentId: string | null;
  inspectedGarmentId: string | null;
  onSelectRack: (category: RackCategory) => void;
  onHoverGarment: (id: string | null) => void;
  onInspectGarment: (item: GarmentItem) => void;
}

const MAN_RACK_X = -2.65;
const WOMAN_RACK_X = 2.65;
const RESTING_GARMENT_Y_ROT = Math.PI * 0.44;

// Pre-allocated math objects to avoid GC in animation loop
const _projVec = new THREE.Vector3();
const _worldAnchor = new THREE.Vector3();

export const ShowroomCanvas: React.FC<ShowroomCanvasProps> = ({
  entered,
  viewMode,
  activeGarmentId,
  inspectedGarmentId,
  onSelectRack,
  onHoverGarment,
  onInspectGarment,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const floatingTagRef = useRef<HTMLDivElement>(null);
  const floatingTagTextRef = useRef<HTMLSpanElement>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [modelsReady, setModelsReady] = useState(false);

  // Latest props in refs so event handlers inside single-mount WebGL effect stay current
  const stateRef = useRef({
    entered,
    viewMode,
    activeGarmentId,
    inspectedGarmentId,
  });
  stateRef.current = {
    entered,
    viewMode,
    activeGarmentId,
    inspectedGarmentId,
  };

  const callbacksRef = useRef({
    onSelectRack,
    onHoverGarment,
    onInspectGarment,
  });
  callbacksRef.current = {
    onSelectRack,
    onHoverGarment,
    onInspectGarment,
  };

  // Refs to scene handles for GSAP choreography triggered by React prop updates
  const sceneHandlesRef = useRef<{
    camera: THREE.PerspectiveCamera;
    camTarget: THREE.Vector3;
    garmentHandles: GarmentMeshHandle[];
    spinOffset: { value: number };
  } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Create a single WebGL2 context directly so we never leak probe contexts
    // and never trigger an uncaught WebGLRenderer error if WebGL is disabled.
    const canvas = document.createElement('canvas');
    let gl: WebGL2RenderingContext | null = null;
    try {
      gl = canvas.getContext('webgl2', {
        alpha: false,
        antialias: true,
        powerPreference: 'default',
        failIfMajorPerformanceCaveat: false,
      }) as WebGL2RenderingContext | null;
    } catch {
      gl = null;
    }

    if (!gl) {
      setWebglUnavailable(true);
      return;
    }

    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(
      gpu
    );

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        context: gl,
        antialias: !isSoftwareGl,
        powerPreference: 'default',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#14181e');
    scene.fog = new THREE.Fog('#434c56', 11, 26);

    // Studio environment reflection for chrome garment racks
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(
      new RoomEnvironment(),
      0.04
    ).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      40,
      container.clientWidth / container.clientHeight,
      0.1,
      60
    );
    camera.position.set(0, 1.48, 7.6);

    const camTarget = new THREE.Vector3(0, 1.25, 0);
    camera.lookAt(camTarget);

    // Studio 3-point lighting + cool hemisphere fill
    const hemiLight = new THREE.HemisphereLight('#d2deeb', '#535a63', 0.92);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff8ee', 1.45);
    keyLight.position.set(3.2, 6.2, 5.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -6.5;
    keyLight.shadow.camera.right = 6.5;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -2;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#c6d6ea', 0.72);
    fillLight.position.set(-5.0, 3.5, 4.2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#e8eef5', 0.55);
    rimLight.position.set(0, 4.2, -4.5);
    scene.add(rimLight);

    // Studio cyclorama room
    const backdrop = createStudioBackdrop();
    scene.add(backdrop.group);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Man & Woman racks
    const manRack = createGarmentRack('man', maxAniso);
    manRack.group.position.set(MAN_RACK_X, 0, 0);
    scene.add(manRack.group);

    const womanRack = createGarmentRack('woman', maxAniso);
    womanRack.group.position.set(WOMAN_RACK_X, 0, 0);
    scene.add(womanRack.group);

    // Populate 10 real 3D GLB garments per rack once tshirt.glb and hoodie.glb finish loading
    const garmentHandles: GarmentMeshHandle[] = [];
    const rackHitBoxes = [manRack.hitBox, womanRack.hitBox];
    const garmentHitMeshes: THREE.Mesh[] = [];
    const spinOffset = { value: 0 };

    sceneHandlesRef.current = {
      camera,
      camTarget,
      garmentHandles,
      spinOffset,
    };

    Promise.allSettled([
      loadGarmentModel('tshirt'),
      loadGarmentModel('hoodie'),
    ]).then((results) => {
      if (disposed) return;

      const tshirtProto =
        results[0].status === 'fulfilled' ? results[0].value : null;
      const hoodieProto =
        results[1].status === 'fulfilled' ? results[1].value : null;

      if (!tshirtProto && !hoodieProto) {
        console.error('Failed to load 3D garment models', results);
        return;
      }

      const populateRack = (
        items: GarmentItem[],
        rackGroup: THREE.Group,
        railY: number,
        usableWidth: number
      ) => {
        const count = items.length;
        items.forEach((item, idx) => {
          const isHoodie =
            item.silhouette === 'hoodie' ||
            item.silhouette === 'zip-hoodie' ||
            item.silhouette === 'long-hoodie' ||
            item.silhouette === 'track-jacket' ||
            item.silhouette === 'cardigan';
          const proto = isHoodie
            ? hoodieProto || tshirtProto!
            : tshirtProto || hoodieProto!;
          const t = count > 1 ? idx / (count - 1) - 0.5 : 0;
          const baseX = t * usableWidth;
          const handle = createGarmentMesh(item, proto, baseX, maxAniso);
          handle.root.position.set(baseX, railY, 0);

          const focusId =
            stateRef.current.inspectedGarmentId ||
            stateRef.current.activeGarmentId;
          const isFocused =
            item.id === focusId && stateRef.current.viewMode !== 'store';
          handle.garmentPivot.rotation.y = isFocused
            ? 0
            : RESTING_GARMENT_Y_ROT;
          if (isFocused) {
            handle.root.position.z = 0.36;
            handle.root.scale.setScalar(1.06);
          }

          rackGroup.add(handle.root);
          garmentHandles.push(handle);
          garmentHitMeshes.push(handle.hitMesh);
        });
      };

      populateRack(
        MAN_GARMENTS,
        manRack.group,
        manRack.railY,
        manRack.railWidth
      );
      populateRack(
        WOMAN_GARMENTS,
        womanRack.group,
        womanRack.railY,
        womanRack.railWidth
      );

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }
      setModelsReady(true);
    });

    // Raycasting & pointer interaction
    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2(0, 0);
    const smoothParallax = new THREE.Vector2(0, 0);
    let lastRaycastTime = 0;
    let isDraggingInspect = false;
    let dragStartX = 0;
    let dragMoved = false;

    const updatePointerNDC = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointerNDC(e.clientX, e.clientY);

      if (isDraggingInspect && stateRef.current.inspectedGarmentId) {
        const dx = e.clientX - dragStartX;
        if (Math.abs(dx) > 3) dragMoved = true;
        spinOffset.value += (e.movementX || 0) * 0.012;
        return;
      }

      if (!stateRef.current.entered) return;

      const now = performance.now();
      if (now - lastRaycastTime < 32) return;
      lastRaycastTime = now;

      raycaster.setFromCamera(pointerNDC, camera);

      if (stateRef.current.viewMode === 'store') {
        const hits = raycaster.intersectObjects(rackHitBoxes, false);
        renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'default';
      } else if (!stateRef.current.inspectedGarmentId) {
        const targetMeshes = garmentHitMeshes.filter(
          (m) => m.userData.rackCategory === stateRef.current.viewMode
        );
        const hits = raycaster.intersectObjects(targetMeshes, false);
        if (hits.length > 0) {
          const id = hits[0].object.userData.garmentId as string;
          renderer.domElement.style.cursor = 'pointer';
          if (stateRef.current.activeGarmentId !== id) {
            callbacksRef.current.onHoverGarment(id);
          }
        } else {
          renderer.domElement.style.cursor = 'default';
        }
      } else {
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      dragStartX = e.clientX;
      dragMoved = false;
      if (stateRef.current.inspectedGarmentId) {
        isDraggingInspect = true;
        renderer.domElement.style.cursor = 'grabbing';
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (isDraggingInspect) {
        isDraggingInspect = false;
        renderer.domElement.style.cursor = stateRef.current.inspectedGarmentId
          ? 'grab'
          : 'default';
        if (dragMoved) return;
      }

      if (!stateRef.current.entered) return;

      updatePointerNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNDC, camera);

      if (stateRef.current.viewMode === 'store') {
        const hits = raycaster.intersectObjects(rackHitBoxes, false);
        if (hits.length > 0) {
          const cat = hits[0].object.userData.rackCategory as RackCategory;
          callbacksRef.current.onSelectRack(cat);
        }
        return;
      }

      if (!stateRef.current.inspectedGarmentId) {
        const targetMeshes = garmentHitMeshes.filter(
          (m) => m.userData.rackCategory === stateRef.current.viewMode
        );
        const hits = raycaster.intersectObjects(targetMeshes, false);
        if (hits.length > 0) {
          const id = hits[0].object.userData.garmentId as string;
          const found = garmentHandles.find((g) => g.item.id === id);
          if (found) {
            callbacksRef.current.onInspectGarment(found.item);
          }
        }
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointermove', onPointerMove);
    domEl.addEventListener('pointerdown', onPointerDown);
    domEl.addEventListener('pointerup', onPointerUp);
    domEl.addEventListener('webglcontextlost', onContextLost);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Animation loop with software WebGL pacing
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // Subtle mouse parallax
      const parallaxStrength = stateRef.current.inspectedGarmentId ? 0.03 : 0.14;
      smoothParallax.x = THREE.MathUtils.damp(
        smoothParallax.x,
        pointerNDC.x * parallaxStrength,
        4.5,
        dt
      );
      smoothParallax.y = THREE.MathUtils.damp(
        smoothParallax.y,
        pointerNDC.y * parallaxStrength * 0.45,
        4.5,
        dt
      );

      // Gentle ambient sway on inspected or focused garment + manual spin offset
      const inspectedId = stateRef.current.inspectedGarmentId;
      const activeId = stateRef.current.activeGarmentId;
      for (let i = 0; i < garmentHandles.length; i++) {
        const g = garmentHandles[i];
        if (inspectedId === g.item.id) {
          g.garmentPivot.rotation.y = THREE.MathUtils.damp(
            g.garmentPivot.rotation.y,
            spinOffset.value + Math.sin(elapsed * 0.8) * 0.05,
            8,
            dt
          );
        } else if (activeId === g.item.id) {
          g.garmentPivot.rotation.z = Math.sin(elapsed * 1.4) * 0.012;
        } else {
          g.garmentPivot.rotation.z = THREE.MathUtils.damp(
            g.garmentPivot.rotation.z,
            0,
            6,
            dt
          );
        }
      }

      // Apply subtle parallax lookAt offset
      camera.lookAt(
        camTarget.x + smoothParallax.x,
        camTarget.y + smoothParallax.y,
        camTarget.z
      );

      renderer.render(scene, camera);

      // Project active garment's bottom anchor to update yellow label position smoothly
      const tagEl = floatingTagRef.current;
      const tagTextEl = floatingTagTextRef.current;
      const labelTargetId = inspectedId || activeId;
      if (
        tagEl &&
        tagTextEl &&
        stateRef.current.entered &&
        stateRef.current.viewMode !== 'store' &&
        labelTargetId
      ) {
        const targetHandle = garmentHandles.find(
          (g) => g.item.id === labelTargetId
        );
        if (targetHandle) {
          targetHandle.bottomAnchor.getWorldPosition(_worldAnchor);
          _projVec.copy(_worldAnchor).project(camera);
          const sx = ((_projVec.x + 1) / 2) * container.clientWidth;
          const sy = ((-_projVec.y + 1) / 2) * container.clientHeight;
          tagEl.style.opacity = '1';
          tagEl.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, 8px)`;
          if (tagTextEl.textContent !== targetHandle.item.name) {
            tagTextEl.textContent = targetHandle.item.name;
          }
        } else {
          tagEl.style.opacity = '0';
        }
      } else if (tagEl) {
        tagEl.style.opacity = '0';
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      domEl.removeEventListener('pointermove', onPointerMove);
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('pointerup', onPointerUp);
      domEl.removeEventListener('webglcontextlost', onContextLost);

      garmentHandles.forEach((g) => g.dispose());
      disposeAllGarmentTextures();
      manRack.dispose();
      womanRack.dispose();
      backdrop.dispose();
      envTex.dispose();
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
      sceneHandlesRef.current = null;
    };
  }, []);

  // GSAP Camera Choreography on viewMode / inspectedGarmentId change
  useEffect(() => {
    const handles = sceneHandlesRef.current;
    if (!handles) return;

    const { camera, camTarget, garmentHandles, spinOffset } = handles;
    gsap.killTweensOf(camera.position);
    gsap.killTweensOf(camTarget);

    if (inspectedGarmentId) {
      const target = garmentHandles.find(
        (g) => g.item.id === inspectedGarmentId
      );
      if (target) {
        spinOffset.value = 0;
        const rackX =
          target.item.category === 'man' ? MAN_RACK_X : WOMAN_RACK_X;
        const worldX = rackX + target.baseX;
        gsap.to(camera.position, {
          x: worldX,
          y: 1.46,
          z: 1.62,
          duration: 0.95,
          ease: 'power3.inOut',
        });
        gsap.to(camTarget, {
          x: worldX,
          y: 1.38,
          z: 0,
          duration: 0.95,
          ease: 'power3.inOut',
        });
      }
      return;
    }

    if (viewMode === 'store') {
      gsap.to(camera.position, {
        x: 0,
        y: 1.48,
        z: 7.6,
        duration: 1.15,
        ease: 'power3.inOut',
      });
      gsap.to(camTarget, {
        x: 0,
        y: 1.25,
        z: 0,
        duration: 1.15,
        ease: 'power3.inOut',
      });
    } else {
      const rackX = viewMode === 'man' ? MAN_RACK_X : WOMAN_RACK_X;
      gsap.to(camera.position, {
        x: rackX,
        y: 1.45,
        z: 2.82,
        duration: 1.1,
        ease: 'power3.inOut',
      });
      gsap.to(camTarget, {
        x: rackX,
        y: 1.40,
        z: 0,
        duration: 1.1,
        ease: 'power3.inOut',
      });
    }
  }, [viewMode, inspectedGarmentId, modelsReady]);

  // GSAP Garment Rotation & Neighbor Parting Choreography
  useEffect(() => {
    const handles = sceneHandlesRef.current;
    if (!handles) return;
    const { garmentHandles } = handles;

    const focusId = inspectedGarmentId || activeGarmentId;
    const focused = garmentHandles.find((g) => g.item.id === focusId) || null;
    const focusedRackList = focused
      ? garmentHandles.filter((g) => g.item.category === focused.item.category)
      : [];
    const focusedIdx = focused ? focusedRackList.indexOf(focused) : -1;

    garmentHandles.forEach((g) => {
      gsap.killTweensOf(g.root.position);
      gsap.killTweensOf(g.root.scale);
      if (g.item.id !== inspectedGarmentId) {
        gsap.killTweensOf(g.garmentPivot.rotation);
      }

      const isFocused = g.item.id === focusId && viewMode !== 'store';

      if (isFocused) {
        gsap.to(g.garmentPivot.rotation, {
          y: 0,
          duration: 0.55,
          ease: 'power3.out',
        });
        gsap.to(g.root.position, {
          x: g.baseX,
          z: 0.36,
          duration: 0.5,
          ease: 'power3.out',
        });
        gsap.to(g.root.scale, {
          x: 1.06,
          y: 1.06,
          z: 1.06,
          duration: 0.5,
          ease: 'power3.out',
        });
      } else {
        // Part immediate neighbors cleanly so the focused garment has full clearance
        let pushX = 0;
        if (
          focused &&
          viewMode !== 'store' &&
          g.item.category === focused.item.category &&
          focusedIdx !== -1
        ) {
          const myIdx = focusedRackList.indexOf(g);
          const diff = myIdx - focusedIdx;
          if (diff === -1) pushX = -0.22;
          else if (diff === 1) pushX = 0.22;
          else if (diff === -2) pushX = -0.10;
          else if (diff === 2) pushX = 0.10;
        }

        gsap.to(g.garmentPivot.rotation, {
          y: RESTING_GARMENT_Y_ROT,
          duration: 0.55,
          ease: 'power3.out',
        });
        gsap.to(g.root.position, {
          x: g.baseX + pushX,
          z: 0,
          duration: 0.5,
          ease: 'power3.out',
        });
        gsap.to(g.root.scale, {
          x: 1,
          y: 1,
          z: 1,
          duration: 0.5,
          ease: 'power3.out',
        });
      }
    });
  }, [activeGarmentId, inspectedGarmentId, viewMode, modelsReady]);

  if (webglUnavailable) {
    return (
      <ShowroomSoftware3D
        entered={entered}
        viewMode={viewMode}
        activeGarmentId={activeGarmentId}
        inspectedGarmentId={inspectedGarmentId}
        onSelectRack={onSelectRack}
        onHoverGarment={onHoverGarment}
        onInspectGarment={onInspectGarment}
      />
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Isolated WebGL mount container; softly blurred only on the intro hero screen */}
      <div
        ref={containerRef}
        className={`w-full h-full transition-[filter] duration-700 ease-out ${
          entered ? 'blur-0' : 'blur-[14px] scale-[1.03]'
        }`}
      />

      {/* World-projected yellow garment label matching 00:03-00:06 */}
      <div
        ref={floatingTagRef}
        className="pointer-events-none fixed top-0 left-0 z-20 opacity-0 transition-opacity duration-200"
      >
        <span
          ref={floatingTagTextRef}
          className="loops-yellow-tag inline-block px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.06em] uppercase whitespace-nowrap shadow-sm"
        />
      </div>
    </div>
  );
};
