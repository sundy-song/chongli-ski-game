import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  CloudSnow,
  Compass,
  Flame,
  Layers,
  MapPin,
  Mountain,
  Play,
  Ruler,
  Sun,
  TrendingDown,
  X,
} from 'lucide-react';
import { ThaiwooMountainMapScene } from '../three/ThaiwooMountainMapScene';
import { chongliResortsData } from '../../data/catalog';
import { useGameStore } from '../../store/useGameStore';
import { thaiwooMountain, type ThaiwooTrailData } from '../../three/thaiwooTerrain';
import { SKY_THEMES, SKY_THEME_ORDER } from '../../three/alpine/skyThemes';
import { useMobileSheet } from '../../hooks/useMobileSheet';
import type { TrailDifficulty, WeatherMode } from '../../types';

const DIFFICULTY_META: Record<
  TrailDifficulty,
  { label: string; symbol: string; pill: string; stroke: string }
> = {
  beginner: {
    label: '● 初级道',
    symbol: '●',
    pill: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/45',
    stroke: '#34d399',
  },
  intermediate: {
    label: '■ 中级道',
    symbol: '■',
    pill: 'bg-sky-500/15 text-sky-300 border-sky-400/45',
    stroke: '#38bdf8',
  },
  advanced: {
    label: '◆ 高级道',
    symbol: '◆',
    pill: 'bg-white/10 text-white border-white/30',
    stroke: '#e2e8f0',
  },
  expert: {
    label: '◆◆ 专业道',
    symbol: '◆◆',
    pill: 'bg-[#ffd08a]/15 text-[#ffd08a] border-[#ffd08a]/65',
    stroke: '#ffd08a',
  },
  park: {
    label: '公园地形',
    symbol: '★',
    pill: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/45',
    stroke: '#22d3ee',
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

const WEATHER_BTNS: { id: WeatherMode; label: string }[] = [
  { id: 'clear', label: '晴' },
  { id: 'light', label: '小雪' },
  { id: 'heavy', label: '大雪' },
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
    return {
      pathD: line,
      areaD: area,
      minY: Math.round(Math.min(...ys)),
      maxY: Math.round(Math.max(...ys)),
    };
  }, [trail]);

  const stroke = DIFFICULTY_META[trail.difficulty].stroke;

  return (
    <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-2.5">
      <div className="flex items-center justify-between text-[10px] font-display text-[#f4f7fb]/60 mb-1">
        <span>真实 DEM 海拔剖面 ({maxY}m → {minY}m)</span>
        <span className="text-[#ffd08a]">落差 {trail.verticalDropM}m</span>
      </div>
      <svg viewBox="0 0 280 68" className="w-full h-14 overflow-visible">
        <defs>
          <linearGradient id={`grad-${trail.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={stroke} stopOpacity="0.34" />
            <stop offset="100%" stopColor={stroke} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={areaD} fill={`url(#grad-${trail.id})`} />
        <path
          d={pathD}
          fill="none"
          stroke={stroke}
          strokeWidth="2.6"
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
  const skyTheme = useGameStore((s) => s.skyTheme);
  const setSkyTheme = useGameStore((s) => s.setSkyTheme);
  const weather = useGameStore((s) => s.weather);
  const setWeather = useGameStore((s) => s.setWeather);

  const [liftFilter, setLiftFilter] = useState<LiftFilter>('all');
  const [diffFilter, setDiffFilter] = useState<TrailDifficulty | 'all'>('all');
  const [focusNonce, setFocusNonce] = useState(0);
  const [showLandmarks, setShowLandmarks] = useState(true);
  const [showOtherResortsModal, setShowOtherResortsModal] = useState(false);
  const {
    sheetSize,
    setSheetSize,
    expandStep,
    collapseStep,
    heightClass: mobileSheetHeightClass,
    headerTouchHandlers,
    listTouchHandlers,
  } = useMobileSheet('half');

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

  const nextSkyTheme = () => {
    const idx = SKY_THEME_ORDER.indexOf(skyTheme);
    setSkyTheme(SKY_THEME_ORDER[(idx + 1) % SKY_THEME_ORDER.length]);
  };

  const liftFilterStrip = (
    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
      {LIFT_FILTERS.map((lf) => (
        <button
          key={lf.id}
          onClick={() => setLiftFilter(lf.id)}
          className={`px-2.5 py-1 rounded-full text-[11px] font-medium border shrink-0 transition ${
            liftFilter === lf.id
              ? 'border-[#ffd08a]/75 bg-[#ffd08a]/15 text-[#ffd08a]'
              : 'bg-white/[0.04] text-[#f4f7fb]/65 border-white/10 hover:border-white/30'
          }`}
        >
          {lf.label}
        </button>
      ))}
    </div>
  );

  const diffFilterStrip = (
    <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar">
      <button
        onClick={() => setDiffFilter('all')}
        className={`px-2 sm:px-2.5 py-1 rounded-full text-[10px] font-medium border shrink-0 ${
          diffFilter === 'all'
            ? 'bg-[#ffd08a] text-[#05080d] border-[#ffd08a]'
            : 'bg-white/[0.04] text-[#f4f7fb]/65 border-white/10'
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
              className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-full text-[10px] font-medium border shrink-0 transition ${
                active
                  ? meta.pill
                  : 'bg-white/[0.04] text-[#f4f7fb]/65 border-white/10'
              }`}
            >
              <span>{meta.label}</span>
            </button>
          );
        }
      )}
    </div>
  );

  if (!isThaiwoo) {
    return (
      <div className="w-full h-full overflow-y-auto bg-[#05080d] text-[#f4f7fb] p-4 sm:p-6">
        <div className="max-w-5xl mx-auto space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0a101b]/90 backdrop-blur-xl rounded-3xl p-4 sm:p-6 border border-white/12 shadow-2xl">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-[#ffd08a]">
                <MapPin className="w-3.5 h-3.5" />
                <span>{activeFallbackResort.location} · 崇礼雪场标准试滑模式</span>
              </div>
              <h1 className="font-editorial text-xl sm:text-2xl text-[#f4f7fb] mt-1">
                {activeFallbackResort.name}
              </h1>
              <p className="text-xs sm:text-sm text-[#f4f7fb]/60 mt-1">
                {activeFallbackResort.summary}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => selectResortTrail('thaiwoo', 'tw-4c-huaerzi')}
                className="px-4 py-2.5 rounded-full border border-[#ffd08a]/80 bg-[#ffd08a]/15 hover:bg-[#ffd08a]/25 text-[#ffd08a] text-xs font-semibold transition"
              >
                返回太舞真实 3D 山图
              </button>
              <button
                onClick={() => setShowOtherResortsModal(true)}
                className="px-3.5 py-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-[#f4f7fb] text-xs"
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
                  className="rounded-3xl bg-[#0a101b]/90 p-4 border border-white/12 shadow-xl flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-editorial text-base text-[#f4f7fb]">
                        {trail.code ? `${trail.code} ` : ''}
                        {trail.name}
                      </h3>
                      <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${meta.pill}`}>
                        {meta.label}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 mt-3 p-2 rounded-xl bg-white/[0.03] border border-white/10 text-center text-xs">
                      <div>
                        <div className="text-[10px] text-[#f4f7fb]/45">长度</div>
                        <div className="font-display text-[#f4f7fb]">{trail.lengthM}m</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#f4f7fb]/45">坡度</div>
                        <div className="font-display text-sky-300">{trail.avgSlopeDeg}°</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#f4f7fb]/45">落差</div>
                        <div className="font-display text-[#ffd08a]">{trail.verticalDropM ?? '--'}m</div>
                      </div>
                    </div>
                    <p className="text-xs text-[#f4f7fb]/55 mt-2.5 leading-relaxed">{trail.description}</p>
                  </div>
                  <button
                    onClick={() => handleLaunchRun(activeFallbackResort.id, trail.id)}
                    className="mt-4 w-full py-2.5 rounded-full border border-[#ffd08a]/80 bg-[#ffd08a]/15 hover:bg-[#ffd08a]/25 text-[#ffd08a] font-semibold text-xs flex items-center justify-center gap-1.5"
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
    <div className="relative flex flex-col lg:flex-row w-full h-full overflow-hidden bg-[#05080d] text-[#f4f7fb]">
      {/* ====== 3D THAIWOO PANORAMIC MOUNTAIN MAP ====== */}
      <main className="relative flex-1 min-h-0 lg:order-2 overflow-hidden">
        <ThaiwooMountainMapScene
          selectedTrailId={activeThaiwooTrail.id}
          focusNonce={focusNonce}
          showLandmarks={showLandmarks}
          onSelectTrail={handleSelectThaiwooTrail}
        />

        {/* Unified Non-Overlapping Obsidian Top Bar over 3D Map */}
        <div className="absolute top-[max(0.5rem,env(safe-area-inset-top))] left-2.5 right-2.5 sm:top-4 sm:left-4 sm:right-4 z-20 flex items-start justify-between gap-1.5 sm:gap-2 pointer-events-none">
          <div className="pointer-events-auto px-2 sm:px-3.5 py-1.5 sm:py-2 rounded-xl sm:rounded-2xl bg-[#05080d]/85 backdrop-blur-xl border border-[#ffd08a]/30 shadow-2xl min-w-0 max-w-[162px] sm:max-w-none">
            <div className="flex items-center gap-1 text-[9.5px] sm:text-[10px] font-medium text-[#ffd08a] whitespace-nowrap truncate">
              <Compass className="w-3 h-3 shrink-0" />
              <span className="xl:hidden">太舞 × DEM 3D</span>
              <span className="hidden xl:inline">太舞官方雪道图 × 卫星 DEM 3D</span>
            </div>
            <div className="font-editorial text-[11px] sm:text-base text-[#f4f7fb] mt-0.5 whitespace-nowrap truncate">
              <span className="sm:hidden">太舞 · 2160m</span>
              <span className="hidden sm:inline xl:hidden">太舞 · 玉石梁 2160m</span>
              <span className="hidden xl:inline">太舞滑雪小镇 · 玉石梁 2160m</span>
            </div>
            <div className="flex items-center gap-1 sm:gap-2 mt-1 text-[9px] sm:text-[10px] font-medium text-[#f4f7fb]/75 flex-wrap">
              <span className="text-emerald-400">
                <span className="sm:hidden">●初</span>
                <span className="hidden sm:inline">● 初级</span>
              </span>
              <span className="text-sky-400">
                <span className="sm:hidden">■中</span>
                <span className="hidden sm:inline">■ 中级</span>
              </span>
              <span className="text-white/90">
                <span className="sm:hidden">◆高</span>
                <span className="hidden sm:inline">◆ 高级</span>
              </span>
              <span className="px-1 sm:px-1.5 py-0.5 rounded border border-[#ffd08a]/65 bg-[#ffd08a]/15 text-[#ffd08a] font-semibold leading-none">
                <span className="sm:hidden">◆◆专</span>
                <span className="hidden sm:inline">◆◆ 专业</span>
              </span>
            </div>
          </div>

          <div className="pointer-events-auto flex flex-col items-end gap-1.5 shrink-0">
            <div className="flex items-center gap-1 sm:gap-1.5">
              {/* Mobile/Desktop Time-of-Day Cycle Button */}
              <button
                onClick={nextSkyTheme}
                className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-full bg-[#080d16]/85 hover:bg-[#080d16] border border-[#ffd08a]/45 backdrop-blur-xl text-[10.5px] sm:text-[11px] text-[#ffd08a] shadow-lg transition cursor-pointer"
                title="切换太舞雪场时段光影主题"
              >
                <Sun className="w-3 h-3" />
                <span>{SKY_THEMES[skyTheme].shortLabel}</span>
              </button>

              <button
                onClick={() => setShowLandmarks((v) => !v)}
                className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-full border backdrop-blur-xl text-[10.5px] sm:text-[11px] shadow-lg transition cursor-pointer ${
                  showLandmarks
                    ? 'border-[#ffd08a]/70 bg-[#080d16]/85 text-[#ffd08a]'
                    : 'bg-[#080d16]/85 text-[#f4f7fb]/65 border-white/15'
                }`}
                title="显示/隐藏山体地标"
              >
                <MapPin className="w-3 h-3" />
                <span className="hidden sm:inline">地标</span>
              </button>

              <button
                onClick={() => setFocusNonce(0)}
                className="px-2 sm:px-2.5 py-1.5 rounded-full bg-[#080d16]/85 hover:bg-[#080d16] border border-white/15 backdrop-blur-xl text-[10.5px] sm:text-[11px] text-[#f4f7fb]/85 shadow-lg transition cursor-pointer"
              >
                全景
              </button>

              <button
                onClick={() => setShowOtherResortsModal(true)}
                className="flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-full bg-[#080d16]/85 hover:bg-[#080d16] border border-white/15 backdrop-blur-xl text-[10.5px] sm:text-[11px] text-[#f4f7fb]/85 shadow-lg transition cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 text-[#ffd08a]" />
                <span className="hidden xl:inline">崇礼 8 雪场</span>
                <span className="xl:hidden">雪场</span>
              </button>
            </div>

            {/* Mobile Weather Cycle Micro-Pill */}
            <button
              onClick={() => {
                const idx = WEATHER_BTNS.findIndex((w) => w.id === weather);
                setWeather(WEATHER_BTNS[(idx + 1) % WEATHER_BTNS.length].id);
              }}
              className="md:hidden flex items-center gap-1 px-2 py-1 rounded-full bg-[#080d16]/85 border border-white/15 backdrop-blur-xl text-[10px] text-[#f4f7fb]/85 shadow-lg"
              title="切换山体天气"
            >
              <CloudSnow className="w-3 h-3 text-sky-300" />
              <span>{WEATHER_BTNS.find((w) => w.id === weather)?.label ?? '晴'}</span>
            </button>

            {/* Desktop 7-Theme & 3-Weather Bar */}
            <div className="hidden md:flex items-center gap-0.5 p-1 rounded-full bg-[#080d16]/85 backdrop-blur-xl border border-white/15 shadow-lg">
              {SKY_THEME_ORDER.map((id) => {
                const active = skyTheme === id;
                return (
                  <button
                    key={id}
                    onClick={() => setSkyTheme(id)}
                    className={`px-1.5 xl:px-2 py-0.5 rounded-full text-[10px] transition cursor-pointer ${
                      active
                        ? 'bg-[#ffd08a]/20 text-[#ffd08a] border border-[#ffd08a]/60'
                        : 'text-[#f4f7fb]/65 hover:text-[#f4f7fb]'
                    }`}
                  >
                    {SKY_THEMES[id].shortLabel}
                  </button>
                );
              })}
              <span className="w-px h-3 bg-white/15 mx-0.5" />
              <CloudSnow className="w-3 h-3 text-[#f4f7fb]/50 ml-0.5 hidden xl:block" />
              {WEATHER_BTNS.map((wb) => (
                <button
                  key={wb.id}
                  onClick={() => setWeather(wb.id)}
                  className={`px-1.5 xl:px-2 py-0.5 rounded-full text-[10px] transition cursor-pointer ${
                    weather === wb.id
                      ? 'bg-white/20 text-white'
                      : 'text-[#f4f7fb]/55 hover:text-[#f4f7fb]'
                  }`}
                >
                  {wb.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Desktop Floating Selected Trail Quick Launch Card (Obsidian Glass) */}
        <div className="hidden lg:flex absolute bottom-4 right-4 z-20 w-[300px] xl:w-[320px] flex-col gap-2.5 p-4 rounded-3xl bg-[#080d16]/85 backdrop-blur-2xl border border-white/15 shadow-2xl">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[11px] font-medium text-[#ffd08a]">
                {activeThaiwooTrail.lift}
              </div>
              <h3 className="font-editorial text-lg text-[#f4f7fb] leading-tight mt-0.5">
                {activeThaiwooTrail.code} {activeThaiwooTrail.name}
                <span className="text-xs font-display text-[#f4f7fb]/45 ml-1.5">
                  {activeThaiwooTrail.englishName}
                </span>
              </h3>
            </div>
            <span
              className={`text-[10px] font-medium px-2 py-0.5 rounded-full border shrink-0 ${
                DIFFICULTY_META[activeThaiwooTrail.difficulty].pill
              }`}
            >
              {DIFFICULTY_META[activeThaiwooTrail.difficulty].label}
            </span>
          </div>

          <TrailElevationChart trail={activeThaiwooTrail} />

          {(activeThaiwooTrail.fisCertified ||
            activeThaiwooTrail.features.includes('ice_track') ||
            activeThaiwooTrail.nightOpen) && (
            <div className="flex flex-wrap gap-1.5">
              {activeThaiwooTrail.fisCertified && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#ffd08a]/12 text-[#ffd08a] border border-[#ffd08a]/40">
                  ✦ FIS 国际雪联认证场地
                </span>
              )}
              {activeThaiwooTrail.features.includes('ice_track') && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-400/40">
                  ❄️ 冰状雪速降赛道
                </span>
              )}
              {activeThaiwooTrail.nightOpen && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-400/40">
                  🌙 夜场开放
                </span>
              )}
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 text-center text-xs bg-white/[0.03] rounded-2xl p-2 border border-white/10">
            <div>
              <div className="text-[10px] text-[#f4f7fb]/45">斜坡距离</div>
              <div className="font-display text-[#f4f7fb]">{activeThaiwooTrail.lengthM}m</div>
            </div>
            <div>
              <div className="text-[10px] text-[#f4f7fb]/45">均坡 / 极坡</div>
              <div className="font-display text-sky-300">
                {activeThaiwooTrail.avgSlopeDeg}° / {activeThaiwooTrail.maxSlopeDeg}°
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#f4f7fb]/45">最高海拔</div>
              <div className="font-display text-[#ffd08a]">
                {activeThaiwooTrail.topAltitudeM}m
              </div>
            </div>
          </div>

          <button
            onClick={() => handleLaunchRun('thaiwoo', activeThaiwooTrail.id)}
            className="w-full py-2.5 rounded-full border border-[#ffd08a]/85 bg-[#ffd08a] hover:bg-[#ffe1b0] text-[#05080d] font-semibold text-sm flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(255,208,138,0.22)] transition"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>从「{activeThaiwooTrail.code} {activeThaiwooTrail.name}」开滑</span>
          </button>
        </div>
      </main>

      {/* ====== LEFT 22-TRAIL PANEL (Dark Obsidian Glass) ====== */}
      <aside
        className={`lg:order-1 w-full lg:w-[412px] xl:w-[440px] ${mobileSheetHeightClass} lg:h-full bg-[#070b13]/95 backdrop-blur-2xl border-t lg:border-t-0 lg:border-r border-white/10 rounded-t-3xl lg:rounded-none shadow-[0_-10px_40px_rgba(0,0,0,0.6)] lg:shadow-none flex flex-col z-20 transition-[height] duration-200 ease-out shrink-0`}
      >
        {/* Mobile/Tablet Quick Selected Trail Header with tactile grabber */}
        <div
          {...headerTouchHandlers}
          onClick={() =>
            setSheetSize((prev) => (prev === 'peek' ? 'half' : prev === 'tall' ? 'half' : 'peek'))
          }
          className={`lg:hidden px-3.5 pt-2 sheet-grab-area flex flex-col gap-1.5 shrink-0 cursor-pointer ${
            sheetSize === 'peek'
              ? 'pb-[max(0.5rem,env(safe-area-inset-bottom))]'
              : 'pb-2 border-b border-white/10'
          }`}
        >
          <div className="flex justify-center">
            <span className="w-9 h-1 rounded-full bg-white/25" />
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-medium text-[#f4f7fb] truncate">
                {activeThaiwooTrail.code} {activeThaiwooTrail.name} · {activeThaiwooTrail.lengthM}m / 落差 {activeThaiwooTrail.verticalDropM}m
              </div>
              <div className="text-[10px] text-[#f4f7fb]/55 truncate">
                {activeThaiwooTrail.lift} · 均坡 {activeThaiwooTrail.avgSlopeDeg}°
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
              <button
                onClick={() => handleLaunchRun('thaiwoo', activeThaiwooTrail.id)}
                className="px-3 py-1.5 rounded-full bg-[#ffd08a] text-[#05080d] text-xs font-semibold flex items-center gap-1 shadow-sm"
              >
                <Play className="w-3 h-3 fill-current" />
                开滑
              </button>
              {sheetSize !== 'tall' && (
                <button
                  type="button"
                  onClick={expandStep}
                  className="p-1.5 rounded-full bg-white/[0.06] border border-white/15 text-[#f4f7fb]/80"
                  aria-label="放大雪道列表"
                  title="放大雪道列表"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
              )}
              {sheetSize !== 'peek' && (
                <button
                  type="button"
                  onClick={collapseStep}
                  className="p-1.5 rounded-full bg-white/[0.06] border border-white/15 text-[#f4f7fb]/80"
                  aria-label="收起雪道列表"
                  title="收起雪道列表"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Desktop Header */}
        <div className="hidden lg:flex px-4 py-3.5 border-b border-white/10 items-center justify-between shrink-0">
          <div>
            <h2 className="font-editorial text-base text-[#f4f7fb] flex items-center gap-1.5">
              <Mountain className="w-4 h-4 text-[#ffd08a]" />
              太舞 22 条官方实测雪道
            </h2>
            <p className="text-[11px] text-[#f4f7fb]/50 font-display mt-0.5">
              4索 / 8索 / 9索 / 10索 · 海拔 1645–2160m
            </p>
          </div>
          <button
            onClick={() => setView('outfit')}
            className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 text-xs text-[#f4f7fb]/80 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#ffd08a]" />
            换装
          </button>
        </div>

        {/* Body (always visible on lg:+, hidden on mobile peek) */}
        <div
          className={
            sheetSize === 'peek'
              ? 'hidden lg:flex lg:flex-1 lg:min-h-0 lg:flex-col'
              : 'flex-1 min-h-0 flex flex-col'
          }
        >
          {/* Desktop Fixed Filters */}
          <div className="hidden lg:block px-4 py-2.5 border-b border-white/10 bg-white/[0.02] space-y-2 shrink-0">
            {liftFilterStrip}
            {diffFilterStrip}
          </div>

          {/* Trail Cards List (mobile includes filters inside scroll flow) */}
          <div
            {...listTouchHandlers}
            className="flex-1 min-h-0 overflow-y-auto sheet-scroll p-2.5 sm:p-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] space-y-2 sm:space-y-2.5"
          >
            <div className="lg:hidden space-y-2 pb-2 mb-1 border-b border-white/10">
              {liftFilterStrip}
              {diffFilterStrip}
            </div>
            {filteredThaiwooTrails.map((trail) => {
                const meta = DIFFICULTY_META[trail.difficulty];
                const isSelected = trail.id === activeThaiwooTrail.id;
                return (
                  <div
                    key={trail.id}
                    onClick={() => handleSelectThaiwooTrail(trail.id)}
                    className={`rounded-2xl p-2.5 sm:p-3 border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#ffd08a]/10 border-[#ffd08a]/75 shadow-[0_0_20px_rgba(255,208,138,0.12)]'
                        : 'bg-white/[0.03] border-white/10 hover:border-white/30'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-display font-semibold px-1.5 py-0.5 rounded bg-white/12 text-[#ffd08a]">
                            {trail.code}
                          </span>
                          <span className="font-editorial text-sm text-[#f4f7fb] truncate">
                            {trail.name}
                          </span>
                          <span className="text-[11px] text-[#f4f7fb]/40 truncate hidden sm:inline">
                            {trail.englishName}
                          </span>
                        </div>
                        <div className="text-[10px] text-[#f4f7fb]/55 mt-0.5">
                          {trail.lift}
                        </div>
                      </div>

                      <span
                        className={`text-[10px] font-medium px-2 py-0.5 rounded-full border shrink-0 ${meta.pill}`}
                      >
                        {meta.label}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 mt-2 p-2 rounded-xl bg-white/[0.03] border border-white/10 text-[11px]">
                      <div className="flex items-center gap-1 text-[#f4f7fb]/85 font-display">
                        <Ruler className="w-3 h-3 text-[#f4f7fb]/40" />
                        <span>{trail.lengthM}m</span>
                      </div>
                      <div className="flex items-center gap-1 text-sky-300 font-display">
                        <TrendingDown className="w-3 h-3 text-sky-400/70" />
                        <span>
                          {trail.avgSlopeDeg}° / {trail.maxSlopeDeg}°
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-[#ffd08a] font-display">
                        <Flame className="w-3 h-3 text-[#ffd08a]/80" />
                        <span>顶 {trail.topAltitudeM}m</span>
                      </div>
                    </div>

                    {(trail.fisCertified ||
                      trail.features.includes('ice_track') ||
                      trail.features.includes('trees_glade') ||
                      trail.nightOpen) && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {trail.fisCertified && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[#ffd08a]/12 text-[#ffd08a] border border-[#ffd08a]/35">
                            FIS 认证
                          </span>
                        )}
                        {trail.features.includes('ice_track') && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-400/35">
                            冰状雪赛道
                          </span>
                        )}
                        {trail.features.includes('trees_glade') && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/35">
                            树林景观
                          </span>
                        )}
                        {trail.nightOpen && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-400/35">
                            夜场
                          </span>
                        )}
                      </div>
                    )}

                    <p className="text-[11px] text-[#f4f7fb]/55 mt-2 line-clamp-2 leading-relaxed">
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
                          className="w-full py-2.5 rounded-full bg-[#ffd08a] text-[#05080d] font-semibold text-xs flex items-center justify-center gap-1.5 shadow"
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
          </div>
      </aside>

      {/* ====== OTHER CHONGLI 7 RESORTS SWITCHER MODAL ====== */}
      {showOtherResortsModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0b111c] rounded-3xl max-w-2xl w-full max-h-[85dvh] overflow-hidden shadow-2xl border border-white/15 flex flex-col">
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <div>
                <h3 className="font-editorial text-base text-[#f4f7fb]">张家口·崇礼八大雪场切换</h3>
                <p className="text-xs text-[#f4f7fb]/55 mt-0.5">
                  太舞已完成真实 DEM 3D 精模，其余 7 座支持标准雪道预览开滑
                </p>
              </div>
              <button
                onClick={() => setShowOtherResortsModal(false)}
                className="p-1.5 rounded-full hover:bg-white/10 text-[#f4f7fb]/60"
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
                        ? 'bg-[#ffd08a]/12 border-[#ffd08a]/75'
                        : 'bg-white/[0.03] border-white/12 hover:border-white/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-editorial text-sm text-[#f4f7fb]">{r.name}</span>
                      {isTw ? (
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full border border-[#ffd08a]/65 bg-[#ffd08a]/15 text-[#ffd08a]">
                          真实DEM 3D精模
                        </span>
                      ) : (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/[0.06] text-[#f4f7fb]/60">
                          标准模式
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-display text-[#f4f7fb]/55 mt-1">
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
