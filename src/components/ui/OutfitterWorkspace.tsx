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
  Share2,
  Shirt,
  Shuffle,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { ShowcaseScene } from '../three/ShowcaseScene';
import { useGameStore, type CameraPreset } from '../../store/useGameStore';
import {
  getCategoriesForDiscipline,
  getGearByCategory,
  getGearById,
} from '../../data/catalog';
import {
  CHARACTERS_64,
  getCharacterById,
  MBTI_GROUP_META,
  MBTI_META_BY_TYPE,
  MBTI_META_LIST,
} from '../../data/characters';
import { getCharacterPortraitUrl } from '../../utils/characterPortrait';
import { calculateBoardRecommendation, formatPriceCny } from '../../utils/sizing';
import { buildShareUrl } from '../../utils/share';
import { downloadDataUrl, generateOotdPosterDataUrl } from '../../utils/posterExport';
import type {
  AgeGroup,
  GearCategory,
  Gender,
  MbtiType,
  ShowcaseBackdrop,
  ShowcasePose,
} from '../../types';

const POSE_OPTIONS: { id: ShowcasePose; label: string }[] = [
  { id: 'victory_chill', label: '雪场比耶' },
  { id: 'strapped_in_ready', label: '上板站姿' },
  { id: 'idle_holding_gear', label: '抱板摆拍' },
  { id: 'carving_action', label: '压刃刻滑' },
];

const BACKDROP_OPTIONS: { id: ShowcaseBackdrop; label: string }[] = [
  { id: 'blindbox_pastel', label: '盲盒柔光' },
  { id: 'chongli_summit', label: '太舞雪山' },
  { id: 'lodge_deck', label: '日落木屋' },
  { id: 'studio_clean', label: '极简影棚' },
];

const CAMERA_PRESETS: { id: CameraPreset; label: string }[] = [
  { id: 'full', label: '全身' },
  { id: 'head', label: '看脸/帽' },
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
  { id: 'senior', label: '银发老炮 8' },
];

export const OutfitterWorkspace: React.FC = () => {
  const profile = useGameStore((s) => s.profile);
  const fromShareLink = useGameStore((s) => s.fromShareLink);
  const dismissShareBanner = useGameStore((s) => s.dismissShareBanner);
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
  const [sheetSize, setSheetSize] = useState<'peek' | 'half' | 'tall'>('half');
  const [mbtiFilter, setMbtiFilter] = useState<MbtiType | 'all'>('all');
  const [groupFilter, setGroupFilter] = useState<CharacterFilterKey>('all');
  const [syncOutfitOnCharPick, setSyncOutfitOnCharPick] = useState(true);

  const [activeCategory, setActiveCategory] = useState<GearCategory>('jacket');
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
      if (groupFilter === 'kid' || groupFilter === 'young' || groupFilter === 'mature' || groupFilter === 'senior') {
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

  const categoryItems = useMemo(
    () => getGearByCategory(validActiveCategory),
    [validActiveCategory]
  );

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

  const mobileSheetHeightClass =
    sheetSize === 'peek'
      ? 'h-[124px]'
      : sheetSize === 'tall'
        ? 'h-[72dvh]'
        : 'h-[47dvh]';

  return (
    <div className="relative flex flex-col lg:flex-row w-full h-full overflow-hidden bg-[#e8f0fc]">
      {/* ====== 3D SHOWCASE VIEWPORT (Top/Full on mobile & tablet, Right side on desktop) ====== */}
      <main className="relative flex-1 min-h-0 lg:order-2 overflow-hidden">
        <ShowcaseScene
          onCanvasReady={(canvas) => {
            webglCanvasRef.current = canvas;
          }}
        />

        {/* Shared Link Toast Banner */}
        {fromShareLink && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/95 text-slate-900 text-xs font-bold shadow-lg border border-sky-200 backdrop-blur max-w-[92vw]">
            <Sparkles className="w-3.5 h-3.5 text-sky-500 shrink-0" />
            <span className="truncate">已还原好友的 3D 盲盒穿搭！可 360° 欣赏或直接修改</span>
            <button onClick={dismissShareBanner} className="p-0.5 rounded-full hover:bg-slate-100">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Top-Left Character Collector Pill */}
        <div className="absolute top-3 left-3 sm:top-4 sm:left-4 z-10 flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-white/80 border border-white/90 backdrop-blur-md shadow-md shadow-slate-900/5 max-w-[235px] sm:max-w-xs">
          <img
            src={getCharacterPortraitUrl(activeCharacter)}
            alt={activeCharacter.name}
            className="w-9 h-9 rounded-xl object-cover border border-white shadow-sm shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-xs sm:text-sm text-slate-900 truncate">
                {activeCharacter.name}
              </span>
              <span
                className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-md border ${activeMbtiMeta.badgeClass}`}
              >
                {activeCharacter.mbti}
              </span>
            </div>
            <div className="text-[10px] text-slate-500 font-medium truncate">
              {activeCharacter.ageBadge} · {profile.heightCm}cm ·{' '}
              {profile.discipline === 'snowboard' ? '单板' : '双板'}
            </div>
          </div>
        </div>

        {/* Top-Right Compact Share / Poster / Goggles Pill */}
        <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-10 flex items-center gap-1.5 sm:gap-2">
          <button
            onClick={() =>
              setGogglePosition(profile.gogglePosition === 'eyes' ? 'forehead' : 'eyes')
            }
            className="flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white/85 hover:bg-white border border-white/90 backdrop-blur-md text-[11px] sm:text-xs font-bold text-slate-800 shadow-md shadow-slate-900/5 transition"
            title="切换雪镜戴在眼前或推上额头"
          >
            <Eye className="w-3.5 h-3.5 text-sky-500" />
            <span className="hidden sm:inline">
              {profile.gogglePosition === 'eyes' ? '推起雪镜' : '戴上雪镜'}
            </span>
          </button>

          <button
            onClick={handleCopyShareLink}
            className="flex items-center gap-1 px-2.5 sm:px-3 py-2 rounded-xl bg-white/85 hover:bg-white border border-white/90 backdrop-blur-md text-[11px] sm:text-xs font-bold text-slate-800 shadow-md shadow-slate-900/5 transition"
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-emerald-600 hidden sm:inline">已复制</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5 text-sky-500" />
                <span className="hidden sm:inline">分享</span>
              </>
            )}
          </button>

          <button
            onClick={handleExportPoster}
            className="flex items-center gap-1 px-2.5 sm:px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-slate-950 text-[11px] sm:text-xs font-extrabold shadow-md shadow-amber-500/20 transition"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>海报</span>
          </button>
        </div>

        {/* Bottom-Center Sleek Single Floating Stage Pill */}
        <div className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-10 max-w-[94vw]">
          <div className="flex flex-col items-center gap-1.5">
            {/* Active Sub-Options Row */}
            <div className="flex items-center gap-1 p-1 rounded-2xl bg-white/85 border border-white/95 backdrop-blur-md shadow-lg shadow-slate-900/8 overflow-x-auto no-scrollbar max-w-full">
              <div className="flex items-center gap-0.5 pr-1.5 mr-0.5 border-r border-slate-200/80 shrink-0">
                {(
                  [
                    { id: 'cam', label: '视角' },
                    { id: 'pose', label: '动作' },
                    { id: 'bg', label: '场景' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setStageControlTab(t.id)}
                    className={`px-2 py-1 rounded-xl text-[11px] font-bold transition ${
                      stageControlTab === t.id
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-500 hover:text-slate-900'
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
                    className="px-2.5 py-1 rounded-xl text-[11px] font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-700 transition shrink-0"
                  >
                    {cam.label}
                  </button>
                ))}

              {stageControlTab === 'pose' &&
                POSE_OPTIONS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setShowcasePose(p.id)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold transition shrink-0 ${
                      profile.showcasePose === p.id
                        ? 'bg-sky-500 text-white shadow-xs'
                        : 'text-slate-700 hover:bg-slate-100'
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
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold transition shrink-0 ${
                      profile.showcaseBackdrop === b.id
                        ? 'bg-amber-400 text-slate-950 font-bold'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
            </div>
          </div>
        </div>
      </main>

      {/* ====== LEFT CONFIGURATION DRAWER (Desktop) / BOTTOM SHEET (Mobile & Tablet) ====== */}
      <aside
        className={`lg:order-1 w-full lg:w-[436px] xl:w-[476px] ${mobileSheetHeightClass} lg:h-full bg-white/92 backdrop-blur-xl border-t lg:border-t-0 lg:border-r border-slate-200/90 rounded-t-3xl lg:rounded-none shadow-[0_-10px_35px_rgba(15,23,42,0.08)] lg:shadow-none flex flex-col z-20 transition-all duration-300 shrink-0`}
      >
        {/* Mobile/Tablet Bottom Sheet Handle & Height Toggle */}
        <div className="lg:hidden flex items-center justify-between px-4 pt-2 pb-1.5 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-extrabold text-slate-900 truncate">
              {activeCharacter.name} · {activeCharacter.mbti}
            </span>
            <span className="text-[11px] font-semibold text-sky-600">
              {formatPriceCny(totalPrice)}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() =>
                setSheetSize((prev) =>
                  prev === 'peek' ? 'half' : prev === 'half' ? 'tall' : 'peek'
                )
              }
              className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-[11px] font-bold text-slate-700"
            >
              {sheetSize === 'tall' ? (
                <>
                  <ChevronDown className="w-3.5 h-3.5" /> 收起看全身
                </>
              ) : (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />{' '}
                  {sheetSize === 'peek' ? '展开搭配' : '放大面板'}
                </>
              )}
            </button>
          </div>
        </div>

        {/* Main 2-Tab Switcher: 64 MBTI Characters vs Real Brand Gear */}
        <div className="px-3 sm:px-4 pt-2.5 pb-2 border-b border-slate-100 shrink-0 flex items-center justify-between gap-2">
          <div className="flex flex-1 p-1 rounded-2xl bg-slate-100 border border-slate-200/70">
            <button
              onClick={() => {
                setDrawerTab('character');
                if (sheetSize === 'peek') setSheetSize('half');
              }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-xl text-xs font-extrabold transition ${
                drawerTab === 'character'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Users className="w-3.5 h-3.5 text-sky-500" />
              <span>64位 MBTI 盲盒</span>
            </button>
            <button
              onClick={() => {
                setDrawerTab('gear');
                if (sheetSize === 'peek') setSheetSize('half');
              }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-xl text-xs font-extrabold transition ${
                drawerTab === 'gear'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Shirt className="w-3.5 h-3.5 text-amber-500" />
              <span>真实品牌装备</span>
            </button>
          </div>

          <button
            onClick={() =>
              drawerTab === 'character' ? randomizeCharacter(syncOutfitOnCharPick) : randomizeOutfit()
            }
            className="flex items-center gap-1 px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200/80 text-xs font-bold text-sky-700 transition shrink-0"
            title={drawerTab === 'character' ? '随机抽一个 MBTI 盲盒角色' : '随机搭配一套真实装备'}
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{drawerTab === 'character' ? '抽盲盒' : '随机配'}</span>
          </button>
        </div>

        {/* ====== TAB 1: 64 MBTI CHARACTERS ====== */}
        {drawerTab === 'character' && sheetSize !== 'peek' && (
          <div className="flex-1 min-h-0 flex flex-col">
            {/* Compact Quick Controls for Active Character */}
            <div className="px-3 sm:px-4 py-2.5 bg-slate-50/70 border-b border-slate-100 space-y-2 shrink-0">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <span className="font-extrabold text-slate-900">{activeCharacter.name}</span>
                  <span className="text-slate-500 ml-1.5 text-[11px]">
                    {activeCharacter.tagline}
                  </span>
                </div>
              </div>

              {/* Quick Headwear / Goggles / Discipline Row */}
              <div className="grid grid-cols-3 gap-1.5">
                <div className="flex rounded-xl bg-white p-0.5 border border-slate-200/80">
                  {(['beanie', 'helmet'] as const).map((hw) => (
                    <button
                      key={hw}
                      onClick={() => setHeadwearMode(hw)}
                      className={`flex-1 py-1 text-[11px] font-bold rounded-lg transition ${
                        profile.headwearMode === hw
                          ? 'bg-sky-500 text-white'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {hw === 'beanie' ? '毛线帽' : '头盔'}
                    </button>
                  ))}
                </div>

                <div className="flex rounded-xl bg-white p-0.5 border border-slate-200/80">
                  {(['forehead', 'eyes'] as const).map((gp) => (
                    <button
                      key={gp}
                      onClick={() => setGogglePosition(gp)}
                      className={`flex-1 py-1 text-[11px] font-bold rounded-lg transition ${
                        profile.gogglePosition === gp
                          ? 'bg-indigo-500 text-white'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {gp === 'forehead' ? '露萌脸' : '戴雪镜'}
                    </button>
                  ))}
                </div>

                <div className="flex rounded-xl bg-white p-0.5 border border-slate-200/80">
                  {(['snowboard', 'ski'] as const).map((d) => (
                    <button
                      key={d}
                      onClick={() => setDiscipline(d)}
                      className={`flex-1 py-1 text-[11px] font-bold rounded-lg transition ${
                        profile.discipline === d
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {d === 'snowboard' ? '单板' : '双板'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Height Slider + Stance + Sync Outfit Checkbox */}
              <div className="flex items-center gap-2 text-[11px]">
                <span className="text-slate-600 font-semibold shrink-0">
                  {profile.heightCm}cm
                </span>
                <input
                  type="range"
                  min={125}
                  max={200}
                  value={profile.heightCm}
                  onChange={(e) => setHeightCm(Number(e.target.value))}
                  className="flex-1 accent-sky-500 cursor-pointer h-1.5 bg-slate-200 rounded-lg"
                />
                {profile.discipline === 'snowboard' && (
                  <button
                    onClick={() =>
                      setStance(profile.stance === 'goofy' ? 'regular' : 'goofy')
                    }
                    className="px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-slate-600 font-semibold shrink-0"
                  >
                    {profile.stance === 'goofy' ? '反脚' : '正脚'}
                  </button>
                )}
                <label className="flex items-center gap-1 text-[10px] text-slate-500 font-medium shrink-0 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={syncOutfitOnCharPick}
                    onChange={(e) => setSyncOutfitOnCharPick(e.target.checked)}
                    className="accent-sky-500 rounded"
                  />
                  <span>同步穿搭</span>
                </label>
              </div>

              {/* MBTI 16-Type Strip */}
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
                <button
                  onClick={() => setMbtiFilter('all')}
                  className={`px-2 py-1 rounded-lg text-[10px] font-extrabold border shrink-0 transition ${
                    mbtiFilter === 'all'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  全部MBTI
                </button>
                {MBTI_META_LIST.map((m) => {
                  const active = mbtiFilter === m.type;
                  const gMeta = MBTI_GROUP_META[m.group];
                  return (
                    <button
                      key={m.type}
                      onClick={() => setMbtiFilter(active ? 'all' : m.type)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-extrabold border shrink-0 transition ${
                        active
                          ? 'text-white shadow-xs'
                          : `bg-white text-slate-700 ${gMeta.border} hover:bg-slate-50`
                      }`}
                      style={active ? { backgroundColor: m.color, borderColor: m.color } : undefined}
                    >
                      {m.type}
                    </button>
                  );
                })}
              </div>

              {/* Demographic Filter Pills (Full Width Scrollable!) */}
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {CHARACTER_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setGroupFilter(f.id)}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 transition ${
                      groupFilter === f.id
                        ? 'bg-sky-500 text-white'
                        : 'bg-white text-slate-600 border border-slate-200/80'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 64 Character Blind-Box Grid */}
            <div className="flex-1 overflow-y-auto p-3 sm:p-4">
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
                          ? 'bg-sky-50/90 border-sky-500 ring-2 ring-sky-400/40 shadow-md'
                          : 'bg-white border-slate-200/80 hover:border-sky-300 hover:shadow-sm'
                      }`}
                    >
                      <div className="relative aspect-square rounded-xl overflow-hidden bg-slate-100">
                        <img
                          src={getCharacterPortraitUrl(char)}
                          alt={char.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <span
                          className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md text-[9px] font-extrabold text-white shadow-xs"
                          style={{ backgroundColor: meta.color }}
                        >
                          {char.mbti}
                        </span>
                      </div>
                      <div className="mt-1.5 px-0.5">
                        <div className="text-[11px] font-extrabold text-slate-900 truncate">
                          {char.name}
                        </div>
                        <div className="text-[9px] font-semibold text-slate-500 truncate">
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
        {drawerTab === 'gear' && sheetSize !== 'peek' && (
          <div className="flex-1 min-h-0 flex flex-col">
            <div className="px-3 sm:px-4 py-2.5 border-b border-slate-100 bg-slate-50/60 shrink-0 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700">
                  {recommendation.idealCm}cm 推荐板长 · 已选 {equippedItems.length} 件
                </span>
                <span className="font-extrabold text-amber-600">
                  全身参考 {formatPriceCny(totalPrice)}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => {
                  const active = validActiveCategory === cat.category;
                  const eqItem = getGearById(getEquippedIdForCategory(cat.category));
                  return (
                    <button
                      key={cat.category}
                      onClick={() => {
                        setActiveCategory(cat.category);
                        if (cat.category === 'helmet' || cat.category === 'goggles') {
                          triggerCameraPreset('head');
                        } else if (
                          cat.category === 'snowboard' ||
                          cat.category === 'snowboard_bindings' ||
                          cat.category === 'snowboard_boots' ||
                          cat.category === 'skis' ||
                          cat.category === 'ski_boots'
                        ) {
                          triggerCameraPreset('board');
                        } else {
                          triggerCameraPreset('full');
                        }
                      }}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold border transition ${
                        active
                          ? 'bg-sky-500 text-white border-sky-500 shadow-xs'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-sky-300'
                      }`}
                    >
                      {eqItem && (
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                          style={{ backgroundColor: eqItem.visual.primaryColor }}
                        />
                      )}
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2.5">
              {categoryItems.map((item) => {
                const isSelected = getEquippedIdForCategory(item.category) === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => selectGear(item.category, item.id)}
                    className={`w-full text-left p-3 rounded-2xl border transition-all ${
                      isSelected
                        ? 'bg-sky-50/90 border-sky-500 shadow-md shadow-sky-500/10'
                        : 'bg-white border-slate-200/80 hover:border-sky-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl border border-slate-200 shrink-0 overflow-hidden flex flex-col shadow-inner">
                          <div
                            className="flex-1"
                            style={{ backgroundColor: item.visual.primaryColor }}
                          />
                          <div
                            className="h-3"
                            style={{
                              backgroundColor:
                                item.visual.secondaryColor ?? item.visual.accentColor ?? '#1e293b',
                            }}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-extrabold text-sky-700">
                              {item.brand}
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 font-medium">
                              {item.brandCountry}
                            </span>
                            {isSelected && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500 text-white font-bold">
                                已穿戴
                              </span>
                            )}
                          </div>
                          <div className="text-sm font-bold text-slate-900 truncate mt-0.5">
                            {item.model}
                          </div>
                        </div>
                      </div>
                      <div className="text-xs font-extrabold text-amber-600 shrink-0">
                        {formatPriceCny(item.referencePriceCny)}
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                      {item.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Bottom Primary CTA */}
        <div className="p-3 sm:p-4 border-t border-slate-100 bg-white/95 shrink-0">
          <button
            onClick={() => setView('resorts')}
            className="w-full py-2.5 sm:py-3 px-4 rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-sky-500/20 transition"
          >
            <Mountain className="w-4 h-4" />
            <span>去太舞 3D 全景山图选雪道</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* ====== POSTER EXPORT MODAL ====== */}
      {posterPreviewUrl && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl flex flex-col max-h-[90dvh]">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <div className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                <Camera className="w-4 h-4 text-amber-500" />
                <span>{activeCharacter.name} · 3D 盲盒穿搭海报</span>
              </div>
              <button
                onClick={() => setPosterPreviewUrl(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex justify-center bg-slate-50">
              <img
                src={posterPreviewUrl}
                alt="崇礼 3D 滑雪穿搭海报"
                className="max-h-[58dvh] rounded-2xl border border-slate-200 shadow-lg object-contain"
              />
            </div>

            <div className="p-4 border-t border-slate-100 flex items-center gap-2.5">
              <button
                onClick={handleDownloadPoster}
                className="flex-1 py-2.5 px-4 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 transition"
              >
                <Download className="w-4 h-4" />
                保存高清海报
              </button>
              <button
                onClick={handleCopyShareLink}
                className="py-2.5 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm flex items-center gap-1.5 transition"
              >
                <Copy className="w-4 h-4 text-sky-600" />
                复制链接
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
