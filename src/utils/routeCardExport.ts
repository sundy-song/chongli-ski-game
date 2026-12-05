import { gearById } from '../data/catalog';
import { getCharacterById } from '../data/characters';
import type { RunResult } from '../store/useGameStore';
import { SKY_THEMES } from '../three/coldsmoke/skyThemes';
import {
  COMPILED_TRAILS,
  GRID,
  GRID_SPAN_X,
  GRID_SPAN_Z,
  getThaiwooTrees,
  sampleElevation,
  thaiwooMountain,
} from '../three/thaiwooTerrain';
import type { RiderProfile, RunTraceSample, WeatherMode } from '../types';

const WEATHER_LABELS: Record<WeatherMode, string> = {
  clear: '晴空无风',
  light: '微雪轻扬',
  heavy: '暴雪粉雪日',
};

function drawRoundRect(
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

function speedToColor(speedKmh: number): string {
  const t = Math.max(0, Math.min(1, (speedKmh - 18) / 72));
  if (t < 0.45) {
    const k = t / 0.45;
    const r = Math.round(120 + k * 135);
    const g = Math.round(205 + k * 42);
    const b = Math.round(255 - k * 45);
    return `rgb(${r},${g},${b})`;
  }
  const k = (t - 0.45) / 0.55;
  const r = 255;
  const g = Math.round(240 - k * 115);
  const b = Math.round(180 - k * 130);
  return `rgb(${r},${g},${b})`;
}

/**
 * 生成 1200×1600 Cold Smoke 深色电影等高线版「太舞滑行轨迹纪念卡」
 */
export function generateThaiwooRouteCardDataUrl(
  result: RunResult,
  profile: RiderProfile
): string {
  const W = 1200;
  const H = 1600;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const character = getCharacterById(profile.characterId);
  const themeCfg = SKY_THEMES[result.skyTheme ?? 'golden'] ?? SKY_THEMES.golden;
  const weatherLabel = WEATHER_LABELS[result.weather ?? 'light'];

  // 1. Obsidian midnight cinema backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#05080d');
  bg.addColorStop(0.55, '#09111c');
  bg.addColorStop(1, '#04070c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle gold hairline outer border
  ctx.strokeStyle = 'rgba(255, 208, 138, 0.24)';
  ctx.lineWidth = 2;
  drawRoundRect(ctx, 24, 24, W - 48, H - 48, 20);
  ctx.stroke();

  // 2. Editorial Header
  ctx.fillStyle = 'rgba(255, 208, 138, 0.88)';
  ctx.font = '600 18px "Jost", "NotoSerifSC", sans-serif';
  ctx.fillText('过把雪瘾  //  崇礼太舞雪场滑行轨迹志', 56, 74);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 46px "NotoSerifSC", "CormorantGaramond", Georgia, serif';
  const trailTitle =
    result.trailCode && !result.trailName.startsWith(result.trailCode)
      ? `${result.trailCode} ${result.trailName}`
      : result.trailName;
  ctx.fillText(trailTitle, 56, 128);

  // Right header: Rider + Atmospheric Theme
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(226, 232, 240, 0.82)';
  ctx.font = '500 22px "Jost", "NotoSerifSC", sans-serif';
  const riderName = profile.nickname?.trim() || character.name;
  const styleLabel = profile.avatarStyle === 'chibi' ? '盲盒潮玩' : '写实滑手';
  const discLabel = profile.discipline === 'snowboard' ? '单板' : '双板';
  ctx.fillText(`${riderName} · ${styleLabel} · ${discLabel}`, W - 56, 82);

  ctx.fillStyle = 'rgba(255, 208, 138, 0.85)';
  ctx.font = '500 20px "Jost", "NotoSerifSC", sans-serif';
  ctx.fillText(`${themeCfg.label} · ${weatherLabel}`, W - 56, 118);
  ctx.textAlign = 'left';

  // Hairline divider
  ctx.strokeStyle = 'rgba(255, 208, 138, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(56, 152);
  ctx.lineTo(W - 56, 152);
  ctx.stroke();

  // 3. Topographic Map Viewport
  const mapX = 56;
  const mapY = 176;
  const mapW = W - 112;
  const mapH = 880;

  ctx.save();
  drawRoundRect(ctx, mapX, mapY, mapW, mapH, 18);
  ctx.clip();

  const mapBg = ctx.createRadialGradient(
    mapX + mapW * 0.5,
    mapY + mapH * 0.42,
    80,
    mapX + mapW * 0.5,
    mapY + mapH * 0.5,
    mapW * 0.72
  );
  mapBg.addColorStop(0, '#0f1c2e');
  mapBg.addColorStop(1, '#060b14');
  ctx.fillStyle = mapBg;
  ctx.fillRect(mapX, mapY, mapW, mapH);

  // Sample DEM onto grid for shaded relief & 25m topographic contours
  const gCols = 140;
  const gRows = 114;
  const elevGrid = new Float32Array((gCols + 1) * (gRows + 1));
  const minE = GRID.minElevationM;
  const maxE = GRID.maxElevationM;
  const spanE = Math.max(1, maxE - minE);

  for (let r = 0; r <= gRows; r++) {
    const vz = GRID.minZ + (r / gRows) * GRID_SPAN_Z;
    for (let c = 0; c <= gCols; c++) {
      const ux = GRID.minX + (c / gCols) * GRID_SPAN_X;
      elevGrid[r * (gCols + 1) + c] = sampleElevation(ux, vz);
    }
  }

  const cellW = mapW / gCols;
  const cellH = mapH / gRows;

  // Relief shading cells
  for (let r = 0; r < gRows; r++) {
    for (let c = 0; c < gCols; c++) {
      const e00 = elevGrid[r * (gCols + 1) + c];
      const e10 = elevGrid[r * (gCols + 1) + (c + 1)];
      const e01 = elevGrid[(r + 1) * (gCols + 1) + c];
      const shade = Math.max(-1, Math.min(1, ((e00 - e10) + (e00 - e01)) * 0.065));
      const hNorm = Math.max(0, Math.min(1, (e00 - minE) / spanE));
      const lum = Math.max(0, 14 + hNorm * 30 + shade * 16);
      ctx.fillStyle = `rgba(${Math.round(lum * 1.1)}, ${Math.round(lum * 1.45)}, ${Math.round(lum * 2.15)}, 0.45)`;
      ctx.fillRect(mapX + c * cellW, mapY + r * cellH, cellW + 0.8, cellH + 0.8);
    }
  }

  // Marching-cell contour segments every 25m (brighter every 100m)
  const minBand = Math.ceil(minE / 25) * 25;
  for (let iso = minBand; iso <= maxE; iso += 25) {
    const isMajor = iso % 100 === 0;
    ctx.strokeStyle = isMajor
      ? 'rgba(255, 208, 138, 0.28)'
      : 'rgba(148, 197, 255, 0.13)';
    ctx.lineWidth = isMajor ? 1.5 : 0.85;
    ctx.beginPath();

    for (let r = 0; r < gRows; r++) {
      for (let c = 0; c < gCols; c++) {
        const a = elevGrid[r * (gCols + 1) + c];
        const b = elevGrid[r * (gCols + 1) + (c + 1)];
        const d = elevGrid[(r + 1) * (gCols + 1) + (c + 1)];
        const e = elevGrid[(r + 1) * (gCols + 1) + c];

        const pts: [number, number][] = [];
        const checkEdge = (v1: number, v2: number, x1: number, y1: number, x2: number, y2: number) => {
          if ((v1 < iso && v2 >= iso) || (v2 < iso && v1 >= iso)) {
            const t = (iso - v1) / (v2 - v1);
            pts.push([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]);
          }
        };

        const xL = mapX + c * cellW;
        const xR = xL + cellW;
        const yT = mapY + r * cellH;
        const yB = yT + cellH;
        checkEdge(a, b, xL, yT, xR, yT);
        checkEdge(b, d, xR, yT, xR, yB);
        checkEdge(d, e, xR, yB, xL, yB);
        checkEdge(e, a, xL, yB, xL, yT);

        if (pts.length >= 2) {
          ctx.moveTo(pts[0][0], pts[0][1]);
          ctx.lineTo(pts[1][0], pts[1][1]);
        }
      }
    }
    ctx.stroke();
  }

  const toMapPt = (x: number, z: number): [number, number] => [
    mapX + ((x - GRID.minX) / GRID_SPAN_X) * mapW,
    mapY + ((z - GRID.minZ) / GRID_SPAN_Z) * mapH,
  ];

  // Forest stipples
  const trees = getThaiwooTrees();
  ctx.fillStyle = 'rgba(72, 132, 148, 0.34)';
  for (let i = 0; i < trees.length; i += 2) {
    const tr = trees[i];
    const [tx, ty] = toMapPt(tr.x, tr.z);
    ctx.fillRect(tx, ty, 2.2, 2.2);
  }

  // All 22 Thaiwoo pistes
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const ct of COMPILED_TRAILS) {
    const isActive = ct.data.id === result.trailId;
    ctx.beginPath();
    ct.samples.forEach((s, idx) => {
      const [px, py] = toMapPt(s.x, s.z);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.strokeStyle = isActive
      ? 'rgba(147, 197, 253, 0.55)'
      : 'rgba(203, 213, 225, 0.19)';
    ctx.lineWidth = isActive ? 5.5 : 2.1;
    ctx.stroke();
  }

  // Lifts in delicate dashed ink
  ctx.save();
  ctx.setLineDash([5, 6]);
  ctx.strokeStyle = 'rgba(255, 208, 138, 0.25)';
  ctx.lineWidth = 1.25;
  for (const lift of thaiwooMountain.lifts) {
    ctx.beginPath();
    lift.points.forEach((pt, idx) => {
      const [lx, ly] = toMapPt(pt.x, pt.z);
      if (idx === 0) ctx.moveTo(lx, ly);
      else ctx.lineTo(lx, ly);
    });
    ctx.stroke();
  }
  ctx.restore();

  // Key Landmarks on map
  ctx.font = '500 16px "NotoSerifSC", "Jost", sans-serif';
  for (const lm of thaiwooMountain.landmarks) {
    if (
      lm.kind !== 'summit_lodge' &&
      lm.kind !== 'mid_lodge' &&
      lm.kind !== 'base_village' &&
      lm.kind !== 'great_wall'
    ) {
      continue;
    }
    const [lx, ly] = toMapPt(lm.position.x, lm.position.z);
    ctx.fillStyle = 'rgba(255, 208, 138, 0.9)';
    ctx.beginPath();
    ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
    ctx.fillText(lm.name, lx + 9, ly + 5);
  }

  // Speed-Heatmap Rider Trajectory
  let trace: RunTraceSample[] = result.trace ?? [];
  if (trace.length < 2 && result.trailId) {
    const matched = COMPILED_TRAILS.find((c) => c.data.id === result.trailId);
    if (matched) {
      trace = matched.samples.map((s, idx) => ({
        x: s.x,
        y: s.y,
        z: s.z,
        speedKmh: 38 + Math.sin(idx * 0.2) * 14,
        airborne: false,
        t: idx * 0.3,
      }));
    }
  }

  if (trace.length >= 2) {
    // Outer soft gold glow
    ctx.beginPath();
    trace.forEach((pt, idx) => {
      const [px, py] = toMapPt(pt.x, pt.z);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.strokeStyle = 'rgba(255, 208, 138, 0.25)';
    ctx.lineWidth = 14;
    ctx.stroke();

    // Per-segment speed heatmap
    for (let i = 1; i < trace.length; i++) {
      const p0 = trace[i - 1];
      const p1 = trace[i];
      const [x0, y0] = toMapPt(p0.x, p0.z);
      const [x1, y1] = toMapPt(p1.x, p1.z);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.strokeStyle = speedToColor((p0.speedKmh + p1.speedKmh) * 0.5);
      ctx.lineWidth = p1.airborne ? 6.5 : 4.5;
      ctx.stroke();

      if (p1.airborne && !p0.airborne) {
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(x1, y1, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Start & Finish markers
    const [sx, sy] = toMapPt(trace[0].x, trace[0].z);
    const [fx, fy] = toMapPt(trace[trace.length - 1].x, trace[trace.length - 1].z);

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(sx, sy, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#ffd08a';
    ctx.beginPath();
    ctx.arc(fx, fy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }

  // Speed Scale Legend inside bottom-left of map
  drawRoundRect(ctx, mapX + 20, mapY + mapH - 68, 280, 48, 10);
  ctx.fillStyle = 'rgba(5, 8, 13, 0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 208, 138, 0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
  ctx.font = '500 14px "Jost", sans-serif';
  ctx.fillText('20 KM/H', mapX + 34, mapY + mapH - 38);
  const legGrad = ctx.createLinearGradient(mapX + 105, 0, mapX + 225, 0);
  legGrad.addColorStop(0, '#78cdff');
  legGrad.addColorStop(0.5, '#fef3c7');
  legGrad.addColorStop(1, '#ff7d32');
  ctx.fillStyle = legGrad;
  drawRoundRect(ctx, mapX + 105, mapY + mapH - 48, 118, 8, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 208, 138, 0.9)';
  ctx.fillText('90+', mapX + 234, mapY + mapH - 38);

  // Contour meta badge inside top-right of map
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(226, 232, 240, 0.6)';
  ctx.font = '500 14px "Jost", sans-serif';
  ctx.fillText('CONTOUR 25M  //  PEAK 2160M', mapX + mapW - 22, mapY + 34);
  ctx.textAlign = 'left';

  ctx.restore();

  // Map outer gold border
  ctx.strokeStyle = 'rgba(255, 208, 138, 0.28)';
  ctx.lineWidth = 1.5;
  drawRoundRect(ctx, mapX, mapY, mapW, mapH, 18);
  ctx.stroke();

  // 4. Bottom Editorial Telemetry Cards
  const statsY = 1094;
  const cardW = (W - 112 - 36) / 3;
  const cardH = 148;
  const metrics = [
    {
      label: '实测滑行里程',
      value: `${result.distanceM}`,
      unit: 'M',
      accent: '#f8fafc',
    },
    {
      label: '最高瞬时极速',
      value: `${result.topSpeedKmh}`,
      unit: 'KM/H',
      accent: '#ffd08a',
    },
    {
      label: '有效垂直落差',
      value: `${result.verticalDropM ?? Math.max(45, Math.round(result.distanceM * 0.24))}`,
      unit: 'M',
      accent: '#f8fafc',
    },
    {
      label: '完赛总耗时',
      value: `${result.elapsedSec.toFixed(1)}`,
      unit: 'SEC',
      accent: '#f8fafc',
    },
    {
      label: '滞空 / 炫技',
      value: `${(result.airTimeSec ?? 0).toFixed(1)}s`,
      unit: `${result.tricksLanded} TRICKS`,
      accent: '#93c5fd',
    },
    {
      label: '滑行风格积分',
      value: `${result.styleScore}`,
      unit: 'PTS',
      accent: '#ffd08a',
    },
  ];

  metrics.forEach((m, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const cx = 56 + col * (cardW + 18);
    const cy = statsY + row * (cardH + 18);

    ctx.fillStyle = 'rgba(13, 21, 34, 0.72)';
    drawRoundRect(ctx, cx, cy, cardW, cardH, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 208, 138, 0.18)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    ctx.fillStyle = 'rgba(148, 163, 184, 0.82)';
    ctx.font = '500 17px "Jost", "NotoSerifSC", sans-serif';
    ctx.fillText(m.label, cx + 24, cy + 40);

    ctx.fillStyle = m.accent;
    ctx.font = '600 54px "Jost", "CormorantGaramond", sans-serif';
    ctx.fillText(m.value, cx + 24, cy + 108);

    const valW = ctx.measureText(m.value).width;
    ctx.fillStyle = 'rgba(255, 208, 138, 0.75)';
    ctx.font = '500 18px "Jost", sans-serif';
    ctx.fillText(m.unit, cx + 32 + valW, cy + 106);
  });

  // 5. Equipment & Footer Strip
  const jacket = gearById[profile.loadout.jacketId];
  const boardOrSkis =
    profile.discipline === 'snowboard'
      ? gearById[profile.loadout.snowboardId ?? '']
      : gearById[profile.loadout.skisId ?? ''];

  ctx.strokeStyle = 'rgba(255, 208, 138, 0.18)';
  ctx.beginPath();
  ctx.moveTo(56, 1460);
  ctx.lineTo(W - 56, 1460);
  ctx.stroke();

  ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
  ctx.font = '500 20px "NotoSerifSC", "Jost", sans-serif';
  const gearSummary = [
    jacket ? `${jacket.brand} ${jacket.model}` : null,
    boardOrSkis ? `${boardOrSkis.brand} ${boardOrSkis.model}` : null,
  ]
    .filter(Boolean)
    .join('  ·  ');
  ctx.fillText(`EQUIPPED: ${gearSummary || 'THAIWOO ALPINE KIT'}`, 56, 1502);

  ctx.fillStyle = 'rgba(255, 208, 138, 0.75)';
  ctx.font = '500 17px "Jost", sans-serif';
  ctx.fillText(
    "40°54'N 115°26'E  ·  崇礼太舞雪场 2160M  ·  过把雪瘾",
    56,
    1540
  );

  return canvas.toDataURL('image/png');
}

/**
 * 为「拍照模式」实时截图叠加 Cold Smoke 深色电影角标与太舞坐标印记
 */
export function generatePhotoSnapshotDataUrl(
  webglCanvas: HTMLCanvasElement,
  trailName: string,
  themeLabel: string,
  profileName: string,
  speedKmh?: number,
  altitudeM?: number
): string {
  const srcW = Math.max(1, webglCanvas.width);
  const srcH = Math.max(1, webglCanvas.height);
  const out = document.createElement('canvas');
  out.width = srcW;
  out.height = srcH;
  const ctx = out.getContext('2d')!;

  ctx.drawImage(webglCanvas, 0, 0, srcW, srcH);

  // Subtle bottom cinema vignette
  const vignette = ctx.createLinearGradient(0, srcH * 0.72, 0, srcH);
  vignette.addColorStop(0, 'rgba(5, 8, 13, 0)');
  vignette.addColorStop(1, 'rgba(5, 8, 13, 0.72)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, srcH * 0.72, srcW, srcH * 0.28);

  const scale = Math.max(0.75, Math.min(1.6, srcW / 1440));
  const padX = Math.round(42 * scale);
  const padY = Math.round(34 * scale);

  // Subtle top-left watermark
  ctx.fillStyle = 'rgba(255, 208, 138, 0.85)';
  ctx.font = `600 ${Math.round(14 * scale)}px "Jost", sans-serif`;
  ctx.fillText(`过把雪瘾 · 崇礼太舞雪场  ·  ${themeLabel}`, padX, padY + Math.round(14 * scale));

  // Bottom-left serif title
  ctx.fillStyle = '#ffffff';
  ctx.font = `600 ${Math.round(32 * scale)}px "NotoSerifSC", "CormorantGaramond", serif`;
  ctx.fillText(trailName, padX, srcH - padY - Math.round(24 * scale));

  ctx.fillStyle = 'rgba(226, 232, 240, 0.82)';
  ctx.font = `500 ${Math.round(15 * scale)}px "Jost", "NotoSerifSC", sans-serif`;
  ctx.fillText(
    `${profileName}  ·  40°54'N 115°26'E`,
    padX,
    srcH - padY + Math.round(2 * scale)
  );

  if (typeof altitudeM === 'number' || typeof speedKmh === 'number') {
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255, 208, 138, 0.92)';
    ctx.font = `600 ${Math.round(22 * scale)}px "Jost", sans-serif`;
    const tele = [
      typeof speedKmh === 'number' ? `${speedKmh} KM/H` : null,
      typeof altitudeM === 'number' ? `${altitudeM} M` : null,
    ]
      .filter(Boolean)
      .join('  //  ');
    ctx.fillText(tele, srcW - padX, srcH - padY);
    ctx.textAlign = 'left';
  }

  return out.toDataURL('image/png');
}
