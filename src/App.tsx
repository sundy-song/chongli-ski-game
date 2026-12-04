import React from 'react';
import { Mountain, Play, Shirt, Snowflake } from 'lucide-react';
import { useGameStore, type AppView } from './store/useGameStore';
import { OutfitterWorkspace } from './components/ui/OutfitterWorkspace';
import { ResortSelector } from './components/ui/ResortSelector';
import { PlayOverlay } from './components/ui/PlayOverlay';

const NAV_STEPS: { id: AppView; label: string; icon: React.ReactNode }[] = [
  { id: 'outfit', label: '1. 真实装备 3D 穿搭与分享', icon: <Shirt className="w-3.5 h-3.5" /> },
  { id: 'resorts', label: '2. 崇礼八大雪场选道', icon: <Mountain className="w-3.5 h-3.5" /> },
  { id: 'play', label: '3. 3D 实景开滑', icon: <Play className="w-3.5 h-3.5" /> },
];

export const App: React.FC = () => {
  const view = useGameStore((s) => s.view);
  const setView = useGameStore((s) => s.setView);
  const setLastRunResult = useGameStore((s) => s.setLastRunResult);

  return (
    <div className="w-screen h-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      {/* Global Top Navigation Bar */}
      <header className="h-14 px-4 lg:px-6 border-b border-slate-800/90 bg-slate-950/95 flex items-center justify-between gap-4 shrink-0 z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center shadow-lg shadow-sky-500/20">
            <Snowflake className="w-4 h-4 text-slate-950" />
          </div>
          <div>
            <div className="font-extrabold text-sm tracking-tight text-white leading-none">
              崇礼雪季 3D
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5 hidden sm:block">
              REAL GEAR OOTD × CHONGLI 8 RESORTS
            </div>
          </div>
        </div>

        {/* Stepper Navigation */}
        <nav className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
          {NAV_STEPS.map((step) => {
            const active = view === step.id;
            return (
              <button
                key={step.id}
                onClick={() => {
                  if (step.id === 'play') setLastRunResult(null);
                  setView(step.id);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  active
                    ? 'bg-sky-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/70'
                }`}
              >
                {step.icon}
                <span className="hidden md:inline">{step.label}</span>
                <span className="md:hidden">{step.label.slice(0, 4)}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden xl:flex items-center gap-2 text-[11px] text-slate-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>40 款真实品牌装备 · 72 条崇礼雪道就绪</span>
          </div>
          <a
            href="https://sundysong.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] font-medium px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-300 hover:text-white transition shrink-0"
            title="访问宋迪 Sundy Song 个人主页"
          >
            🪐 sundysong.com
          </a>
        </div>
      </header>

      {/* Main Content Stage */}
      <div className="flex-1 min-h-0 relative">
        {view === 'outfit' && <OutfitterWorkspace />}
        {view === 'resorts' && <ResortSelector />}
        {view === 'play' && <PlayOverlay />}
      </div>
    </div>
  );
};

export default App;
