import * as THREE from 'three';
import { GarmentItem } from '../data/catalog';

const textureCache = new Map<string, THREE.CanvasTexture>();
let sharedFabricBump: THREE.CanvasTexture | null = null;

export function getFabricBumpTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  if (sharedFabricBump) return sharedFabricBump;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  // Subtle twill/knit micro-weave
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const n = ((Math.sin(x * 0.9 + y * 0.45) + 1) * 0.5) * 28 + 112;
      ctx.fillStyle = `rgb(${n | 0},${n | 0},${n | 0})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  sharedFabricBump = tex;
  return tex;
}

export function createGarmentTexture(
  item: GarmentItem,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const key = `${item.id}_${item.pattern}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Base fabric fill
  ctx.fillStyle = item.baseColor;
  ctx.fillRect(0, 0, w, h);

  // Subtle fabric fold / drape shading
  const shadeGrad = ctx.createLinearGradient(0, 0, w, 0);
  shadeGrad.addColorStop(0, 'rgba(0,0,0,0.08)');
  shadeGrad.addColorStop(0.25, 'rgba(255,255,255,0.04)');
  shadeGrad.addColorStop(0.5, 'rgba(0,0,0,0.02)');
  shadeGrad.addColorStop(0.75, 'rgba(255,255,255,0.04)');
  shadeGrad.addColorStop(1, 'rgba(0,0,0,0.10)');
  ctx.fillStyle = shadeGrad;
  ctx.fillRect(0, 0, w, h);

  switch (item.pattern) {
    case 'charcoal-fleece': {
      // Subtle enzyme fade & vertical seam lines
      const rad = ctx.createRadialGradient(w * 0.5, h * 0.45, 30, w * 0.5, h * 0.45, 250);
      rad.addColorStop(0, 'rgba(255,255,255,0.09)');
      rad.addColorStop(1, 'rgba(0,0,0,0.22)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(w * 0.5, 40);
      ctx.lineTo(w * 0.5, h - 20);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }

    case 'pink-stripe': {
      // Candy pink & cream horizontal velour stripes
      const stripeH = 38;
      for (let y = 0; y < h; y += stripeH * 2) {
        ctx.fillStyle = '#f6f3f6';
        ctx.fillRect(0, y, w, stripeH);
        ctx.fillStyle = '#f282b8';
        ctx.fillRect(0, y + stripeH, w, stripeH);
      }
      // Subtle center zip
      ctx.fillStyle = '#d6cfd4';
      ctx.fillRect(w * 0.492, 0, 8, h);
      break;
    }

    case 'chrome-track': {
      // Liquid silver with black & burgundy racing stripes along sleeves & outer panels
      const metalGrad = ctx.createLinearGradient(0, 0, w, h);
      metalGrad.addColorStop(0, '#dcdfe4');
      metalGrad.addColorStop(0.5, '#b8bec7');
      metalGrad.addColorStop(1, '#e6e9ed');
      ctx.fillStyle = metalGrad;
      ctx.fillRect(0, 0, w, h);

      // Sleeve & outer torso racing panels
      ctx.fillStyle = '#1b1d21';
      ctx.fillRect(0, 0, 125, h);
      ctx.fillRect(w - 125, 0, 125, h);
      ctx.fillStyle = '#8b1f2d';
      ctx.fillRect(125, 0, 16, h);
      ctx.fillRect(w - 141, 0, 16, h);
      ctx.fillStyle = '#25282e';
      ctx.fillRect(w * 0.494, 0, 6, h);
      break;
    }

    case 'burgundy-piped': {
      // Deep maroon with sweeping ivory curved piping
      ctx.strokeStyle = '#efeae6';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(w * 0.25, 30);
      ctx.quadraticCurveTo(w * 0.45, h * 0.48, w * 0.28, h - 20);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(w * 0.75, 30);
      ctx.quadraticCurveTo(w * 0.55, h * 0.48, w * 0.72, h - 20);
      ctx.stroke();
      break;
    }

    case 'white-harness': {
      // Crisp chalk white with subtle seam contours (3D red harness sits on top!)
      ctx.fillStyle = '#f3f4f6';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(0,0,0,0.06)';
      ctx.lineWidth = 2;
      ctx.strokeRect(20, 16, w - 40, h - 32);
      break;
    }

    case 'flame-zip': {
      // Jet black with chalk-white tribal flame silhouettes rising from bottom & sleeves
      ctx.fillStyle = '#17191d';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = '#eef1f4';
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      for (let i = 0; i < 7; i++) {
        const bx = 24 + i * 74;
        ctx.beginPath();
        ctx.moveTo(bx, h);
        ctx.quadraticCurveTo(bx - 24, h - 90, bx + 6, h - 185);
        ctx.quadraticCurveTo(bx + 24, h - 105, bx + 26, h);
        ctx.stroke();
      }
      // Silver zipper
      ctx.fillStyle = '#b9c0c8';
      ctx.fillRect(w * 0.495, 0, 5, h);
      break;
    }

    case 'halftone-acid': {
      // Sky blue + acid lime organic tie-dye clouds + halftone dot overlay + oval badge
      ctx.fillStyle = '#5c9cd6';
      ctx.fillRect(0, 0, w, h);

      const blobs = [
        [95, 130, 95],
        [340, 150, 110],
        [230, 260, 125],
        [410, 320, 100],
        [150, 390, 115],
        [310, 440, 90],
      ];
      blobs.forEach(([cx, cy, r]) => {
        const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, r);
        g.addColorStop(0, 'rgba(218, 240, 62, 0.92)');
        g.addColorStop(0.55, 'rgba(176, 224, 96, 0.58)');
        g.addColorStop(1, 'rgba(92, 156, 214, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Subtle halftone dot grid
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      for (let y = 8; y < h; y += 14) {
        for (let x = 8; x < w; x += 14) {
          ctx.beginPath();
          ctx.arc(x, y, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Signature yellow oval emblem on left chest
      ctx.save();
      ctx.translate(w * 0.58, h * 0.34);
      ctx.fillStyle = '#f2ec29';
      ctx.strokeStyle = '#15181c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#15181c';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('loops', 0, 0);
      ctx.restore();
      break;
    }

    case 'oat-stitch': {
      // Taupe-stone with bold red flatlock seam piping
      ctx.strokeStyle = '#c8342b';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(w * 0.35, 0);
      ctx.lineTo(w * 0.32, h);
      ctx.moveTo(w * 0.65, 0);
      ctx.lineTo(w * 0.68, h);
      ctx.stroke();
      ctx.fillStyle = '#332e2a';
      ctx.fillRect(w * 0.494, 0, 6, h);
      break;
    }

    case 'ice-raglan': {
      // Slate torso with pale glacier blue sleeves & shoulder yoke
      ctx.fillStyle = '#3f4752';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#b7cde8';
      ctx.fillRect(0, 0, 128, h);
      ctx.fillRect(w - 128, 0, 128, h);
      ctx.fillRect(0, 0, w, 96);
      break;
    }

    case 'sage-archive': {
      // Olive sage with vertical white archive text on sleeve
      ctx.fillStyle = '#6f796c';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#474f45';
      ctx.fillRect(w * 0.495, 0, 5, h);
      ctx.save();
      ctx.translate(w * 0.14, h * 0.56);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = '#eff1ed';
      ctx.font = '600 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('asiye archive', 0, 0);
      ctx.restore();
      break;
    }

    case 'silver-mesh': {
      // Metallic crosshatch lurex mesh
      ctx.fillStyle = '#b8c0cb';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1.5;
      for (let i = -h; i < w + h; i += 12) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + h, h);
        ctx.moveTo(i, h);
        ctx.lineTo(i + h, 0);
        ctx.stroke();
      }
      break;
    }

    case 'cherry-velour': {
      const velGrad = ctx.createLinearGradient(0, 0, 0, h);
      velGrad.addColorStop(0, '#9e1c37');
      velGrad.addColorStop(0.5, '#781227');
      velGrad.addColorStop(1, '#921a33');
      ctx.fillStyle = velGrad;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#f8d8e0';
      ctx.fillRect(w * 0.494, 0, 6, h);
      break;
    }

    case 'cyber-butterfly': {
      ctx.fillStyle = '#f2f4f6';
      ctx.fillRect(0, 0, w, h);
      // Y2K vector wing motif on chest
      ctx.save();
      ctx.translate(w * 0.5, h * 0.36);
      ctx.fillStyle = '#d9ec3e';
      ctx.strokeStyle = '#181b20';
      ctx.lineWidth = 4;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(dir * 55, -55, dir * 105, -20, dir * 70, 20);
        ctx.bezierCurveTo(dir * 85, 50, dir * 35, 60, 0, 20);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'plum-rib': {
      ctx.fillStyle = '#3c2539';
      ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 10) {
        ctx.fillStyle = x % 20 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.14)';
        ctx.fillRect(x, 0, 5, h);
      }
      ctx.fillStyle = '#d9d3de';
      ctx.fillRect(w * 0.494, 0, 6, h);
      break;
    }

    case 'acid-lime-crop': {
      ctx.fillStyle = '#dfe838';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#191c21';
      ctx.fillRect(0, 0, 64, h);
      ctx.fillRect(w - 64, 0, 64, h);
      ctx.fillRect(w * 0.492, 0, 8, h);
      break;
    }

    case 'onyx-moto': {
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#d6dce3';
      ctx.fillRect(w * 0.16, 0, 14, h);
      ctx.fillRect(w * 0.84 - 14, 0, 14, h);
      ctx.fillStyle = '#c0c7d0';
      ctx.fillRect(w * 0.494, 0, 6, h);
      break;
    }

    case 'pearl-organza': {
      const pGrad = ctx.createLinearGradient(0, 0, w, h);
      pGrad.addColorStop(0, '#eef1f5');
      pGrad.addColorStop(0.5, '#d6dce3');
      pGrad.addColorStop(1, '#f4f6f9');
      ctx.fillStyle = pGrad;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#9aa3ae';
      ctx.lineWidth = 4;
      ctx.strokeRect(40, 140, w - 80, 180);
      break;
    }

    case 'cobalt-track': {
      ctx.fillStyle = '#2552b0';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#f5f6f8';
      ctx.fillRect(58, 0, 22, h);
      ctx.fillRect(w - 80, 0, 22, h);
      ctx.fillRect(w * 0.494, 0, 6, h);
      break;
    }

    case 'rose-corset': {
      ctx.fillStyle = '#d8b4bc';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#24272d';
      ctx.lineWidth = 6;
      for (const x of [0.34, 0.5, 0.66]) {
        ctx.beginPath();
        ctx.moveTo(w * x, 130);
        ctx.lineTo(w * x, h - 30);
        ctx.stroke();
      }
      break;
    }

    case 'graphite-mono': {
      ctx.fillStyle = '#525760';
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w * 0.22, h * 0.5);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = '#f4ef28';
      ctx.font = 'bold 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('loops archive', 0, 0);
      ctx.restore();
      break;
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  textureCache.set(key, texture);
  return texture;
}

export function createSleeveTexture(
  item: GarmentItem,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const key = `${item.id}_sleeve_${item.pattern}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = item.sleeveColor || item.baseColor;
  ctx.fillRect(0, 0, 256, 256);

  if (item.pattern === 'pink-stripe') {
    for (let y = 0; y < 256; y += 44) {
      ctx.fillStyle = '#f6f3f6';
      ctx.fillRect(0, y, 256, 22);
      ctx.fillStyle = '#f282b8';
      ctx.fillRect(0, y + 22, 256, 22);
    }
  } else if (item.pattern === 'chrome-track') {
    ctx.fillStyle = '#1b1d21';
    ctx.fillRect(108, 0, 40, 256);
    ctx.fillStyle = '#8b1f2d';
    ctx.fillRect(96, 0, 12, 256);
    ctx.fillRect(148, 0, 12, 256);
  } else if (item.pattern === 'flame-zip') {
    ctx.strokeStyle = '#eef1f4';
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      const bx = 42 + i * 76;
      ctx.beginPath();
      ctx.moveTo(bx, 256);
      ctx.quadraticCurveTo(bx - 18, 160, bx + 6, 80);
      ctx.quadraticCurveTo(bx + 20, 165, bx + 22, 256);
      ctx.stroke();
    }
  } else if (item.pattern === 'halftone-acid') {
    const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 110);
    g.addColorStop(0, '#daf03e');
    g.addColorStop(1, '#5c9cd6');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  } else if (item.pattern === 'sage-archive') {
    ctx.save();
    ctx.translate(128, 136);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#eff1ed';
    ctx.font = '600 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('asiye archive', 0, 0);
    ctx.restore();
  } else if (item.pattern === 'oat-stitch') {
    ctx.fillStyle = '#c8342b';
    ctx.fillRect(122, 0, 8, 256);
  } else if (item.pattern === 'cobalt-track') {
    ctx.fillStyle = '#f5f6f8';
    ctx.fillRect(114, 0, 28, 256);
  } else if (item.pattern === 'graphite-mono') {
    ctx.save();
    ctx.translate(128, 136);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#f4ef28';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('loops archive', 0, 0);
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  textureCache.set(key, texture);
  return texture;
}

export function disposeAllGarmentTextures(): void {
  textureCache.forEach((tex) => tex.dispose());
  textureCache.clear();
  if (sharedFabricBump) {
    sharedFabricBump.dispose();
    sharedFabricBump = null;
  }
}
