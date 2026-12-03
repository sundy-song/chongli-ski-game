import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  Flag,
  Gauge,
  Mountain,
  RotateCcw,
  Shirt,
  Timer,
  Trophy,
} from 'lucide-react';
import { ChongliRunScene, type LiveHudState } from '../three/ChongliRunScene';
import { useGameStore } from '../../store/useGameStore';
import { getResortAndTrail } from '../../data/catalog';

export const PlayOverlay: React.FC = () => {
  const selectedResortId = useGameStore((s) => s.selectedResortId);
  const selectedTrailId = useGameStore((s) => s.selectedTrailId);
  const profile = useGameStore((s) => s.profile);
  const setView = useGameStore((s) => s.setView);
  const lastRunResult = useGameStore((s) => s.lastRunResult);
  const setLastRunResult = useGameStore((s) => s.setLastRunResult);
  const getEquippedItems = useGameStore((s) => s.getEquippedItems);

  const { resort, trail } = useMemo(
    () => getResortAndTrail(selectedResortId, selectedTrailId),
    [selectedResortId, selectedTrailId]
  );

  const [firstPerson, setFirstPerson] = useState(false);
  const [runNonce, setRunNonce] = useState(0);
  const [hud, setHud] = useState<LiveHudState>({
    speedKmh: 0,
    distanceM: 0,
    totalLengthM: trail.lengthM,
    altitudeM: trail.topAltitudeM ?? resort.maxAltitudeM,
    elapsedSec: 0,
    styleScore: 0,
    tricksLanded: 0,
    airborne: false,
    noticeText: `准备出发！${resort.name} · ${trail.name}`,
  });

  const controlInputRef = useRef({
    left: false,
    right: false,
    tuck: false,
    brake: false,
    jumpQueued: false,
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'a' || e.key === 'ArrowLeft') controlInputRef.current.left = true;
      if (k === 'd' || e.key === 'ArrowRight') controlInputRef.current.right = true;
      if (k === 'w' || e.key === 'ArrowUp') controlInputRef.current.tuck = true;
      if (k === 's' || e.key === 'ArrowDown') controlInputRef.current.brake = true;
      if (e.code === 'Space') {
        e.preventDefault();
        controlInputRef.current.jumpQueued = true;
      }
      if (k === 'c') {
        setFirstPerson((prev) => !prev);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'a' || e.key === 'ArrowLeft') controlInputRef.current.left = false;
      if (k === 'd' || e.key === 'ArrowRight') controlInputRef.current.right = false;
      if (k === 'w' || e.key === 'ArrowUp') controlInputRef.current.tuck = false;
      if (k === 's' || e.key === 'ArrowDown') controlInputRef.current.brake = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const handleRestart = () => {
    setLastRunResult(null);
    setRunNonce((n) => n + 1);
  };

  const progressPct = Math.min(100, Math.round((hud.distanceM / Math.max(1, hud.totalLengthM)) * 100));
  const equipped = getEquippedItems();

  return (
    <div className="relative w-full h-full bg-slate-950 overflow-hidden select-none">
      <ChongliRunScene
        firstPerson={firstPerson}
        runNonce={runNonce}
        controlInputRef={controlInputRef}
        onHudUpdate={setHud}
        onFinish={(res) => setLastRunResult(res)}
      />

      {/* Top Left Trail Badge + Navigation */}
      <div className="absolute top-4 left-4 z-10 flex flex-wrap items-center gap-2">
        <button
          onClick={() => setView('resorts')}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-950/75 hover:bg-slate-900 border border-white/15 backdrop-blur text-xs font-semibold text-slate-100 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          换崇礼雪道
        </button>

        <div className="px-3.5 py-2 rounded-xl bg-slate-950/70 border border-white/15 backdrop-blur">
          <div className="text-[10px] text-sky-400 font-bold tracking-wide">
            {resort.name} · {profile.discipline === 'snowboard' ? '单板' : '双板'}
          </div>
          <div className="text-sm font-extrabold text-white">
            {trail.code ? `${trail.code} ` : ''}
            {trail.name} ({trail.avgSlopeDeg}°)
          </div>
        </div>
      </div>

      {/* Top Right Action Buttons */}
      <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
        <button
          onClick={() => setFirstPerson((v) => !v)}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-950/75 hover:bg-slate-900 border border-white/15 backdrop-blur text-xs font-semibold text-slate-100 transition"
        >
          <Eye className="w-3.5 h-3.5 text-sky-400" />
          {firstPerson ? '切第三人称 (C)' : '雪镜第一视角 (C)'}
        </button>
        <button
          onClick={handleRestart}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-950/75 hover:bg-slate-900 border border-white/15 backdrop-blur text-xs font-semibold text-slate-100 transition"
        >
          <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
          重滑
        </button>
      </div>

      {/* Center Live Notice Toast */}
      {hud.noticeText && !lastRunResult && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-10 px-4 py-2 rounded-full bg-sky-500/90 text-slate-950 font-extrabold text-xs sm:text-sm shadow-xl backdrop-blur animate-pulse">
          {hud.noticeText}
        </div>
      )}

      {/* Bottom HUD Bar */}
      <div className="absolute bottom-4 left-4 right-4 z-10 flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-3 pointer-events-none">
        {/* Telemetry Metrics */}
        <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-slate-950/80 border border-white/15 backdrop-blur">
          <div className="px-3 border-r border-slate-800">
            <div className="text-[10px] text-slate-400 flex items-center gap-1">
              <Gauge className="w-3 h-3 text-sky-400" /> 实时时速
            </div>
            <div className="text-2xl font-black text-white leading-tight">
              {hud.speedKmh} <span className="text-xs font-medium text-slate-400">km/h</span>
            </div>
          </div>

          <div className="px-3 border-r border-slate-800">
            <div className="text-[10px] text-slate-400 flex items-center gap-1">
              <Mountain className="w-3 h-3 text-emerald-400" /> 当前海拔
            </div>
            <div className="text-lg font-extrabold text-slate-100">{hud.altitudeM}m</div>
          </div>

          <div className="px-3 border-r border-slate-800">
            <div className="text-[10px] text-slate-400 flex items-center gap-1">
              <Timer className="w-3 h-3 text-amber-400" /> 用时
            </div>
            <div className="text-lg font-extrabold text-slate-100">
              {hud.elapsedSec.toFixed(1)}s
            </div>
          </div>

          <div className="px-3">
            <div className="text-[10px] text-slate-400 flex items-center gap-1">
              <Trophy className="w-3 h-3 text-amber-400" /> 风格分
            </div>
            <div className="text-lg font-extrabold text-amber-400">{hud.styleScore}</div>
          </div>
        </div>

        {/* Trail Progress & Controls Legend */}
        <div className="flex flex-col items-end gap-2">
          <div className="w-full sm:w-64 p-2.5 rounded-xl bg-slate-950/80 border border-white/15 backdrop-blur">
            <div className="flex items-center justify-between text-[11px] mb-1.5">
              <span className="text-slate-300 flex items-center gap-1 font-semibold">
                <Flag className="w-3 h-3 text-sky-400" />
                雪道进度 {progressPct}%
              </span>
              <span className="text-slate-400">
                {hud.distanceM}m / {hud.totalLengthM}m
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-sky-400 to-amber-400 transition-all duration-100"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Interactive Touch/Click Buttons + Keyboard Hint */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              onPointerDown={() => (controlInputRef.current.left = true)}
              onPointerUp={() => (controlInputRef.current.left = false)}
              onPointerLeave={() => (controlInputRef.current.left = false)}
              className="px-3 py-2 rounded-xl bg-slate-900/85 border border-white/15 text-xs font-bold text-white active:bg-sky-500 active:text-slate-950"
            >
              ← 左转 (A)
            </button>
            <button
              onPointerDown={() => (controlInputRef.current.tuck = true)}
              onPointerUp={() => (controlInputRef.current.tuck = false)}
              onPointerLeave={() => (controlInputRef.current.tuck = false)}
              className="px-3 py-2 rounded-xl bg-slate-900/85 border border-white/15 text-xs font-bold text-amber-300 active:bg-amber-400 active:text-slate-950"
            >
              加速俯冲 (W)
            </button>
            <button
              onPointerDown={() => (controlInputRef.current.jumpQueued = true)}
              className="px-3 py-2 rounded-xl bg-sky-500/90 text-xs font-extrabold text-slate-950 active:bg-sky-300"
            >
              起跳炫技 (Space)
            </button>
            <button
              onPointerDown={() => (controlInputRef.current.right = true)}
              onPointerUp={() => (controlInputRef.current.right = false)}
              onPointerLeave={() => (controlInputRef.current.right = false)}
              className="px-3 py-2 rounded-xl bg-slate-900/85 border border-white/15 text-xs font-bold text-white active:bg-sky-500 active:text-slate-950"
            >
              右转 (D) →
            </button>
          </div>
        </div>
      </div>

      {/* ====== FINISH RESULT CARD MODAL ====== */}
      {lastRunResult && (
        <div className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-sky-400/40 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center gap-2 text-sky-400 text-xs font-bold tracking-wider">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>CHONGLI RUN COMPLETE // 崇礼滑行战绩卡</span>
            </div>

            <h2 className="text-2xl font-black text-white mt-2">
              {lastRunResult.resortName} · {lastRunResult.trailName}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {profile.gender === 'female' ? '女' : '男'} · {profile.heightCm}cm ·{' '}
              {profile.discipline === 'snowboard' ? '单板' : '双板'} · 穿戴{' '}
              {equipped
                .slice(0, 3)
                .map((e) => e.brand)
                .join(' / ')}
            </p>

            <div className="grid grid-cols-2 gap-3 mt-5">
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                <div className="text-[11px] text-slate-400">滑行距离</div>
                <div className="text-xl font-extrabold text-white">
                  {lastRunResult.distanceM} m
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                <div className="text-[11px] text-slate-400">最高时速</div>
                <div className="text-xl font-extrabold text-sky-400">
                  {lastRunResult.topSpeedKmh} km/h
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                <div className="text-[11px] text-slate-400">完赛用时</div>
                <div className="text-xl font-extrabold text-white">
                  {lastRunResult.elapsedSec} s
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                <div className="text-[11px] text-slate-400">总风格分（炫技 {lastRunResult.tricksLanded} 次）</div>
                <div className="text-xl font-extrabold text-amber-400">
                  {lastRunResult.styleScore}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2 mt-6">
              <button
                onClick={handleRestart}
                className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition"
              >
                <RotateCcw className="w-4 h-4" />
                再刷一趟 {lastRunResult.trailName}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setView('resorts')}
                  className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <Mountain className="w-3.5 h-3.5 text-sky-400" />
                  换崇礼其他雪道
                </button>
                <button
                  onClick={() => setView('outfit')}
                  className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <Shirt className="w-3.5 h-3.5 text-amber-400" />
                  回去换穿搭/导出
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
