import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CloudSnow,
  Compass,
  Download,
  Eye,
  Mountain,
  RotateCcw,
  Route,
  Shirt,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getResortAndTrail } from '../../data/catalog';
import { getCharacterById } from '../../data/characters';
import { type RunResult, useGameStore } from '../../store/useGameStore';
import { SKY_THEMES, SKY_THEME_ORDER } from '../../three/alpine/skyThemes';
import {
  COMPILED_TRAILS,
  GRID,
  GRID_SPAN_X,
  GRID_SPAN_Z,
} from '../../three/thaiwooTerrain';
import type { CameraViewMode, SkyThemeId, WeatherMode } from '../../types';
import { downloadDataUrl } from '../../utils/posterExport';
import {
  generatePhotoSnapshotDataUrl,
  generateThaiwooRouteCardDataUrl,
} from '../../utils/routeCardExport';
import { ChongliRunScene, type LiveHudState, type PlayControlInput } from '../three/ChongliRunScene';
import { ThaiwooRunScene } from '../three/ThaiwooRunScene';
import { CarveControlDials } from './CarveControlDials';

const CAMERA_LABELS: Record<CameraViewMode, string> = {
  chase: '追随',
  low: '低角',
  fpv: '雪镜',
  tip: '板头',
};

const CAMERA_ORDER: CameraViewMode[] = ['chase', 'low', 'fpv', 'tip'];

const WEATHER_ORDER: WeatherMode[] = ['clear', 'light', 'heavy'];
const WEATHER_SHORT: Record<WeatherMode, string> = {
  clear: '晴',
  light: '微雪',
  heavy: '暴雪',
};

const DIFF_STROKE: Record<string, string> = {
  beginner: 'rgba(74, 222, 128, 0.55)',
  intermediate: 'rgba(96, 165, 250, 0.6)',
  advanced: 'rgba(203, 213, 225, 0.45)',
  expert: 'rgba(248, 113, 113, 0.55)',
  park: 'rgba(56, 189, 248, 0.58)',
};

const ThaiwooMiniRadar: React.FC<{
  selectedTrailId: string;
  mapU?: number;
  mapV?: number;
}> = ({ selectedTrailId, mapU = 0.5, mapV = 0.2 }) => {
  const paths = useMemo(() => {
    const W = 136;
    const H = 104;
    return COMPILED_TRAILS.map((ct) => {
      const d = ct.samples
        .map((s, i) => {
          const px = ((s.x - GRID.minX) / GRID_SPAN_X) * W;
          const py = ((s.z - GRID.minZ) / GRID_SPAN_Z) * H;
          return `${i === 0 ? 'M' : 'L'}${px.toFixed(1)},${py.toFixed(1)}`;
        })
        .join(' ');
      return {
        id: ct.data.id,
        d,
        color: DIFF_STROKE[ct.data.difficulty] ?? 'rgba(148,163,184,0.45)',
        isSelected: ct.data.id === selectedTrailId,
      };
    });
  }, [selectedTrailId]);

  const dotX = Math.max(4, Math.min(132, mapU * 136));
  const dotY = Math.max(4, Math.min(100, mapV * 104));

  return (
    <div className="hidden sm:block rounded-2xl bg-[#05080d]/80 backdrop-blur-xl border border-[#ffd08a]/25 p-2 shadow-2xl pointer-events-none">
      <div className="flex items-center justify-between text-[9px] tracking-[0.14em] uppercase text-[#ffd08a]/85 mb-1 px-0.5">
        <span>THAIWOO RADAR</span>
        <span className="text-slate-400">2160M</span>
      </div>
      <svg width={136} height={104} viewBox="0 0 136 104" className="block rounded-lg bg-[#080f1a]/85">
        {paths.map((p) => (
          <path
            key={p.id}
            d={p.d}
            fill="none"
            stroke={p.isSelected ? '#ffd08a' : p.color}
            strokeWidth={p.isSelected ? 2.4 : 1.05}
            strokeOpacity={p.isSelected ? 0.95 : 0.48}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
        <circle cx={dotX} cy={dotY} r={6} fill="#ffd08a" fillOpacity={0.28} />
        <circle cx={dotX} cy={dotY} r={3} fill="#ffd08a" stroke="#ffffff" strokeWidth={1.2} />
      </svg>
    </div>
  );
};

export const PlayOverlay: React.FC = () => {
  const profile = useGameStore((s) => s.profile);
  const selectedResortId = useGameStore((s) => s.selectedResortId);
  const selectedTrailId = useGameStore((s) => s.selectedTrailId);
  const skyTheme = useGameStore((s) => s.skyTheme);
  const autoTimeCycle = useGameStore((s) => s.autoTimeCycle);
  const weather = useGameStore((s) => s.weather);
  const cameraView = useGameStore((s) => s.cameraView);
  const audioEnabled = useGameStore((s) => s.audioEnabled);
  const photoMode = useGameStore((s) => s.photoMode);
  const lastRunResult = useGameStore((s) => s.lastRunResult);

  const setView = useGameStore((s) => s.setView);
  const setSkyTheme = useGameStore((s) => s.setSkyTheme);
  const setAutoTimeCycle = useGameStore((s) => s.setAutoTimeCycle);
  const setWeather = useGameStore((s) => s.setWeather);
  const setCameraView = useGameStore((s) => s.setCameraView);
  const toggleAudio = useGameStore((s) => s.toggleAudio);
  const setPhotoMode = useGameStore((s) => s.setPhotoMode);
  const setLastRunResult = useGameStore((s) => s.setLastRunResult);
  const getEquippedItems = useGameStore((s) => s.getEquippedItems);

  const { resort, trail } = getResortAndTrail(selectedResortId, selectedTrailId);
  const isThaiwoo = selectedResortId === 'thaiwoo';
  const activeCharacter = getCharacterById(profile.characterId);
  const equipped = getEquippedItems();

  const [runNonce, setRunNonce] = useState(1);
  const [skyMenuOpen, setSkyMenuOpen] = useState(false);
  const [routeCardPreviewResult, setRouteCardPreviewResult] = useState<RunResult | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);

  const [hud, setHud] = useState<LiveHudState>({
    speedKmh: 0,
    distanceM: 0,
    totalLengthM: trail.lengthM,
    altitudeM: trail.topAltitudeM ?? 2160,
    elapsedSec: 0,
    styleScore: 0,
    tricksLanded: 0,
    airborne: false,
    noticeText: `${resort.name} · ${trail.name}`,
    currentTrailName: `${trail.code ? `${trail.code} ` : ''}${trail.name}`,
    mapU: 0.5,
    mapV: 0.2,
    lensSplash: 0,
    skyLabel: SKY_THEMES[skyTheme]?.label,
    airTimeSec: 0,
    boardSlipDeg: 0,
    edgeAngleDeg: 0,
    comFwd: 0,
    comLat: 0,
    carveMode: 'straight',
    wedgeFactor: 0,
    outsideLoadPct: 50,
    outsideSki: 'both',
    backseatWarn: false,
    impactFlash: 0,
    crashCount: 0,
  });

  const controlInputRef = useRef<PlayControlInput>({
    left: false,
    right: false,
    steerAxis: undefined,
    tuck: false,
    brake: false,
    jumpQueued: false,
    dialActiveTurn: false,
    turnAxis: 0,
    weightFwd: 0,
    dialActiveEdge: false,
    edgeAxis: 0,
    edgeLeftKey: false,
    edgeRightKey: false,
  });

  const snapshotBuilderRef = useRef<(() => RunResult) | null>(null);
  const webglCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const startAltRef = useRef<number | null>(null);

  useEffect(() => {
    startAltRef.current = null;
  }, [runNonce, selectedTrailId]);

  const handleHudUpdate = useCallback((nextHud: LiveHudState) => {
    if (startAltRef.current === null && nextHud.altitudeM > 0) {
      startAltRef.current = nextHud.altitudeM;
    }
    setHud(nextHud);
  }, []);

  const handleRestart = useCallback(() => {
    setLastRunResult(null);
    setRouteCardPreviewResult(null);
    setPhotoPreviewUrl(null);
    setPhotoMode(false);
    setRunNonce((n) => n + 1);
  }, [setLastRunResult, setPhotoMode]);

  const cycleCamera = useCallback(() => {
    const idx = CAMERA_ORDER.indexOf(cameraView);
    const next = CAMERA_ORDER[(idx + 1) % CAMERA_ORDER.length];
    setCameraView(next);
  }, [cameraView, setCameraView]);

  const cycleWeather = useCallback(() => {
    const idx = WEATHER_ORDER.indexOf(weather);
    const next = WEATHER_ORDER[(idx + 1) % WEATHER_ORDER.length];
    setWeather(next);
  }, [weather, setWeather]);

  const openLiveRouteCard = useCallback(() => {
    if (lastRunResult) {
      setRouteCardPreviewResult(lastRunResult);
      return;
    }
    if (snapshotBuilderRef.current) {
      setRouteCardPreviewResult(snapshotBuilderRef.current());
      return;
    }
    // Fallback for legacy Chongli routes
    setRouteCardPreviewResult({
      resortName: resort.name,
      trailId: trail.id,
      trailCode: trail.code,
      trailName: trail.name,
      trailDifficulty: trail.difficulty,
      distanceM: hud.distanceM,
      elapsedSec: hud.elapsedSec,
      topSpeedKmh: Math.max(hud.speedKmh, 42),
      styleScore: hud.styleScore,
      tricksLanded: hud.tricksLanded,
      skyTheme,
      weather,
    });
  }, [lastRunResult, resort.name, trail, hud, skyTheme, weather]);

  const handleCapturePhoto = useCallback(() => {
    const canvas = webglCanvasRef.current;
    if (!canvas) return;
    const themeLabel = hud.skyLabel || SKY_THEMES[skyTheme]?.label || '雪山';
    const riderName = profile.nickname?.trim() || activeCharacter.name;
    const trailTitle = hud.currentTrailName || `${trail.code ? `${trail.code} ` : ''}${trail.name}`;
    const dataUrl = generatePhotoSnapshotDataUrl(
      canvas,
      trailTitle,
      themeLabel,
      `${riderName} · ${profile.discipline === 'snowboard' ? '单板' : '双板'}`,
      hud.speedKmh,
      hud.altitudeM
    );
    setPhotoPreviewUrl(dataUrl);
  }, [hud, skyTheme, profile, activeCharacter.name, trail]);

  const activeRouteResult = routeCardPreviewResult ?? lastRunResult;
  const routeCardUrl = useMemo(() => {
    if (!activeRouteResult) return null;
    return generateThaiwooRouteCardDataUrl(activeRouteResult, profile);
  }, [activeRouteResult, profile]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const k = e.key.toLowerCase();
      if (k === 'a' || e.key === 'ArrowLeft') controlInputRef.current.left = true;
      if (k === 'd' || e.key === 'ArrowRight') controlInputRef.current.right = true;
      if (k === 'w' || e.key === 'ArrowUp') controlInputRef.current.tuck = true;
      if (k === 's' || e.key === 'ArrowDown') controlInputRef.current.brake = true;
      if (k === 'q') controlInputRef.current.edgeLeftKey = true;
      if (k === 'e') controlInputRef.current.edgeRightKey = true;
      if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) controlInputRef.current.jumpQueued = true;
      }
      if (!e.repeat && (k === 'v' || k === 'c')) cycleCamera();
      if (!e.repeat && k === 'p') {
        setPhotoPreviewUrl(null);
        setPhotoMode(!photoMode);
      }
      if (!e.repeat && k === 'm') toggleAudio();
      if (!e.repeat && k === 'r') handleRestart();
      if (e.key === 'Escape') {
        setSkyMenuOpen(false);
        if (photoPreviewUrl) {
          setPhotoPreviewUrl(null);
        } else if (routeCardPreviewResult) {
          setRouteCardPreviewResult(null);
        } else if (lastRunResult) {
          setLastRunResult(null);
        } else if (photoMode) {
          setPhotoMode(false);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'a' || e.key === 'ArrowLeft') controlInputRef.current.left = false;
      if (k === 'd' || e.key === 'ArrowRight') controlInputRef.current.right = false;
      if (k === 'w' || e.key === 'ArrowUp') controlInputRef.current.tuck = false;
      if (k === 's' || e.key === 'ArrowDown') controlInputRef.current.brake = false;
      if (k === 'q') controlInputRef.current.edgeLeftKey = false;
      if (k === 'e') controlInputRef.current.edgeRightKey = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    cycleCamera,
    handleRestart,
    lastRunResult,
    photoMode,
    photoPreviewUrl,
    routeCardPreviewResult,
    setLastRunResult,
    setPhotoMode,
    toggleAudio,
  ]);

  const progressPct = Math.min(
    100,
    Math.round((hud.distanceM / Math.max(1, hud.totalLengthM)) * 100)
  );

  const speedVignetteAlpha = Math.min(0.42, Math.max(0, (hud.speedKmh - 42) / 90) * 0.42);
  const lensSplashAlpha = Math.min(0.8, Math.max(0, hud.lensSplash ?? 0));
  const currentThemeCfg = SKY_THEMES[skyTheme] ?? SKY_THEMES.golden;
  const verticalDropEst =
    startAltRef.current !== null ? Math.max(0, Math.round(startAltRef.current - hud.altitudeM)) : 0;

  return (
    <div
      className="relative w-full h-full bg-[#05080d] text-slate-100 overflow-hidden select-none touch-none"
      style={{ fontFamily: '"Jost", "NotoSerifSC", sans-serif' }}
    >
      {isThaiwoo ? (
        <ThaiwooRunScene
          trailId={selectedTrailId}
          runNonce={runNonce}
          controlInputRef={controlInputRef}
          snapshotBuilderRef={snapshotBuilderRef}
          onCanvasReady={(canvas) => {
            webglCanvasRef.current = canvas;
          }}
          onHudUpdate={handleHudUpdate}
          onFinish={(res) => setLastRunResult(res)}
        />
      ) : (
        <ChongliRunScene
          firstPerson={cameraView === 'fpv'}
          runNonce={runNonce}
          controlInputRef={controlInputRef}
          onHudUpdate={handleHudUpdate}
          onFinish={(res) => setLastRunResult(res)}
        />
      )}

      {/* High-speed cinema edge vignette */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-200"
        style={{
          opacity: photoMode ? 0.12 : speedVignetteAlpha,
          background:
            'radial-gradient(ellipse at center, rgba(5,8,13,0) 56%, rgba(5,8,13,0.92) 100%)',
        }}
      />

      {/* Lens Splash snow crystal glaze overlay */}
      {lensSplashAlpha > 0.01 && (
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-150"
          style={{
            opacity: lensSplashAlpha,
            background:
              'radial-gradient(circle at 18% 22%, rgba(255,255,255,0.45) 0%, transparent 11%), radial-gradient(circle at 82% 28%, rgba(224,242,254,0.42) 0%, transparent 13%), radial-gradient(circle at 74% 78%, rgba(255,255,255,0.35) 0%, transparent 12%), radial-gradient(ellipse at center, transparent 58%, rgba(219,234,254,0.28) 100%)',
          }}
        />
      )}

      {/* Obstacle collision red-amber radial warning flash */}
      {(hud.impactFlash ?? 0) > 0.02 && (
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-100"
          style={{
            opacity: Math.min(0.85, hud.impactFlash ?? 0),
            background:
              'radial-gradient(ellipse at center, transparent 42%, rgba(239,68,68,0.46) 82%, rgba(249,115,22,0.72) 100%)',
          }}
        />
      )}

      {/* ====== PHOTO MODE MINIMAL OVERLAY ====== */}
      {photoMode ? (
        <>
          <div className="absolute top-[max(0.75rem,env(safe-area-inset-top))] sm:top-4 left-1/2 -translate-x-1/2 z-30 px-3 sm:px-4 py-1.5 rounded-full bg-[#05080d]/80 backdrop-blur-xl border border-[#ffd08a]/25 text-[10.5px] sm:text-[11px] tracking-wide text-slate-200 shadow-2xl whitespace-nowrap max-w-[92vw] truncate">
            定格摄影 · 拖拽绕飞 · 滚轮缩放 · <span className="text-[#ffd08a]">P / Esc</span> 退出
          </div>

          <div className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] sm:bottom-5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 sm:gap-2.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-full bg-[#05080d]/85 backdrop-blur-xl border border-[#ffd08a]/30 shadow-2xl max-w-[94vw]">
            {isThaiwoo && (
              <button
                onClick={handleCapturePhoto}
                className="flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-[#ffd08a] hover:bg-[#ffe1b0] text-[#05080d] font-semibold text-xs tracking-wide transition cursor-pointer whitespace-nowrap"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>拍摄剧照</span>
              </button>
            )}
            <button
              onClick={() => setSkyMenuOpen((v) => !v)}
              className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-xs text-[#ffd08a] transition cursor-pointer whitespace-nowrap"
            >
              <Sun className="w-3.5 h-3.5" />
              <span>{hud.skyLabel ?? currentThemeCfg.shortLabel}</span>
            </button>
            <button
              onClick={() => {
                setPhotoPreviewUrl(null);
                setPhotoMode(false);
              }}
              className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-xs text-slate-200 transition cursor-pointer whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" />
              <span>退出</span>
            </button>
          </div>
        </>
      ) : (
        <>
          {/* Mobile-Only Top Edge Trail Progress Hairline (replaces hidden radar) */}
          <div className="sm:hidden absolute top-0 left-0 right-0 h-0.5 bg-white/10 z-30 pointer-events-none">
            <div
              className="h-full bg-[#ffd08a] transition-[width] duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {/* ====== TOP BAR: LEFT TRAIL IDENTITY & RIGHT CINEMA CONTROLS ====== */}
          <div className="absolute top-[max(0.5rem,env(safe-area-inset-top))] left-2 right-2 sm:top-4 sm:left-5 sm:right-5 z-20 flex items-start justify-between gap-1.5 sm:gap-2 pointer-events-none">
            {/* Top-Left: Back + Trail Badge */}
            <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto min-w-0">
              <button
                onClick={() => setView('resorts')}
                className="flex items-center gap-1.5 p-2 sm:px-3 sm:py-2 rounded-full bg-[#05080d]/80 hover:bg-[#05080d]/95 border border-[#ffd08a]/25 backdrop-blur-xl text-xs font-medium text-slate-100 shadow-2xl transition cursor-pointer shrink-0"
                title={isThaiwoo ? '返回太舞山图' : '换雪道'}
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#ffd08a]" />
                <span className="hidden sm:inline">{isThaiwoo ? '太舞山图' : '换雪道'}</span>
              </button>

              <div className="px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-2xl bg-[#05080d]/80 border border-[#ffd08a]/25 backdrop-blur-xl shadow-2xl min-w-0 max-w-[155px] sm:max-w-none">
                <div className="text-[9.5px] sm:text-[10px] tracking-[0.06em] sm:tracking-[0.12em] uppercase text-[#ffd08a]/85 truncate">
                  <span>
                    {activeCharacter.name} · {profile.discipline === 'snowboard' ? '单板' : '双板'}
                  </span>
                  <span className="hidden sm:inline">
                    {' '}
                    · {profile.avatarStyle === 'chibi' ? '潮玩' : '写实'}
                  </span>
                </div>
                <div
                  className="text-[11px] sm:text-sm font-semibold text-white flex items-center gap-1 sm:gap-1.5 truncate"
                  style={{ fontFamily: '"NotoSerifSC", "CormorantGaramond", serif' }}
                >
                  <Compass className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#ffd08a] shrink-0" />
                  <span className="truncate">{hud.currentTrailName ?? trail.name}</span>
                </div>
              </div>
            </div>

            {/* Top-Right: Cinema Control Pill + Live Radar */}
            <div className="flex flex-col items-end gap-2 pointer-events-auto shrink-0">
              <div className="flex items-center justify-end gap-0.5 sm:gap-1.5 px-1 py-0.5 sm:px-1.5 sm:py-1 rounded-full bg-[#05080d]/80 border border-[#ffd08a]/25 backdrop-blur-xl shadow-2xl">
                {isThaiwoo && (
                  <button
                    onClick={() => setSkyMenuOpen((v) => !v)}
                    title="光影时段与雪场工具"
                    className="flex items-center gap-1 p-1.5 sm:px-2.5 sm:py-1.5 rounded-full hover:bg-white/10 text-[11px] font-medium text-[#ffd08a] transition cursor-pointer"
                  >
                    <Sun className="w-3.5 h-3.5" />
                    <span className="hidden md:inline">
                      {autoTimeCycle ? `流转·${hud.skyLabel ?? currentThemeCfg.shortLabel}` : currentThemeCfg.shortLabel}
                    </span>
                  </button>
                )}

                {isThaiwoo && (
                  <button
                    onClick={cycleWeather}
                    title="切换雪况天气"
                    className="hidden sm:flex items-center gap-1 p-1.5 sm:px-2.5 sm:py-1.5 rounded-full hover:bg-white/10 text-[11px] font-medium text-slate-200 transition cursor-pointer"
                  >
                    <CloudSnow className="w-3.5 h-3.5 text-sky-300" />
                    <span className="hidden md:inline">{WEATHER_SHORT[weather]}</span>
                  </button>
                )}

                <button
                  onClick={cycleCamera}
                  title="切换机位 (V)"
                  className="flex items-center gap-1 p-1.5 sm:px-2.5 sm:py-1.5 rounded-full hover:bg-white/10 text-[11px] font-medium text-slate-200 transition cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-sky-300" />
                  <span className="hidden sm:inline">{CAMERA_LABELS[cameraView]} (V)</span>
                </button>

                {isThaiwoo && (
                  <button
                    onClick={() => {
                      setSkyMenuOpen(false);
                      setPhotoMode(true);
                    }}
                    title="拍照模式 (P)"
                    className="flex items-center gap-1 p-1.5 sm:px-2.5 sm:py-1.5 rounded-full hover:bg-white/10 text-[11px] font-medium text-slate-200 transition cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5 text-[#ffd08a]" />
                    <span className="hidden lg:inline">拍照</span>
                  </button>
                )}

                {isThaiwoo && (
                  <button
                    onClick={openLiveRouteCard}
                    title="生成太舞轨迹纪念卡"
                    className="hidden sm:flex items-center gap-1 p-1.5 sm:px-2.5 sm:py-1.5 rounded-full hover:bg-white/10 text-[11px] font-medium text-slate-200 transition cursor-pointer"
                  >
                    <Route className="w-3.5 h-3.5 text-[#ffd08a]" />
                    <span className="hidden lg:inline">轨迹卡</span>
                  </button>
                )}

                <button
                  onClick={toggleAudio}
                  title="风雪环境音效 (M)"
                  className="hidden sm:flex p-1.5 rounded-full hover:bg-white/10 text-slate-200 transition cursor-pointer"
                >
                  {audioEnabled ? (
                    <Volume2 className="w-3.5 h-3.5 text-[#ffd08a]" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                  )}
                </button>

                <button
                  onClick={handleRestart}
                  title="重置滑行 (R)"
                  className="flex items-center gap-1 p-1.5 sm:px-2.5 sm:py-1.5 rounded-full hover:bg-white/10 text-[11px] font-medium text-slate-200 transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#ffd08a]" />
                  <span className="hidden sm:inline">重滑</span>
                </button>
              </div>

              {isThaiwoo && (
                <ThaiwooMiniRadar
                  selectedTrailId={selectedTrailId}
                  mapU={hud.mapU}
                  mapV={hud.mapV}
                />
              )}
            </div>
          </div>

          {/* Center Live Event Toast */}
          {hud.noticeText && !lastRunResult && (
            <div className="pointer-events-none absolute top-14 sm:top-20 left-1/2 -translate-x-1/2 z-20 px-3.5 sm:px-4 py-1 sm:py-1.5 rounded-full bg-[#05080d]/85 border border-[#ffd08a]/25 text-slate-100 font-medium text-[11px] sm:text-xs shadow-2xl backdrop-blur-xl max-w-[88vw] truncate tracking-wide">
              {hud.noticeText}
            </div>
          )}

          {/* ====== BOTTOM MINIMALIST TELEMETRY & DUAL CARVE / EDGE DIALS ====== */}
          <div className="pointer-events-none absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] sm:bottom-5 left-2 right-2 sm:left-6 sm:right-6 z-20">
            <CarveControlDials
              discipline={profile.discipline}
              hud={hud}
              controlInputRef={controlInputRef}
              verticalDropEst={verticalDropEst}
              progressPct={progressPct}
            />
          </div>
        </>
      )}

      {/* ====== 7-THEME & AUTO-CYCLE POPOVER ====== */}
      {skyMenuOpen && isThaiwoo && (
        <div className="absolute top-[max(3.25rem,calc(env(safe-area-inset-top)+2.75rem))] sm:top-16 right-2.5 sm:right-4 z-30 w-64 max-w-[calc(100vw-20px)] rounded-2xl bg-[#070c14]/95 backdrop-blur-2xl border border-[#ffd08a]/30 p-3.5 shadow-2xl">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-medium tracking-[0.14em] uppercase text-[#ffd08a]">
              太舞光影时刻
            </span>
            <button
              onClick={() => setSkyMenuOpen(false)}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5 mb-2.5">
            {SKY_THEME_ORDER.map((id: SkyThemeId) => {
              const t = SKY_THEMES[id];
              const active = !autoTimeCycle && skyTheme === id;
              return (
                <button
                  key={id}
                  onClick={() => {
                    setAutoTimeCycle(false);
                    setSkyTheme(id);
                    setSkyMenuOpen(false);
                  }}
                  className={`px-2.5 py-1.5 rounded-xl text-left text-xs transition cursor-pointer border ${
                    active
                      ? 'bg-[#ffd08a]/20 border-[#ffd08a]/65 text-[#ffd08a] font-medium'
                      : 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => setAutoTimeCycle(!autoTimeCycle)}
            className={`w-full py-2 rounded-xl text-xs border transition cursor-pointer ${
              autoTimeCycle
                ? 'bg-[#ffd08a] text-[#05080d] border-[#ffd08a] font-semibold'
                : 'bg-white/5 text-slate-200 border-white/15 hover:bg-white/10'
            }`}
          >
            {autoTimeCycle ? '✓ 24H 光影自动流转中' : '开启 24H 光影自动流转'}
          </button>

          {/* Mobile Quick Tools moved from compact top bar */}
          <div className="sm:hidden mt-2.5 pt-2.5 border-t border-white/10 space-y-2">
            <div className="grid grid-cols-3 gap-1.5">
              {WEATHER_ORDER.map((wm) => (
                <button
                  key={wm}
                  onClick={() => {
                    setWeather(wm);
                    setSkyMenuOpen(false);
                  }}
                  className={`py-1.5 rounded-xl text-[11px] border transition ${
                    weather === wm
                      ? 'bg-sky-500/20 border-sky-400/60 text-sky-200 font-medium'
                      : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                >
                  {WEATHER_SHORT[wm]}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                onClick={() => {
                  setSkyMenuOpen(false);
                  openLiveRouteCard();
                }}
                className="py-1.5 rounded-xl bg-white/5 border border-white/10 text-[11px] text-[#ffd08a] flex items-center justify-center gap-1"
              >
                <Route className="w-3 h-3" />
                <span>轨迹卡</span>
              </button>
              <button
                onClick={toggleAudio}
                className="py-1.5 rounded-xl bg-white/5 border border-white/10 text-[11px] text-slate-200 flex items-center justify-center gap-1"
              >
                {audioEnabled ? <Volume2 className="w-3 h-3 text-[#ffd08a]" /> : <VolumeX className="w-3 h-3 text-slate-400" />}
                <span>{audioEnabled ? '音效开' : '静音'}</span>
              </button>
              <button
                onClick={() => {
                  setSkyMenuOpen(false);
                  setView('outfit');
                }}
                className="py-1.5 rounded-xl bg-white/5 border border-white/10 text-[11px] text-slate-200 flex items-center justify-center gap-1"
              >
                <Shirt className="w-3 h-3 text-[#ffd08a]" />
                <span>换装</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====== PHOTO SNAPSHOT PREVIEW MODAL ====== */}
      {photoPreviewUrl && (
        <div className="fixed inset-0 z-40 bg-[#04070c]/85 backdrop-blur-lg flex items-center justify-center p-3 sm:p-4">
          <div className="bg-[#080e18] border border-[#ffd08a]/30 rounded-3xl max-w-2xl w-full p-4 sm:p-5 shadow-2xl max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <div className="text-xs tracking-[0.16em] uppercase text-[#ffd08a]">
                过把雪瘾 · 崇礼太舞雪场 // 实景剧照
              </div>
              <button
                onClick={() => setPhotoPreviewUrl(null)}
                className="p-1.5 rounded-full bg-white/5 hover:bg-white/15 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={photoPreviewUrl}
              alt="Thaiwoo Alpine Snapshot"
              className="w-full rounded-2xl border border-white/10 shadow-xl"
            />
            <div className="flex items-center justify-end gap-2.5 mt-4">
              <button
                onClick={() => setPhotoPreviewUrl(null)}
                className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-xs text-slate-200 cursor-pointer"
              >
                继续取景
              </button>
              <button
                onClick={() =>
                  downloadDataUrl(
                    photoPreviewUrl,
                    `guobaxueyin-thaiwoo-${selectedTrailId}-${Date.now()}.png`
                  )
                }
                className="flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#ffd08a] hover:bg-[#ffe1b0] text-[#05080d] font-semibold text-xs cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                保存高清剧照 PNG
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====== THAIWOO ROUTE CARD & RUN COMPLETE MODAL ====== */}
      {activeRouteResult && (
        <div className="fixed inset-0 z-40 bg-[#04070c]/85 backdrop-blur-lg flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-[#080e18] border border-[#ffd08a]/30 rounded-3xl max-w-3xl w-full p-4 sm:p-6 shadow-2xl my-auto max-h-[90dvh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <div className="text-[11px] tracking-[0.18em] uppercase text-[#ffd08a]">
                  {lastRunResult ? 'RUN COMPLETE // 滑行完赛归档' : 'LIVE ROUTE LOG // 实时轨迹卡片'}
                </div>
                <h2
                  className="text-xl sm:text-2xl font-semibold text-white mt-0.5"
                  style={{ fontFamily: '"NotoSerifSC", "CormorantGaramond", serif' }}
                >
                  {activeRouteResult.resortName} · {activeRouteResult.trailName}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {activeCharacter.name} ({activeCharacter.mbti}) ·{' '}
                  {profile.discipline === 'snowboard' ? '单板' : '双板'} ·{' '}
                  {equipped
                    .slice(0, 3)
                    .map((g) => g.brand)
                    .join(' / ')}
                </p>
              </div>
              <button
                onClick={() => {
                  setRouteCardPreviewResult(null);
                  setLastRunResult(null);
                }}
                className="p-2 rounded-full bg-white/5 hover:bg-white/15 text-slate-300 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              {/* Topographic Route Card Poster Preview */}
              {routeCardUrl && (
                <div className="md:col-span-6 flex justify-center">
                  <img
                    src={routeCardUrl}
                    alt="太舞滑行轨迹纪念卡"
                    className="w-full max-w-[300px] sm:max-w-[340px] rounded-2xl border border-[#ffd08a]/25 shadow-2xl"
                  />
                </div>
              )}

              {/* Metrics + Actions */}
              <div className="md:col-span-6 flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                    <div className="text-[11px] text-slate-400">实测里程</div>
                    <div className="text-xl font-medium text-white">
                      {activeRouteResult.distanceM} <span className="text-xs text-[#ffd08a]">M</span>
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                    <div className="text-[11px] text-slate-400">最高时速</div>
                    <div className="text-xl font-medium text-[#ffd08a]">
                      {activeRouteResult.topSpeedKmh}{' '}
                      <span className="text-xs text-slate-300">KM/H</span>
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                    <div className="text-[11px] text-slate-400">完赛用时</div>
                    <div className="text-xl font-medium text-white">
                      {activeRouteResult.elapsedSec}{' '}
                      <span className="text-xs text-slate-400">SEC</span>
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                    <div className="text-[11px] text-slate-400">
                      风格分 · 炫技 {activeRouteResult.tricksLanded} 次
                    </div>
                    <div className="text-xl font-medium text-[#ffd08a]">
                      {activeRouteResult.styleScore}
                    </div>
                  </div>
                </div>

                {routeCardUrl && (
                  <button
                    onClick={() =>
                      downloadDataUrl(
                        routeCardUrl,
                        `thaiwoo-routecard-${activeRouteResult.trailCode || activeRouteResult.trailName}-${Date.now()}.png`
                      )
                    }
                    className="w-full py-3 rounded-full bg-[#ffd08a] hover:bg-[#ffe1b0] text-[#05080d] font-semibold text-sm flex items-center justify-center gap-2 shadow-xl transition cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    下载「太舞滑行轨迹纪念卡」PNG
                  </button>
                )}

                <button
                  onClick={handleRestart}
                  className="w-full py-2.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-white font-medium text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#ffd08a]" />
                  再刷一趟 {activeRouteResult.trailName}
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setView('resorts')}
                    className="py-2.5 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 text-slate-200 font-medium text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Mountain className="w-3.5 h-3.5 text-[#ffd08a]" />
                    回太舞山图
                  </button>
                  <button
                    onClick={() => setView('outfit')}
                    className="py-2.5 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 text-slate-200 font-medium text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Shirt className="w-3.5 h-3.5 text-[#ffd08a]" />
                    换造型 / 切换写实盲盒
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
