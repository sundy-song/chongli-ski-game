import React from 'react';
import { ThaiwooVistaScene } from '../three/ThaiwooVistaScene';
import { useGameStore } from '../../store/useGameStore';

const GOLD = 'border-[#d7b56a]/80 text-[#f4e7c8]';

const BOARD = [
  ['苏晚', '华尔兹', '1:38'],
  ['北桥', '伦巴', '1:47'],
  ['林深', '莎萨', '1:55'],
  ['白露', '康康', '2:06'],
  ['青山', '波尔卡', '2:14'],
];

export const CinematicMenu: React.FC<{
  onTerrain: () => void;
  onSettings: () => void;
}> = ({ onTerrain, onSettings }) => {
  const setView = useGameStore((s) => s.setView);
  const setDiscipline = useGameStore((s) => s.setDiscipline);
  const selectResortTrail = useGameStore((s) => s.selectResortTrail);
  const setLastRunResult = useGameStore((s) => s.setLastRunResult);

  const launch = (trailId: string) => {
    setDiscipline('ski');
    selectResortTrail('thaiwoo', trailId);
    setLastRunResult(null);
    setView('play');
  };

  return (
    <div className="absolute inset-0 text-[#f6f1e6]">
      <ThaiwooVistaScene />
      <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/10 to-black/35 pointer-events-none" />

      <div className="absolute top-6 left-7 sm:top-10 sm:left-12 z-10 max-w-xl">
        <div className="text-[11px] tracking-[0.42em] text-[#e7d7b0]/90">太舞滑雪场 · 崇礼</div>
        <h1 className="mt-3 text-6xl sm:text-7xl font-serif tracking-[0.18em] text-[#f7f3ea] drop-shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
          雪迹
        </h1>
        <div className="mt-1 text-xs tracking-[0.55em] text-[#e7d7b0]">THAIWOO</div>
        <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/80 font-serif">
          云海没过山腰，刃还留在自己的雪上。
        </p>
        <div className="mt-8 flex flex-col items-start gap-2.5 pointer-events-auto">
          <MenuButton onClick={() => launch('tw-4c-huaerzi')}>自由滑</MenuButton>
          <MenuButton onClick={() => launch('tw-4a-lunba')}>挑战</MenuButton>
          <MenuButton
            onClick={() => document.getElementById('thaiwoo-board')?.classList.add('ring-1')}
          >
            排行榜
          </MenuButton>
          <MenuButton onClick={onSettings}>设置</MenuButton>
        </div>
        <button
          onClick={onTerrain}
          className="pointer-events-auto mt-6 text-[11px] tracking-[0.28em] text-[#e7d7b0]/80 hover:text-white"
        >
          太舞高程
        </button>
      </div>

      <aside id="thaiwoo-board" className="absolute top-8 right-5 sm:top-12 sm:right-10 z-10 w-56 pointer-events-auto rounded-sm border border-white/25 bg-black/30 backdrop-blur-md px-4 py-3">
        <div className="text-[10px] tracking-[0.35em] text-[#e7d7b0]">今日 · 太舞</div>
        <ol className="mt-3 space-y-2">
          {BOARD.map(([name, trail, time], i) => (
            <li key={name} className="flex items-baseline justify-between gap-2 text-xs">
              <span className="text-white/50 w-4">{i + 1}</span>
              <span className="flex-1 text-white/90">{name}</span>
              <span className="text-white/55">{trail}</span>
              <span className="text-[#f4e7c8] tabular-nums">{time}</span>
            </li>
          ))}
        </ol>
      </aside>

      <div className="absolute bottom-5 left-0 right-0 z-10 flex items-center justify-between px-7 sm:px-12 text-[11px] tracking-[0.22em] text-white/70">
        <span>A D 转弯 · W 前压 · S 后压 · 空格 跳</span>
        <div className="flex gap-4 pointer-events-auto">
          <button onClick={() => setView('outfit')} className="hover:text-white">换装</button>
          <button onClick={() => setView('resorts')} className="hover:text-white">选道</button>
        </div>
      </div>
    </div>
  );
};

const MenuButton: React.FC<{ onClick: () => void; children: React.ReactNode }> = ({
  onClick,
  children,
}) => (
  <button
    onClick={onClick}
    className={`w-44 border bg-black/20 py-2.5 text-sm tracking-[0.45em] hover:bg-[#d7b56a]/15 ${GOLD}`}
  >
    {children}
  </button>
);
