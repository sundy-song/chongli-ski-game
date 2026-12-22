import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Copy,
  Download,
  Eye,
  Mountain,
  Search,
  Share2,
  Shirt,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { ShowcaseScene } from '../three/ShowcaseScene';
import { useGameStore, type CameraPreset } from '../../store/useGameStore';
import {
  getBrandsForCategory,
  getCatalogStats,
  getCategoriesForDiscipline,
  getGearByCategory,
  getGearById,
} from '../../data/catalog';
import {
  CHARACTERS_64,
  getCharacterById,
  MBTI_META_BY_TYPE,
  MBTI_META_LIST,
} from '../../data/characters';
import { getCharacterPortraitUrl } from '../../utils/characterPortrait';
import { calculateBoardRecommendation, formatPriceCny } from '../../utils/sizing';
import { buildShareUrl } from '../../utils/share';
import { downloadDataUrl, generateOotdPosterDataUrl } from '../../utils/posterExport';
import { useMobileSheet } from '../../hooks/useMobileSheet';
import type {
  AgeGroup,
  AvatarStyle,
  GearCategory,
  GearSilhouette,
  Gender,
  MbtiType,
  ShowcaseBackdrop,
  ShowcasePose,
} from '../../types';

const SILHOUETTE_LABELS: Partial<Record<GearSilhouette, string>> = {
  shell_alpine: '高山硬壳',
  anorak_park: '套头罩衫',
  puffer_down: '廓形羽绒',
  freeride_long: '野雪长款',
  race_slim: '修身竞速',
  bib_overall: '高腰背带',
  alpine_tailored: '立体修身',
  baggy_cargo: '宽松工装',
  freeride_shell: '全山硬壳',
  brim_park: '帽檐街头',
  aero_vent: '导流风道',
  visor_shield: '一体护目',
  fis_race: 'FIS全盔',
  backcountry_light: '登山超轻',
  frameless_spherical: '无框球面',
  frameless_cylindrical: '无框柱面',
  toric_mag: '磁吸复曲',
  retro_framed: '复古镜框',
  true_twin: '双向对称',
  directional_freeride: '定向大山',
  swallowtail_powder: '燕尾粉雪',
  volume_shifted: '宽短冲浪',
  alpine_carver: '刻滑长刃',
  classic_strap: '双绑带',
  step_on: 'Step-On快穿',
  rear_entry: '后入快穿',
  carbon_highback: '碳纤高背',
  dual_boa: '双BOA旋钮',
  speed_lace: '快拉绳',
  classic_lace: '传统系带',
  step_on_cleat: 'Step-On快穿',
  race_slalom: '竞速雕刻',
  all_mountain: '全地域全能',
  twin_tip_park: '公园双翘',
  powder_fat: '胖腰粉雪',
  race_4buckle: '4扣竞技',
  allmtn_4buckle: '4扣全山',
  cabrio_3buckle: '3扣卡布里',
  touring_tech: '山岳行走',
  alpine_straight: '全山直杖',
  race_gs_curved: 'S弯大回转',
  telescopic_touring: '伸缩野雪',
  carbon_ultralight: '极轻全碳',
};

const POSE_OPTIONS: { id: ShowcasePose; label: string }[] = [
  { id: 'victory_chill', label: '自在挥手' },
  { id: 'strapped_in_ready', label: '上板蓄势' },
  { id: 'carving_action', label: '压刃刻滑' },
  { id: 'idle_holding_gear', label: '松弛站姿' },
];

const BACKDROP_OPTIONS: { id: ShowcaseBackdrop; label: string }[] = [
  { id: 'lodge_deck', label: '日落云海' },
  { id: 'chongli_summit', label: '晴昼雪峰' },
  { id: 'blindbox_pastel', label: '极光星夜' },
  { id: 'studio_clean', label: '暗夜棚拍' },
];

const CAMERA_PRESETS: { id: CameraPreset; label: string }[] = [
  { id: 'full', label: '全身' },
  { id: 'head', label: '头盔/镜' },
  { id: 'board', label: '鞋板' },
  { id: 'back', label: '背面' },
];

type CharacterFilterKey = 'all' | Gender | AgeGroup;

const CHARACTER_FILTERS: { id: CharacterFilterKey; label: string }[] = [
  { id: 'all', label: '全部 64' },
  { id: 'female', label: '女生 32' },
  { id: 'male', label: '男生 32' },
  { id: 'kid', label: '萌娃 16' },
  { id: 'young', label: '青年 32' },
  { id: 'mature', label: '熟龄 8' },
  { id: 'senior', label: '老炮 8' },
];

const AvatarSwitchPill: React.FC<{
  value: AvatarStyle;
  onChange: (style: AvatarStyle) => void;
  compact?: boolean;
  mini?: boolean;
}> = ({ value, onChange, compact = false, mini = false }) => (
  <div className="inline-flex items-center p-0.5 rounded-full bg-[#080d16]/85 border border-white/15 backdrop-blur-xl shadow-lg">
    {(
      [
        { id: 'realistic' as AvatarStyle, label: mini ? '写实' : compact ? '高精写实' : '高精写实滑手' },
        { id: 'chibi' as AvatarStyle, label: mini ? '盲盒' : compact ? 'Q版盲盒' : 'Q版盲盒潮玩' },
      ] as const
    ).map((opt) => {
      const active = value === opt.id;
      return (
        <button
          key={opt.id}
          type="button"
          onClick={() => onChange(opt.id)}
          className={`${
            mini ? 'px-2 py-0.5 text-[10.5px]' : 'px-2 sm:px-2.5 py-1 text-[11px]'
          } rounded-full font-medium transition border cursor-pointer ${
            active
              ? 'border-[#ffd08a]/80 bg-[#ffd08a]/15 text-[#ffd08a]'
              : 'border-transparent text-[#f4f7fb]/65 hover:text-[#f4f7fb]'
          }`}
        >
          {opt.label}
        </button>
      );
    })}
  </div>
);

export const OutfitterWorkspace: React.FC = () => {
  const profile = useGameStore((s) => s.profile);
  const fromShareLink = useGameStore((s) => s.fromShareLink);
  const dismissShareBanner = useGameStore((s) => s.dismissShareBanner);
  const setAvatarStyle = useGameStore((s) => s.setAvatarStyle);
  const selectCharacter = useGameStore((s) => s.selectCharacter);
  const randomizeCharacter = useGameStore((s) => s.randomizeCharacter);
  const setHeightCm = useGameStore((s) => s.setHeightCm);
  const setDiscipline = useGameStore((s) => s.setDiscipline);
  const setStance = useGameStore((s) => s.setStance);
  const setHeadwearMode = useGameStore((s) => s.setHeadwearMode);
  const setGogglePosition = useGameStore((s) => s.setGogglePosition);
  const setShowcasePose = useGameStore((s) => s.setShowcasePose);
  const setShowcaseBackdrop = useGameStore((s) => s.setShowcaseBackdrop);
  const selectGear = useGameStore((s) => s.selectGear);
  const randomizeOutfit = useGameStore((s) => s.randomizeOutfit);
  const triggerCameraPreset = useGameStore((s) => s.triggerCameraPreset);
  const setView = useGameStore((s) => s.setView);
  const getEquippedItems = useGameStore((s) => s.getEquippedItems);
  const getTotalPriceCny = useGameStore((s) => s.getTotalPriceCny);

  const [drawerTab, setDrawerTab] = useState<'character' | 'gear'>('character');
  const {
    sheetSize,
    setSheetSize,
    expandStep,
    collapseStep,
    heightClass: mobileSheetHeightClass,
    headerTouchHandlers,
    listTouchHandlers,
  } = useMobileSheet('half');
  const [mobileTuningOpen, setMobileTuningOpen] = useState(false);
  const [mobileGearFiltersOpen, setMobileGearFiltersOpen] = useState(false);
  const gearScrollRef = useRef<HTMLDivElement | null>(null);
  const charScrollRef = useRef<HTMLDivElement | null>(null);
  const [mbtiFilter, setMbtiFilter] = useState<MbtiType | 'all'>('all');
  const [groupFilter, setGroupFilter] = useState<CharacterFilterKey>('all');
  const [syncOutfitOnCharPick, setSyncOutfitOnCharPick] = useState(true);

  const [activeCategory, setActiveCategory] = useState<GearCategory>('jacket');
  const [gearBrandFilter, setGearBrandFilter] = useState<string>('all');
  const [gearSearch, setGearSearch] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [posterPreviewUrl, setPosterPreviewUrl] = useState<string | null>(null);
  const [stageControlTab, setStageControlTab] = useState<'cam' | 'pose' | 'bg'>('cam');
  const webglCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeCharacter = useMemo(
    () => getCharacterById(profile.characterId),
    [profile.characterId]
  );
  const activeMbtiMeta = MBTI_META_BY_TYPE[activeCharacter.mbti];

  const filteredCharacters = useMemo(() => {
    return CHARACTERS_64.filter((c) => {
      if (mbtiFilter !== 'all' && c.mbti !== mbtiFilter) return false;
      if (groupFilter === 'female' || groupFilter === 'male') return c.gender === groupFilter;
      if (
        groupFilter === 'kid' ||
        groupFilter === 'young' ||
        groupFilter === 'mature' ||
        groupFilter === 'senior'
      ) {
        return c.ageGroup === groupFilter;
      }
      return true;
    });
  }, [mbtiFilter, groupFilter]);

  const categories = useMemo(
    () => getCategoriesForDiscipline(profile.discipline),
    [profile.discipline]
  );

  const validActiveCategory = categories.some((c) => c.category === activeCategory)
    ? activeCategory
    : categories[0].category;

  const catalogStats = useMemo(() => getCatalogStats(), []);
  const categoryItems = useMemo(
    () => getGearByCategory(validActiveCategory),
    [validActiveCategory]
  );
  const categoryBrands = useMemo(
    () => getBrandsForCategory(validActiveCategory),
    [validActiveCategory]
  );
  const effectiveBrandFilter = categoryBrands.some((b) => b.brand === gearBrandFilter)
    ? gearBrandFilter
    : 'all';

  const filteredGearItems = useMemo(() => {
    const q = gearSearch.trim().toLowerCase();
    return categoryItems.filter((item) => {
      if (effectiveBrandFilter !== 'all' && item.brand !== effectiveBrandFilter) {
        return false;
      }
      if (!q) return true;
      const silLabel = item.visual.silhouette ? SILHOUETTE_LABELS[item.visual.silhouette] ?? '' : '';
      const craft = item.specs.craftDetails?.join(' ') ?? '';
      return (
        item.brand.toLowerCase().includes(q) ||
        item.brandCountry.toLowerCase().includes(q) ||
        item.model.toLowerCase().includes(q) ||
        item.visual.colorwayName.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        silLabel.toLowerCase().includes(q) ||
        craft.toLowerCase().includes(q)
      );
    });
  }, [categoryItems, effectiveBrandFilter, gearSearch]);

  const equippedItems = getEquippedItems();
  const totalPrice = getTotalPriceCny();
  const recommendation = useMemo(
    () => calculateBoardRecommendation(profile.heightCm, profile.discipline),
    [profile.heightCm, profile.discipline]
  );

  const getEquippedIdForCategory = (cat: GearCategory): string | undefined => {
    const l = profile.loadout;
    switch (cat) {
      case 'jacket':
        return l.jacketId;
      case 'pants':
        return l.pantsId;
      case 'helmet':
        return l.helmetId;
      case 'goggles':
        return l.gogglesId;
      case 'snowboard':
        return l.snowboardId;
      case 'snowboard_bindings':
        return l.snowboardBindingsId;
      case 'snowboard_boots':
        return l.snowboardBootsId;
      case 'skis':
        return l.skisId;
      case 'ski_boots':
        return l.skiBootsId;
      case 'ski_poles':
        return l.skiPolesId;
    }
  };

  const handleCopyShareLink = async () => {
    const url = buildShareUrl(profile);
    window.history.replaceState({}, '', url);
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt('复制下方 3D 穿搭分享链接发给雪友：', url);
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2600);
  };

  const handleExportPoster = () => {
    if (!webglCanvasRef.current) return;
    const dataUrl = generateOotdPosterDataUrl(
      webglCanvasRef.current,
      profile,
      equippedItems,
      totalPrice
    );
    setPosterPreviewUrl(dataUrl);
  };

  const handleDownloadPoster = () => {
    if (!posterPreviewUrl) return;
    const stamp = new Date().toISOString().slice(0, 10);
    downloadDataUrl(
      posterPreviewUrl,
      `thaiwoo-ootd-${activeCharacter.mbti}-${activeCharacter.name}-${stamp}.png`
    );
  };

  const hasActiveGearFilter = gearSearch.trim() !== '' || effectiveBrandFilter !== 'all';

  const handleSelectCategory = (category: GearCategory) => {
    setActiveCategory(category);
    setGearBrandFilter('all');
    setGearSearch('');
    gearScrollRef.current?.scrollTo({ top: 0 });
    if (category === 'helmet' || category === 'goggles') {
      triggerCameraPreset('head');
    } else if (
      category === 'snowboard' ||
      category === 'snowboard_bindings' ||
      category === 'snowboard_boots' ||
      category === 'skis' ||
      category === 'ski_boots'
    ) {
      triggerCameraPreset('board');
    } else {
      triggerCameraPreset('full');
    }
  };

  const detailedTuningBlock = (
    <>
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="min-w-0 truncate">
          <span className="font-editorial font-semibold text-[#f4f7fb]">
            {activeCharacter.name}
          </span>
          <span className="text-[#f4f7fb]/50 ml-1.5 text-[11px]">
            {activeCharacter.tagline}
          </span>
        </div>
      </div>

      {/* Headwear / Goggles / Discipline Controls */}
      <div className="grid grid-cols-3 gap-1.5">
        <div className="flex rounded-full bg-white/[0.04] p-0.5 border border-white/10">
          {(['beanie', 'helmet'] as const).map((hw) => (
            <button
              key={hw}
              onClick={() => setHeadwearMode(hw)}
              className={`flex-1 py-1 text-[11px] font-medium rounded-full transition ${
                profile.headwearMode === hw
                  ? 'bg-[#ffd08a]/20 text-[#ffd08a] border border-[#ffd08a]/60'
                  : 'text-[#f4f7fb]/55 hover:text-[#f4f7fb]'
              }`}
            >
              {hw === 'beanie' ? '毛线帽' : '头盔'}
            </button>
          ))}
        </div>

        <div className="flex rounded-full bg-white/[0.04] p-0.5 border border-white/10">
          {(['forehead', 'eyes'] as const).map((gp) => (
            <button
              key={gp}
              onClick={() => setGogglePosition(gp)}
              className={`flex-1 py-1 text-[11px] font-medium rounded-full transition ${
                profile.gogglePosition === gp
                  ? 'bg-white/15 text-[#f4f7fb]'
                  : 'text-[#f4f7fb]/55 hover:text-[#f4f7fb]'
              }`}
            >
              {gp === 'forehead' ? '露额头' : '戴雪镜'}
            </button>
          ))}
        </div>

        <div className="flex rounded-full bg-white/[0.04] p-0.5 border border-white/10">
          {(['snowboard', 'ski'] as const).map((d) => (
            <button
              key={d}
              onClick={() => setDiscipline(d)}
              className={`flex-1 py-1 text-[11px] font-medium rounded-full transition ${
                profile.discipline === d
                  ? 'bg-[#ffd08a] text-[#05080d] font-semibold'
                  : 'text-[#f4f7fb]/60 hover:text-[#f4f7fb]'
              }`}
            >
              {d === 'snowboard' ? '单板' : '双板'}
            </button>
          ))}
        </div>
      </div>

      {/* Height Slider + Stance + Sync */}
      <div className="flex items-center gap-2 text-[11px]">
        <span className="text-[#f4f7fb]/75 font-display shrink-0">
          {profile.heightCm}cm
        </span>
        <input
          type="range"
          min={125}
          max={200}
          value={profile.heightCm}
          onChange={(e) => setHeightCm(Number(e.target.value))}
          className="flex-1 accent-[#ffd08a] cursor-pointer h-1 bg-white/15 rounded-lg"
        />
        {profile.discipline === 'snowboard' && (
          <button
            onClick={() =>
              setStance(profile.stance === 'goofy' ? 'regular' : 'goofy')
            }
            className="px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/15 text-[#f4f7fb]/80 text-[10px] shrink-0"
          >
            {profile.stance === 'goofy' ? '反脚 Goofy' : '正脚 Regular'}
          </button>
        )}
        <label className="flex items-center gap-1 text-[10px] text-[#f4f7fb]/55 shrink-0 cursor-pointer">
          <input
            type="checkbox"
            checked={syncOutfitOnCharPick}
            onChange={(e) => setSyncOutfitOnCharPick(e.target.checked)}
            className="accent-[#ffd08a] rounded"
          />
          <span>同步换装</span>
        </label>
      </div>
    </>
  );

  const mbtiStrip = (
    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
      <button
        onClick={() => setMbtiFilter('all')}
        className={`px-2 py-1 rounded-full text-[10px] font-display font-semibold border shrink-0 transition ${
          mbtiFilter === 'all'
            ? 'border-[#ffd08a]/80 bg-[#ffd08a]/15 text-[#ffd08a]'
            : 'bg-white/[0.04] text-[#f4f7fb]/65 border-white/10'
        }`}
      >
        全部 MBTI
      </button>
      {MBTI_META_LIST.map((m) => {
        const active = mbtiFilter === m.type;
        return (
          <button
            key={m.type}
            onClick={() => setMbtiFilter(active ? 'all' : m.type)}
            className={`px-2 py-1 rounded-full text-[10px] font-display font-semibold border shrink-0 transition ${
              active
                ? 'text-white shadow-sm'
                : 'bg-white/[0.04] text-[#f4f7fb]/70 border-white/10 hover:border-white/30'
            }`}
            style={active ? { backgroundColor: m.color, borderColor: m.color } : undefined}
          >
            {m.type}
          </button>
        );
      })}
    </div>
  );

  const demographicStrip = (
    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
      {CHARACTER_FILTERS.map((f) => (
        <button
          key={f.id}
          onClick={() => setGroupFilter(f.id)}
          className={`px-2 py-0.5 rounded-full text-[10px] font-medium border shrink-0 transition ${
            groupFilter === f.id
              ? 'border-[#ffd08a]/75 bg-[#ffd08a]/15 text-[#ffd08a]'
              : 'border-white/10 bg-white/[0.03] text-[#f4f7fb]/60'
          }`}
        >
          {f.label}
        </button>
      ))}
    </div>
  );

  const gearSearchInput = (onFocus?: () => void) => (
    <div className="relative flex items-center">
      <Search className="w-3.5 h-3.5 text-[#f4f7fb]/40 absolute left-2.5 pointer-events-none" />
      <input
        type="text"
        value={gearSearch}
        onFocus={onFocus}
        onChange={(e) => setGearSearch(e.target.value)}
        placeholder="搜索品牌 / 型号 / 配色 / 工艺版型..."
        className="w-full min-w-0 pl-8 pr-7 py-1.5 rounded-xl bg-white/[0.05] border border-white/10 focus:border-[#ffd08a]/65 focus:outline-none text-[11px] sm:text-xs text-[#f4f7fb] placeholder:text-[#f4f7fb]/35 transition"
      />
      {gearSearch && (
        <button
          type="button"
          onClick={() => setGearSearch('')}
          aria-label="清除搜索"
          className="absolute right-2 p-0.5 rounded-full text-[#f4f7fb]/45 hover:text-[#f4f7fb]"
        >
          <X className="w-3 h-3" />
        </button>
      )}
    </div>
  );

  const gearBrandStrip = (
    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
      <button
        type="button"
        onClick={() => setGearBrandFilter('all')}
        className={`px-2 py-0.5 rounded-full text-[10px] font-medium border shrink-0 transition ${
          effectiveBrandFilter === 'all'
            ? 'border-[#ffd08a]/80 bg-[#ffd08a]/15 text-[#ffd08a]'
            : 'border-white/10 bg-white/[0.03] text-[#f4f7fb]/60 hover:text-[#f4f7fb]'
        }`}
      >
        全部品牌 ({categoryItems.length})
      </button>
      {categoryBrands.map((b) => {
        const active = effectiveBrandFilter === b.brand;
        return (
          <button
            key={b.brand}
            type="button"
            onClick={() => setGearBrandFilter(active ? 'all' : b.brand)}
            className={`px-2 py-0.5 rounded-full text-[10px] font-medium border shrink-0 transition ${
              active
                ? 'border-[#ffd08a]/80 bg-[#ffd08a]/15 text-[#ffd08a]'
                : 'border-white/10 bg-white/[0.03] text-[#f4f7fb]/65 hover:border-white/25'
            }`}
          >
            {b.brand} · {b.count}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="relative flex flex-col lg:flex-row w-full h-full overflow-hidden bg-[#05080d] text-[#f4f7fb]">
      {/* ====== 3D SHOWCASE VIEWPORT ====== */}
      <main className="relative flex-1 min-h-0 lg:order-2 overflow-hidden">
        <ShowcaseScene
          onCanvasReady={(canvas) => {
            webglCanvasRef.current = canvas;
          }}
        />

        {/* Shared Link Toast Banner */}
        {fromShareLink && (
          <div className="absolute top-2.5 sm:top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-full bg-[#080d16]/90 text-[#f4f7fb] text-[11px] sm:text-xs font-medium shadow-xl border border-[#ffd08a]/50 backdrop-blur max-w-[92vw]">
            <Sparkles className="w-3.5 h-3.5 text-[#ffd08a] shrink-0" />
            <span className="truncate">已还原好友的 3D 雪场穿搭 · 可 360° 旋转查看</span>
            <button onClick={dismissShareBanner} className="p-0.5 rounded-full hover:bg-white/10">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Top-Left Collector Identity Card */}
        <div className="absolute top-2.5 left-2.5 sm:top-4 sm:left-4 z-20 flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl sm:rounded-2xl bg-[#080d16]/85 border border-white/15 backdrop-blur-xl shadow-xl max-w-[186px] sm:max-w-[225px] xl:max-w-xs">
          <img
            src={getCharacterPortraitUrl(activeCharacter)}
            alt={activeCharacter.name}
            className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl object-cover border border-[#ffd08a]/40 shadow-sm shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1 sm:gap-1.5">
              <span className="font-editorial text-xs sm:text-sm font-semibold text-[#f4f7fb] truncate">
                {activeCharacter.name}
              </span>
              <span
                className="text-[9px] sm:text-[10px] font-display font-bold px-1 sm:px-1.5 py-0.5 rounded border border-[#ffd08a]/45 text-[#ffd08a] bg-[#ffd08a]/10 shrink-0"
              >
                {activeCharacter.mbti}
              </span>
            </div>
            <div className="text-[9.5px] sm:text-[10px] text-[#f4f7fb]/65 font-display truncate mt-0.5">
              <span className="sm:hidden">
                {profile.heightCm}cm · {profile.discipline === 'snowboard' ? '单板' : '双板'} ·{' '}
                <span className="text-[#ffd08a] font-semibold">{formatPriceCny(totalPrice)}</span>
              </span>
              <span className="hidden sm:inline">
                {profile.avatarStyle === 'realistic' ? '28骨 PBR 写实' : '潮玩盲盒'} · {profile.heightCm}cm ·{' '}
                {profile.discipline === 'snowboard' ? '单板' : '双板'}
              </span>
            </div>
          </div>
        </div>

        {/* Top-Right Avatar Switch + Share / Poster / Goggles */}
        <div className="absolute top-2.5 right-2.5 sm:top-4 sm:right-4 z-20 flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-1 sm:gap-1.5">
            <div className="hidden md:block">
              <AvatarSwitchPill value={profile.avatarStyle} onChange={setAvatarStyle} compact />
            </div>

            {profile.avatarStyle === 'chibi' && (
              <button
                onClick={() =>
                  setGogglePosition(profile.gogglePosition === 'eyes' ? 'forehead' : 'eyes')
                }
                className="flex items-center gap-1 p-2 sm:px-2.5 sm:py-1.5 rounded-full bg-[#080d16]/85 hover:bg-[#080d16] border border-white/15 backdrop-blur-xl text-[11px] font-medium text-[#f4f7fb]/85 shadow-lg transition"
                title={profile.gogglePosition === 'eyes' ? '推起雪镜' : '戴上雪镜'}
              >
                <Eye className="w-3.5 h-3.5 text-[#ffd08a]" />
                <span className="hidden xl:inline">
                  {profile.gogglePosition === 'eyes' ? '推起雪镜' : '戴上雪镜'}
                </span>
              </button>
            )}

            <button
              onClick={handleCopyShareLink}
              className="flex items-center gap-1 p-2 sm:px-3 sm:py-1.5 rounded-full bg-[#080d16]/85 hover:bg-[#080d16] border border-white/15 backdrop-blur-xl text-[11px] sm:text-xs font-medium text-[#f4f7fb]/85 shadow-lg transition"
              title="复制 3D 穿搭链接"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-300 hidden xl:inline">已复制</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5 text-[#ffd08a]" />
                  <span className="hidden xl:inline">分享</span>
                </>
              )}
            </button>

            <button
              onClick={handleExportPoster}
              className="flex items-center gap-1 px-2.5 py-1.5 sm:px-3.5 sm:py-1.5 rounded-full border border-[#ffd08a]/80 bg-[#080d16]/85 hover:bg-[#080d16] text-[#ffd08a] text-[11px] sm:text-xs font-semibold shadow-[0_0_16px_rgba(255,208,138,0.18)] transition backdrop-blur-xl"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>海报</span>
            </button>
          </div>
          <div className="md:hidden">
            <AvatarSwitchPill value={profile.avatarStyle} onChange={setAvatarStyle} mini />
          </div>
        </div>

        {/* Bottom-Center Floating Cinema Stage Bar */}
        <div
          className={`absolute bottom-2 sm:bottom-4 left-1/2 -translate-x-1/2 z-20 w-max max-w-[calc(100%-20px)] ${
            sheetSize === 'tall' ? 'hidden lg:block' : ''
          }`}
        >
          <div className="flex flex-col items-center gap-1.5">
            <div className="flex items-center gap-0.5 sm:gap-1 p-0.5 sm:p-1 rounded-full bg-[#080d16]/85 border border-white/15 backdrop-blur-xl shadow-2xl overflow-x-auto no-scrollbar max-w-full">
              <div className="flex items-center gap-0.5 pr-1 sm:pr-1.5 mr-0.5 border-r border-white/15 shrink-0">
                {(
                  [
                    { id: 'cam', label: '视角' },
                    { id: 'pose', label: '姿态' },
                    { id: 'bg', label: '光影' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setStageControlTab(t.id)}
                    className={`px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full text-[10.5px] sm:text-[11px] font-medium transition ${
                      stageControlTab === t.id
                        ? 'bg-white/15 text-[#ffd08a]'
                        : 'text-[#f4f7fb]/60 hover:text-[#f4f7fb]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {stageControlTab === 'cam' &&
                CAMERA_PRESETS.map((cam) => (
                  <button
                    key={cam.id}
                    onClick={() => triggerCameraPreset(cam.id)}
                    className="px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full text-[10.5px] sm:text-[11px] text-[#f4f7fb]/80 hover:bg-white/10 hover:text-[#ffd08a] transition shrink-0"
                  >
                    {cam.label}
                  </button>
                ))}

              {stageControlTab === 'pose' &&
                POSE_OPTIONS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setShowcasePose(p.id)}
                    className={`px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[10.5px] sm:text-[11px] transition shrink-0 border ${
                      profile.showcasePose === p.id
                        ? 'border-[#ffd08a]/70 bg-[#ffd08a]/15 text-[#ffd08a]'
                        : 'border-transparent text-[#f4f7fb]/75 hover:bg-white/10'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}

              {stageControlTab === 'bg' &&
                BACKDROP_OPTIONS.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => setShowcaseBackdrop(b.id)}
                    className={`px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[10.5px] sm:text-[11px] transition shrink-0 border ${
                      profile.showcaseBackdrop === b.id
                        ? 'border-[#ffd08a]/70 bg-[#ffd08a]/15 text-[#ffd08a]'
                        : 'border-transparent text-[#f4f7fb]/75 hover:bg-white/10'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
            </div>
          </div>
        </div>
      </main>

      {/* ====== LEFT CONFIGURATION DRAWER (Dark Obsidian Glass) ====== */}
      <aside
        className={`lg:order-1 w-full lg:w-[440px] xl:w-[478px] ${mobileSheetHeightClass} lg:h-full bg-[#070b13]/95 backdrop-blur-2xl border-t lg:border-t-0 lg:border-r border-white/10 rounded-t-3xl lg:rounded-none shadow-[0_-10px_40px_rgba(0,0,0,0.6)] lg:shadow-none flex flex-col z-20 transition-[height] duration-200 ease-out shrink-0`}
      >
        {/* Unified Compact Mobile Bottom Sheet Header (~48px) with Grabber & Swipe Gesture */}
        <div
          {...headerTouchHandlers}
          className={`lg:hidden flex flex-col px-3 pt-1.5 shrink-0 sheet-grab-area gap-1 ${
            sheetSize === 'peek'
              ? 'pb-[max(0.5rem,env(safe-area-inset-bottom))]'
              : 'pb-1.5 border-b border-white/10'
          }`}
        >
          <button
            type="button"
            onClick={() =>
              setSheetSize((prev) => (prev === 'peek' ? 'half' : prev === 'tall' ? 'half' : 'peek'))
            }
            className="w-full flex justify-center py-0.5"
            aria-label="切换抽屉高度"
          >
            <span className="w-9 h-1 rounded-full bg-white/25" />
          </button>
          <div className="flex items-center gap-1.5">
            <div className="flex flex-1 min-w-0 p-0.5 rounded-full bg-white/[0.05] border border-white/10">
              <button
                type="button"
                onClick={() => {
                  setDrawerTab('character');
                  if (sheetSize === 'peek') setSheetSize('half');
                }}
                className={`flex-1 flex items-center justify-center gap-1 py-1 rounded-full text-[11px] font-medium transition border truncate ${
                  drawerTab === 'character'
                    ? 'border-[#ffd08a]/65 bg-[#ffd08a]/15 text-[#ffd08a]'
                    : 'border-transparent text-[#f4f7fb]/60'
                }`}
              >
                <Users className="w-3 h-3 shrink-0" />
                <span className="truncate">64位人物</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDrawerTab('gear');
                  if (sheetSize === 'peek') setSheetSize('half');
                }}
                className={`flex-1 flex items-center justify-center gap-1 py-1 rounded-full text-[11px] font-medium transition border truncate ${
                  drawerTab === 'gear'
                    ? 'border-[#ffd08a]/65 bg-[#ffd08a]/15 text-[#ffd08a]'
                    : 'border-transparent text-[#f4f7fb]/60'
                }`}
              >
                <Shirt className="w-3 h-3 shrink-0" />
                <span className="truncate">真实装备</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                drawerTab === 'character'
                  ? randomizeCharacter(syncOutfitOnCharPick)
                  : randomizeOutfit()
              }
              className="w-7 h-7 rounded-full bg-white/[0.05] hover:bg-white/[0.10] border border-white/15 flex items-center justify-center text-[#ffd08a] transition shrink-0"
              title={drawerTab === 'character' ? '随机抽一个 MBTI 角色' : '随机搭配真实装备'}
              aria-label={drawerTab === 'character' ? '随机抽角色' : '随机配装备'}
            >
              <Shuffle className="w-3.5 h-3.5" />
            </button>

            {sheetSize !== 'tall' && (
              <button
                type="button"
                onClick={expandStep}
                className="w-7 h-7 rounded-full bg-white/[0.05] border border-white/15 flex items-center justify-center text-[#f4f7fb]/85 shrink-0"
                aria-label="放大抽屉"
                title="放大抽屉"
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
            )}
            {sheetSize !== 'peek' && (
              <button
                type="button"
                onClick={collapseStep}
                className="w-7 h-7 rounded-full bg-white/[0.05] border border-white/15 flex items-center justify-center text-[#f4f7fb]/85 shrink-0"
                aria-label="收起抽屉"
                title="收起抽屉"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Desktop 1-Click Realistic <-> Chibi Style Switcher */}
        <div className="hidden lg:flex px-4 pt-3 pb-2 border-b border-white/10 items-center justify-between gap-2 shrink-0">
          <span className="text-[11px] text-[#f4f7fb]/55 flex items-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5 text-[#ffd08a]" />
            <span>人物建模形态</span>
          </span>
          <AvatarSwitchPill value={profile.avatarStyle} onChange={setAvatarStyle} />
        </div>

        {/* Desktop Main 2-Tab Switcher: 64 MBTI Personas vs Real Brand Gear */}
        <div className="hidden lg:flex px-4 pt-2.5 pb-2 border-b border-white/10 shrink-0 items-center justify-between gap-2">
          <div className="flex flex-1 p-1 rounded-full bg-white/[0.05] border border-white/10">
            <button
              onClick={() => setDrawerTab('character')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-full text-xs font-medium transition border ${
                drawerTab === 'character'
                  ? 'border-[#ffd08a]/65 bg-[#ffd08a]/15 text-[#ffd08a]'
                  : 'border-transparent text-[#f4f7fb]/60 hover:text-[#f4f7fb]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>64位 MBTI 形象</span>
            </button>
            <button
              onClick={() => setDrawerTab('gear')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-full text-xs font-medium transition border ${
                drawerTab === 'gear'
                  ? 'border-[#ffd08a]/65 bg-[#ffd08a]/15 text-[#ffd08a]'
                  : 'border-transparent text-[#f4f7fb]/60 hover:text-[#f4f7fb]'
              }`}
            >
              <Shirt className="w-3.5 h-3.5" />
              <span>真实品牌装备</span>
            </button>
          </div>

          <button
            onClick={() =>
              drawerTab === 'character' ? randomizeCharacter(syncOutfitOnCharPick) : randomizeOutfit()
            }
            className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.10] border border-white/15 text-xs font-medium text-[#ffd08a] transition shrink-0"
            title={drawerTab === 'character' ? '随机抽一个 MBTI 角色' : '随机搭配真实装备'}
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>{drawerTab === 'character' ? '抽角色' : '随机配'}</span>
          </button>
        </div>

        {/* ====== TAB 1: 64 MBTI CHARACTERS ====== */}
        {drawerTab === 'character' && (
          <div
            className={
              sheetSize === 'peek'
                ? 'hidden lg:flex lg:flex-1 lg:min-h-0 lg:flex-col'
                : 'flex-1 min-h-0 flex flex-col'
            }
          >
            {/* Mobile Quick Tuning Strip (~38px fixed) */}
            <div className="flex lg:hidden items-center justify-between gap-1.5 px-3 py-1.5 bg-white/[0.02] border-b border-white/10 shrink-0">
              <div className="flex rounded-full bg-white/[0.04] p-0.5 border border-white/10 shrink-0">
                {(['snowboard', 'ski'] as const).map((d) => (
                  <button
                    key={d}
                    onClick={() => setDiscipline(d)}
                    className={`px-2.5 py-0.5 text-[11px] font-medium rounded-full transition ${
                      profile.discipline === d
                        ? 'bg-[#ffd08a] text-[#05080d] font-semibold'
                        : 'text-[#f4f7fb]/60'
                    }`}
                  >
                    {d === 'snowboard' ? '单板' : '双板'}
                  </button>
                ))}
              </div>

              <span className="text-[11px] font-display text-[#f4f7fb]/75 px-2 py-0.5 rounded-full bg-white/[0.04] border border-white/10 shrink-0">
                {profile.heightCm}cm
              </span>

              <button
                onClick={() => setMobileTuningOpen((v) => !v)}
                className={`flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] border transition shrink-0 ${
                  mobileTuningOpen
                    ? 'border-[#ffd08a]/70 bg-[#ffd08a]/15 text-[#ffd08a]'
                    : 'border-white/15 bg-white/[0.04] text-[#f4f7fb]/80'
                }`}
              >
                <SlidersHorizontal className="w-3 h-3" />
                <span>造型微调</span>
                {mobileTuningOpen ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
              </button>
            </div>

            {/* Desktop Fixed Tuning & Filters */}
            <div className="hidden lg:block px-4 py-2.5 bg-white/[0.02] border-b border-white/10 space-y-2 shrink-0">
              {detailedTuningBlock}
              {mbtiStrip}
              {demographicStrip}
            </div>

            {/* Unified Scroll Container: mobile filters + 64 Character Grid */}
            <div
              ref={charScrollRef}
              {...listTouchHandlers}
              className="flex-1 min-h-0 overflow-y-auto sheet-scroll p-3 sm:p-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:pb-4"
            >
              <div className="lg:hidden space-y-2 mb-2.5">
                {mobileTuningOpen && (
                  <div className="p-2.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
                    {detailedTuningBlock}
                  </div>
                )}
                {mbtiStrip}
                {demographicStrip}
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                {filteredCharacters.map((char) => {
                  const selected = char.id === profile.characterId;
                  const meta = MBTI_META_BY_TYPE[char.mbti];
                  return (
                    <button
                      key={char.id}
                      onClick={() => selectCharacter(char.id, syncOutfitOnCharPick)}
                      className={`group relative rounded-2xl p-1.5 text-left transition-all border ${
                        selected
                          ? 'bg-[#ffd08a]/15 border-[#ffd08a]/80 shadow-[0_0_16px_rgba(255,208,138,0.15)]'
                          : 'bg-white/[0.05] border-white/10 hover:border-white/30'
                      }`}
                    >
                      <div className="relative aspect-square rounded-xl overflow-hidden bg-[#0e1522]">
                        <img
                          src={getCharacterPortraitUrl(char)}
                          alt={char.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <span
                          className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md text-[9px] font-display font-bold text-white shadow-sm"
                          style={{ backgroundColor: meta.color }}
                        >
                          {char.mbti}
                        </span>
                      </div>
                      <div className="mt-1.5 px-0.5">
                        <div className="text-[11px] font-medium text-[#f4f7fb] truncate">
                          {char.name}
                        </div>
                        <div className="text-[9px] text-[#f4f7fb]/50 truncate">
                          {char.ageBadge} · {char.gender === 'female' ? '女' : '男'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ====== TAB 2: REAL BRAND GEAR ====== */}
        {drawerTab === 'gear' && (
          <div
            className={
              sheetSize === 'peek'
                ? 'hidden lg:flex lg:flex-1 lg:min-h-0 lg:flex-col'
                : 'flex-1 min-h-0 flex flex-col'
            }
          >
            {/* Desktop Fixed 4-Row Filter Block */}
            <div className="hidden lg:block px-4 py-2.5 border-b border-white/10 bg-white/[0.02] shrink-0 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-[#f4f7fb]/75 truncate">
                  {catalogStats.totalItems} 款精工库 · 本类{' '}
                  <span className="font-display text-[#f4f7fb]">{categoryItems.length}</span> 款 /{' '}
                  <span className="font-display text-[#ffd08a]">{categoryBrands.length}</span> 品牌
                </span>
                <span className="font-display font-semibold text-[#ffd08a] shrink-0">
                  推荐 {recommendation.idealCm}cm · {formatPriceCny(totalPrice)}
                </span>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap pb-0.5">
                {categories.map((cat) => {
                  const active = validActiveCategory === cat.category;
                  const eqItem = getGearById(getEquippedIdForCategory(cat.category));
                  return (
                    <button
                      key={cat.category}
                      onClick={() => handleSelectCategory(cat.category)}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] border transition shrink-0 ${
                        active
                          ? 'border-[#ffd08a]/80 bg-[#ffd08a]/15 text-[#ffd08a]'
                          : 'bg-white/[0.04] text-[#f4f7fb]/65 border-white/10 hover:border-white/30'
                      }`}
                    >
                      {eqItem && (
                        <span
                          className="w-2 h-2 rounded-full border border-white/25 shrink-0"
                          style={{ backgroundColor: eqItem.visual.primaryColor }}
                        />
                      )}
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>

              {gearSearchInput()}
              {gearBrandStrip}
            </div>

            {/* Mobile Sticky Single-Row Category Bar (~38px) */}
            <div className="lg:hidden shrink-0 px-2.5 py-1.5 border-b border-white/10 bg-[#070b13]/95 flex items-center gap-1.5">
              <div className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {categories.map((cat) => {
                  const active = validActiveCategory === cat.category;
                  const eqItem = getGearById(getEquippedIdForCategory(cat.category));
                  return (
                    <button
                      key={cat.category}
                      onClick={() => handleSelectCategory(cat.category)}
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] border transition shrink-0 ${
                        active
                          ? 'border-[#ffd08a]/80 bg-[#ffd08a]/15 text-[#ffd08a]'
                          : 'bg-white/[0.04] text-[#f4f7fb]/65 border-white/10'
                      }`}
                    >
                      {eqItem && (
                        <span
                          className="w-1.5 h-1.5 rounded-full border border-white/25 shrink-0"
                          style={{ backgroundColor: eqItem.visual.primaryColor }}
                        />
                      )}
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="shrink-0 pl-1.5 border-l border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    const next = !mobileGearFiltersOpen;
                    setMobileGearFiltersOpen(next);
                    if (next) gearScrollRef.current?.scrollTo({ top: 0 });
                  }}
                  className={`relative flex items-center gap-1 px-2 py-1 rounded-full text-[11px] border transition shrink-0 ${
                    mobileGearFiltersOpen || hasActiveGearFilter
                      ? 'border-[#ffd08a]/75 bg-[#ffd08a]/15 text-[#ffd08a]'
                      : 'border-white/15 bg-white/[0.04] text-[#f4f7fb]/80'
                  }`}
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  <span>筛选</span>
                  {!mobileGearFiltersOpen && hasActiveGearFilter && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#ffd08a] shrink-0" />
                  )}
                </button>
              </div>
            </div>

            {/* Unified Scroll Container: optional mobile filters + Gear Grid */}
            <div
              ref={gearScrollRef}
              {...listTouchHandlers}
              className="flex-1 min-h-0 overflow-y-auto sheet-scroll p-2.5 sm:p-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:pb-4"
            >
              {/* Mobile Active Filter Summary (when collapsed) */}
              {!mobileGearFiltersOpen && hasActiveGearFilter && (
                <div className="lg:hidden flex items-center justify-between gap-2 mb-2 px-2.5 py-1.5 rounded-xl bg-[#ffd08a]/10 border border-[#ffd08a]/35 text-[10.5px]">
                  <span className="text-[#ffd08a] truncate">
                    已筛选：
                    {[
                      effectiveBrandFilter !== 'all' ? effectiveBrandFilter : null,
                      gearSearch.trim() ? `“${gearSearch.trim()}”` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}{' '}
                    · 共 {filteredGearItems.length} 款
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setGearBrandFilter('all');
                      setGearSearch('');
                    }}
                    className="text-[#f4f7fb]/80 hover:text-white underline shrink-0"
                  >
                    清除
                  </button>
                </div>
              )}

              {/* Mobile Expandable Search + Brand Filters (inside scroll flow!) */}
              {mobileGearFiltersOpen && (
                <div className="lg:hidden space-y-2 mb-2.5 p-2.5 rounded-2xl bg-white/[0.03] border border-white/10">
                  {gearSearchInput(() => setSheetSize('tall'))}
                  {gearBrandStrip}
                  <div className="flex items-center justify-between text-[10px] text-[#f4f7fb]/60 font-display pt-0.5">
                    <span>
                      本类 {categoryItems.length} 款 / {categoryBrands.length} 品牌
                    </span>
                    <span className="text-[#ffd08a]">推荐 {recommendation.idealCm}cm</span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 lg:grid-cols-1 lg:gap-2.5">
                {filteredGearItems.length === 0 ? (
                  <div className="col-span-2 lg:col-span-1 py-8 text-center space-y-2">
                    <p className="text-xs text-[#f4f7fb]/55">未找到匹配的装备，试试切换品牌或清空关键词。</p>
                    <button
                      type="button"
                      onClick={() => {
                        setGearBrandFilter('all');
                        setGearSearch('');
                      }}
                      className="px-3 py-1 rounded-full text-[11px] border border-[#ffd08a]/65 text-[#ffd08a] bg-[#ffd08a]/10"
                    >
                      显示本类全部 {categoryItems.length} 款
                    </button>
                  </div>
                ) : (
                  filteredGearItems.map((item) => {
                    const isSelected = getEquippedIdForCategory(item.category) === item.id;
                    const silLabel = item.visual.silhouette
                      ? SILHOUETTE_LABELS[item.visual.silhouette]
                      : undefined;
                    const metaTags: string[] = [];
                    if (silLabel) metaTags.push(silLabel);
                    if (item.visual.lensSpec) {
                      metaTags.push(`VLT ${item.visual.lensSpec.vltPercent}%`);
                    } else if (item.specs.waterproofRating) {
                      metaTags.push(item.specs.waterproofRating.split(' ')[0]);
                    } else if (item.specs.flexRating !== undefined) {
                      metaTags.push(`硬度 ${item.specs.flexRating}/10`);
                    }
                    if (item.specs.craftDetails?.[0]) {
                      metaTags.push(item.specs.craftDetails[0]);
                    }

                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          selectGear(item.category, item.id);
                          if (item.category === 'helmet') {
                            setHeadwearMode('helmet');
                          }
                        }}
                        className={`w-full text-left p-2 lg:p-3 rounded-xl lg:rounded-2xl border transition-all flex flex-col ${
                          isSelected
                            ? 'bg-[#ffd08a]/10 border-[#ffd08a]/75 shadow-[0_0_16px_rgba(255,208,138,0.12)]'
                            : 'bg-white/[0.03] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-1.5 lg:gap-2.5 min-w-0 flex-1">
                            <div className="w-7 h-7 lg:w-10 lg:h-10 rounded-lg lg:rounded-xl border border-white/15 shrink-0 overflow-hidden flex relative">
                              <div className="flex-1 flex flex-col">
                                <div
                                  className="flex-1"
                                  style={{ backgroundColor: item.visual.primaryColor }}
                                />
                                <div
                                  className="h-2 lg:h-3"
                                  style={{
                                    backgroundColor:
                                      item.visual.secondaryColor ?? item.visual.accentColor ?? '#1e293b',
                                  }}
                                />
                              </div>
                              {item.visual.accentColor && (
                                <div
                                  className="w-1 lg:w-1.5 h-full"
                                  style={{ backgroundColor: item.visual.accentColor }}
                                />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1 lg:gap-1.5">
                                <span className="text-[11px] lg:text-xs font-display font-semibold text-[#ffd08a] truncate">
                                  {item.brand}
                                </span>
                                <span className="hidden lg:inline text-[10px] px-1.5 py-0.5 rounded bg-white/[0.06] text-[#f4f7fb]/55 shrink-0">
                                  {item.brandCountry}
                                </span>
                                {isSelected && (
                                  <span className="text-[9px] lg:text-[10px] px-1 lg:px-1.5 py-0.5 rounded bg-[#ffd08a] text-[#05080d] font-semibold shrink-0 leading-none">
                                    <span className="lg:hidden">已穿</span>
                                    <span className="hidden lg:inline">已穿戴</span>
                                  </span>
                                )}
                              </div>
                              <div className="text-xs lg:text-sm font-medium text-[#f4f7fb] truncate mt-0.5">
                                {item.model}
                              </div>
                              <div className="text-[10px] text-[#f4f7fb]/45 truncate">
                                {item.visual.colorwayName}
                              </div>
                            </div>
                          </div>
                          <div className="hidden lg:block text-xs font-display font-semibold text-[#ffd08a] shrink-0">
                            {formatPriceCny(item.referencePriceCny)}
                          </div>
                        </div>

                        {/* Mobile compact bottom row: 1 key tag + price */}
                        <div className="flex lg:hidden items-center justify-between gap-1 mt-1.5 pt-1 border-t border-white/[0.06]">
                          <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-white/[0.05] text-[#f4f7fb]/70 truncate max-w-[60%]">
                            {metaTags[0] ?? item.brandCountry}
                          </span>
                          <span className="text-[10.5px] font-display font-semibold text-[#ffd08a] shrink-0">
                            {formatPriceCny(item.referencePriceCny)}
                          </span>
                        </div>

                        {/* Desktop rich tags & description */}
                        {metaTags.length > 0 && (
                          <div className="hidden lg:flex flex-wrap gap-1 mt-2">
                            {metaTags.slice(0, 3).map((tag) => (
                              <span
                                key={tag}
                                className="text-[10px] px-1.5 py-0.5 rounded-md bg-white/[0.05] border border-white/10 text-[#f4f7fb]/75"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                        <p className="hidden lg:block text-xs text-[#f4f7fb]/55 mt-1.5 leading-relaxed">
                          {item.description}
                        </p>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Mobile in-flow CTA at bottom of gear scroll list */}
              <div className="lg:hidden mt-3 pt-2 border-t border-white/10">
                <button
                  onClick={() => setView('resorts')}
                  className="w-full py-2.5 px-4 rounded-full border border-[#ffd08a]/80 bg-[#ffd08a]/15 text-[#ffd08a] font-semibold text-xs flex items-center justify-center gap-1.5"
                >
                  <Mountain className="w-3.5 h-3.5" />
                  <span>前往太舞 3D 山图选雪道</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Desktop Bottom Primary CTA */}
        <div className="hidden lg:block p-4 border-t border-white/10 bg-[#070b13]/95 shrink-0">
          <button
            onClick={() => setView('resorts')}
            className="w-full py-3 px-4 rounded-full border border-[#ffd08a]/80 bg-[#ffd08a]/15 hover:bg-[#ffd08a]/25 text-[#ffd08a] font-semibold text-sm flex items-center justify-center gap-2 transition shadow-[0_0_24px_rgba(255,208,138,0.14)]"
          >
            <Mountain className="w-4 h-4" />
            <span>前往太舞 3D 山图选雪道</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* ====== POSTER EXPORT MODAL ====== */}
      {posterPreviewUrl && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0b111c] border border-white/15 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl flex flex-col max-h-[90dvh]">
            <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
              <div className="font-editorial text-sm text-[#f4f7fb] flex items-center gap-2">
                <Camera className="w-4 h-4 text-[#ffd08a]" />
                <span>{activeCharacter.name} · 3D 穿搭定妆照</span>
              </div>
              <button
                onClick={() => setPosterPreviewUrl(null)}
                className="p-1.5 rounded-full hover:bg-white/10 text-[#f4f7fb]/60"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex justify-center bg-[#05080d]">
              <img
                src={posterPreviewUrl}
                alt="太舞 3D 滑雪穿搭海报"
                className="max-h-[58dvh] rounded-2xl border border-white/10 shadow-xl object-contain"
              />
            </div>

            <div className="p-4 border-t border-white/10 flex items-center gap-2.5">
              <button
                onClick={handleDownloadPoster}
                className="flex-1 py-2.5 px-4 rounded-full bg-[#ffd08a] hover:bg-[#ffe1b0] text-[#05080d] font-semibold text-sm flex items-center justify-center gap-2 transition"
              >
                <Download className="w-4 h-4" />
                保存高清海报
              </button>
              <button
                onClick={handleCopyShareLink}
                className="py-2.5 px-4 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-[#f4f7fb] text-sm flex items-center gap-1.5 transition"
              >
                <Copy className="w-4 h-4 text-[#ffd08a]" />
                复制链接
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
