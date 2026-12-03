import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Flame,
  MapPin,
  Moon,
  Mountain,
  Play,
  Ruler,
  TrendingDown,
} from 'lucide-react';
import { chongliResortsData } from '../../data/catalog';
import { useGameStore } from '../../store/useGameStore';
import type { TrailDifficulty } from '../../types';

const DIFFICULTY_META: Record<
  TrailDifficulty,
  { label: string; color: string; dot: string }
> = {
  beginner: {
    label: '初级绿道',
    color: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    dot: 'bg-emerald-400',
  },
  intermediate: {
    label: '中级蓝道',
    color: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
    dot: 'bg-sky-400',
  },
  advanced: {
    label: '高级红道',
    color: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
    dot: 'bg-rose-500',
  },
  expert: {
    label: '专家黑道',
    color: 'bg-zinc-800 text-zinc-100 border-zinc-500',
    dot: 'bg-zinc-200',
  },
  park: {
    label: '公园/野雪',
    color: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    dot: 'bg-amber-400',
  },
};

const FEATURE_LABELS: Record<string, string> = {
  groomed: '机压平整',
  wide_cruiser: '宽阔畅滑',
  steep_pitch: '刺激陡坡',
  moguls: '蘑菇雪包',
  trees_glade: '白桦树林',
  terrain_park: '地形公园',
  halfpipe: '冬奥 U 池',
  fis_racing: 'FIS 认证',
  overpass: '雪道立交桥',
  night_lit: '夜场灯光',
};

export const ResortSelector: React.FC = () => {
  const selectedResortId = useGameStore((s) => s.selectedResortId);
  const selectedTrailId = useGameStore((s) => s.selectedTrailId);
  const selectResortTrail = useGameStore((s) => s.selectResortTrail);
  const setView = useGameStore((s) => s.setView);
  const setLastRunResult = useGameStore((s) => s.setLastRunResult);

  const [difficultyFilter, setDifficultyFilter] = useState<TrailDifficulty | 'all'>('all');

  const activeResort = useMemo(
    () =>
      chongliResortsData.resorts.find((r) => r.id === selectedResortId) ??
      chongliResortsData.resorts[0],
    [selectedResortId]
  );

  const filteredTrails = useMemo(() => {
    if (difficultyFilter === 'all') return activeResort.trails;
    return activeResort.trails.filter((t) => t.difficulty === difficultyFilter);
  }, [activeResort, difficultyFilter]);

  const handleLaunchTrail = (trailId: string) => {
    selectResortTrail(activeResort.id, trailId);
    setLastRunResult(null);
    setView('play');
  };

  return (
    <div className="flex flex-col lg:flex-row w-full h-full overflow-hidden bg-slate-950">
      {/* ====== LEFT RESORTS LIST ====== */}
      <aside className="w-full lg:w-[340px] h-[36vh] lg:h-full border-b lg:border-b-0 lg:border-r border-slate-800/80 flex flex-col bg-slate-950">
        <div className="p-4 border-b border-slate-800/80 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <Mountain className="w-4 h-4 text-sky-400" />
              张家口·崇礼八大雪场
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              已收录 {chongliResortsData.resorts.length} 座雪场 ·{' '}
              {chongliResortsData.resorts.reduce((s, r) => s + r.trails.length, 0)} 条真实雪道
            </p>
          </div>
          <button
            onClick={() => setView('outfit')}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            换装备
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {chongliResortsData.resorts.map((resort) => {
            const active = resort.id === activeResort.id;
            return (
              <button
                key={resort.id}
                onClick={() => {
                  selectResortTrail(resort.id, resort.trails[0].id);
                  setDifficultyFilter('all');
                }}
                className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                  active
                    ? 'bg-sky-500/15 border-sky-400 shadow-lg shadow-sky-500/10'
                    : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm text-slate-100">{resort.name}</span>
                  {resort.hasNightSkiing && (
                    <span className="flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 shrink-0">
                      <Moon className="w-2.5 h-2.5" />
                      夜场
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-1.5">
                  <span>最高 {resort.maxAltitudeM}m</span>
                  <span>·</span>
                  <span className="text-sky-300 font-medium">落差 {resort.verticalDropM}m</span>
                  <span>·</span>
                  <span>{resort.trails.length} 条雪道</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-1 truncate">
                  主题：{resort.namingTheme}
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* ====== RIGHT RESORT DETAIL & TRAILS ====== */}
      <main className="flex-1 h-[64vh] lg:h-full overflow-y-auto p-5 lg:p-7">
        {/* Resort Hero Header */}
        <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950/60 border border-slate-800 p-5 lg:p-6 mb-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-sky-400 font-medium">
                <MapPin className="w-3.5 h-3.5" />
                <span>{activeResort.location}</span>
                <span>·</span>
                <span>{activeResort.englishName}</span>
              </div>
              <h1 className="text-2xl lg:text-3xl font-extrabold text-white mt-1">
                {activeResort.name}
              </h1>
              <p className="text-sm text-slate-300 mt-2 max-w-2xl leading-relaxed">
                {activeResort.summary}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5 shrink-0">
              <div className="px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-center">
                <div className="text-[11px] text-slate-400">最高海拔</div>
                <div className="text-lg font-extrabold text-white">{activeResort.maxAltitudeM}m</div>
              </div>
              <div className="px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-center">
                <div className="text-[11px] text-slate-400">最大落差</div>
                <div className="text-lg font-extrabold text-sky-400">
                  {activeResort.verticalDropM}m
                </div>
              </div>
              <div className="px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-center">
                <div className="text-[11px] text-slate-400">官方总雪道</div>
                <div className="text-lg font-extrabold text-amber-400">
                  {activeResort.totalTrailsOfficial}条
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mt-4">
            {activeResort.highlights.map((h, i) => (
              <span
                key={i}
                className="text-xs px-3 py-1 rounded-full bg-white/5 border border-white/10 text-slate-200"
              >
                ✦ {h}
              </span>
            ))}
          </div>
        </div>

        {/* Difficulty Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setDifficultyFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                difficultyFilter === 'all'
                  ? 'bg-white text-slate-950 border-white'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
              }`}
            >
              全部雪道 ({activeResort.trails.length})
            </button>
            {(
              ['beginner', 'intermediate', 'advanced', 'expert', 'park'] as TrailDifficulty[]
            ).map((diff) => {
              const count = activeResort.trails.filter((t) => t.difficulty === diff).length;
              if (count === 0) return null;
              const meta = DIFFICULTY_META[diff];
              return (
                <button
                  key={diff}
                  onClick={() => setDifficultyFilter(diff)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                    difficultyFilter === diff
                      ? meta.color
                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
                  <span>
                    {meta.label} ({count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Trails Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 pb-8">
          {filteredTrails.map((trail) => {
            const meta = DIFFICULTY_META[trail.difficulty];
            const isSelected = trail.id === selectedTrailId;
            return (
              <div
                key={trail.id}
                onClick={() => selectResortTrail(activeResort.id, trail.id)}
                className={`rounded-2xl p-4 border flex flex-col justify-between transition cursor-pointer ${
                  isSelected
                    ? 'bg-slate-900 border-sky-400/90 shadow-lg shadow-sky-500/10'
                    : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        {trail.code && (
                          <span className="text-[11px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                            {trail.code}
                          </span>
                        )}
                        <h3 className="font-bold text-base text-white">{trail.name}</h3>
                      </div>
                      {trail.englishName && (
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {trail.englishName}
                        </div>
                      )}
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${meta.color}`}
                    >
                      {meta.label}
                    </span>
                  </div>

                  {/* Key Metrics */}
                  <div className="grid grid-cols-3 gap-2 mt-3.5 p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 text-center">
                    <div>
                      <div className="text-[10px] text-slate-500 flex items-center justify-center gap-0.5">
                        <Ruler className="w-2.5 h-2.5" /> 长度
                      </div>
                      <div className="text-xs font-bold text-slate-100 mt-0.5">
                        {trail.lengthM >= 1000
                          ? `${(trail.lengthM / 1000).toFixed(2)}km`
                          : `${trail.lengthM}m`}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 flex items-center justify-center gap-0.5">
                        <TrendingDown className="w-2.5 h-2.5" /> 平均/最大坡度
                      </div>
                      <div className="text-xs font-bold text-sky-300 mt-0.5">
                        {trail.avgSlopeDeg}°
                        {trail.maxSlopeDeg ? ` / ${trail.maxSlopeDeg}°` : ''}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 flex items-center justify-center gap-0.5">
                        <Flame className="w-2.5 h-2.5" /> 宽度
                      </div>
                      <div className="text-xs font-bold text-slate-100 mt-0.5">
                        {trail.avgWidthM ? `${trail.avgWidthM}m` : '标准'}
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-400 mt-3 leading-relaxed">
                    {trail.description}
                  </p>

                  {/* Features */}
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {trail.fisCertified && (
                      <span className="flex items-center gap-0.5 text-[10px] px-2 py-0.5 rounded bg-amber-400/15 text-amber-300 border border-amber-400/30 font-semibold">
                        <Award className="w-2.5 h-2.5" />
                        FIS 国际认证
                      </span>
                    )}
                    {trail.features.map((f) => (
                      <span
                        key={f}
                        className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300"
                      >
                        {FEATURE_LABELS[f] ?? f}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleLaunchTrail(trail.id);
                  }}
                  className="mt-4 w-full py-2.5 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  进入「{trail.name}」3D 开滑
                </button>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
};
