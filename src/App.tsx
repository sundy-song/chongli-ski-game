import React from 'react';
import { Mountain, Play, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { useGameStore, type AppView } from './store/useGameStore';
import { OutfitterWorkspace } from './components/ui/OutfitterWorkspace';
import { ResortSelector } from './components/ui/ResortSelector';
import { PlayOverlay } from './components/ui/PlayOverlay';
import { alpineAudio } from './audio/alpineAudio';

const NAV_STEPS: { id: AppView; shortLabel: string; label: string; icon: React.ReactNode }[] = [
  { id: 'outfit', shortLabel: '人物', label: '1. 写实 / 盲盒换装', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { id: 'resorts', shortLabel: '山图', label: '2. 太舞3D山图', icon: <Mountain className="w-3.5 h-3.5" /> },
  { id: 'play', shortLabel: '开滑', label: '3. 实景开滑', icon: <Play className="w-3.5 h-3.5" /> },
];

export const App: React.FC = () => {
  const view = useGameStore((s) => s.view);
  const setView = useGameStore((s) => s.setView);
  const setLastRunResult = useGameStore((s) => s.setLastRunResult);
  const audioEnabled = useGameStore((s) => s.audioEnabled);
  const toggleAudio = useGameStore((s) => s.toggleAudio);

  const handleToggleAudio = () => {
    const next = !audioEnabled;
    toggleAudio();
    alpineAudio.unlockAndSetEnabled(next);
  };

  return (
    <div className="w-screen h-[100dvh] flex flex-col bg-[#05080d] text-[#f4f7fb] overflow-hidden">
      {/* Obsidian-Glass Minimal Cinema Header (auto-hides on mobile Play view for 100dvh immersion) */}
      <header
        className={`h-12 sm:h-14 pt-safe px-2.5 sm:px-5 border-b border-white/10 bg-[#05080d]/85 backdrop-blur-xl items-center justify-between gap-2 shrink-0 z-30 ${
          view === 'play' ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-[#ffd08a]/55 bg-[#0e1522] flex items-center justify-center shadow-[0_0_16px_rgba(255,208,138,0.20)] shrink-0">
            <span className="font-editorial text-xs sm:text-sm font-semibold text-[#ffd08a]">瘾</span>
          </div>
          <span className="font-editorial text-xs text-[#f4f7fb] sm:hidden truncate">过把雪瘾</span>
          <div className="min-w-0 hidden sm:block">
            <div className="font-editorial text-sm sm:text-base tracking-wide text-[#f4f7fb] leading-none truncate flex items-center gap-2">
              <span>过把雪瘾</span>
              <span className="text-[9px] font-display tracking-[0.22em] text-[#ffd08a]/85 uppercase">
                崇礼太舞雪场
              </span>
            </div>
            <div className="text-[10px] text-[#f4f7fb]/50 font-display tracking-wider mt-0.5 truncate">
              CHONGLI THAIWOO 2160M · 28-BONE PBR × 64 MBTI
            </div>
          </div>
        </div>

        {/* Hairline Cinema Stepper */}
        <nav className="flex items-center gap-0.5 sm:gap-1 bg-white/[0.05] p-0.5 sm:p-1 rounded-full border border-white/10 shrink-0">
          {NAV_STEPS.map((step) => {
            const active = view === step.id;
            return (
              <button
                key={step.id}
                onClick={() => {
                  if (step.id === 'play') {
                    setLastRunResult(null);
                    alpineAudio.unlockAndSetEnabled(audioEnabled);
                  }
                  setView(step.id);
                }}
                className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-medium transition-all border ${
                  active
                    ? 'border-[#ffd08a]/75 bg-[#ffd08a]/15 text-[#ffd08a] shadow-[0_0_14px_rgba(255,208,138,0.15)]'
                    : 'border-transparent text-[#f4f7fb]/65 hover:text-[#f4f7fb] hover:bg-white/[0.05]'
                }`}
              >
                {step.icon}
                <span className="hidden md:inline">{step.label}</span>
                <span className="md:hidden">{step.shortLabel}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={handleToggleAudio}
            className={`p-1.5 sm:px-2.5 sm:py-1.5 rounded-full border text-[11px] flex items-center gap-1 transition ${
              audioEnabled
                ? 'border-[#ffd08a]/40 bg-[#ffd08a]/10 text-[#ffd08a]'
                : 'border-white/15 bg-white/[0.05] text-[#f4f7fb]/50 hover:text-white'
            }`}
            title={audioEnabled ? '静音风雪音效' : '开启风雪音效与环境配乐'}
          >
            {audioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden lg:inline">{audioEnabled ? '音效开' : '静音'}</span>
          </button>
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
