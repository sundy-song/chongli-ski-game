import * as THREE from 'three';
import type { GearItem } from '../types';

const MAX_CACHED_TEXTURES = 64;
const textureCache = new Map<string, THREE.CanvasTexture>();

function getCachedTexture(key: string): THREE.CanvasTexture | undefined {
  const tex = textureCache.get(key);
  if (!tex) return undefined;
  textureCache.delete(key);
  textureCache.set(key, tex);
  return tex;
}

function storeCachedTexture(key: string, tex: THREE.CanvasTexture): THREE.CanvasTexture {
  if (textureCache.size >= MAX_CACHED_TEXTURES) {
    const oldestKey = textureCache.keys().next().value;
    if (oldestKey) {
      const oldest = textureCache.get(oldestKey);
      textureCache.delete(oldestKey);
      oldest?.dispose();
    }
  }
  textureCache.set(key, tex);
  return tex;
}

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function nextRand(state: { v: number }): number {
  state.v = (state.v * 1664525 + 1013904223) >>> 0;
  return state.v / 4294967296;
}

function hexLuminance(hex: string): number {
  const c = new THREE.Color(hex);
  return 0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
}

/**
 * 为 52 款真品雪服生成 1024×1024 高清立体拼色、绗缝、迷彩、压胶接缝、雪卡臂袋与品牌徽章贴图
 */
export function getJacketTexture(item: GearItem): THREE.CanvasTexture {
  const key = `jacket-v3:${item.id}`;
  const cached = getCachedTexture(key);
  if (cached) return cached;

  const [canvas, ctx] = createCanvas(1024, 1024);
  const {
    primaryColor,
    secondaryColor = '#1f2937',
    accentColor = '#ffffff',
    pattern = 'solid',
    finish,
  } = item.visual;

  ctx.fillStyle = primaryColor;
  ctx.fillRect(0, 0, 1024, 1024);

  if (pattern === 'carbon_weave' || finish === 'metallic') {
    for (let y = 0; y < 1024; y += 16) {
      for (let x = 0; x < 1024; x += 16) {
        ctx.fillStyle = (x + y) % 32 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.12)';
        ctx.fillRect(x, y, 8, 8);
      }
    }
  } else {
    ctx.strokeStyle = 'rgba(255,255,255,0.032)';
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
  }

  const rng = { v: hashSeed(item.id) };

  if (pattern === 'colorblock') {
    ctx.fillStyle = secondaryColor;
    ctx.fillRect(0, 0, 1024, 325);
    ctx.fillRect(0, 880, 1024, 144);
    ctx.fillStyle = accentColor;
    ctx.globalAlpha = 0.72;
    ctx.fillRect(0, 322, 1024, 6);
    ctx.globalAlpha = 1;
  } else if (pattern === 'geometric_art') {
    ctx.fillStyle = secondaryColor;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(1024, 0);
    ctx.lineTo(1024, 240);
    ctx.lineTo(0, 365);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.roundRect(298, 518, 428, 214, 26);
    ctx.fill();
    ctx.fillStyle = secondaryColor;
    ctx.beginPath();
    ctx.roundRect(312, 532, 400, 186, 20);
    ctx.fill();
  } else if (pattern === 'baffle_quilt') {
    const baffleH = 128;
    for (let y = 0; y < 1024; y += baffleH) {
      const grad = ctx.createLinearGradient(0, y, 0, y + baffleH);
      grad.addColorStop(0, 'rgba(0,0,0,0.22)');
      grad.addColorStop(0.22, 'rgba(255,255,255,0.12)');
      grad.addColorStop(0.6, 'rgba(255,255,255,0.03)');
      grad.addColorStop(1, 'rgba(0,0,0,0.28)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, y, 1024, baffleH);

      ctx.strokeStyle = 'rgba(0,0,0,0.42)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, y + baffleH - 2);
      ctx.lineTo(1024, y + baffleH - 2);
      ctx.stroke();
    }
  } else if (pattern === 'camo') {
    const colors = [secondaryColor, 'rgba(20, 24, 28, 0.55)', accentColor];
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.globalAlpha = i % 3 === 2 ? 0.35 : 0.72;
      const cx = nextRand(rng) * 1024;
      const cy = nextRand(rng) * 1024;
      const rx = 55 + nextRand(rng) * 120;
      const ry = 35 + nextRand(rng) * 75;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, nextRand(rng) * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (pattern === 'topographic') {
    ctx.strokeStyle = accentColor;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 3;
    for (let i = 0; i < 24; i++) {
      const cx = 180 + (i % 3) * 320;
      const cy = 220 + Math.floor(i / 3) * 110;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 90 + (i % 5) * 44, 54 + (i % 4) * 30, 0.25, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (pattern === 'chevron_alpine') {
    ctx.fillStyle = secondaryColor;
    ctx.beginPath();
    ctx.moveTo(0, 160);
    ctx.lineTo(512, 410);
    ctx.lineTo(1024, 160);
    ctx.lineTo(1024, 300);
    ctx.lineTo(512, 550);
    ctx.lineTo(0, 300);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(0, 300);
    ctx.lineTo(512, 550);
    ctx.lineTo(1024, 300);
    ctx.lineTo(1024, 336);
    ctx.lineTo(512, 586);
    ctx.lineTo(0, 336);
    ctx.closePath();
    ctx.fill();
  } else if (pattern === 'racing_stripe') {
    ctx.fillStyle = secondaryColor;
    ctx.fillRect(156, 0, 74, 1024);
    ctx.fillRect(794, 0, 74, 1024);
    ctx.fillStyle = accentColor;
    ctx.fillRect(236, 0, 18, 1024);
    ctx.fillRect(770, 0, 18, 1024);
  } else if (pattern === 'gradient_aurora') {
    const grad = ctx.createLinearGradient(0, 0, 1024, 1024);
    grad.addColorStop(0, primaryColor);
    grad.addColorStop(0.5, secondaryColor);
    grad.addColorStop(1, accentColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);
  }

  ctx.fillStyle = 'rgba(12, 16, 24, 0.88)';
  ctx.fillRect(500, 0, 24, 1024);
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.roundRect(505, 76, 14, 44, 6);
  ctx.fill();

  ctx.strokeStyle = 'rgba(12, 16, 24, 0.82)';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(306, 372);
  ctx.lineTo(306, 582);
  ctx.moveTo(718, 372);
  ctx.lineTo(718, 582);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(12, 16, 24, 0.45)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(235, 682);
  ctx.lineTo(382, 770);
  ctx.moveTo(789, 682);
  ctx.lineTo(642, 770);
  ctx.stroke();

  ctx.strokeStyle = accentColor;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 4;
  ctx.strokeRect(850, 480, 96, 128);
  ctx.globalAlpha = 1;

  ctx.fillStyle = accentColor;
  ctx.font = '900 46px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(item.brand.toUpperCase().slice(0, 14), 656, 270);

  const isLight = hexLuminance(primaryColor) > 0.65;
  ctx.fillStyle = isLight ? 'rgba(15,23,42,0.68)' : 'rgba(255,255,255,0.72)';
  ctx.font = '700 26px Inter, sans-serif';
  ctx.fillText('ALPINE SHELL // THAIWOO 2160M', 512, 958);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return storeCachedTexture(key, tex);
}

/**
 * 为单板 / 双板生成 512×1536 高清板面涂装贴图
 */
export function getBoardTopsheetTexture(item: GearItem): THREE.CanvasTexture {
  const key = `board-v3:${item.id}`;
  const cached = getCachedTexture(key);
  if (cached) return cached;

  const [canvas, ctx] = createCanvas(512, 1536);
  const {
    primaryColor,
    secondaryColor = '#111827',
    accentColor = '#ffffff',
    pattern = 'solid',
  } = item.visual;

  ctx.fillStyle = primaryColor;
  ctx.fillRect(0, 0, 512, 1536);
  const rng = { v: hashSeed(item.id) };

  if (pattern === 'woodgrain') {
    for (let x = 0; x < 512; x += 10) {
      ctx.fillStyle = x % 20 === 0 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.05)';
      ctx.fillRect(x, 0, 5, 1536);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 3;
    for (let y = 160; y < 1380; y += 52) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(160, y - 55, 352, y + 55, 512, y);
      ctx.stroke();
    }
    ctx.fillStyle = secondaryColor;
    ctx.fillRect(0, 0, 512, 185);
    ctx.fillRect(0, 1351, 512, 185);
  } else if (pattern === 'racing_stripe') {
    ctx.fillStyle = secondaryColor;
    ctx.fillRect(46, 0, 70, 1536);
    ctx.fillRect(396, 0, 70, 1536);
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
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 3.5;
    for (let i = 0; i < 20; i++) {
      ctx.beginPath();
      ctx.ellipse(256 + ((i % 3) - 1) * 40, 220 + i * 62, 105 + (i % 4) * 38, 88, 0.2, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (pattern === 'carbon_weave') {
    for (let y = 0; y < 1536; y += 14) {
      for (let x = 0; x < 512; x += 14) {
        ctx.fillStyle = (x + y) % 28 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.22)';
        ctx.fillRect(x, y, 7, 7);
      }
    }
    ctx.fillStyle = accentColor;
    ctx.fillRect(240, 0, 32, 1536);
    ctx.fillStyle = secondaryColor;
    ctx.fillRect(216, 0, 14, 1536);
    ctx.fillRect(282, 0, 14, 1536);
  } else if (pattern === 'gradient_aurora') {
    const grad = ctx.createLinearGradient(0, 0, 0, 1536);
    grad.addColorStop(0, accentColor);
    grad.addColorStop(0.35, primaryColor);
    grad.addColorStop(0.75, secondaryColor);
    grad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 1536);
  } else if (pattern === 'chevron_alpine') {
    ctx.fillStyle = secondaryColor;
    for (let y = 180; y < 1300; y += 260) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y + 115);
      ctx.lineTo(512, y);
      ctx.lineTo(512, y + 95);
      ctx.lineTo(256, y + 210);
      ctx.lineTo(0, y + 95);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = accentColor;
    ctx.fillRect(0, 740, 512, 22);
  } else if (pattern === 'geometric_art') {
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = i % 2 === 0 ? secondaryColor : accentColor;
      ctx.globalAlpha = 0.85;
      const x = nextRand(rng) * 320;
      const y = nextRand(rng) * 1400;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 190, y + 110);
      ctx.lineTo(x + 40, y + 260);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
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

  if (item.category === 'snowboard') {
    ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
    for (const packY of [470, 1066]) {
      for (let row = -1.5; row <= 1.5; row += 1) {
        for (const colX of [216, 296]) {
          ctx.beginPath();
          ctx.arc(colX, packY + row * 34, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  ctx.save();
  ctx.translate(256, 768);
  ctx.rotate(-Math.PI / 2);
  const brightBase = hexLuminance(primaryColor) > 0.62;
  ctx.fillStyle = brightBase ? '#0f172a' : '#ffffff';
  ctx.font = '900 78px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(item.brand.toUpperCase(), 0, -44);

  ctx.fillStyle = accentColor;
  ctx.font = '700 36px Inter, sans-serif';
  ctx.fillText(item.model.toUpperCase().slice(0, 20), 0, 38);
  ctx.restore();

  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 498, 1522);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return storeCachedTexture(key, tex);
}

/**
 * 为雪镜镜片生成多色阶铱金镀膜反光贴图
 */
export function getGoggleLensTexture(item: GearItem): THREE.CanvasTexture {
  const key = `goggle-v3:${item.id}`;
  const cached = getCachedTexture(key);
  if (cached) return cached;

  const [canvas, ctx] = createCanvas(512, 256);
  const mirror =
    item.visual.lensSpec?.mirrorColor ?? item.visual.secondaryColor ?? '#ff5722';
  const accent = item.visual.accentColor ?? '#38bdf8';
  const vlt = item.visual.lensSpec?.vltPercent ?? 18;

  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, accent);
  grad.addColorStop(0.35, mirror);
  grad.addColorStop(0.72, vlt > 28 ? mirror : '#1e1b4b');
  grad.addColorStop(1, mirror);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  const hGrad = ctx.createLinearGradient(0, 72, 0, 178);
  hGrad.addColorStop(0, 'rgba(255,255,255,0)');
  hGrad.addColorStop(0.45, 'rgba(255,255,255,0.28)');
  hGrad.addColorStop(0.55, 'rgba(255,255,255,0.08)');
  hGrad.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 72, 512, 106);

  ctx.fillStyle = 'rgba(255,255,255,0.34)';
  ctx.beginPath();
  ctx.moveTo(92, 0);
  ctx.lineTo(176, 0);
  ctx.lineTo(82, 256);
  ctx.lineTo(-14, 256);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return storeCachedTexture(key, tex);
}

/**
 * 为雪镜织物松紧头带生成提花品牌织纹贴图
 */
export function getGoggleStrapTexture(item: GearItem): THREE.CanvasTexture {
  const key = `strap-v1:${item.id}`;
  const cached = getCachedTexture(key);
  if (cached) return cached;

  const [canvas, ctx] = createCanvas(512, 128);
  const bg = item.visual.primaryColor;
  const accent = item.visual.accentColor ?? item.visual.secondaryColor ?? '#ffffff';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);

  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let x = 0; x < 512; x += 6) {
    ctx.fillRect(x, 0, 2, 128);
  }

  ctx.fillStyle = accent;
  ctx.fillRect(0, 8, 512, 10);
  ctx.fillRect(0, 110, 512, 10);

  ctx.fillStyle = hexLuminance(bg) > 0.6 ? '#0f172a' : '#f8fafc';
  ctx.font = '900 40px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const word = item.brand.toUpperCase().slice(0, 10);
  ctx.fillText(word, 128, 65);
  ctx.fillText(word, 384, 65);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return storeCachedTexture(key, tex);
}
