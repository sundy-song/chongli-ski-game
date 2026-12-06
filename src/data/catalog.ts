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

export function getBrandsForCategory(
  category: GearCategory
): { brand: string; country: string; count: number }[] {
  const map = new Map<string, { brand: string; country: string; count: number }>();
  for (const item of gearCatalog.items) {
    if (item.category !== category) continue;
    const prev = map.get(item.brand);
    if (prev) {
      prev.count += 1;
    } else {
      map.set(item.brand, { brand: item.brand, country: item.brandCountry, count: 1 });
    }
  }
  return Array.from(map.values()).sort((a, b) =>
    b.count !== a.count ? b.count - a.count : a.brand.localeCompare(b.brand)
  );
}

export function getCatalogStats(): {
  totalItems: number;
  totalBrands: number;
  byCategory: Record<string, { count: number; brands: number }>;
} {
  const allBrands = new Set<string>();
  const catBrands = new Map<string, Set<string>>();
  const catCounts = new Map<string, number>();
  for (const item of gearCatalog.items) {
    allBrands.add(item.brand);
    catCounts.set(item.category, (catCounts.get(item.category) ?? 0) + 1);
    let set = catBrands.get(item.category);
    if (!set) {
      set = new Set<string>();
      catBrands.set(item.category, set);
    }
    set.add(item.brand);
  }
  const byCategory: Record<string, { count: number; brands: number }> = {};
  for (const [cat, count] of catCounts.entries()) {
    byCategory[cat] = { count, brands: catBrands.get(cat)?.size ?? 0 };
  }
  return {
    totalItems: gearCatalog.items.length,
    totalBrands: allBrands.size,
    byCategory,
  };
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
