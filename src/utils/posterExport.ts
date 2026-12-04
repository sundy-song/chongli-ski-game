import type { GearItem, RiderProfile } from '../types';
import { getCharacterById, MBTI_META_BY_TYPE } from '../data/characters';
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
 * 将实时 3D 盲盒潮玩画面与角色 MBTI 名片、真实装备清单合成为 1200×1600 高清穿搭海报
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

  const character = getCharacterById(profile.characterId);
  const mbtiMeta = MBTI_META_BY_TYPE[character.mbti];

  // Soft glacier blind-box gradient background
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#E8F3FF');
  bg.addColorStop(0.58, '#F5F7FF');
  bg.addColorStop(1, '#E2ECFA');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 3D hero viewport snapshot
  const heroH = 1010;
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

  // Soft bottom transition fade into card area
  const fade = ctx.createLinearGradient(0, heroH - 180, 0, heroH + 30);
  fade.addColorStop(0, 'rgba(241, 245, 255, 0)');
  fade.addColorStop(1, 'rgba(241, 245, 255, 1)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, heroH - 180, W, 210);

  // Top Frosted Character Collector Header
  ctx.fillStyle = 'rgba(255, 255, 255, 0.84)';
  roundRect(ctx, 44, 40, W - 88, 128, 28);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // MBTI Pill Badge
  ctx.fillStyle = mbtiMeta.color;
  roundRect(ctx, 74, 66, 124, 44, 22);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 24px Inter, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(character.mbti, 136, 97);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#0F172A';
  ctx.font = '800 36px Inter, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(`${character.name} · ${character.mbtiLabel}`, 214, 99);

  const discLabel = profile.discipline === 'snowboard' ? '单板 SNOWBOARD' : '双板 ALPINE SKI';
  const genderLabel = profile.gender === 'female' ? '女' : '男';
  const rec = calculateBoardRecommendation(profile.heightCm, profile.discipline);
  ctx.fillStyle = '#475569';
  ctx.font = '600 23px Inter, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(
    `${character.ageBadge} · ${genderLabel} · ${profile.heightCm}cm · ${discLabel} · 推荐板长 ${rec.idealCm}cm`,
    74,
    144
  );

  // Gear Manifest Frosted Card
  const cardX = 44;
  const cardY = 965;
  const cardW = W - 88;
  const cardH = 588;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  roundRect(ctx, cardX, cardY, cardW, cardH, 32);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.font = '800 30px Inter, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('太舞雪季 OOTD // 真实品牌装备清单', cardX + 38, cardY + 60);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#0284C7';
  ctx.font = '800 30px Inter, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(`参考总价 ${formatPriceCny(totalPriceCny)}`, cardX + cardW - 38, cardY + 60);
  ctx.textAlign = 'left';

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cardX + 36, cardY + 84);
  ctx.lineTo(cardX + cardW - 36, cardY + 84);
  ctx.stroke();

  const colW = (cardW - 104) / 2;
  equippedItems.forEach((item, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const ix = cardX + 38 + col * (colW + 28);
    const iy = cardY + 110 + row * 102;

    ctx.fillStyle = '#F8FAFC';
    roundRect(ctx, ix, iy, colW, 86, 16);
    ctx.fill();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = item.visual.primaryColor;
    ctx.beginPath();
    ctx.arc(ix + 30, iy + 43, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.2)';
    ctx.lineWidth = 2;
    ctx.stroke();

    const catLabel = CATEGORY_LABELS[item.category] ?? item.category;
    ctx.fillStyle = '#0284C7';
    ctx.font = '700 18px Inter, "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`${catLabel} · ${item.brand}`, ix + 60, iy + 34);

    ctx.fillStyle = '#0F172A';
    ctx.font = '600 20px Inter, "PingFang SC", "Microsoft YaHei", sans-serif';
    const modelStr = item.model.length > 26 ? `${item.model.slice(0, 25)}…` : item.model;
    ctx.fillText(modelStr, ix + 60, iy + 64);
  });

  ctx.fillStyle = '#64748B';
  ctx.font = '600 20px Inter, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(
    'ski.sundysong.com · 太舞 3D 实景山图 × 64 位 MBTI 盲盒穿搭',
    cardX + 38,
    cardY + cardH - 26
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
