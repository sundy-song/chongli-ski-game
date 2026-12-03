import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronRight,
  Copy,
  Download,
  Mountain,
  RotateCcw,
  Share2,
  Shuffle,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { ShowcaseScene } from '../three/ShowcaseScene';
import { useGameStore, type CameraPreset } from '../../store/useGameStore';
import {
  getCategoriesForDiscipline,
  getGearByCategory,
  getGearById,
} from '../../data/catalog';
import { calculateBoardRecommendation, formatPriceCny } from '../../utils/sizing';
import { buildShareUrl } from '../../utils/share';
import { downloadDataUrl, generateOotdPosterDataUrl } from '../../utils/posterExport';
import type { GearCategory, ShowcaseBackdrop, ShowcasePose } from '../../types';

const POSE_OPTIONS: { id: ShowcasePose; label: string }[] = [
  { id: 'strapped_in_ready', label: '上板站姿' },
  { id: 'idle_holding_gear', label: '抱板展示' },
  { id: 'carving_action', label: '压刃刻滑' },
  { id: 'victory_chill', label: '雪场打卡' },
];

const BACKDROP_OPTIONS: { id: ShowcaseBackdrop; label: string }[] = [
  { id: 'chongli_summit', label: '崇礼雪山顶' },
  { id: 'lodge_deck', label: '山顶日落木屋' },
  { id: 'studio_clean', label: '极简影棚' },
];

const CAMERA_PRESETS: { id: CameraPreset; label: string }[] = [
  { id: 'full', label: '全身视角' },
  { id: 'head', label: '头盔雪镜' },
  { id: 'board', label: '雪板鞋靴' },
  { id: 'back', label: '背面视图' },
];

export const OutfitterWorkspace: React.FC = () => {
  const profile = useGameStore((s) => s.profile);
  const fromShareLink = useGameStore((s) => s.fromShareLink);
  const dismissShareBanner = useGameStore((s) => s.dismissShareBanner);
  const setGender = useGameStore((s) => s.setGender);
  const setHeightCm = useGameStore((s) => s.setHeightCm);
  const setDiscipline = useGameStore((s) => s.setDiscipline);
  const setStance = useGameStore((s) => s.setStance);
  const setShowcasePose = useGameStore((s) => s.setShowcasePose);
  const setShowcaseBackdrop = useGameStore((s) => s.setShowcaseBackdrop);
  const selectGear = useGameStore((s) => s.selectGear);
  const randomizeOutfit = useGameStore((s) => s.randomizeOutfit);
  const triggerCameraPreset = useGameStore((s) => s.triggerCameraPreset);
  const setView = useGameStore((s) => s.setView);
  const getEquippedItems = useGameStore((s) => s.getEquippedItems);
  const getTotalPriceCny = useGameStore((s) => s.getTotalPriceCny);

  const [activeCategory, setActiveCategory] = useState<GearCategory>('jacket');
  const [copiedLink, setCopiedLink] = useState(false);
  const [posterPreviewUrl, setPosterPreviewUrl] = useState<string | null>(null);
  const webglCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const categories = useMemo(
    () => getCategoriesForDiscipline(profile.discipline),
    [profile.discipline]
  );

  // Ensure active category stays valid when switching snowboard <-> ski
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
      // Fallback prompt if clipboard API unavailable
      window.prompt('复制下方穿搭分享链接发给雪友：', url);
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
      `chongli-ootd-${profile.discipline}-${profile.heightCm}cm-${stamp}.png`
    );
  };

  return (
    <div className="flex flex-col lg:flex-row w-full h-full overflow-hidden">
      {/* ====== LEFT CONFIGURATION DRAWER ====== */}
      <aside className="w-full lg:w-[440px] xl:w-[480px] h-[48vh] lg:h-full bg-slate-950/95 border-b lg:border-b-0 lg:border-r border-slate-800/80 flex flex-col z-10">
        {/* Rider Specs Section */}
        <div className="p-4 border-b border-slate-800/80 space-y-3.5 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
              <User className="w-4 h-4 text-sky-400" />
              <span>1. 角色体型与滑雪流派</span>
            </div>
            <button
              onClick={randomizeOutfit}
              className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
              title="随机生成一套真实品牌穿搭"
            >
              <Shuffle className="w-3.5 h-3.5 text-sky-400" />
              随机穿搭
            </button>
          </div>

          {/* Gender + Discipline Row */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex rounded-xl bg-slate-900 p-1 border border-slate-800">
              {(['male', 'female'] as const).map((g) => (
                <button
                  key={g}
                  onClick={() => setGender(g)}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-lg transition ${
                    profile.gender === g
                      ? 'bg-sky-500 text-slate-950 shadow font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {g === 'male' ? '男生' : '女生'}
                </button>
              ))}
            </div>

            <div className="flex rounded-xl bg-slate-900 p-1 border border-slate-800">
              {(['snowboard', 'ski'] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => setDiscipline(d)}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-lg transition ${
                    profile.discipline === d
                      ? 'bg-amber-400 text-slate-950 shadow font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {d === 'snowboard' ? '单板' : '双板'}
                </button>
              ))}
            </div>
          </div>

          {/* Height Slider + Stance */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">
                身高：<strong className="text-slate-100 text-sm">{profile.heightCm} cm</strong>
              </span>
              <span className="text-sky-400 font-medium">
                推荐板长：{recommendation.minCm}-{recommendation.maxCm}cm
              </span>
            </div>
            <input
              type="range"
              min={150}
              max={200}
              value={profile.heightCm}
              onChange={(e) => setHeightCm(Number(e.target.value))}
              className="w-full accent-sky-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
            />
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>{recommendation.note}</span>
              {profile.discipline === 'snowboard' && (
                <button
                  onClick={() =>
                    setStance(profile.stance === 'goofy' ? 'regular' : 'goofy')
                  }
                  className="shrink-0 ml-2 px-2 py-0.5 rounded bg-slate-800 text-slate-300 hover:text-white"
                >
                  脚位：{profile.stance === 'goofy' ? '反脚 Goofy' : '正脚 Regular'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="px-4 pt-3 pb-2 border-b border-slate-800/80 shrink-0">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-300">
              2. 选择真实品牌装备
            </span>
            <span className="text-[11px] text-slate-400">
              当前全身参考价：
              <strong className="text-amber-400 ml-1">{formatPriceCny(totalPrice)}</strong>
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
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition ${
                    active
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                      : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  {eqItem && (
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-white/40 shrink-0"
                      style={{ backgroundColor: eqItem.visual.primaryColor }}
                    />
                  )}
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Gear Item Cards */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {categoryItems.map((item) => {
            const isSelected = getEquippedIdForCategory(item.category) === item.id;
            return (
              <button
                key={item.id}
                onClick={() => selectGear(item.category, item.id)}
                className={`w-full text-left p-3 rounded-xl border transition-all group ${
                  isSelected
                    ? 'bg-sky-500/15 border-sky-400/90 shadow-lg shadow-sky-500/10'
                    : 'bg-slate-900/60 border-slate-800/90 hover:border-slate-700 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {/* Colorway dual-tone preview badge */}
                    <div className="w-10 h-10 rounded-lg border border-white/20 shrink-0 overflow-hidden flex flex-col shadow-inner">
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
                        <span className="text-xs font-bold tracking-wide text-sky-300">
                          {item.brand}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                          {item.brandCountry}
                        </span>
                        {isSelected && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500 text-slate-950 font-bold">
                            已穿戴
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-semibold text-slate-100 truncate mt-0.5">
                        {item.model}
                      </div>
                    </div>
                  </div>
                  <div className="text-xs font-semibold text-amber-400 shrink-0">
                    {formatPriceCny(item.referencePriceCny)}
                  </div>
                </div>

                <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                  {item.description}
                </p>

                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800/90 text-slate-300">
                    配色：{item.visual.colorwayName}
                  </span>
                  {item.specs.flexRating && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800/90 text-sky-300">
                      硬度 {item.specs.flexRating}/10
                    </span>
                  )}
                  {item.specs.waterproofRating && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800/90 text-emerald-300">
                      {item.specs.waterproofRating}
                    </span>
                  )}
                  {item.visual.lensSpec && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800/90 text-orange-300">
                      VLT {item.visual.lensSpec.vltPercent}% · {item.visual.lensSpec.lensShape}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Bottom Primary CTA */}
        <div className="p-4 border-t border-slate-800/80 bg-slate-950 shrink-0">
          <button
            onClick={() => setView('resorts')}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 hover:from-sky-400 hover:to-cyan-300 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-sky-500/20 transition"
          >
            <Mountain className="w-4 h-4" />
            <span>穿好了！下一步：选择崇礼雪场与雪道</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* ====== RIGHT 3D SHOWCASE VIEWPORT ====== */}
      <main className="relative flex-1 h-[52vh] lg:h-full bg-slate-900 overflow-hidden">
        <ShowcaseScene
          onCanvasReady={(canvas) => {
            webglCanvasRef.current = canvas;
          }}
        />

        {/* Shared Link Toast Banner */}
        {fromShareLink && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-2.5 rounded-full bg-sky-500/95 text-slate-950 text-xs font-bold shadow-xl backdrop-blur">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>已为你还原好友的崇礼 3D 穿搭！可自由 360° 欣赏或直接修改同款</span>
            <button
              onClick={dismissShareBanner}
              className="p-0.5 rounded-full hover:bg-black/10"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Top-Right Export & Share Action Bar */}
        <div className="absolute top-4 right-4 z-10 flex flex-wrap items-center gap-2">
          <button
            onClick={handleCopyShareLink}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-950/75 hover:bg-slate-900 border border-white/15 backdrop-blur text-xs font-semibold text-slate-100 shadow-lg transition"
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-300">已复制穿搭分享链接</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5 text-sky-400" />
                <span>分享 3D 链接</span>
              </>
            )}
          </button>

          <button
            onClick={handleExportPoster}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold shadow-lg transition"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>导出穿搭海报</span>
          </button>
        </div>

        {/* Top-Left Equipped Mini Summary Pill */}
        <div className="hidden sm:flex absolute top-4 left-4 z-10 flex-col gap-1 px-3.5 py-2.5 rounded-xl bg-slate-950/65 border border-white/10 backdrop-blur text-[11px] max-w-[230px]">
          <div className="font-bold text-slate-100 flex items-center gap-1.5">
            <span>{profile.gender === 'female' ? '女' : '男'}</span>
            <span>·</span>
            <span>{profile.heightCm}cm</span>
            <span>·</span>
            <span className="text-amber-400">
              {profile.discipline === 'snowboard' ? '单板' : '双板'}
            </span>
          </div>
          <div className="text-slate-300 truncate">
            {equippedItems
              .slice(0, 3)
              .map((i) => i.brand)
              .join(' / ')}{' '}
            等 {equippedItems.length} 件装备
          </div>
        </div>

        {/* Bottom Floating 3D Controls Bar */}
        <div className="absolute bottom-4 left-4 right-4 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          {/* Camera Angles */}
          <div className="pointer-events-auto flex items-center gap-1 p-1 rounded-xl bg-slate-950/75 border border-white/10 backdrop-blur">
            {CAMERA_PRESETS.map((cam) => (
              <button
                key={cam.id}
                onClick={() => triggerCameraPreset(cam.id)}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-slate-200 hover:bg-white/10 transition"
              >
                {cam.label}
              </button>
            ))}
          </div>

          {/* Pose & Backdrop Controls */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-950/75 border border-white/10 backdrop-blur">
              {POSE_OPTIONS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setShowcasePose(p.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition ${
                    profile.showcasePose === p.id
                      ? 'bg-sky-500 text-slate-950 font-bold'
                      : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-950/75 border border-white/10 backdrop-blur">
              {BACKDROP_OPTIONS.map((b) => (
                <button
                  key={b.id}
                  onClick={() => setShowcaseBackdrop(b.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition ${
                    profile.showcaseBackdrop === b.id
                      ? 'bg-amber-400 text-slate-950 font-bold'
                      : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Subtle Orbit Hint */}
        <div className="hidden md:flex absolute bottom-16 left-1/2 -translate-x-1/2 items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/45 text-[11px] text-slate-300 pointer-events-none">
          <RotateCcw className="w-3 h-3" />
          <span>按住左键 360° 旋转查看全身穿搭 · 滚轮缩放细节</span>
        </div>
      </main>

      {/* ====== POSTER EXPORT PREVIEW MODAL ====== */}
      {posterPreviewUrl && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
              <div className="font-bold text-sm text-slate-100 flex items-center gap-2">
                <Camera className="w-4 h-4 text-amber-400" />
                <span>你的崇礼 3D 滑雪穿搭海报已生成</span>
              </div>
              <button
                onClick={() => setPosterPreviewUrl(null)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex justify-center bg-slate-950/60">
              <img
                src={posterPreviewUrl}
                alt="崇礼 3D 滑雪穿搭海报"
                className="max-h-[62vh] rounded-xl border border-slate-800 shadow-lg object-contain"
              />
            </div>

            <div className="p-4 border-t border-slate-800 flex items-center gap-2.5">
              <button
                onClick={handleDownloadPoster}
                className="flex-1 py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition"
              >
                <Download className="w-4 h-4" />
                保存高清 PNG 海报
              </button>
              <button
                onClick={handleCopyShareLink}
                className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-sm flex items-center gap-1.5 transition"
              >
                <Copy className="w-4 h-4 text-sky-400" />
                复制 3D 链接
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
