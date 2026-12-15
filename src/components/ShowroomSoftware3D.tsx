import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import {
  GarmentItem,
  MAN_GARMENTS,
  RackCategory,
  WOMAN_GARMENTS,
} from '../data/catalog';
import {
  loadGarmentModel,
  NormalizedGarmentModel,
  SoftwareTriangle,
} from '../three/garmentModels';
import { createGarmentTexture } from '../three/garmentTextures';
import { ViewMode } from './ShowroomCanvas';

interface ShowroomSoftware3DProps {
  entered: boolean;
  viewMode: ViewMode;
  activeGarmentId: string | null;
  inspectedGarmentId: string | null;
  onSelectRack: (category: RackCategory) => void;
  onHoverGarment: (id: string | null) => void;
  onInspectGarment: (item: GarmentItem) => void;
}

interface Garment3DInstance {
  item: GarmentItem;
  rackX: number;
  baseX: number;
  currentX: number;
  currentZ: number;
  rotY: number;
  scale: number;
  targetHeight: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  modelYOffset: number;
  tris: SoftwareTriangle[];
  triRGB: Uint8Array;
  screenBounds: { minX: number; maxX: number; minY: number; maxY: number };
  anchorScreen: { x: number; y: number };
}

const MAN_RACK_X = -2.65;
const WOMAN_RACK_X = 2.65;
const RESTING_ROT_Y = Math.PI * 0.44;
const RAIL_Y = 1.88;
const USABLE_WIDTH = 2.95;

function sampleTextureRGB(
  item: GarmentItem,
  tris: SoftwareTriangle[]
): Uint8Array {
  const rgb = new Uint8Array(tris.length * 3);
  const tex = createGarmentTexture(item, 1);
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    rgb.fill(180);
    return rgb;
  }

  const w = canvas.width;
  const h = canvas.height;
  const data = ctx.getImageData(0, 0, w, h).data;

  for (let i = 0; i < tris.length; i++) {
    const t = tris[i];
    const px = Math.min(w - 1, Math.max(0, Math.floor(t.u * (w - 1))));
    // CanvasTexture flipY=true -> v=1 is top (row 0)
    const py = Math.min(h - 1, Math.max(0, Math.floor((1 - t.v) * (h - 1))));
    const idx = (py * w + px) * 4;
    rgb[i * 3] = data[idx];
    rgb[i * 3 + 1] = data[idx + 1];
    rgb[i * 3 + 2] = data[idx + 2];
  }
  return rgb;
}

export const ShowroomSoftware3D: React.FC<ShowroomSoftware3DProps> = ({
  entered,
  viewMode,
  activeGarmentId,
  inspectedGarmentId,
  onSelectRack,
  onHoverGarment,
  onInspectGarment,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const floatingTagRef = useRef<HTMLDivElement>(null);
  const floatingTagTextRef = useRef<HTMLSpanElement>(null);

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

  const camStateRef = useRef({
    pos: { x: 0, y: 1.48, z: 7.6 },
    target: { x: 0, y: 1.25, z: 0 },
    spinOffset: 0,
    instances: [] as Garment3DInstance[],
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(canvas.clientWidth * dpr);
      canvas.height = Math.floor(canvas.clientHeight * dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    // Load the real 3D GLB assets via GLTFLoader (pure CPU JS, zero WebGL required)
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

      const buildInstances = (
        items: GarmentItem[],
        rackX: number
      ): Garment3DInstance[] =>
        items.map((item, idx) => {
          const isHoodie =
            item.silhouette === 'hoodie' ||
            item.silhouette === 'zip-hoodie' ||
            item.silhouette === 'long-hoodie' ||
            item.silhouette === 'track-jacket' ||
            item.silhouette === 'cardigan';
          const proto: NormalizedGarmentModel = isHoodie
            ? hoodieProto || tshirtProto!
            : tshirtProto || hoodieProto!;
          const isLong = item.silhouette === 'long-hoodie';
          const isCropped = item.silhouette === 'cropped-top';
          const targetHeight = isLong
            ? 0.92
            : isCropped
            ? 0.58
            : isHoodie
            ? 0.84
            : 0.74;

          const t = items.length > 1 ? idx / (items.length - 1) - 0.5 : 0;
          const baseX = t * USABLE_WIDTH;

          return {
            item,
            rackX,
            baseX,
            currentX: baseX,
            currentZ: 0,
            rotY: RESTING_ROT_Y,
            scale: 1,
            targetHeight,
            scaleX: targetHeight * (isHoodie ? 0.82 : 0.86),
            scaleY: targetHeight,
            scaleZ: targetHeight * 0.92,
            modelYOffset: isHoodie ? -0.035 : -0.095,
            tris: proto.softwareTris,
            triRGB: sampleTextureRGB(item, proto.softwareTris),
            screenBounds: { minX: 0, maxX: 0, minY: 0, maxY: 0 },
            anchorScreen: { x: 0, y: 0 },
          };
        });

      const built = [
        ...buildInstances(MAN_GARMENTS, MAN_RACK_X),
        ...buildInstances(WOMAN_GARMENTS, WOMAN_RACK_X),
      ];

      const focusId =
        stateRef.current.inspectedGarmentId ||
        stateRef.current.activeGarmentId;
      const activeMode = stateRef.current.viewMode;
      if (focusId && activeMode !== 'store') {
        const focused = built.find((g) => g.item.id === focusId);
        if (focused) {
          const list = built.filter(
            (g) => g.item.category === focused.item.category
          );
          const focusedIdx = list.indexOf(focused);
          built.forEach((inst) => {
            if (inst.item.id === focusId) {
              inst.rotY = 0;
              inst.currentZ = 0.36;
              inst.scale = 1.06;
            } else if (inst.item.category === focused.item.category) {
              const diff = list.indexOf(inst) - focusedIdx;
              if (diff === -1) inst.currentX = inst.baseX - 0.22;
              else if (diff === 1) inst.currentX = inst.baseX + 0.22;
              else if (diff === -2) inst.currentX = inst.baseX - 0.10;
              else if (diff === 2) inst.currentX = inst.baseX + 0.10;
            }
          });
        }
      }

      camStateRef.current.instances = built;
    });

    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
    const _v = new THREE.Vector3();

    const projectPoint = (
      x: number,
      y: number,
      z: number,
      width: number,
      height: number
    ) => {
      _v.set(x, y, z).project(camera);
      return {
        x: ((_v.x + 1) / 2) * width,
        y: ((-_v.y + 1) / 2) * height,
        z: _v.z,
      };
    };

    const pointer = { x: 0, y: 0 };
    const smoothParallax = { x: 0, y: 0 };
    let isDragging = false;
    let dragMoved = false;
    let dragStartX = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (isDragging && stateRef.current.inspectedGarmentId) {
        if (Math.abs(e.clientX - dragStartX) > 3) dragMoved = true;
        camStateRef.current.spinOffset += (e.movementX || 0) * 0.012;
        return;
      }

      if (!stateRef.current.entered) return;

      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;

      if (stateRef.current.viewMode === 'store') {
        const halfW = rect.width / 2;
        canvas.style.cursor =
          sx > halfW * 0.15 && sx < rect.width - halfW * 0.15 ? 'pointer' : 'default';
        return;
      }

      if (!stateRef.current.inspectedGarmentId) {
        let hitId: string | null = null;
        let bestDist = Infinity;
        for (const inst of camStateRef.current.instances) {
          if (inst.item.category !== stateRef.current.viewMode) continue;
          const b = inst.screenBounds;
          if (sx >= b.minX && sx <= b.maxX && sy >= b.minY && sy <= b.maxY) {
            const cx = (b.minX + b.maxX) * 0.5;
            const d = Math.abs(sx - cx);
            if (d < bestDist) {
              bestDist = d;
              hitId = inst.item.id;
            }
          }
        }
        canvas.style.cursor = hitId ? 'pointer' : 'default';
        if (hitId && stateRef.current.activeGarmentId !== hitId) {
          callbacksRef.current.onHoverGarment(hitId);
        }
      } else {
        canvas.style.cursor = 'grab';
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      dragStartX = e.clientX;
      dragMoved = false;
      if (stateRef.current.inspectedGarmentId) {
        isDragging = true;
        canvas.style.cursor = 'grabbing';
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (isDragging) {
        isDragging = false;
        canvas.style.cursor = stateRef.current.inspectedGarmentId
          ? 'grab'
          : 'default';
        if (dragMoved) return;
      }

      if (!stateRef.current.entered) return;
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;

      if (stateRef.current.viewMode === 'store') {
        callbacksRef.current.onSelectRack(sx < rect.width / 2 ? 'man' : 'woman');
        return;
      }

      if (!stateRef.current.inspectedGarmentId) {
        let hitInst: Garment3DInstance | null = null;
        let bestDist = Infinity;
        for (const inst of camStateRef.current.instances) {
          if (inst.item.category !== stateRef.current.viewMode) continue;
          const b = inst.screenBounds;
          if (sx >= b.minX && sx <= b.maxX && sy >= b.minY && sy <= b.maxY) {
            const cx = (b.minX + b.maxX) * 0.5;
            const d = Math.abs(sx - cx);
            if (d < bestDist) {
              bestDist = d;
              hitInst = inst;
            }
          }
        }
        if (hitInst) {
          callbacksRef.current.onInspectGarment(hitInst.item);
        }
      }
    };

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerup', onPointerUp);

    // Light direction (key top-front-right)
    const lx = 0.42;
    const ly = 0.65;
    const lz = 0.63;

    // Reusable projected triangle buffer for sorting
    interface DrawTri {
      x0: number;
      y0: number;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      depth: number;
      fill: string;
    }
    const drawList: DrawTri[] = [];

    const drawRack = (
      rackX: number,
      category: RackCategory,
      width: number,
      height: number,
      dpr: number
    ) => {
      const halfW = 1.73;
      const cornerR = 0.18;

      // Wall label ("man / clothing" or "woman / clothing")
      const labelPos = projectPoint(rackX - 0.12, 2.38, -0.52, width, height);
      const scaleFactor = Math.max(0.4, 2.8 / Math.max(1.2, camera.position.z));
      ctx.save();
      ctx.translate(labelPos.x, labelPos.y);
      ctx.fillStyle = 'rgba(20, 25, 32, 0.52)';
      ctx.strokeStyle = 'rgba(20, 25, 32, 0.35)';
      ctx.lineWidth = 1.5 * dpr;
      const r = 10 * scaleFactor * dpr;
      ctx.beginPath();
      ctx.arc(r, -r * 1.4, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r * 2.8, -r * 1.4, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = `500 ${Math.round(42 * scaleFactor * dpr)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textBaseline = 'top';
      ctx.fillText(category === 'man' ? 'man /' : 'woman /', 0, 0);
      ctx.fillText('clothing', 0, 44 * scaleFactor * dpr);
      ctx.restore();

      // Floor shadows under bases
      for (const bx of [rackX - halfW, rackX + halfW]) {
        const sp = projectPoint(bx, 0.01, 0, width, height);
        const rx = 44 * scaleFactor * dpr;
        const ry = 12 * scaleFactor * dpr;
        const grad = ctx.createRadialGradient(sp.x, sp.y, 1, sp.x, sp.y, rx);
        grad.addColorStop(0, 'rgba(12, 16, 20, 0.38)');
        grad.addColorStop(1, 'rgba(12, 16, 20, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(sp.x, sp.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Chrome tubular rail
      const pBL = projectPoint(rackX - halfW, 0.38, 0, width, height);
      const pTL1 = projectPoint(rackX - halfW, RAIL_Y - cornerR, 0, width, height);
      const pTLc = projectPoint(rackX - halfW, RAIL_Y, 0, width, height);
      const pTL2 = projectPoint(rackX - halfW + cornerR, RAIL_Y, 0, width, height);
      const pTR1 = projectPoint(rackX + halfW - cornerR, RAIL_Y, 0, width, height);
      const pTRc = projectPoint(rackX + halfW, RAIL_Y, 0, width, height);
      const pTR2 = projectPoint(rackX + halfW, RAIL_Y - cornerR, 0, width, height);
      const pBR = projectPoint(rackX + halfW, 0.38, 0, width, height);

      const railGrad = ctx.createLinearGradient(pTLc.x, pTLc.y - 4 * dpr, pTLc.x, pTLc.y + 4 * dpr);
      railGrad.addColorStop(0, '#f4f7fb');
      railGrad.addColorStop(0.5, '#9ea7b2');
      railGrad.addColorStop(1, '#58606b');

      ctx.strokeStyle = railGrad;
      ctx.lineWidth = Math.max(2.5, 6.2 * scaleFactor * dpr);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pBL.x, pBL.y);
      ctx.lineTo(pTL1.x, pTL1.y);
      ctx.quadraticCurveTo(pTLc.x, pTLc.y, pTL2.x, pTL2.y);
      ctx.lineTo(pTR1.x, pTR1.y);
      ctx.quadraticCurveTo(pTRc.x, pTRc.y, pTR2.x, pTR2.y);
      ctx.lineTo(pBR.x, pBR.y);
      ctx.stroke();

      // Teardrop chrome pedestals
      for (const bx of [rackX - halfW, rackX + halfW]) {
        const bot = projectPoint(bx, 0, 0, width, height);
        const top = projectPoint(bx, 0.42, 0, width, height);
        const h = bot.y - top.y;
        const w = h * 0.34;
        const tGrad = ctx.createLinearGradient(bot.x - w, bot.y, bot.x + w, bot.y);
        tGrad.addColorStop(0, '#78808b');
        tGrad.addColorStop(0.32, '#f1f5fa');
        tGrad.addColorStop(0.6, '#87909c');
        tGrad.addColorStop(0.85, '#dce2e9');
        tGrad.addColorStop(1, '#6c747e');
        ctx.fillStyle = tGrad;
        ctx.beginPath();
        ctx.moveTo(top.x - w * 0.14, top.y);
        ctx.bezierCurveTo(
          bot.x - w * 0.35,
          top.y + h * 0.45,
          bot.x - w,
          bot.y - h * 0.28,
          bot.x - w * 0.92,
          bot.y - h * 0.08
        );
        ctx.quadraticCurveTo(bot.x, bot.y + h * 0.05, bot.x + w * 0.92, bot.y - h * 0.08);
        ctx.bezierCurveTo(
          bot.x + w,
          bot.y - h * 0.28,
          bot.x + w * 0.35,
          top.y + h * 0.45,
          top.x + w * 0.14,
          top.y
        );
        ctx.closePath();
        ctx.fill();
      }
    };

    const renderFrame = () => {
      if (disposed) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.width;
      const height = canvas.height;
      const cssW = canvas.clientWidth;
      const cssH = canvas.clientHeight;

      // Studio cyclorama background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, '#12161b');
      bgGrad.addColorStop(0.28, '#283039');
      bgGrad.addColorStop(0.55, '#646d76');
      bgGrad.addColorStop(0.74, '#b3b9c0');
      bgGrad.addColorStop(1, '#cfd4da');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Update camera from GSAP-animated state + subtle parallax
      const strength = stateRef.current.inspectedGarmentId ? 0.025 : 0.12;
      smoothParallax.x += (pointer.x * strength - smoothParallax.x) * 0.08;
      smoothParallax.y += (pointer.y * strength * 0.4 - smoothParallax.y) * 0.08;

      const cs = camStateRef.current;
      camera.aspect = width / Math.max(1, height);
      camera.updateProjectionMatrix();
      camera.position.set(cs.pos.x, cs.pos.y, cs.pos.z);
      camera.lookAt(
        cs.target.x + smoothParallax.x,
        cs.target.y + smoothParallax.y,
        cs.target.z
      );
      camera.updateMatrixWorld(true);

      // Subtle architectural floor lines
      ctx.strokeStyle = 'rgba(82, 90, 99, 0.22)';
      ctx.lineWidth = 1.2 * dpr;
      for (const fx of [-6.9, 6.9]) {
        const p1 = projectPoint(fx, 0, -2.2, width, height);
        const p2 = projectPoint(fx, 0, 11, width, height);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }

      // Draw both studio racks
      drawRack(MAN_RACK_X, 'man', width, height, dpr);
      drawRack(WOMAN_RACK_X, 'woman', width, height, dpr);

      // Render all 3D GLB garments sorted back-to-front by world distance
      const instances = cs.instances;
      const inspectedId = stateRef.current.inspectedGarmentId;
      const activeId = stateRef.current.activeGarmentId;

      // Sort instances back-to-front by Z plane (and always draw focused/inspected garment last in front)
      const focusDrawId = inspectedId || activeId;
      const sorted = [...instances].sort((a, b) => {
        const aFocus = a.item.id === focusDrawId && stateRef.current.viewMode !== 'store' ? 1 : 0;
        const bFocus = b.item.id === focusDrawId && stateRef.current.viewMode !== 'store' ? 1 : 0;
        if (aFocus !== bFocus) return aFocus - bFocus;
        if (Math.abs(a.currentZ - b.currentZ) > 0.001) {
          return a.currentZ - b.currentZ;
        }
        const dax = Math.abs(a.rackX + a.currentX - camera.position.x);
        const dbx = Math.abs(b.rackX + b.currentX - camera.position.x);
        return dbx - dax;
      });

      const invScale = 1 / dpr;

      for (const inst of sorted) {
        const wx = inst.rackX + inst.currentX;
        const wy = RAIL_Y;
        const wz = inst.currentZ;

        // Frustum rough skip when zoomed in on one rack
        if (Math.abs(wx - camera.position.x) > 3.6 && camera.position.z < 4.5) {
          continue;
        }

        const rotY =
          inspectedId === inst.item.id ? cs.spinOffset : inst.rotY;
        const cosR = Math.cos(rotY);
        const sinR = Math.sin(rotY);

        // Draw hanger above garment
        const hookTop = projectPoint(wx, wy + 0.015, wz, width, height);
        const hangerL = projectPoint(
          wx - 0.19 * cosR * inst.scale,
          wy - 0.16 * inst.scale,
          wz + 0.19 * sinR * inst.scale,
          width,
          height
        );
        const hangerC = projectPoint(
          wx,
          wy - 0.085 * inst.scale,
          wz,
          width,
          height
        );
        const hangerR = projectPoint(
          wx + 0.19 * cosR * inst.scale,
          wy - 0.16 * inst.scale,
          wz - 0.19 * sinR * inst.scale,
          width,
          height
        );

        ctx.strokeStyle = '#d5dce3';
        ctx.lineWidth = Math.max(1.2, 2.2 * dpr);
        ctx.beginPath();
        ctx.moveTo(hookTop.x, hookTop.y);
        ctx.lineTo(hangerC.x, hangerC.y);
        ctx.stroke();

        ctx.strokeStyle = '#14171b';
        ctx.lineWidth = Math.max(2, 4 * dpr);
        ctx.beginPath();
        ctx.moveTo(hangerL.x, hangerL.y);
        ctx.lineTo(hangerC.x, hangerC.y);
        ctx.lineTo(hangerR.x, hangerR.y);
        ctx.stroke();

        // Transform & project all 3D GLB triangles for this garment
        drawList.length = 0;
        let minSX = Infinity;
        let maxSX = -Infinity;
        let minSY = Infinity;
        let maxSY = -Infinity;

        const sx = inst.scaleX * inst.scale;
        const sy = inst.scaleY * inst.scale;
        const sz = inst.scaleZ * inst.scale;
        const yOff = wy + inst.modelYOffset * inst.scale;

        const tris = inst.tris;
        const rgb = inst.triRGB;

        for (let i = 0; i < tris.length; i++) {
          const t = tris[i];

          // Rotate normal & check backface toward camera
          const rnx = t.nx * cosR + t.nz * sinR;
          const rny = t.ny;
          const rnz = -t.nx * sinR + t.nz * cosR;

          // Local vertex transform (scale -> rotateY -> translate)
          const ax0 = t.ax * sx;
          const ay0 = t.ay * sy;
          const az0 = t.az * sz;
          const wax = wx + ax0 * cosR + az0 * sinR;
          const way = yOff + ay0;
          const waz = wz - ax0 * sinR + az0 * cosR;

          // View vector for two-sided cloth shading (never drop inner collar/sleeve triangles)
          const vdx = camera.position.x - wax;
          const vdy = camera.position.y - way;
          const vdz = camera.position.z - waz;
          const facingDot = rnx * vdx + rny * vdy + rnz * vdz;
          const isBackface = facingDot < 0;

          const bx0 = t.bx * sx;
          const by0 = t.by * sy;
          const bz0 = t.bz * sz;
          const wbx = wx + bx0 * cosR + bz0 * sinR;
          const wby = yOff + by0;
          const wbz = wz - bx0 * sinR + bz0 * cosR;

          const cx0 = t.cx * sx;
          const cy0 = t.cy * sy;
          const cz0 = t.cz * sz;
          const wcx = wx + cx0 * cosR + cz0 * sinR;
          const wcy = yOff + cy0;
          const wcz = wz - cx0 * sinR + cz0 * cosR;

          const p0 = projectPoint(wax, way, waz, width, height);
          const p1 = projectPoint(wbx, wby, wbz, width, height);
          const p2 = projectPoint(wcx, wcy, wcz, width, height);

          if (p0.x < minSX) minSX = p0.x;
          if (p0.x > maxSX) maxSX = p0.x;
          if (p1.x < minSX) minSX = p1.x;
          if (p1.x > maxSX) maxSX = p1.x;
          if (p2.x < minSX) minSX = p2.x;
          if (p2.x > maxSX) maxSX = p2.x;

          if (p0.y < minSY) minSY = p0.y;
          if (p0.y > maxSY) maxSY = p0.y;
          if (p1.y < minSY) minSY = p1.y;
          if (p1.y > maxSY) maxSY = p1.y;
          if (p2.y < minSY) minSY = p2.y;
          if (p2.y > maxSY) maxSY = p2.y;

          // Directional studio shading + interior shadow on backfaces
          const snx = isBackface ? -rnx : rnx;
          const sny = isBackface ? -rny : rny;
          const snz = isBackface ? -rnz : rnz;
          const ndotl = Math.max(0, snx * lx + sny * ly + snz * lz);
          const shade = (0.48 + ndotl * 0.58) * (isBackface ? 0.76 : 1.0);
          const baseIdx = i * 3;
          const cr = Math.min(255, Math.round(rgb[baseIdx] * shade));
          const cg = Math.min(255, Math.round(rgb[baseIdx + 1] * shade));
          const cb = Math.min(255, Math.round(rgb[baseIdx + 2] * shade));

          drawList.push({
            x0: p0.x,
            y0: p0.y,
            x1: p1.x,
            y1: p1.y,
            x2: p2.x,
            y2: p2.y,
            depth: (p0.z + p1.z + p2.z) / 3,
            fill: `rgb(${cr},${cg},${cb})`,
          });
        }

        drawList.sort((a, b) => b.depth - a.depth);

        for (let i = 0; i < drawList.length; i++) {
          const dt = drawList[i];
          ctx.fillStyle = dt.fill;
          ctx.strokeStyle = dt.fill;
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(dt.x0, dt.y0);
          ctx.lineTo(dt.x1, dt.y1);
          ctx.lineTo(dt.x2, dt.y2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // 3D Crimson Harness Straps overlay on HARNESS TEE / ROSE CORSET TEE
        if (inst.item.silhouette === 'harness-tee') {
          const strapPoints = [
            [
              [-0.085, -0.14, 0.085],
              [0.065, -0.36, 0.105],
              [0.14, -0.50, 0.092],
            ],
            [
              [0.09, -0.14, 0.085],
              [-0.10, -0.36, 0.098],
              [0.08, -0.45, 0.102],
            ],
            [
              [0.025, -0.36, 0.105],
              [0.028, -0.90, 0.10],
            ],
            [
              [-0.08, -0.38, 0.098],
              [-0.088, -0.82, 0.092],
            ],
          ];
          ctx.strokeStyle = inst.item.accentColor;
          ctx.lineWidth = Math.max(2.5, (7.5 / Math.max(1.2, camera.position.z)) * dpr);
          ctx.lineCap = 'round';
          for (const seg of strapPoints) {
            ctx.beginPath();
            seg.forEach(([lx0, ly0, lz0], si) => {
              const rx = wx + lx0 * inst.scale * cosR + lz0 * inst.scale * sinR;
              const ry = wy + ly0 * inst.scale;
              const rz = wz - lx0 * inst.scale * sinR + lz0 * inst.scale * cosR;
              const p = projectPoint(rx, ry, rz, width, height);
              if (si === 0) ctx.moveTo(p.x, p.y);
              else ctx.lineTo(p.x, p.y);
            });
            ctx.stroke();
          }
        }

        inst.screenBounds = {
          minX: minSX * invScale - 6,
          maxX: maxSX * invScale + 6,
          minY: minSY * invScale,
          maxY: maxSY * invScale,
        };

        const anchor = projectPoint(
          wx,
          wy - inst.targetHeight - 0.16,
          wz + 0.06,
          cssW,
          cssH
        );
        inst.anchorScreen = { x: anchor.x, y: anchor.y };
      }

      // Position floating yellow label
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
        const targetInst = instances.find((g) => g.item.id === labelTargetId);
        if (targetInst) {
          tagEl.style.opacity = '1';
          tagEl.style.transform = `translate3d(${targetInst.anchorScreen.x}px, ${targetInst.anchorScreen.y}px, 0) translate(-50%, 8px)`;
          if (tagTextEl.textContent !== targetInst.item.name) {
            tagTextEl.textContent = targetInst.item.name;
          }
        } else {
          tagEl.style.opacity = '0';
        }
      } else if (tagEl) {
        tagEl.style.opacity = '0';
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  // GSAP Camera Choreography
  useEffect(() => {
    const cs = camStateRef.current;
    gsap.killTweensOf(cs.pos);
    gsap.killTweensOf(cs.target);

    if (inspectedGarmentId) {
      const target = cs.instances.find((g) => g.item.id === inspectedGarmentId);
      if (target) {
        cs.spinOffset = 0;
        const worldX = target.rackX + target.baseX;
        gsap.to(cs.pos, {
          x: worldX,
          y: 1.46,
          z: 1.62,
          duration: 0.95,
          ease: 'power3.inOut',
        });
        gsap.to(cs.target, {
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
      gsap.to(cs.pos, {
        x: 0,
        y: 1.48,
        z: 7.6,
        duration: 1.15,
        ease: 'power3.inOut',
      });
      gsap.to(cs.target, {
        x: 0,
        y: 1.25,
        z: 0,
        duration: 1.15,
        ease: 'power3.inOut',
      });
    } else {
      const rackX = viewMode === 'man' ? MAN_RACK_X : WOMAN_RACK_X;
      gsap.to(cs.pos, {
        x: rackX,
        y: 1.45,
        z: 2.82,
        duration: 1.1,
        ease: 'power3.inOut',
      });
      gsap.to(cs.target, {
        x: rackX,
        y: 1.4,
        z: 0,
        duration: 1.1,
        ease: 'power3.inOut',
      });
    }
  }, [viewMode, inspectedGarmentId]);

  // GSAP Garment Rotation & Neighbor Parting
  useEffect(() => {
    const instances = camStateRef.current.instances;
    const focusId = inspectedGarmentId || activeGarmentId;
    const focused = instances.find((g) => g.item.id === focusId) || null;
    const focusedList = focused
      ? instances.filter((g) => g.item.category === focused.item.category)
      : [];
    const focusedIdx = focused ? focusedList.indexOf(focused) : -1;

    instances.forEach((inst) => {
      gsap.killTweensOf(inst);
      const isFocused = inst.item.id === focusId && viewMode !== 'store';

      if (isFocused) {
        gsap.to(inst, {
          rotY: 0,
          currentX: inst.baseX,
          currentZ: 0.36,
          scale: 1.06,
          duration: 0.55,
          ease: 'power3.out',
        });
      } else {
        let pushX = 0;
        if (
          focused &&
          viewMode !== 'store' &&
          inst.item.category === focused.item.category &&
          focusedIdx !== -1
        ) {
          const myIdx = focusedList.indexOf(inst);
          const diff = myIdx - focusedIdx;
          if (diff === -1) pushX = -0.22;
          else if (diff === 1) pushX = 0.22;
          else if (diff === -2) pushX = -0.10;
          else if (diff === 2) pushX = 0.10;
        }
        gsap.to(inst, {
          rotY: RESTING_ROT_Y,
          currentX: inst.baseX + pushX,
          currentZ: 0,
          scale: 1,
          duration: 0.55,
          ease: 'power3.out',
        });
      }
    });
  }, [activeGarmentId, inspectedGarmentId, viewMode]);

  return (
    <div className="relative w-full h-full overflow-hidden">
      <canvas
        ref={canvasRef}
        className={`w-full h-full block transition-[filter] duration-700 ease-out ${
          entered ? 'blur-0' : 'blur-[14px] scale-[1.03]'
        }`}
      />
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
