import * as THREE from 'three';
import type { ChibiAppearance } from '../types';

const faceTextureCache = new Map<string, THREE.CanvasTexture>();

function shadeHex(hex: string, amt: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + amt));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amt));
  const b = Math.min(255, Math.max(0, (num & 0xff) + amt));
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Generates a crisp 1024x512 equirectangular chibi face texture.
 * Designed strictly for SphereGeometry(r, 36, 28, -Math.PI / 2, Math.PI * 2):
 * canvas x = 512 maps to +Z center front; canvas y = 256 maps to equator.
 */
export function getChibiFaceTexture(appearance: ChibiAppearance): THREE.CanvasTexture {
  const key = JSON.stringify({
    s: appearance.skinTone,
    bc: appearance.blushColor,
    bs: appearance.blushStyle,
    es: appearance.eyeStyle,
    ec: appearance.eyeColor,
    eb: appearance.eyebrowStyle,
    ms: appearance.mouthStyle,
    fx: appearance.facialExtras,
    hc: appearance.hairColor,
  });

  const cached = faceTextureCache.get(key);
  if (cached) return cached;

  const W = 1024;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // 1. Soft clay skin base with warm subtle shading
  ctx.fillStyle = appearance.skinTone;
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient warmth around forehead & jaw
  const faceGlow = ctx.createRadialGradient(512, 260, 40, 512, 275, 250);
  faceGlow.addColorStop(0, shadeHex(appearance.skinTone, 8));
  faceGlow.addColorStop(0.75, appearance.skinTone);
  faceGlow.addColorStop(1, shadeHex(appearance.skinTone, -12));
  ctx.fillStyle = faceGlow;
  ctx.fillRect(0, 0, W, H);

  // 2. Soft peach / sun-kissed blush
  const paintBlush = (cx: number, cy: number, rx: number, ry: number, alpha: number) => {
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    g.addColorStop(0, appearance.blushColor);
    g.addColorStop(0.55, appearance.blushColor);
    g.addColorStop(1, 'rgba(255, 160, 170, 0)');
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  paintBlush(405, 314, 52, 26, appearance.blushStyle === 'soft_cheek' ? 0.45 : 0.62);
  paintBlush(619, 314, 52, 26, appearance.blushStyle === 'soft_cheek' ? 0.45 : 0.62);
  if (appearance.blushStyle === 'peach_across') {
    paintBlush(512, 302, 54, 20, 0.36);
  }

  // Subtle nose bridge tint
  paintBlush(512, 294, 24, 15, 0.28);

  // 3. Eyes
  const drawOpenEye = (cx: number, cy: number, style: ChibiAppearance['eyeStyle']) => {
    const rx = style === 'sharp_hero' ? 30 : 32;
    const ry = style === 'cool_cat' ? 28 : style === 'sharp_hero' ? 26 : 34;

    // Soft upper eyelid crease shadow
    ctx.strokeStyle = 'rgba(130, 80, 75, 0.25)';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy - 6, rx + 4, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();

    // Sclera (warm soft white)
    ctx.fillStyle = '#FFFDFD';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Clip inside sclera for crisp iris
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx - 1, ry - 1, 0, 0, Math.PI * 2);
    ctx.clip();

    // Rich Pixar iris gradient
    const irisR = style === 'sharp_hero' ? 21 : 23.5;
    const iy = cy + 2;
    const ig = ctx.createLinearGradient(cx, iy - irisR, cx, iy + irisR);
    ig.addColorStop(0, '#12131A');
    ig.addColorStop(0.42, appearance.eyeColor);
    ig.addColorStop(0.85, shadeHex(appearance.eyeColor, 48));
    ig.addColorStop(1, shadeHex(appearance.eyeColor, 72));
    ctx.fillStyle = ig;
    ctx.beginPath();
    ctx.arc(cx, iy, irisR, 0, Math.PI * 2);
    ctx.fill();

    // Deep pupil
    ctx.fillStyle = '#0B0D14';
    ctx.beginPath();
    ctx.arc(cx, iy + 1, 11.5, 0, Math.PI * 2);
    ctx.fill();

    // Lower translucent crescent glow inside iris
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx, iy + 12, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Primary & secondary specular highlights
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(cx - 8.5, iy - 9, 7.2, 6.2, -0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx + 8, iy + 8, 3.6, 0, Math.PI * 2);
    ctx.fill();

    if (style === 'starry_bright') {
      ctx.beginPath();
      ctx.arc(cx + 9.5, iy - 7.5, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Thick expressive upper eyelash line + outer wing
    ctx.strokeStyle = '#1E1818';
    ctx.lineWidth = style === 'cool_cat' ? 7.5 : 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 1, rx + 1, ry, 0, Math.PI * 1.08, Math.PI * 1.94);
    ctx.stroke();

    // Subtle outer lash flick
    const dir = cx < 512 ? -1 : 1;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(cx + dir * (rx - 2), cy - 6);
    ctx.quadraticCurveTo(
      cx + dir * (rx + 9),
      cy - (style === 'cool_cat' ? 16 : 11),
      cx + dir * (rx + 12),
      cy - (style === 'cool_cat' ? 19 : 12)
    );
    ctx.stroke();
  };

  const drawClosedEye = (cx: number, cy: number, happyUp: boolean) => {
    ctx.strokeStyle = '#231918';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (happyUp) {
      ctx.arc(cx, cy + 12, 26, Math.PI * 1.15, Math.PI * 1.85);
    } else {
      // Relaxed happy swoop (like reference image 1!)
      ctx.arc(cx, cy - 6, 26, Math.PI * 0.14, Math.PI * 0.86);
    }
    ctx.stroke();

    // Cute outer eyelash
    const dir = cx < 512 ? -1 : 1;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx + dir * 24, cy + (happyUp ? 2 : 6));
    ctx.lineTo(cx + dir * 32, cy + (happyUp ? -4 : 11));
    ctx.stroke();
  };

  const leftEyeX = 442;
  const rightEyeX = 582;
  const eyeY = 264;

  if (appearance.eyeStyle === 'sweet_wink') {
    drawClosedEye(leftEyeX, eyeY + 4, false);
    drawOpenEye(rightEyeX, eyeY, 'starry_bright');
  } else if (appearance.eyeStyle === 'gentle_arc') {
    drawClosedEye(leftEyeX, eyeY + 4, false);
    drawClosedEye(rightEyeX, eyeY + 4, false);
  } else if (appearance.eyeStyle === 'warm_smile') {
    drawClosedEye(leftEyeX, eyeY + 4, true);
    drawClosedEye(rightEyeX, eyeY + 4, true);
  } else {
    drawOpenEye(leftEyeX, eyeY, appearance.eyeStyle);
    drawOpenEye(rightEyeX, eyeY, appearance.eyeStyle);
  }

  // 4. Eyebrows
  const isSilverHair =
    appearance.hairColor.toUpperCase() === '#F8FAFC' ||
    appearance.hairColor.toUpperCase() === '#F1F5F9' ||
    appearance.hairColor.toUpperCase() === '#E2E8F0' ||
    appearance.hairColor.toUpperCase() === '#E5E7EB' ||
    appearance.hairColor.toUpperCase() === '#EEF2F6';
  ctx.strokeStyle = isSilverHair ? '#64748B' : shadeHex(appearance.hairColor, -8);
  ctx.lineWidth = appearance.eyebrowStyle === 'thick_warm' ? 8.5 : 6;
  ctx.lineCap = 'round';

  for (const side of [-1, 1]) {
    const bx = 512 + side * 70;
    const by =
      appearance.eyebrowStyle === 'playful_raised' && side === 1 ? 204 : 213;
    ctx.beginPath();
    if (appearance.eyebrowStyle === 'straight_cool') {
      ctx.moveTo(bx - 24, by + (side === -1 ? -2 : 2));
      ctx.lineTo(bx + 24, by + (side === -1 ? 2 : -2));
    } else {
      ctx.moveTo(bx - 24, by + 4);
      ctx.quadraticCurveTo(bx, by - 9, bx + 24, by + 4);
    }
    ctx.stroke();
  }

  // 5. Cute facial extras (freckles, beauty mark, nose bandaid, stubble)
  if (appearance.facialExtras.includes('freckles')) {
    ctx.fillStyle = 'rgba(175, 92, 65, 0.58)';
    const pts = [
      [392, 306], [406, 314], [418, 304], [400, 322],
      [604, 304], [616, 314], [630, 306], [622, 322],
    ];
    for (const [fx, fy] of pts) {
      ctx.beginPath();
      ctx.arc(fx, fy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (appearance.facialExtras.includes('beauty_mark')) {
    ctx.fillStyle = '#33221F';
    ctx.beginPath();
    ctx.arc(592, 304, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  if (appearance.facialExtras.includes('nose_bandaid')) {
    ctx.save();
    ctx.translate(512, 294);
    ctx.rotate(-0.14);
    ctx.fillStyle = '#F7CFA8';
    ctx.beginPath();
    ctx.roundRect(-28, -9, 56, 18, 7);
    ctx.fill();
    ctx.fillStyle = '#FCE7D2';
    ctx.fillRect(-10, -7, 20, 14);
    ctx.restore();
  }

  if (appearance.facialExtras.includes('light_stubble')) {
    ctx.fillStyle = 'rgba(60, 50, 48, 0.16)';
    for (let x = 456; x <= 568; x += 9) {
      for (let y = 374; y <= 406; y += 8) {
        if (Math.hypot((x - 512) * 0.7, y - 385) < 42) {
          ctx.beginPath();
          ctx.arc(x + (y % 2) * 3, y, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  // 6. Mouth (centered around x=512, y=354)
  const mx = 512;
  const my = 354;
  ctx.lineCap = 'round';

  if (appearance.mouthStyle === 'pout_kiss') {
    // Cute rose-pink pout (inspired by reference image 2!)
    ctx.fillStyle = '#EC7A8C';
    ctx.beginPath();
    ctx.ellipse(mx, my + 2, 13, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#B84A5D';
    ctx.beginPath();
    ctx.ellipse(mx, my + 2, 5.5, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(mx - 3, my - 2, 3.5, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (appearance.mouthStyle === 'big_grin') {
    // Cheerful open smile with bright teeth & tongue
    ctx.fillStyle = '#C84B5C';
    ctx.beginPath();
    ctx.arc(mx, my - 5, 29, 0.08, Math.PI - 0.08);
    ctx.closePath();
    ctx.fill();
    // Teeth
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(mx - 23, my - 4, 46, 9, 4);
    ctx.fill();
    // Tongue hint
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.ellipse(mx, my + 14, 14, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (appearance.mouthStyle === 'lollipop_chill') {
    // Happy relaxed grin (paired with 3D lollipop stick!)
    ctx.strokeStyle = '#9D4B55';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(mx, my - 2, 20, 0.16, Math.PI - 0.16);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(mx - 12, my + 4, 24, 5, 2.5);
    ctx.fill();
  } else if (appearance.mouthStyle === 'cool_smirk') {
    ctx.strokeStyle = '#8F474E';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(mx - 16, my + 2);
    ctx.quadraticCurveTo(mx + 6, my + 8, mx + 22, my - 5);
    ctx.stroke();
  } else {
    // Sweet / gentle smile
    ctx.strokeStyle = '#9D4E55';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(mx, my - 3, 21, 0.2, Math.PI - 0.2);
    ctx.stroke();
    // Subtle lower lip shadow
    ctx.fillStyle = 'rgba(235, 130, 140, 0.35)';
    ctx.beginPath();
    ctx.ellipse(mx, my + 16, 11, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  faceTextureCache.set(key, tex);
  return tex;
}
