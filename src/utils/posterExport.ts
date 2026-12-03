import type { GearItem, RiderProfile } from '../types';
import { calculateBoardRecommendation, formatPriceCny } from './sizing';

const CATEGORY_LABELS: Record<string, string> = {
  jacket: '雪服',
  pants: '雪裤',
  helmet: '头盔',
  goggles: '雪镜',
  snowboard: '单板',
  snowboard_bindings: '固定器',
  snowboard_boots: '单板鞋',
  skis: '双板',
  ski_boots: '双板鞋',
  ski_poles: '雪杖',
};

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * 将实时 3D WebGL 画面与真实品牌装备清单合成为 1200×1600 高清小红书/朋友圈风格穿搭海报
 */
export function generateOotdPosterDataUrl(
  webglCanvas: HTMLCanvasElement,
  profile: RiderProfile,
  equippedItems: GearItem[],
  totalPriceCny: number
): string {
  const W = 1200;
  const H = 1600;
  const out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  const ctx = out.getContext('2d')!;

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0b1930');
  bg.addColorStop(0.6, '#0f172a');
  bg.addColorStop(1, '#020617');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Draw 3D snapshot (cover-fit into top 1040px hero area)
  const heroH = 1040;
  const srcRatio = webglCanvas.width / webglCanvas.height;
  const dstRatio = W / heroH;
  let sx = 0;
  let sy = 0;
  let sw = webglCanvas.width;
  let sh = webglCanvas.height;
  if (srcRatio > dstRatio) {
    sw = webglCanvas.height * dstRatio;
    sx = (webglCanvas.width - sw) / 2;
  } else {
    sh = webglCanvas.width / dstRatio;
    sy = (webglCanvas.height - sh) / 2;
  }
  ctx.drawImage(webglCanvas, sx, sy, sw, sh, 0, 0, W, heroH);

  // Soft bottom fade from 3D hero to gear card
  const fade = ctx.createLinearGradient(0, heroH - 220, 0, heroH + 20);
  fade.addColorStop(0, 'rgba(2, 6, 23, 0)');
  fade.addColorStop(1, 'rgba(2, 6, 23, 1)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, heroH - 220, W, 240);

  // Top Header Bar
  ctx.fillStyle = 'rgba(2, 6, 23, 0.52)';
  roundRect(ctx, 48, 44, W - 96, 110, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 22px Inter, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('CHONGLI SKI 3D // 崇礼雪季穿搭档案', 82, 92);

  const discLabel = profile.discipline === 'snowboard' ? '单板 SNOWBOARD' : '双板 ALPINE SKI';
  const genderLabel = profile.gender === 'female' ? '女' : '男';
  const rec = calculateBoardRecommendation(profile.heightCm, profile.discipline);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 30px Inter, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(
    `${genderLabel} · ${profile.heightCm}cm · ${discLabel} · 推荐板长 ${rec.idealCm}cm`,
    82,
    134
  );

  // Gear Manifest Card
  const cardX = 48;
  const cardY = 985;
  const cardW = W - 96;
  const cardH = 560;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  roundRect(ctx, cardX, cardY, cardW, cardH, 28);
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Card Title + Total Price
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 32px Inter, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('真实品牌装备清单 (OOTD SPEC)', cardX + 38, cardY + 62);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#fbbf24';
  ctx.font = '800 32px Inter, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(`参考总价 ${formatPriceCny(totalPriceCny)}`, cardX + cardW - 38, cardY + 62);
  ctx.textAlign = 'left';

  // Divider
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cardX + 36, cardY + 86);
  ctx.lineTo(cardX + cardW - 36, cardY + 86);
  ctx.stroke();

  // 2-column gear list
  const colW = (cardW - 104) / 2;
  equippedItems.forEach((item, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const ix = cardX + 38 + col * (colW + 28);
    const iy = cardY + 114 + row * 102;

    // Item row box
    ctx.fillStyle = 'rgba(30, 41, 59, 0.65)';
    roundRect(ctx, ix, iy, colW, 86, 14);
    ctx.fill();

    // Swatch circle
    ctx.fillStyle = item.visual.primaryColor;
    ctx.beginPath();
    ctx.arc(ix + 30, iy + 43, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Category + Brand
    const catLabel = CATEGORY_LABELS[item.category] ?? item.category;
    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 18px Inter, "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`${catLabel} · ${item.brand}`, ix + 60, iy + 34);

    // Model
    ctx.fillStyle = '#f1f5f9';
    ctx.font = '600 20px Inter, "PingFang SC", "Microsoft YaHei", sans-serif';
    const modelStr =
      item.model.length > 26 ? `${item.model.slice(0, 25)}…` : item.model;
    ctx.fillText(modelStr, ix + 60, iy + 64);
  });

  // Footer
  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 20px Inter, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(
    '张家口·崇礼八大雪场 3D 穿搭与实景滑行原型  |  打开分享链接即可 360° 试穿同款',
    cardX + 38,
    cardY + cardH - 24
  );

  return out.toDataURL('image/png');
}

export function downloadDataUrl(dataUrl: string, filename: string) {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
