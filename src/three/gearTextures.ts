import * as THREE from 'three';
import type { GearItem } from '../types';

const textureCache = new Map<string, THREE.CanvasTexture>();

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

/**
 * 为真实品牌雪服生成带拼色、压胶拉链和品牌徽章细节的贴图
 */
export function getJacketTexture(item: GearItem): THREE.CanvasTexture {
  const key = `jacket:${item.id}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = createCanvas(512, 512);
  const { primaryColor, secondaryColor = '#1f2937', accentColor = '#ffffff', pattern } = item.visual;

  // Base color
  ctx.fillStyle = primaryColor;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle Gore-Tex ripstop weave noise
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 512; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  if (pattern === 'colorblock') {
    // Upper shoulder & yoke block (authentic Arc'teryx / Burton [ak] / TNF alpine cut)
    ctx.fillStyle = secondaryColor;
    ctx.fillRect(0, 0, 512, 165);
    // Lower hem guard
    ctx.fillRect(0, 445, 512, 67);
  } else if (pattern === 'geometric_art') {
    // NOBADAY Anorak diagonal tech stripes & front pouch
    ctx.fillStyle = secondaryColor;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(512, 0);
    ctx.lineTo(512, 120);
    ctx.lineTo(0, 175);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = accentColor;
    ctx.fillRect(140, 260, 232, 110);
    ctx.fillStyle = secondaryColor;
    ctx.fillRect(148, 268, 216, 94);
  }

  // Center waterproof zipper seam
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fillRect(251, 0, 10, 512);
  ctx.fillStyle = accentColor;
  ctx.fillRect(254, 40, 4, 24);

  // Chest waterproof pockets
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.75)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(155, 190);
  ctx.lineTo(155, 300);
  ctx.moveTo(357, 190);
  ctx.lineTo(357, 300);
  ctx.stroke();

  // Brand emblem on left chest
  ctx.fillStyle = accentColor;
  ctx.font = 'bold 26px Inter, sans-serif';
  ctx.textAlign = 'center';
  const shortBrand = item.brand.toUpperCase().slice(0, 12);
  ctx.fillText(shortBrand, 326, 138);

  // Small technical badge on back area
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '600 16px Inter, sans-serif';
  ctx.fillText('GORE-TEX // CHONGLI SPEC', 256, 482);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

/**
 * 为真实品牌单板 / 双板生成标志性板面涂装贴图
 */
export function getBoardTopsheetTexture(item: GearItem): THREE.CanvasTexture {
  const key = `board:${item.id}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = createCanvas(256, 1024);
  const { primaryColor, secondaryColor = '#111827', accentColor = '#ffffff', pattern } = item.visual;

  ctx.fillStyle = primaryColor;
  ctx.fillRect(0, 0, 256, 1024);

  if (pattern === 'woodgrain') {
    // Jones Flagship natural ash woodgrain + alpine topographic contours
    for (let x = 0; x < 256; x += 6) {
      ctx.fillStyle = x % 12 === 0 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.05)';
      ctx.fillRect(x, 0, 3, 1024);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    for (let y = 120; y < 900; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(80, y - 35, 176, y + 35, 256, y);
      ctx.stroke();
    }
    ctx.fillStyle = secondaryColor;
    ctx.fillRect(0, 0, 256, 130);
    ctx.fillRect(0, 894, 256, 130);
  } else if (pattern === 'racing_stripe') {
    // Atomic Redster / HEAD Supershape / Nitro Team Pro racing graphics
    ctx.fillStyle = secondaryColor;
    ctx.fillRect(26, 0, 36, 1024);
    ctx.fillRect(194, 0, 36, 1024);

    // Revoshock / Carbon center modules
    ctx.fillStyle = '#111317';
    for (let y = 140; y < 400; y += 48) {
      ctx.fillRect(88, y, 80, 28);
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(88, y, 80, 28);
    }
  } else if (pattern === 'topographic') {
    // Salomon QST freeride gradient + mountain contours
    const grad = ctx.createLinearGradient(0, 0, 0, 1024);
    grad.addColorStop(0, primaryColor);
    grad.addColorStop(0.55, secondaryColor);
    grad.addColorStop(1, accentColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 1024);

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      ctx.arc(128, 220 + i * 48, 70 + (i % 4) * 26, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    // Geometric Art: Burton Custom / CAPiTA DOA / Faction Prodigy sunset gradient
    if (item.id === 'sk-faction-prodigy2') {
      const grad = ctx.createLinearGradient(0, 0, 0, 1024);
      grad.addColorStop(0, '#fde047');
      grad.addColorStop(0.35, '#f472b6');
      grad.addColorStop(0.75, '#3b82f6');
      grad.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 1024);
    } else {
      // Bold diagonal chevrons
      ctx.fillStyle = secondaryColor;
      ctx.beginPath();
      ctx.moveTo(0, 150);
      ctx.lineTo(256, 320);
      ctx.lineTo(256, 560);
      ctx.lineTo(0, 390);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(0, 560);
      ctx.lineTo(256, 730);
      ctx.lineTo(256, 820);
      ctx.lineTo(0, 650);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Brand + Model vertical typography along topsheet
  ctx.save();
  ctx.translate(128, 512);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = primaryColor === '#F8FAFC' ? '#0f172a' : '#ffffff';
  ctx.font = '900 44px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(item.brand.toUpperCase(), 0, -26);

  ctx.fillStyle = accentColor;
  ctx.font = '700 22px Inter, sans-serif';
  ctx.fillText(item.model.toUpperCase().slice(0, 18), 0, 20);
  ctx.restore();

  // Steel edge border highlight
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 1016);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

/**
 * 为雪镜织带与镜片镀膜生成渐变反光贴图
 */
export function getGoggleLensTexture(item: GearItem): THREE.CanvasTexture {
  const key = `goggle:${item.id}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = createCanvas(256, 128);
  const mirror = item.visual.lensSpec?.mirrorColor ?? item.visual.secondaryColor ?? '#ff5722';
  const accent = item.visual.accentColor ?? '#38bdf8';

  const grad = ctx.createLinearGradient(0, 0, 256, 128);
  grad.addColorStop(0, accent);
  grad.addColorStop(0.45, mirror);
  grad.addColorStop(0.85, '#1e1b4b');
  grad.addColorStop(1, mirror);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // Diagonal glossy specular reflection streak
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.moveTo(45, 0);
  ctx.lineTo(105, 0);
  ctx.lineTo(50, 128);
  ctx.lineTo(-10, 128);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}
