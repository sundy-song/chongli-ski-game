import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Compass,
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
import { ThaiwooRunScene } from '../three/ThaiwooRunScene';
import { useGameStore } from '../../store/useGameStore';
import { getResortAndTrail } from '../../data/catalog';
import { getCharacterById } from '../../data/characters';
import {
  COMPILED_TRAILS,
  DIFFICULTY_COLOR,
  GRID,
  GRID_SPAN_X,
  GRID_SPAN_Z,
} from '../../three/thaiwooTerrain';
import {
  ALPINE_TECHNIQUES,
  cycleTechnique,
  techniqueFromKey,
  type AlpineTechnique,
} from '../../three/alpineSki';
import {
  createMindState,
  loadMind,
  MIND_STAGES,
  saveMind,
} from '../../three/alpineMindset';
import { PauseSheet } from './PauseSheet';

/** Live SVG Mini-Radar of all 22 Thaiwoo runs + real-time skier dot */
const ThaiwooMiniRadar: React.FC<{
  selectedTrailId: string;
  mapU?: number;
  mapV?: number;
}> = ({ selectedTrailId, mapU = 0.5, mapV = 0.3 }) => {
  const paths = useMemo(() => {
    return COMPILED_TRAILS.map((ct) => {
      const d = ct.samples
        .map((s, idx) => {
          const px = ((s.x - GRID.minX) / GRID_SPAN_X) * 100;
          const py = ((s.z - GRID.minZ) / GRID_SPAN_Z) * 100;
          return `${idx === 0 ? 'M' : 'L'}${px.toFixed(1)},${py.toFixed(1)}`;
        })
        .join(' ');
      return {
        id: ct.data.id,
        d,
        color: DIFFICULTY_COLOR[ct.data.difficulty],
        isExpert: ct.data.difficulty === 'expert',
        selected: ct.data.id === selectedTrailId,
      };
    });
  }, [selectedTrailId]);

  const dotX = Math.max(4, Math.min(96, mapU * 100));
  const dotY = Math.max(4, Math.min(96, mapV * 100));

  return (
    <div className="w-24 h-28 sm:w-28 sm:h-32 rounded-2xl bg-white/82 backdrop-blur-md border border-white/95 shadow-lg p-1.5 flex flex-col">
      <div className="text-[9px] font-extrabold text-slate-600 text-center leading-none mb-1">
        太舞实时雪道雷达
      </div>
      <svg viewBox="0 0 100 100" className="w-full flex-1 rounded-xl bg-sky-50/90">
        {paths.map((p) => (
          <path
            key={p.id}
            d={p.d}
            fill="none"
            stroke={p.selected ? '#f59e0b' : p.color}
            strokeOpacity={p.selected ? 1 : p.isExpert ? 0.72 : 0.48}
            strokeWidth={p.selected ? 3.2 : p.isExpert ? 1.8 : 1.3}
            strokeDasharray={p.isExpert && !p.selected ? '3 1.5' : undefined}
            strokeLinecap="round"
          />
        ))}
        <text x="64" y="16" fontSize="6" fontWeight="bold" fill="#0369a1">2160</text>
        <text x="58" y="88" fontSize="5.5" fontWeight="bold" fill="#64748b">雪滩</text>
        {/* Live Skier Dot */}
        <circle cx={dotX} cy={dotY} r="6.5" fill="#ef4444" fillOpacity="0.25" />
        <circle cx={dotX} cy={dotY} r="3.4" fill="#ef4444" stroke="#ffffff" strokeWidth="1.2" />
      </svg>
    </div>
  );
};

const MindCurve: React.FC<{ index: number; voice?: string; onReset: () => void }> = ({
  index,
  voice,
  onReset,
}) => {
  const stage = MIND_STAGES[index] ?? MIND_STAGES[0];
  const plot = MIND_STAGES.map((item) => ({
    x: 8 + item.cognition * 0.84,
    y: 90 - item.confidence * 0.78,
  }));
  const line = plot.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  return (
    <div className="pointer-events-auto self-start flex items-center gap-2 pl-2 pr-1.5 py-1 rounded-sm bg-black/40 border border-[#d7b56a]/40 backdrop-blur-md max-w-[min(100%,28rem)] text-[#f7f3ea]">
      <svg viewBox="0 0 100 100" className="w-28 h-14 shrink-0" aria-label="自信对认知">
        <path d={line} fill="none" stroke="#94a3b8" strokeWidth="2.4" strokeLinejoin="round" />
        {plot.map((p, i) => (
          <circle
            key={MIND_STAGES[i].id}
            cx={p.x}
            cy={p.y}
            r={i === index ? 4.4 : 2}
            fill={i === index ? '#f4e7c8' : i < index ? '#d7b56a' : '#94a3b8'}
          />
        ))}
      </svg>
      <div className="min-w-0 leading-tight">
        <div className="text-[11px] font-extrabold text-[#f7f3ea]">
          {stage.title}
          <span className="ml-1.5 font-bold text-[#d7b56a]">自信 {stage.confidence}</span>
        </div>
        <div className="text-[11px] font-semibold text-white/70 truncate">{voice || stage.voice}</div>
      </div>
      <button
        onClick={onReset}
        className="shrink-0 px-2 py-1 text-[10px] font-extrabold text-[#f4e7c8]"
      >
        重走
      </button>
    </div>
  );
};

export const PlayOverlay: React.FC = () => {
  const selectedResortId = useGameStore((s) => s.selectedResortId);
  const selectedTrailId = useGameStore((s) => s.selectedTrailId);
  const profile = useGameStore((s) => s.profile);
  const setView = useGameStore((s) => s.setView);
  const selectResortTrail = useGameStore((s) => s.selectResortTrail);
  const lastRunResult = useGameStore((s) => s.lastRunResult);
  const setLastRunResult = useGameStore((s) => s.setLastRunResult);
  const getEquippedItems = useGameStore((s) => s.getEquippedItems);

  const isThaiwoo = selectedResortId === 'thaiwoo';
  const activeCharacter = useMemo(
    () => getCharacterById(profile.characterId),
    [profile.characterId]
  );

  const { resort, trail } = useMemo(
    () => getResortAndTrail(selectedResortId, selectedTrailId),
    [selectedResortId, selectedTrailId]
  );

  const cameraMode = useGameStore((s) => s.cameraMode);
  const setCameraMode = useGameStore((s) => s.setCameraMode);
  const [paused, setPaused] = useState(false);
  const [runNonce, setRunNonce] = useState(0);
  const [technique, setTechnique] = useState<AlpineTechnique>(
    () => MIND_STAGES[loadMind().index]?.suggest ?? 'snowplow'
  );
  const [steerUiOffset, setSteerUiOffset] = useState(0); // -1..1 visual feedback for touch pad
  const [pressureOffset, setPressureOffset] = useState(0);
  const padRef = useRef<HTMLDivElement | null>(null);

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
    currentTrailName: `${trail.code ? `${trail.code} ` : ''}${trail.name}`,
  });

  const controlInputRef = useRef({
    left: false,
    right: false,
    steerAxis: 0,
    tuck: false,
    brake: false,
    jumpQueued: false,
    technique: (MIND_STAGES[loadMind().index]?.suggest ?? 'snowplow') as AlpineTechnique,
    mind: loadMind(),
    paused: false,
  });

  const chooseTechnique = (next: AlpineTechnique) => {
    controlInputRef.current.technique = next;
    setTechnique(next);
  };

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
      if (e.key === 'Escape') {
        setPaused((prev) => {
          controlInputRef.current.paused = !prev;
          return !prev;
        });
        return;
      }
      if (controlInputRef.current.paused) return;
      if (k === 'c') setCameraMode(useGameStore.getState().cameraMode === 'first' ? 'chase' : 'first');
      const keyed = techniqueFromKey(k);
      if (keyed && profile.discipline === 'ski') {
        controlInputRef.current.technique = keyed;
        setTechnique(keyed);
      }
      if ((k === 'q' || k === 'e') && profile.discipline === 'ski') {
        const next = cycleTechnique(controlInputRef.current.technique, k === 'e' ? 1 : -1);
        controlInputRef.current.technique = next;
        setTechnique(next);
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
  }, [profile.discipline, setCameraMode]);

  const updateAnalogSteer = (clientX: number, clientY?: number) => {
    if (!padRef.current) return;
    const rect = padRef.current.getBoundingClientRect();
    const norm = ((clientX - rect.left) / rect.width) * 2 - 1;
    const clamped = Math.max(-1, Math.min(1, norm));
    controlInputRef.current.steerAxis = -clamped;
    setSteerUiOffset(clamped);
    if (clientY == null) return;
    const ny = Math.max(-1, Math.min(1, ((clientY - rect.top) / rect.height) * 2 - 1));
    controlInputRef.current.tuck = ny < -0.3;
    controlInputRef.current.brake = ny > 0.3;
    setPressureOffset(ny);
  };

  const resetAnalogSteer = () => {
    controlInputRef.current.steerAxis = 0;
    controlInputRef.current.tuck = false;
    controlInputRef.current.brake = false;
    setSteerUiOffset(0);
    setPressureOffset(0);
  };

  const handleRestart = () => {
    setLastRunResult(null);
    setRunNonce((n) => n + 1);
  };

  const progressPct = Math.min(
    100,
    Math.round((hud.distanceM / Math.max(1, hud.totalLengthM)) * 100)
  );
  const peakAlt = useRef(0);
  useEffect(() => {
    peakAlt.current = 0;
  }, [runNonce, selectedTrailId]);
  if (hud.altitudeM > peakAlt.current) peakAlt.current = hud.altitudeM;
  const dropM = Math.max(0, Math.round(peakAlt.current - hud.altitudeM));
  const clock = `${Math.floor(hud.elapsedSec / 60)}:${String(Math.floor(hud.elapsedSec % 60)).padStart(2, '0')}`;
  const hint =
    hud.speedKmh < 14
      ? '前压，板刃陷进松雪'
      : hud.mindVoice || hud.noticeText || '顺着太舞的坡落下';
  const equipped = getEquippedItems();

  return (
    <div className="relative w-full h-full bg-[#cfe4fc] overflow-hidden select-none touch-none">
      {isThaiwoo ? (
        <ThaiwooRunScene
          trailId={selectedTrailId}
          cameraMode={cameraMode}
          runNonce={runNonce}
          controlInputRef={controlInputRef}
          onHudUpdate={setHud}
          onFinish={(res) => setLastRunResult(res)}
        />
      ) : (
        <ChongliRunScene
          firstPerson={cameraMode === 'first'}
          runNonce={runNonce}
          controlInputRef={controlInputRef}
          onHudUpdate={setHud}
          onFinish={(res) => setLastRunResult(res)}
        />
      )}

      <div className="absolute top-4 left-4 z-10 text-[#f7f3ea] drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]">
        <div className="text-[10px] tracking-[0.35em] text-[#e7d7b0]">
          {isThaiwoo ? '太舞' : resort.name} · {hud.currentTrailName ?? trail.name}
        </div>
        <div className="text-5xl font-serif leading-none mt-1">
          {hud.speedKmh}
          <span className="ml-1 text-sm tracking-[0.2em]">km/h</span>
        </div>
        <div className="mt-1 text-xs tracking-[0.2em] text-white/80">落差 {dropM} m</div>
      </div>
      <div className="absolute top-4 right-4 z-10 text-right text-[#f7f3ea]">
        <div className="text-2xl font-serif tabular-nums">{clock}</div>
        <div className="text-[11px] tracking-[0.28em] text-[#e7d7b0]">晴 · 松雪</div>
        <button
          onClick={() => {
            controlInputRef.current.paused = true;
            setPaused(true);
          }}
          className="mt-2 border border-[#d7b56a]/70 px-3 py-1 text-[11px] tracking-[0.25em]"
        >
          暂停
        </button>
      </div>
      <div className="absolute top-1/3 left-4 z-10 max-w-[11rem] text-sm font-serif text-white/90 drop-shadow">
        {hint}
      </div>

      {/* Center Live Event Toast */}
      {hud.noticeText && !lastRunResult && (
        <div className="absolute top-16 sm:top-20 left-1/2 -translate-x-1/2 z-10 px-4 py-1.5 rounded-full bg-slate-900/85 text-white font-bold text-xs shadow-lg backdrop-blur max-w-[88vw] truncate">
          {hud.noticeText}
        </div>
      )}

      {/* ====== BOTTOM TELEMETRY & THREE-DEVICE CONTROLS ====== */}
      <div className="absolute bottom-3 sm:bottom-4 left-3 right-3 sm:left-4 sm:right-4 z-10 flex flex-col gap-2.5 pointer-events-none">
        {profile.discipline === 'ski' && (
          <MindCurve
            index={hud.mindIndex ?? controlInputRef.current.mind?.index ?? 0}
            voice={hud.mindVoice ?? controlInputRef.current.mind?.voice}
            onReset={() => {
              const fresh = createMindState(0);
              controlInputRef.current.mind = fresh;
              saveMind(fresh);
              chooseTechnique('snowplow');
            }}
          />
        )}
        {profile.discipline === 'ski' && (
          <div className="pointer-events-auto flex gap-1 overflow-x-auto pb-0.5">
            {ALPINE_TECHNIQUES.map((item) => {
              const active = (hud.techniqueId ?? technique) === item.id;
              const suggested =
                MIND_STAGES[hud.mindIndex ?? controlInputRef.current.mind?.index ?? 0]?.suggest ===
                item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => chooseTechnique(item.id)}
                  title={item.hint}
                  className={`shrink-0 px-2.5 py-1.5 rounded-xl border text-[11px] font-extrabold shadow ${
                    active
                      ? 'bg-[#d7b56a] text-slate-900 border-[#d7b56a]'
                      : suggested
                        ? 'bg-black/50 text-[#f4e7c8] border-[#d7b56a]'
                        : 'bg-black/35 text-white/80 border-white/20'
                  }`}
                >
                  {item.key} {item.label}
                </button>
              );
            })}
          </div>
        )}
        {/* Touch Split Controls (Active on Mobile & Tablet, also clickable on Desktop) */}
        <div className="flex items-end justify-between gap-3">
          {/* Left-Bottom: Smooth Drag/Tap Carve Steering Pad */}
          <div
            ref={padRef}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              updateAnalogSteer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (e.buttons > 0 || e.pointerType === 'touch') {
                updateAnalogSteer(e.clientX, e.clientY);
              }
            }}
            onPointerUp={resetAnalogSteer}
            onPointerCancel={resetAnalogSteer}
            className="pointer-events-auto relative w-36 h-28 rounded-full border border-[#d7b56a]/70 bg-black/30 backdrop-blur-md flex items-center justify-center cursor-pointer select-none touch-none"
          >
            <span className="absolute top-2 text-[10px] tracking-[0.2em] text-[#f4e7c8]">前压</span>
            <span className="absolute bottom-2 text-[10px] tracking-[0.2em] text-[#f4e7c8]">后压</span>
            <div
              className="w-5 h-5 rounded-full bg-[#f4e7c8] shadow"
              style={{ transform: `translate(${steerUiOffset * 22}px, ${pressureOffset * 28}px)` }}
            />
          </div>

          {/* Center Desktop Compact Telemetry Pill */}
          <div className="hidden md:flex items-center gap-3 px-4 py-2 rounded-sm bg-black/35 border border-white/15 backdrop-blur-md text-[#f7f3ea]">
            <div className="pr-3 border-r border-white/15">
              <div className="text-[10px] text-white/60 flex items-center gap-1 font-semibold">
                <Gauge className="w-3 h-3 text-[#d7b56a]" /> 时速
              </div>
              <div className="text-xl font-black text-white leading-tight">
                {hud.speedKmh} <span className="text-[11px] font-semibold text-white/60">km/h</span>
              </div>
              {hud.surfaceLabel && (
                <div className="text-[10px] font-bold text-[#d7b56a]">{hud.surfaceLabel}</div>
              )}
            </div>
            <div className="pr-3 border-r border-white/15">
              <div className="text-[10px] text-white/60 flex items-center gap-1 font-semibold">
                <Mountain className="w-3 h-3 text-[#d7b56a]" /> 海拔
              </div>
              <div className="text-base font-extrabold text-white">{hud.altitudeM}m</div>
            </div>
            <div className="pr-3 border-r border-white/15">
              <div className="text-[10px] text-white/60 flex items-center gap-1 font-semibold">
                <Flag className="w-3 h-3 text-[#d7b56a]" /> 进度
              </div>
              <div className="text-base font-extrabold text-white">{progressPct}%</div>
            </div>
            <div className="pr-3 border-r border-white/15">
              <div className="text-[10px] text-white/60 flex items-center gap-1 font-semibold">
                <Timer className="w-3 h-3 text-[#d7b56a]" /> 用时
              </div>
              <div className="text-base font-extrabold text-white">{hud.elapsedSec.toFixed(1)}s</div>
            </div>
            <div>
              <div className="text-[10px] text-white/60 flex items-center gap-1 font-semibold">
                <Trophy className="w-3 h-3 text-[#d7b56a]" /> 风格分
              </div>
              <div className="text-base font-extrabold text-[#f4e7c8]">{hud.styleScore}</div>
            </div>
          </div>

          {/* Right-Bottom: Jump / Tuck / Brake Action Cluster */}
          <div className="pointer-events-auto flex items-center gap-2">
            <div className="flex flex-col gap-1.5">
              <button
                onPointerDown={() => (controlInputRef.current.tuck = true)}
                onPointerUp={() => (controlInputRef.current.tuck = false)}
                onPointerLeave={() => (controlInputRef.current.tuck = false)}
                className="px-3 py-1.5 border border-[#d7b56a]/70 bg-black/35 text-[11px] tracking-[0.2em] text-[#f4e7c8]"
              >
                加速
              </button>
              <button
                onPointerDown={() => (controlInputRef.current.brake = true)}
                onPointerUp={() => (controlInputRef.current.brake = false)}
                onPointerLeave={() => (controlInputRef.current.brake = false)}
                className="px-3 py-1.5 border border-white/25 bg-black/35 text-[11px] tracking-[0.2em] text-white/80"
              >
                后压
              </button>
            </div>

            <button
              onPointerDown={() => (controlInputRef.current.jumpQueued = true)}
              className="w-16 h-16 rounded-full border border-[#d7b56a] bg-black/40 text-[#f4e7c8] text-xs tracking-[0.2em] flex flex-col items-center justify-center"
            >
              <span>跳</span>
            </button>
          </div>
        </div>

        {/* Mobile Compact Telemetry Bar */}
        <div className="md:hidden flex items-center justify-between px-3 py-1.5 rounded-2xl bg-white/82 backdrop-blur-md border border-white shadow-sm text-[11px] font-bold">
          <span className="text-slate-900">
            {hud.speedKmh} km/h
            {hud.techniqueLabel ? ` · ${hud.techniqueLabel}` : ''}
            {hud.surfaceLabel ? ` · ${hud.surfaceLabel}` : ''}
          </span>
          <span className="text-emerald-700">{hud.altitudeM}m</span>
          <span className="text-sky-600">进度 {progressPct}%</span>
          <span className="text-amber-600">{hud.styleScore} 分</span>
        </div>
      </div>

      <PauseSheet
        open={paused}
        onClose={() => {
          controlInputRef.current.paused = false;
          setPaused(false);
        }}
        onContinue={() => {
          controlInputRef.current.paused = false;
          setPaused(false);
        }}
        onChallenge={() => {
          selectResortTrail('thaiwoo', 'tw-4a-lunba');
          controlInputRef.current.paused = false;
          setPaused(false);
          handleRestart();
        }}
        onPhoto={() => {
          const canvas = document.querySelector('canvas');
          if (!(canvas instanceof HTMLCanvasElement)) return;
          const link = document.createElement('a');
          link.href = canvas.toDataURL('image/png');
          link.download = 'thaiwoo.png';
          link.click();
        }}
        onSummit={() => {
          controlInputRef.current.paused = false;
          setPaused(false);
          handleRestart();
        }}
        onShare={() => {
          void navigator.clipboard?.writeText(window.location.href);
        }}
        onMenu={() => {
          controlInputRef.current.paused = false;
          setPaused(false);
          setView('menu');
        }}
      />

      {/* ====== FINISH RESULT CARD MODAL ====== */}
      {lastRunResult && (
        <div className="fixed inset-0 z-40 bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center gap-2 text-sky-600 text-xs font-extrabold tracking-wider">
              <Trophy className="w-4 h-4 text-amber-500" />
              <span>THAIWOO RUN COMPLETE // 实景滑行战绩</span>
            </div>

            <h2 className="text-2xl font-black text-slate-900 mt-1.5">
              {lastRunResult.resortName} · {lastRunResult.trailName}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {activeCharacter.name} ({activeCharacter.mbti}) · {profile.heightCm}cm ·{' '}
              {profile.discipline === 'snowboard' ? '单板' : '双板'} ·{' '}
              {equipped
                .slice(0, 3)
                .map((e) => e.brand)
                .join(' / ')}
            </p>

            <div className="grid grid-cols-2 gap-3 mt-5">
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="text-[11px] text-slate-400">实测雪道长度</div>
                <div className="text-xl font-extrabold text-slate-900">
                  {lastRunResult.distanceM} m
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="text-[11px] text-slate-400">最高时速</div>
                <div className="text-xl font-extrabold text-sky-600">
                  {lastRunResult.topSpeedKmh} km/h
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="text-[11px] text-slate-400">完赛用时</div>
                <div className="text-xl font-extrabold text-slate-900">
                  {lastRunResult.elapsedSec} s
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="text-[11px] text-slate-400">
                  总风格分（炫技 {lastRunResult.tricksLanded} 次）
                </div>
                <div className="text-xl font-extrabold text-amber-600">
                  {lastRunResult.styleScore}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2 mt-6">
              <button
                onClick={handleRestart}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-sky-500/20 transition"
              >
                <RotateCcw className="w-4 h-4" />
                再刷一趟 {lastRunResult.trailName}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setView('resorts')}
                  className="py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <Mountain className="w-3.5 h-3.5 text-sky-600" />
                  回山图换雪道
                </button>
                <button
                  onClick={() => setView('outfit')}
                  className="py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <Shirt className="w-3.5 h-3.5 text-amber-500" />
                  换盲盒角色/装备
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
