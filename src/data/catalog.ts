import rawGearCatalog from '../../data/gear-catalog.json';
import rawChongliResorts from '../../data/chongli-resorts.json';
import type {
  ChongliResortsDataset,
  GearCatalog,
  GearCategory,
  GearItem,
  SkiDiscipline,
  SkiResort,
  SkiTrail,
} from '../types';

export const gearCatalog = rawGearCatalog as GearCatalog;
export const chongliResortsData = rawChongliResorts as ChongliResortsDataset;

export const gearById: Record<string, GearItem> = Object.fromEntries(
  gearCatalog.items.map((item) => [item.id, item])
);

export function getGearByCategory(category: GearCategory): GearItem[] {
  return gearCatalog.items.filter((item) => item.category === category);
}

export function getGearById(id?: string): GearItem | undefined {
  if (!id) return undefined;
  return gearById[id];
}

export function getCategoriesForDiscipline(discipline: SkiDiscipline): {
  category: GearCategory;
  label: string;
  group: 'wear' | 'hardware';
}[] {
  const common: { category: GearCategory; label: string; group: 'wear' | 'hardware' }[] = [
    { category: 'jacket', label: '雪服上衣', group: 'wear' },
    { category: 'pants', label: '雪裤', group: 'wear' },
    { category: 'helmet', label: '头盔', group: 'wear' },
    { category: 'goggles', label: '雪镜', group: 'wear' },
  ];

  if (discipline === 'snowboard') {
    return [
      ...common,
      { category: 'snowboard', label: '单板雪板', group: 'hardware' },
      { category: 'snowboard_bindings', label: '固定器', group: 'hardware' },
      { category: 'snowboard_boots', label: '单板雪鞋', group: 'hardware' },
    ];
  }

  return [
    ...common,
    { category: 'skis', label: '双板雪板', group: 'hardware' },
    { category: 'ski_boots', label: '双板雪鞋', group: 'hardware' },
    { category: 'ski_poles', label: '雪杖', group: 'hardware' },
  ];
}

export function getResortAndTrail(
  resortId: string,
  trailId: string
): { resort: SkiResort; trail: SkiTrail } {
  const resort =
    chongliResortsData.resorts.find((r) => r.id === resortId) ??
    chongliResortsData.resorts[0];
  const trail =
    resort.trails.find((t) => t.id === trailId) ?? resort.trails[0];
  return { resort, trail };
}
