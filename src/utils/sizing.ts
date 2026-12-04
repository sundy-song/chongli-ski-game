import type { BoardSizeRecommendation, SkiDiscipline } from '../types';

/**
 * 根据身高（支持 125~200cm 萌娃与成人）和单双板流派计算推荐雪板与雪杖长度
 */
export function calculateBoardRecommendation(
  heightCm: number,
  discipline: SkiDiscipline
): BoardSizeRecommendation {
  if (discipline === 'snowboard') {
    const ideal = Math.max(105, Math.min(168, Math.round(heightCm - 20)));
    return {
      minCm: Math.max(100, ideal - 3),
      idealCm: ideal,
      maxCm: Math.min(170, ideal + 3),
      note: '单板推荐约「身高 - 20cm」（平花偏短 2~3cm，大山刻滑偏长 2~3cm）',
    };
  }

  const ideal = Math.max(115, Math.min(188, Math.round(heightCm - 8)));
  const poleLen = Math.round((heightCm * 0.68) / 5) * 5;
  return {
    minCm: Math.max(110, ideal - 5),
    idealCm: ideal,
    maxCm: Math.min(192, ideal + 5),
    note: `双板全山推荐约「身高 - 8cm」，配套推荐雪杖约 ${poleLen}cm`,
  };
}

export function formatPriceCny(amount: number): string {
  return `¥${amount.toLocaleString('zh-CN')}`;
}
