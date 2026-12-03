import type { BoardSizeRecommendation, SkiDiscipline } from '../types';

/**
 * 根据身高和单双板流派计算推荐雪板长度（与双板推荐雪杖长度）
 */
export function calculateBoardRecommendation(
  heightCm: number,
  discipline: SkiDiscipline
): BoardSizeRecommendation {
  if (discipline === 'snowboard') {
    const ideal = Math.round(heightCm - 20);
    return {
      minCm: Math.max(138, ideal - 3),
      idealCm: Math.max(140, Math.min(168, ideal)),
      maxCm: Math.min(170, ideal + 3),
      note: '单板推荐约「身高 - 20cm」（平花偏短 2~3cm，大山刻滑偏长 2~3cm）',
    };
  }

  const ideal = Math.round(heightCm - 8);
  const poleLen = Math.round((heightCm * 0.68) / 5) * 5;
  return {
    minCm: Math.max(145, ideal - 5),
    idealCm: Math.max(150, Math.min(188, ideal)),
    maxCm: Math.min(192, ideal + 5),
    note: `双板全山推荐约「身高 - 8cm」，配套推荐雪杖约 ${poleLen}cm`,
  };
}

export function formatPriceCny(amount: number): string {
  return `¥${amount.toLocaleString('zh-CN')}`;
}
