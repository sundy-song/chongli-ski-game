import React from 'react';
import { CHASE_CAMERAS, type ChaseCamera } from '../../three/chaseCamera';
import { useGameStore } from '../../store/useGameStore';

export const PauseSheet: React.FC<{
  open: boolean;
  onClose: () => void;
  onContinue?: () => void;
  onChallenge?: () => void;
  onPhoto?: () => void;
  onSummit?: () => void;
  onShare?: () => void;
  onMenu?: () => void;
}> = ({ open, onClose, onContinue, onChallenge, onPhoto, onSummit, onShare, onMenu }) => {
  const cameraMode = useGameStore((s) => s.cameraMode);
  const setCameraMode = useGameStore((s) => s.setCameraMode);
  const discipline = useGameStore((s) => s.profile.discipline);
  const setDiscipline = useGameStore((s) => s.setDiscipline);
  const quality = useGameStore((s) => s.graphicsQuality);
  const setQuality = useGameStore((s) => s.setGraphicsQuality);
  const soundOn = useGameStore((s) => s.soundOn);
  const setSoundOn = useGameStore((s) => s.setSoundOn);

  if (!open) return null;

  const chooseCam = (id: ChaseCamera) => {
    setCameraMode(id);
    onClose();
  };

  const actions: { label: string; run?: () => void }[] = [
    { label: '继续滑', run: onContinue ?? onClose },
    { label: '挑战', run: onChallenge },
    { label: '排行榜', run: onMenu },
    { label: '拍照', run: onPhoto },
    { label: '回到山顶', run: onSummit },
    { label: '设置', run: () => undefined },
    { label: '分享', run: onShare },
  ];

  return (
    <div className="absolute inset-0 z-30 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="w-full max-w-3xl grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-6 border border-[#d7b56a]/50 bg-[#0c1218]/80 text-[#f4efe4] px-5 py-5">
        <div className="flex flex-col gap-1.5">
          {actions.map((item) => (
            <button
              key={item.label}
              onClick={item.run}
              className="text-left px-2 py-1.5 text-sm tracking-[0.28em] text-[#f4e7c8]/90 hover:bg-white/5"
            >
              {item.label}
            </button>
          ))}
          {onMenu && (
            <button onClick={onMenu} className="mt-3 text-left px-2 text-[11px] tracking-[0.2em] text-white/50">
              回主菜单
            </button>
          )}
        </div>
        <div>
          <div className="text-[10px] tracking-[0.35em] text-[#d7b56a]">器具</div>
          <div className="mt-2 flex gap-2">
            {(['ski', 'snowboard'] as const).map((d) => (
              <button
                key={d}
                onClick={() => setDiscipline(d)}
                className={`px-4 py-1.5 border text-xs tracking-[0.25em] ${
                  discipline === d ? 'border-[#d7b56a] text-[#f4e7c8]' : 'border-white/20 text-white/55'
                }`}
              >
                {d === 'ski' ? '双板' : '单板'}
              </button>
            ))}
          </div>
          <div className="mt-4 text-[10px] tracking-[0.35em] text-[#d7b56a]">视角</div>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {CHASE_CAMERAS.map((cam) => (
              <button
                key={cam.id}
                onClick={() => chooseCam(cam.id)}
                className={`py-2 text-[11px] tracking-[0.18em] border ${
                  cameraMode === cam.id ? 'border-[#d7b56a] text-[#f4e7c8]' : 'border-white/15 text-white/70'
                }`}
              >
                {cam.label}
              </button>
            ))}
          </div>
          <div className="mt-4 flex gap-4 text-xs">
            <button onClick={() => setSoundOn(!soundOn)} className="tracking-[0.2em] text-white/75">
              声音 {soundOn ? '开' : '关'}
            </button>
            <button
              onClick={() => setQuality(quality === 'film' ? 'clean' : 'film')}
              className="tracking-[0.2em] text-white/75"
            >
              画质 {quality === 'film' ? '电影' : '清爽'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
