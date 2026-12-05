import React, { useState } from 'react';
import { Mountain, Play, Sparkles, Snowflake } from 'lucide-react';
import { useGameStore, type AppView } from './store/useGameStore';
import { OutfitterWorkspace } from './components/ui/OutfitterWorkspace';
import { ResortSelector } from './components/ui/ResortSelector';
import { PlayOverlay } from './components/ui/PlayOverlay';
import { CinematicMenu } from './components/ui/CinematicMenu';
import { TerrainAtlas } from './components/ui/TerrainAtlas';
import { PauseSheet } from './components/ui/PauseSheet';

const NAV_STEPS: { id: AppView; shortLabel: string; label: string; icon: React.ReactNode }[] = [
  { id: 'outfit', shortLabel: '穿搭', label: '1. 盲盒人物与装备', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { id: 'resorts', shortLabel: '山图', label: '2. 太舞3D山图选道', icon: <Mountain className="w-3.5 h-3.5" /> },
  { id: 'play', shortLabel: '开滑', label: '3. 实景开滑', icon: <Play className="w-3.5 h-3.5" /> },
];

export const App: React.FC = () => {
  const view = useGameStore((s) => s.view);
  const setView = useGameStore((s) => s.setView);
  const setLastRunResult = useGameStore((s) => s.setLastRunResult);
  const [menuSettings, setMenuSettings] = useState(false);
  const cinematic = view === 'menu' || view === 'play' || view === 'terrain';

  return (
    <div className={`w-screen h-[100dvh] flex flex-col overflow-hidden ${cinematic ? 'bg-[#0c1218] text-[#f6f1e6]' : 'bg-[#eef4fc] text-slate-900'}`}>
      {cinematic ? null : (
      <header className="h-13 sm:h-14 px-3 sm:px-5 border-b border-slate-200/80 bg-white/80 backdrop-blur-xl flex items-center justify-between gap-2 shrink-0 z-30 shadow-sm shadow-slate-900/5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-500 flex items-center justify-center shadow-md shadow-sky-500/20 shrink-0">
            <Snowflake className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0 hidden sm:block">
            <div className="font-extrabold text-sm tracking-tight text-slate-900 leading-none truncate">
              崇礼雪季 3D
            </div>
            <div className="text-[10px] text-slate-500 font-medium mt-0.5">
              64 MBTI 潮玩 × 太舞真实 DEM 山图
            </div>
          </div>
        </div>

        {/* Stepper Navigation */}
        <nav className="flex items-center gap-1 bg-slate-100/90 p-1 rounded-2xl border border-slate-200/80 shrink-0">
          {NAV_STEPS.map((step) => {
            const active = view === step.id;
            return (
              <button
                key={step.id}
                onClick={() => {
                  if (step.id === 'play') setLastRunResult(null);
                  setView(step.id);
                }}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  active
                    ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                }`}
              >
                {step.icon}
                <span className="hidden md:inline">{step.label}</span>
                <span className="md:hidden">{step.shortLabel}</span>
              </button>
            );
          })}
        </nav>

        <a
          href="https://sundysong.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[11px] font-semibold px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-white border border-slate-200/80 text-slate-700 hover:text-sky-600 transition shrink-0 shadow-xs"
          title="访问宋迪 Sundy Song 个人主页"
        >
          <span className="hidden sm:inline">🪐 sundysong.com</span>
          <span className="sm:hidden">🪐 主页</span>
        </a>
      </header>
      )}

      <div className="flex-1 min-h-0 relative">
        {view === 'menu' && (
          <>
            <CinematicMenu onTerrain={() => setView('terrain')} onSettings={() => setMenuSettings(true)} />
            <PauseSheet open={menuSettings} onClose={() => setMenuSettings(false)} />
          </>
        )}
        {view === 'terrain' && <TerrainAtlas onBack={() => setView('menu')} />}
        {view === 'outfit' && <OutfitterWorkspace />}
        {view === 'resorts' && <ResortSelector />}
        {view === 'play' && <PlayOverlay />}
        {(view === 'outfit' || view === 'resorts') && (
          <button
            onClick={() => setView('menu')}
            className="absolute bottom-4 left-4 z-20 px-3 py-1.5 rounded-full bg-slate-900 text-white text-xs font-bold"
          >
            回主菜单
          </button>
        )}
      </div>
    </div>
  );
};

export default App;
