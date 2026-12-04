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
 * 为真实品牌雪服生成 1024×1024 高清立体拼色、压胶接缝、胸袋拉链与品牌徽章贴图
 */
export function getJacketTexture(item: GearItem): THREE.CanvasTexture {
  const key = `jacket-v2:${item.id}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = createCanvas(1024, 1024);
  const {
    primaryColor,
    secondaryColor = '#1f2937',
    accentColor = '#ffffff',
    pattern,
  } = item.visual;

  // Base color
  ctx.fillStyle = primaryColor;
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle Gore-Tex technical micro-ripstop weave
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 1024; i += 14) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 1024);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(1024, i);
    ctx.stroke();
  }

  if (pattern === 'colorblock') {
    // Upper yoke & shoulder block
    ctx.fillStyle = secondaryColor;
    ctx.fillRect(0, 0, 1024, 330);
    // Lower powder skirt hem guard
    ctx.fillRect(0, 880, 1024, 144);
    // Clean taped seam line
    ctx.fillStyle = accentColor;
    ctx.globalAlpha = 0.65;
    ctx.fillRect(0, 328, 1024, 6);
    ctx.globalAlpha = 1;
  } else if (pattern === 'geometric_art') {
    // Diagonal anorak panel + front kangaroo pouch
    ctx.fillStyle = secondaryColor;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(1024, 0);
    ctx.lineTo(1024, 240);
    ctx.lineTo(0, 355);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.roundRect(300, 520, 424, 210, 26);
    ctx.fill();
    ctx.fillStyle = secondaryColor;
    ctx.beginPath();
    ctx.roundRect(314, 534, 396, 182, 20);
    ctx.fill();
  }

  // Center waterproof taped zipper
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.fillRect(500, 0, 24, 1024);
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.roundRect(506, 75, 12, 42, 6);
  ctx.fill();

  // Left & Right Chest taped pockets
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(310, 375);
  ctx.lineTo(310, 580);
  ctx.moveTo(714, 375);
  ctx.lineTo(714, 580);
  ctx.stroke();

  // Lower handwarmer pocket flaps
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(240, 680);
  ctx.lineTo(380, 770);
  ctx.moveTo(784, 680);
  ctx.lineTo(644, 770);
  ctx.stroke();

  // Crisp brand emblem on left chest
  ctx.fillStyle = accentColor;
  ctx.font = '900 48px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(item.brand.toUpperCase().slice(0, 12), 655, 272);

  // Subtle technical spec badge
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.font = '700 28px Inter, sans-serif';
  ctx.fillText('ALPINE SPEC // THAIWOO 2160', 512, 956);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

/**
 * 为真实品牌单板 / 双板生成 512×1536 高清板面涂装贴图
 */
export function getBoardTopsheetTexture(item: GearItem): THREE.CanvasTexture {
  const key = `board-v2:${item.id}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = createCanvas(512, 1536);
  const {
    primaryColor,
    secondaryColor = '#111827',
    accentColor = '#ffffff',
    pattern,
  } = item.visual;

  ctx.fillStyle = primaryColor;
  ctx.fillRect(0, 0, 512, 1536);

  if (pattern === 'woodgrain') {
    for (let x = 0; x < 512; x += 10) {
      ctx.fillStyle = x % 20 === 0 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.05)';
      ctx.fillRect(x, 0, 5, 1536);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 3;
    for (let y = 160; y < 1380; y += 52) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(160, y - 55, 352, y + 55, 512, y);
      ctx.stroke();
    }
    ctx.fillStyle = secondaryColor;
    ctx.fillRect(0, 0, 512, 180);
    ctx.fillRect(0, 1356, 512, 180);
  } else if (pattern === 'racing_stripe') {
    ctx.fillStyle = secondaryColor;
    ctx.fillRect(48, 0, 68, 1536);
    ctx.fillRect(396, 0, 68, 1536);
    ctx.fillStyle = '#111317';
    for (let y = 210; y < 580; y += 72) {
      ctx.fillRect(172, y, 168, 42);
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 3;
      ctx.strokeRect(172, y, 168, 42);
    }
  } else if (pattern === 'topographic') {
    const grad = ctx.createLinearGradient(0, 0, 0, 1536);
    grad.addColorStop(0, primaryColor);
    grad.addColorStop(0.55, secondaryColor);
    grad.addColorStop(1, accentColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 1536);
    ctx.strokeStyle = 'rgba(255,255,255,0.24)';
    ctx.lineWidth = 3.5;
    for (let i = 0; i < 20; i++) {
      ctx.beginPath();
      ctx.arc(256, 260 + i * 64, 115 + (i % 4) * 38, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (item.id === 'sk-faction-prodigy2') {
    const grad = ctx.createLinearGradient(0, 0, 0, 1536);
    grad.addColorStop(0, '#fde047');
    grad.addColorStop(0.35, '#f472b6');
    grad.addColorStop(0.75, '#3b82f6');
    grad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 1536);
  } else {
    ctx.fillStyle = secondaryColor;
    ctx.beginPath();
    ctx.moveTo(0, 220);
    ctx.lineTo(512, 460);
    ctx.lineTo(512, 820);
    ctx.lineTo(0, 580);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(0, 820);
    ctx.lineTo(512, 1060);
    ctx.lineTo(512, 1210);
    ctx.lineTo(0, 970);
    ctx.closePath();
    ctx.fill();
  }

  // Brand + Model vertical typography
  ctx.save();
  ctx.translate(256, 768);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = primaryColor === '#F8FAFC' ? '#0f172a' : '#ffffff';
  ctx.font = '900 84px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(item.brand.toUpperCase(), 0, -44);

  ctx.fillStyle = accentColor;
  ctx.font = '700 40px Inter, sans-serif';
  ctx.fillText(item.model.toUpperCase().slice(0, 18), 0, 38);
  ctx.restore();

  // Steel edge border
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 498, 1522);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

/**
 * 为雪镜镜片生成绚丽渐变铱金镀膜反光贴图
 */
export function getGoggleLensTexture(item: GearItem): THREE.CanvasTexture {
  const key = `goggle-v2:${item.id}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = createCanvas(512, 256);
  const mirror =
    item.visual.lensSpec?.mirrorColor ?? item.visual.secondaryColor ?? '#ff5722';
  const accent = item.visual.accentColor ?? '#38bdf8';

  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, accent);
  grad.addColorStop(0.42, mirror);
  grad.addColorStop(0.82, '#312e81');
  grad.addColorStop(1, mirror);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Glossy diagonal light reflection streak
  ctx.fillStyle = 'rgba(255,255,255,0.34)';
  ctx.beginPath();
  ctx.moveTo(95, 0);
  ctx.lineTo(185, 0);
  ctx.lineTo(85, 256);
  ctx.lineTo(-10, 256);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}
