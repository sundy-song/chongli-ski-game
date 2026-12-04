import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Compass,
  Flame,
  Layers,
  MapPin,
  Mountain,
  Play,
  Ruler,
  TrendingDown,
  X,
} from 'lucide-react';
import { ThaiwooMountainMapScene } from '../three/ThaiwooMountainMapScene';
import { chongliResortsData } from '../../data/catalog';
import { useGameStore } from '../../store/useGameStore';
import { thaiwooMountain, type ThaiwooTrailData } from '../../three/thaiwooTerrain';
import type { TrailDifficulty } from '../../types';

const DIFFICULTY_META: Record<
  TrailDifficulty,
  { label: string; symbol: string; pill: string; dot: string; stroke: string }
> = {
  beginner: {
    label: '● 初级道',
    symbol: '●',
    pill: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-600',
    stroke: '#16a34a',
  },
  intermediate: {
    label: '■ 中级道',
    symbol: '■',
    pill: 'bg-blue-50 text-blue-700 border-blue-200',
    dot: 'bg-blue-600',
    stroke: '#2563eb',
  },
  advanced: {
    label: '◆ 高级道',
    symbol: '◆',
    pill: 'bg-slate-800 text-white border-slate-700',
    dot: 'bg-slate-800',
    stroke: '#1e293b',
  },
  expert: {
    label: '◆◆ 专业道',
    symbol: '◆◆',
    pill: 'bg-slate-950 text-amber-300 border-rose-500/70',
    dot: 'bg-slate-950',
    stroke: '#090d16',
  },
  park: {
    label: '公园地形',
    symbol: '★',
    pill: 'bg-sky-50 text-sky-700 border-sky-200',
    dot: 'bg-sky-500',
    stroke: '#0ea5e9',
  },
};

type LiftFilter = 'all' | '4' | '8' | '9' | '10';

const LIFT_FILTERS: { id: LiftFilter; label: string }[] = [
  { id: 'all', label: '全山 22 道' },
  { id: '4', label: '4索 主峰' },
  { id: '10', label: '10索 高山' },
  { id: '9', label: '9索 东区' },
  { id: '8', label: '8索 初级' },
];

/** Real DEM Elevation Profile SVG Curve for any Thaiwoo Trail */
const TrailElevationChart: React.FC<{ trail: ThaiwooTrailData }> = ({ trail }) => {
  const { pathD, areaD, minY, maxY } = useMemo(() => {
    const pts = trail.points;
    const ys = pts.map((p) => p.y);
    const min = Math.min(...ys) - 12;
    const max = Math.max(...ys) + 12;
    const span = Math.max(20, max - min);
    const W = 280;
    const H = 68;

    const coords = pts.map((p, i) => {
      const x = (i / Math.max(1, pts.length - 1)) * W;
      const y = H - ((p.y - min) / span) * (H - 10) - 5;
      return [x, y] as const;
    });

    const line = coords
      .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`)
      .join(' ');
    const area = `${line} L${W},${H} L0,${H} Z`;
    return { pathD: line, areaD: area, minY: Math.round(min + 12), maxY: Math.round(max - 12) };
  }, [trail]);

  const stroke = DIFFICULTY_META[trail.difficulty].stroke;

  return (
    <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-2.5">
      <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 mb-1">
        <span>真实 DEM 海拔剖面 ({maxY}m → {minY}m)</span>
        <span className="text-sky-600">落差 {trail.verticalDropM}m</span>
      </div>
      <svg viewBox="0 0 280 68" className="w-full h-14 overflow-visible">
        <defs>
          <linearGradient id={`grad-${trail.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={stroke} stopOpacity="0.28" />
            <stop offset="100%" stopColor={stroke} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={areaD} fill={`url(#grad-${trail.id})`} />
        <path
          d={pathD}
          fill="none"
          stroke={stroke}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

export const ResortSelector: React.FC = () => {
  const selectedResortId = useGameStore((s) => s.selectedResortId);
  const selectedTrailId = useGameStore((s) => s.selectedTrailId);
  const selectResortTrail = useGameStore((s) => s.selectResortTrail);
  const setView = useGameStore((s) => s.setView);
  const setLastRunResult = useGameStore((s) => s.setLastRunResult);

  const [liftFilter, setLiftFilter] = useState<LiftFilter>('all');
  const [diffFilter, setDiffFilter] = useState<TrailDifficulty | 'all'>('all');
  const [focusNonce, setFocusNonce] = useState(0);
  const [showLandmarks, setShowLandmarks] = useState(true);
  const [showOtherResortsModal, setShowOtherResortsModal] = useState(false);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(true);

  const isThaiwoo = selectedResortId === 'thaiwoo';

  const activeThaiwooTrail = useMemo(
    () =>
      thaiwooMountain.trails.find((t) => t.id === selectedTrailId) ??
      thaiwooMountain.trails[0],
    [selectedTrailId]
  );

  const filteredThaiwooTrails = useMemo(() => {
    return thaiwooMountain.trails.filter((t) => {
      if (diffFilter !== 'all' && t.difficulty !== diffFilter) return false;
      if (liftFilter === '4') return t.code.startsWith('4') || t.code === '7';
      if (liftFilter === '10') return t.code.startsWith('10');
      if (liftFilter === '9') return t.code.startsWith('9');
      if (liftFilter === '8') return t.code === '3' || t.code.startsWith('8');
      return true;
    });
  }, [liftFilter, diffFilter]);

  const activeFallbackResort = useMemo(
    () =>
      chongliResortsData.resorts.find((r) => r.id === selectedResortId) ??
      chongliResortsData.resorts[0],
    [selectedResortId]
  );

  const handleSelectThaiwooTrail = (trailId: string) => {
    selectResortTrail('thaiwoo', trailId);
    setFocusNonce((n) => n + 1);
  };

  const handleLaunchRun = (resortId: string, trailId: string) => {
    selectResortTrail(resortId, trailId);
    setLastRunResult(null);
    setView('play');
  };

  if (!isThaiwoo) {
    return (
      <div className="w-full h-full overflow-y-auto bg-[#eef4fc] p-4 sm:p-6">
        <div className="max-w-5xl mx-auto space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white/90 backdrop-blur rounded-3xl p-4 sm:p-6 border border-slate-200/90 shadow-sm">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-sky-600">
                <MapPin className="w-3.5 h-3.5" />
                <span>{activeFallbackResort.location} · 崇礼雪场标准试滑模式</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
                {activeFallbackResort.name}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                {activeFallbackResort.summary}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => selectResortTrail('thaiwoo', 'tw-4c-huaerzi')}
                className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 text-white text-xs font-extrabold shadow-md"
              >
                返回太舞真实 3D 山图
              </button>
              <button
                onClick={() => setShowOtherResortsModal(true)}
                className="px-3.5 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
              >
                切换其他雪场
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pb-8">
            {activeFallbackResort.trails.map((trail) => {
              const meta = DIFFICULTY_META[trail.difficulty];
              return (
                <div
                  key={trail.id}
                  className="rounded-3xl bg-white p-4 border border-slate-200/80 shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-extrabold text-base text-slate-900">
                        {trail.code ? `${trail.code} ` : ''}
                        {trail.name}
                      </h3>
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${meta.pill}`}>
                        {meta.label}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 mt-3 p-2 rounded-xl bg-slate-50 text-center text-xs">
                      <div>
                        <div className="text-[10px] text-slate-400">长度</div>
                        <div className="font-bold text-slate-800">{trail.lengthM}m</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">坡度</div>
                        <div className="font-bold text-sky-600">{trail.avgSlopeDeg}°</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">落差</div>
                        <div className="font-bold text-slate-800">{trail.verticalDropM ?? '--'}m</div>
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 mt-2.5 leading-relaxed">{trail.description}</p>
                  </div>
                  <button
                    onClick={() => handleLaunchRun(activeFallbackResort.id, trail.id)}
                    className="mt-4 w-full py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-400 text-white font-extrabold text-xs flex items-center justify-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    进入「{trail.name}」开滑
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col lg:flex-row w-full h-full overflow-hidden bg-[#dce8fa]">
      {/* ====== 3D THAIWOO PANORAMIC MOUNTAIN MAP ====== */}
      <main className="relative flex-1 min-h-0 lg:order-2 overflow-hidden">
        <ThaiwooMountainMapScene
          selectedTrailId={activeThaiwooTrail.id}
          focusNonce={focusNonce}
          showLandmarks={showLandmarks}
          onSelectTrail={handleSelectThaiwooTrail}
        />

        {/* Unified Non-Overlapping Top Bar over 3D Map */}
        <div className="absolute top-3 left-3 right-3 sm:top-4 sm:left-4 sm:right-4 z-10 flex items-start justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-2xl bg-white/88 backdrop-blur-md border border-white/95 shadow-md min-w-0">
            <div className="flex items-center gap-1 text-[10px] font-extrabold text-sky-700 whitespace-nowrap">
              <Compass className="w-3 h-3 text-sky-500 shrink-0" />
              <span className="sm:hidden">太舞官方 × DEM 3D</span>
              <span className="hidden sm:inline">太舞官方雪道图 × 卫星 DEM 3D</span>
            </div>
            <div className="text-xs sm:text-base font-extrabold text-slate-900 mt-0.5 whitespace-nowrap">
              <span className="sm:hidden">太舞 · 玉石梁 2160m</span>
              <span className="hidden sm:inline">太舞滑雪小镇 · 玉石梁 2160m</span>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 mt-1 text-[9px] sm:text-[10px] font-bold text-slate-600 flex-wrap">
              <span className="text-emerald-600">● 初级</span>
              <span className="text-blue-600">■ 中级</span>
              <span className="text-slate-800">◆ 高级</span>
              <span className="px-1.5 py-0.5 rounded bg-slate-900 text-amber-300 font-black leading-none">
                ◆◆ 专业
              </span>
              <span className="text-slate-400 hidden sm:inline">· 古长城/公园/野雪区</span>
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              onClick={() => setShowLandmarks((v) => !v)}
              className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-xl border backdrop-blur-md text-[11px] font-bold shadow-md transition ${
                showLandmarks
                  ? 'bg-slate-900/90 text-white border-slate-700'
                  : 'bg-white/88 hover:bg-white text-slate-600 border-white/95'
              }`}
              title="显示/隐藏山体地标"
            >
              <MapPin className="w-3 h-3" />
              <span>地标</span>
            </button>
            <button
              onClick={() => setFocusNonce(0)}
              className="px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-xl bg-white/88 hover:bg-white border border-white/95 backdrop-blur-md text-[11px] font-bold text-slate-700 shadow-md transition"
            >
              全景
            </button>
            <button
              onClick={() => setShowOtherResortsModal(true)}
              className="flex items-center gap-1 px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-white/88 hover:bg-white border border-white/95 backdrop-blur-md text-[11px] font-bold text-slate-700 shadow-md transition"
            >
              <Layers className="w-3.5 h-3.5 text-sky-500" />
              <span className="hidden sm:inline">其他7座崇礼雪场</span>
              <span className="sm:hidden">换雪场</span>
            </button>
          </div>
        </div>

        {/* Desktop Floating Selected Trail Quick Launch Card on Map */}
        <div className="hidden lg:flex absolute bottom-4 right-4 z-10 w-[320px] flex-col gap-2.5 p-4 rounded-3xl bg-white/90 backdrop-blur-xl border border-white shadow-xl">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[11px] font-bold text-sky-600">
                {activeThaiwooTrail.lift}
              </div>
              <h3 className="text-lg font-extrabold text-slate-900 leading-tight">
                {activeThaiwooTrail.code} {activeThaiwooTrail.name}
                <span className="text-xs font-semibold text-slate-400 ml-1.5">
                  {activeThaiwooTrail.englishName}
                </span>
              </h3>
            </div>
            <span
              className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border shrink-0 ${
                DIFFICULTY_META[activeThaiwooTrail.difficulty].pill
              }`}
            >
              {DIFFICULTY_META[activeThaiwooTrail.difficulty].label}
            </span>
          </div>

          <TrailElevationChart trail={activeThaiwooTrail} />

          {/* Official Badges (FIS / Ice Track / Night Lit) */}
          {(activeThaiwooTrail.fisCertified ||
            activeThaiwooTrail.features.includes('ice_track') ||
            activeThaiwooTrail.nightOpen) && (
            <div className="flex flex-wrap gap-1.5">
              {activeThaiwooTrail.fisCertified && (
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200">
                  ✦ FIS 国际雪联认证场地
                </span>
              )}
              {activeThaiwooTrail.features.includes('ice_track') && (
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-200">
                  ❄️ 冰状雪速降赛道
                </span>
              )}
              {activeThaiwooTrail.nightOpen && (
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                  🌙 夜场开放
                </span>
              )}
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 text-center text-xs bg-slate-50 rounded-2xl p-2 border border-slate-100">
            <div>
              <div className="text-[10px] text-slate-400">斜坡距离</div>
              <div className="font-extrabold text-slate-900">{activeThaiwooTrail.lengthM}m</div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">均坡 / 极坡</div>
              <div className="font-extrabold text-sky-600">
                {activeThaiwooTrail.avgSlopeDeg}° / {activeThaiwooTrail.maxSlopeDeg}°
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">最高海拔</div>
              <div className="font-extrabold text-slate-900">
                {activeThaiwooTrail.topAltitudeM}m
              </div>
            </div>
          </div>

          <button
            onClick={() => handleLaunchRun('thaiwoo', activeThaiwooTrail.id)}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-sky-500/25 transition"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>从「{activeThaiwooTrail.code} {activeThaiwooTrail.name}」开滑</span>
          </button>
        </div>
      </main>

      {/* ====== LEFT TRAIL SELECTION DRAWER (Desktop) / BOTTOM SHEET (Mobile & Tablet) ====== */}
      <aside
        className={`lg:order-1 w-full lg:w-[410px] xl:w-[440px] ${
          mobileSheetExpanded ? 'h-[48dvh]' : 'h-[138px]'
        } lg:h-full bg-white/92 backdrop-blur-xl border-t lg:border-t-0 lg:border-r border-slate-200/90 rounded-t-3xl lg:rounded-none shadow-[0_-10px_35px_rgba(15,23,42,0.08)] lg:shadow-none flex flex-col z-20 transition-all duration-300 shrink-0`}
      >
        {/* Mobile/Tablet Quick Selected Trail Header + Expand Toggle */}
        <div className="lg:hidden px-4 pt-2.5 pb-2 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-slate-900 truncate">
              已选：{activeThaiwooTrail.code} {activeThaiwooTrail.name}（{activeThaiwooTrail.lengthM}m · 落差 {activeThaiwooTrail.verticalDropM}m）
            </div>
            <div className="text-[10px] text-slate-500">
              {activeThaiwooTrail.lift} · 均坡 {activeThaiwooTrail.avgSlopeDeg}°
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => handleLaunchRun('thaiwoo', activeThaiwooTrail.id)}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 text-white text-xs font-extrabold flex items-center gap-1 shadow-sm"
            >
              <Play className="w-3 h-3 fill-current" />
              开滑
            </button>
            <button
              onClick={() => setMobileSheetExpanded((v) => !v)}
              className="p-1.5 rounded-xl bg-slate-100 text-slate-700"
            >
              {mobileSheetExpanded ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronUp className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Desktop Header */}
        <div className="hidden lg:flex px-4 py-3.5 border-b border-slate-100 items-center justify-between shrink-0">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
              <Mountain className="w-4 h-4 text-sky-500" />
              太舞 22 条实测雪道总览
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              覆盖 4索 / 8索 / 9索 / 10索 · 实时 DEM 海拔 1645–2160m
            </p>
          </div>
          <button
            onClick={() => setView('outfit')}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            换穿搭
          </button>
        </div>

        {/* Filters */}
        {(mobileSheetExpanded || typeof window === 'undefined') && (
          <>
            <div className="px-3 sm:px-4 py-2.5 border-b border-slate-100 bg-slate-50/60 space-y-2 shrink-0">
              {/* Lift Tabs */}
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {LIFT_FILTERS.map((lf) => (
                  <button
                    key={lf.id}
                    onClick={() => setLiftFilter(lf.id)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-bold shrink-0 transition ${
                      liftFilter === lf.id
                        ? 'bg-slate-900 text-white'
                        : 'bg-white text-slate-600 border border-slate-200/80 hover:border-sky-300'
                    }`}
                  >
                    {lf.label}
                  </button>
                ))}
              </div>

              {/* Difficulty Pills */}
              <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar">
                <button
                  onClick={() => setDiffFilter('all')}
                  className={`px-2 sm:px-2.5 py-1 rounded-full text-[10px] font-bold border shrink-0 ${
                    diffFilter === 'all'
                      ? 'bg-sky-500 text-white border-sky-500'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  <span className="sm:hidden">全部 ({thaiwooMountain.trails.length})</span>
                  <span className="hidden sm:inline">全部难度 ({thaiwooMountain.trails.length})</span>
                </button>
                {(['beginner', 'intermediate', 'advanced', 'expert'] as TrailDifficulty[]).map(
                  (d) => {
                    const meta = DIFFICULTY_META[d];
                    const active = diffFilter === d;
                    return (
                      <button
                        key={d}
                        onClick={() => setDiffFilter(active ? 'all' : d)}
                        className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-full text-[10px] font-bold border shrink-0 transition ${
                          active ? meta.pill : 'bg-white text-slate-600 border-slate-200'
                        }`}
                      >
                        <span>{meta.label}</span>
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            {/* Trail Cards List */}
            <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2.5">
              {filteredThaiwooTrails.map((trail) => {
                const meta = DIFFICULTY_META[trail.difficulty];
                const isSelected = trail.id === activeThaiwooTrail.id;
                return (
                  <div
                    key={trail.id}
                    onClick={() => handleSelectThaiwooTrail(trail.id)}
                    className={`rounded-2xl p-3 border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-sky-50/90 border-sky-500 shadow-md shadow-sky-500/10'
                        : 'bg-white border-slate-200/80 hover:border-sky-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-mono font-extrabold px-1.5 py-0.5 rounded-md bg-slate-900 text-white">
                            {trail.code}
                          </span>
                          <span className="font-extrabold text-sm text-slate-900 truncate">
                            {trail.name}
                          </span>
                          <span className="text-[11px] text-slate-400 truncate hidden sm:inline">
                            {trail.englishName}
                          </span>
                        </div>
                        <div className="text-[10px] font-semibold text-sky-700 mt-0.5">
                          {trail.lift}
                        </div>
                      </div>

                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${meta.pill}`}
                      >
                        {meta.label}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 mt-2 p-2 rounded-xl bg-slate-50 border border-slate-100 text-[11px]">
                      <div className="flex items-center gap-1 text-slate-700 font-bold">
                        <Ruler className="w-3 h-3 text-slate-400" />
                        <span>{trail.lengthM}m</span>
                      </div>
                      <div className="flex items-center gap-1 text-sky-700 font-bold">
                        <TrendingDown className="w-3 h-3 text-sky-400" />
                        <span>{trail.avgSlopeDeg}° / {trail.maxSlopeDeg}°</span>
                      </div>
                      <div className="flex items-center gap-1 text-amber-700 font-bold">
                        <Flame className="w-3 h-3 text-amber-400" />
                        <span>顶 {trail.topAltitudeM}m</span>
                      </div>
                    </div>

                    {(trail.fisCertified ||
                      trail.features.includes('ice_track') ||
                      trail.features.includes('trees_glade') ||
                      trail.nightOpen) && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {trail.fisCertified && (
                          <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                            FIS 认证
                          </span>
                        )}
                        {trail.features.includes('ice_track') && (
                          <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200">
                            冰状雪赛道
                          </span>
                        )}
                        {trail.features.includes('trees_glade') && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                            树林景观
                          </span>
                        )}
                        {trail.nightOpen && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                            夜场
                          </span>
                        )}
                      </div>
                    )}

                    <p className="text-[11px] text-slate-500 mt-2 line-clamp-2 leading-relaxed">
                      {trail.description}
                    </p>

                    {isSelected && (
                      <div className="lg:hidden mt-2.5 space-y-2">
                        <TrailElevationChart trail={trail} />
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLaunchRun('thaiwoo', trail.id);
                          }}
                          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          从「{trail.code} {trail.name}」开滑
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </aside>

      {/* ====== OTHER CHONGLI 7 RESORTS SWITCHER MODAL ====== */}
      {showOtherResortsModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85dvh] overflow-hidden shadow-2xl border border-slate-200 flex flex-col">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">
                  张家口·崇礼八大雪场切换
                </h3>
                <p className="text-xs text-slate-500">
                  太舞已完成真实 DEM 3D 精模，其余 7 座支持标准雪道预览开滑
                </p>
              </div>
              <button
                onClick={() => setShowOtherResortsModal(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
              {chongliResortsData.resorts.map((r) => {
                const isTw = r.id === 'thaiwoo';
                const active = r.id === selectedResortId;
                return (
                  <button
                    key={r.id}
                    onClick={() => {
                      selectResortTrail(r.id, r.trails[0].id);
                      setShowOtherResortsModal(false);
                    }}
                    className={`text-left p-3.5 rounded-2xl border transition ${
                      active
                        ? 'bg-sky-50 border-sky-500 shadow-sm'
                        : 'bg-white border-slate-200 hover:border-sky-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-sm text-slate-900">{r.name}</span>
                      {isTw ? (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-gradient-to-r from-sky-500 to-blue-600 text-white">
                          真实DEM 3D精模
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                          标准模式
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      最高 {r.maxAltitudeM}m · 落差 {r.verticalDropM}m · {r.trails.length} 条雪道
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
