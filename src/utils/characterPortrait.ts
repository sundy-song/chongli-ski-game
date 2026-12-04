import type { CharacterPreset } from '../types';
import { MBTI_META_BY_TYPE } from '../data/characters';

const portraitCache = new Map<string, string>();

function shadeHex(hex: string, amt: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + amt));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amt));
  const b = Math.min(255, Math.max(0, (num & 0xff) + amt));
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Generates and caches a crisp 220x220 blind-box Q-style portrait DataURL
 * matching each character's real 3D appearance, hair, headwear, blush & expression.
 */
export function getCharacterPortraitUrl(char: CharacterPreset): string {
  const cached = portraitCache.get(char.id);
  if (cached) return cached;

  const S = 220;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;
  const a = char.appearance;
  const mbtiMeta = MBTI_META_BY_TYPE[char.mbti];

  // 1. Soft macaron gradient backdrop
  const bg = ctx.createLinearGradient(0, 0, S, S);
  bg.addColorStop(0, mbtiMeta.bgSoft);
  bg.addColorStop(0.55, '#F8FAFC');
  bg.addColorStop(1, '#E0F2FE');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, S, S);

  // Subtle decorative halo circle behind head
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath();
  ctx.arc(110, 118, 76, 0, Math.PI * 2);
  ctx.fill();

  // 2. Back hair silhouette
  ctx.fillStyle = a.hairColor;
  if (a.hairStyle === 'long_wavy' || a.hairStyle === 'side_braid') {
    ctx.beginPath();
    ctx.ellipse(110, 140, 56, 60, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (a.hairStyle === 'bob_bangs') {
    ctx.beginPath();
    ctx.ellipse(110, 128, 55, 48, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (a.hairStyle === 'twin_tails') {
    ctx.beginPath();
    ctx.ellipse(62, 148, 17, 36, 0.2, 0, Math.PI * 2);
    ctx.ellipse(158, 148, 17, 36, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (a.hairStyle === 'twin_buns' || a.hairStyle === 'afro_puff') {
    ctx.beginPath();
    ctx.arc(64, 72, 22, 0, Math.PI * 2);
    ctx.arc(156, 72, 22, 0, Math.PI * 2);
    ctx.fill();
  } else if (a.hairStyle === 'high_ponytail' || a.hairStyle === 'silver_bun') {
    ctx.beginPath();
    ctx.arc(110, 54, 24, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Cute shoulders / collar hint
  ctx.fillStyle = a.headwearColor;
  ctx.beginPath();
  ctx.ellipse(110, 206, 56, 36, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = a.headwearAccent;
  ctx.beginPath();
  ctx.roundRect(96, 172, 28, 16, 8);
  ctx.fill();

  // Neck
  ctx.fillStyle = shadeHex(a.skinTone, -14);
  ctx.fillRect(99, 158, 22, 20);

  // 4. Ears & ear accessory
  for (const sx of [-1, 1]) {
    ctx.fillStyle = a.skinTone;
    ctx.beginPath();
    ctx.arc(110 + sx * 49, 124, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = a.blushColor;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.arc(110 + sx * 49, 124, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    if (a.earAccessory === 'pearl_drop') {
      ctx.fillStyle = '#FFFDF9';
      ctx.beginPath();
      ctx.arc(110 + sx * 50, 136, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (a.earAccessory === 'silver_hoop') {
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(110 + sx * 50, 137, 4.5, 0, Math.PI * 2);
      ctx.stroke();
    } else if (a.earAccessory === 'star_stud') {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(110 + sx * 50, 134, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 5. Plush clay chibi face base
  const faceGrad = ctx.createRadialGradient(102, 108, 12, 110, 122, 54);
  faceGrad.addColorStop(0, shadeHex(a.skinTone, 8));
  faceGrad.addColorStop(0.82, a.skinTone);
  faceGrad.addColorStop(1, shadeHex(a.skinTone, -16));
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.ellipse(110, 122, 48, 44, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft cheek & across-nose blush
  const drawBlush = (x: number, y: number, rx: number, ry: number, alpha: number) => {
    const g = ctx.createRadialGradient(x, y, 1, x, y, rx);
    g.addColorStop(0, a.blushColor);
    g.addColorStop(1, 'rgba(255,150,160,0)');
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawBlush(80, 131, 15, 9, 0.55);
  drawBlush(140, 131, 15, 9, 0.55);
  if (a.blushStyle === 'peach_across') {
    drawBlush(110, 128, 14, 7, 0.35);
  }

  // Cute chibi button nose
  ctx.fillStyle = shadeHex(a.skinTone, -26);
  ctx.beginPath();
  ctx.ellipse(110, 126, 4.5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(109, 124.8, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // 6. Eyes & Brows
  const drawOpenEye = (ex: number, ey: number, catStyle = false) => {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 9.5, catStyle ? 8.5 : 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Iris gradient
    const ig = ctx.createLinearGradient(ex, ey - 8, ex, ey + 8);
    ig.addColorStop(0, '#18181B');
    ig.addColorStop(0.55, a.eyeColor);
    ig.addColorStop(1, shadeHex(a.eyeColor, 38));
    ctx.fillStyle = ig;
    ctx.beginPath();
    ctx.arc(ex, ey + 0.5, 7.2, 0, Math.PI * 2);
    ctx.fill();

    // Pupil
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(ex, ey + 0.8, 3.6, 0, Math.PI * 2);
    ctx.fill();

    // Dual Pixar highlights
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex - 2.6, ey - 2.8, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + 2.4, ey + 2.5, 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Lash line
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(ex, ey + 1, 9.8, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
  };

  const drawClosedEye = (ex: number, ey: number, happyUp = true) => {
    ctx.strokeStyle = '#271E1C';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (happyUp) {
      ctx.arc(ex, ey + 3, 8.5, Math.PI * 1.15, Math.PI * 1.85);
    } else {
      ctx.arc(ex, ey - 2, 8.5, Math.PI * 0.15, Math.PI * 0.85);
    }
    ctx.stroke();
  };

  if (a.eyeStyle === 'sweet_wink') {
    drawClosedEye(89, 115, false);
    drawOpenEye(131, 115, false);
  } else if (a.eyeStyle === 'gentle_arc') {
    drawClosedEye(89, 116, false);
    drawClosedEye(131, 116, false);
  } else if (a.eyeStyle === 'warm_smile') {
    drawClosedEye(89, 116, true);
    drawClosedEye(131, 116, true);
  } else {
    drawOpenEye(89, 115, a.eyeStyle === 'cool_cat');
    drawOpenEye(131, 115, a.eyeStyle === 'cool_cat');
  }

  // Eyebrows
  ctx.strokeStyle = a.hairColor === '#F8FAFC' || a.hairColor === '#F1F5F9' || a.hairColor === '#E2E8F0'
    ? '#94A3B8'
    : a.hairColor;
  ctx.lineWidth = a.eyebrowStyle === 'thick_warm' ? 3.2 : 2.3;
  ctx.lineCap = 'round';
  for (const sx of [-1, 1]) {
    const bx = 110 + sx * 21;
    const by = a.eyebrowStyle === 'playful_raised' && sx === 1 ? 97 : 100;
    ctx.beginPath();
    ctx.moveTo(bx - 8, by + 1);
    ctx.quadraticCurveTo(bx, by - 3, bx + 8, by + 1);
    ctx.stroke();
  }

  // 7. Facial Extras (freckles, bandaid, beauty mark, glasses, shades, mustache)
  if (a.facialExtras.includes('freckles')) {
    ctx.fillStyle = 'rgba(180, 95, 70, 0.55)';
    for (const fx of [77, 82, 86, 134, 138, 143]) {
      ctx.beginPath();
      ctx.arc(fx, 129 + ((fx % 3) - 1), 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (a.facialExtras.includes('beauty_mark')) {
    ctx.fillStyle = '#3E2723';
    ctx.beginPath();
    ctx.arc(134, 127, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (a.facialExtras.includes('nose_bandaid')) {
    ctx.save();
    ctx.translate(110, 124);
    ctx.rotate(-0.18);
    ctx.fillStyle = '#FCD9B6';
    ctx.beginPath();
    ctx.roundRect(-10, -3.5, 20, 7, 3);
    ctx.fill();
    ctx.restore();
  }
  if (a.facialExtras.includes('silver_mustache')) {
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.ellipse(103, 136, 9, 4, -0.18, 0, Math.PI * 2);
    ctx.ellipse(117, 136, 9, 4, 0.18, 0, Math.PI * 2);
    ctx.fill();
  }

  // 8. Mouth
  ctx.strokeStyle = '#9D4E4E';
  ctx.fillStyle = '#E06C75';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  if (a.mouthStyle === 'pout_kiss') {
    ctx.fillStyle = '#F07587';
    ctx.beginPath();
    ctx.ellipse(110, 142, 5.5, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (a.mouthStyle === 'big_grin') {
    ctx.fillStyle = '#D95B6B';
    ctx.beginPath();
    ctx.arc(110, 138, 10, 0.08, Math.PI - 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(102, 138.5, 16, 3.2);
  } else if (a.mouthStyle === 'lollipop_chill') {
    ctx.beginPath();
    ctx.arc(110, 139, 7, 0.2, Math.PI - 0.2);
    ctx.stroke();
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(106, 144);
    ctx.lineTo(92, 155);
    ctx.stroke();
  } else if (a.mouthStyle === 'cool_smirk') {
    ctx.beginPath();
    ctx.moveTo(104, 142);
    ctx.quadraticCurveTo(112, 144, 118, 139);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(110, 138, 7.5, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }

  // Glasses / Shades overlay
  if (a.facialExtras.includes('round_glasses')) {
    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(89, 116, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(131, 116, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(102, 116);
    ctx.lineTo(118, 116);
    ctx.stroke();
  } else if (a.facialExtras.includes('cool_shades')) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.beginPath();
    ctx.roundRect(74, 106, 30, 18, 6);
    ctx.roundRect(116, 106, 30, 18, 6);
    ctx.fill();
    ctx.fillRect(104, 111, 12, 3);
  }

  // 9. Front bangs & side locks
  ctx.fillStyle = a.hairColor;
  ctx.beginPath();
  ctx.moveTo(64, 108);
  ctx.quadraticCurveTo(84, 82, 110, 88);
  ctx.quadraticCurveTo(136, 82, 156, 108);
  ctx.quadraticCurveTo(148, 70, 110, 68);
  ctx.quadraticCurveTo(72, 70, 64, 108);
  ctx.fill();

  // Bang wisps
  ctx.beginPath();
  ctx.moveTo(76, 90);
  ctx.lineTo(84, 106);
  ctx.lineTo(94, 92);
  ctx.lineTo(106, 105);
  ctx.lineTo(116, 91);
  ctx.lineTo(128, 106);
  ctx.lineTo(140, 90);
  ctx.closePath();
  ctx.fill();

  // 10. Signature Knit Beanie / Cat Ear / Patch Hat
  if (a.defaultHeadwear === 'cat_beanie') {
    ctx.fillStyle = a.headwearColor;
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(110 + sx * 16, 62);
      ctx.lineTo(110 + sx * 42, 34);
      ctx.lineTo(110 + sx * 48, 72);
      ctx.closePath();
      ctx.fill();
    }
  } else if (a.defaultHeadwear === 'pom_beanie') {
    ctx.fillStyle = a.headwearAccent;
    ctx.beginPath();
    ctx.arc(110, 34, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  // Main beanie dome
  ctx.fillStyle = a.headwearColor;
  ctx.beginPath();
  ctx.ellipse(110, 74, 52, 34, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Ribbed fold cuff
  ctx.fillStyle = shadeHex(a.headwearColor, -12);
  ctx.beginPath();
  ctx.roundRect(56, 70, 108, 22, 11);
  ctx.fill();

  if (a.defaultHeadwear === 'patch_beanie') {
    // Cute smiley + daisy/star badges on knit cuff
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(110, 81, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(87, 81, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = a.headwearAccent;
    ctx.beginPath();
    ctx.arc(133, 81, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  const url = canvas.toDataURL('image/png');
  portraitCache.set(char.id, url);
  return url;
}
