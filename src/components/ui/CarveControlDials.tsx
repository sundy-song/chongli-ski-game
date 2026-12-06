import React, { useRef, useState } from 'react';
import type { LiveHudState, PlayControlInput } from '../three/ChongliRunScene';

interface CarveControlDialsProps {
  discipline: 'ski' | 'snowboard';
  hud: LiveHudState;
  controlInputRef: React.MutableRefObject<PlayControlInput>;
  verticalDropEst: number;
  progressPct: number;
}

/**
 * Dual frosted circular carve/edge dials coupled to physics:
 * - Left dial 「转板 · 重心」: board/ski slip orientation + highlighted nose + live CoM dot & thumb halo
 * - Right dial 「立刃」: cross-section horizon + live edge-angle tilt + grip feedback
 * Stacked cleanly on mobile (390px+) and wide desktop/tablet without any horizontal clipping.
 */
export const CarveControlDials: React.FC<CarveControlDialsProps> = ({
  discipline,
  hud,
  controlInputRef,
  verticalDropEst,
  progressPct,
}) => {
  const turnDialRef = useRef<HTMLDivElement | null>(null);
  const edgeDialRef = useRef<HTMLDivElement | null>(null);
  const turnPointerId = useRef<number | null>(null);
  const edgePointerId = useRef<number | null>(null);
  const [draggingTurn, setDraggingTurn] = useState(false);
  const [draggingEdge, setDraggingEdge] = useState(false);

  const boardSlipDeg = hud.boardSlipDeg ?? 0;
  const edgeAngleDeg = hud.edgeAngleDeg ?? 0;
  const comFwd = hud.comFwd ?? 0;
  const comLat = hud.comLat ?? 0;
  const carveMode = hud.carveMode ?? 'straight';
  const wedgeFactor = hud.wedgeFactor ?? 0;
  const outsideLoadPct = hud.outsideLoadPct ?? 50;
  const outsideSki = hud.outsideSki ?? 'both';
  const backseatWarn = Boolean(hud.backseatWarn);

  const isSki = discipline === 'ski';
  const absSlip = Math.abs(Math.round(boardSlipDeg));
  const absEdge = Math.abs(Math.round(edgeAngleDeg));
  const wedgeDeg = Number((wedgeFactor * 22).toFixed(1));
  const wedgeEdgeDeg = Number((wedgeFactor * 28).toFixed(1));

  const updateTurnDial = (clientX: number, clientY: number) => {
    const el = turnDialRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const rx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ry = ((clientY - rect.top) / rect.height) * 2 - 1;
    const mag = Math.hypot(rx, ry);
    const scale = mag > 1 ? 1 / mag : 1;
    const nx = Math.max(-1, Math.min(1, rx * scale));
    const ny = Math.max(-1, Math.min(1, ry * scale));
    controlInputRef.current.dialActiveTurn = true;
    controlInputRef.current.turnAxis = nx;
    controlInputRef.current.weightFwd = -ny;
  };

  const releaseTurnDial = () => {
    turnPointerId.current = null;
    setDraggingTurn(false);
    controlInputRef.current.dialActiveTurn = false;
    controlInputRef.current.turnAxis = 0;
    controlInputRef.current.weightFwd = 0;
  };

  const updateEdgeDial = (clientX: number, clientY: number) => {
    const el = edgeDialRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const rx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ry = ((clientY - rect.top) / rect.height) * 2 - 1;
    const mag = Math.max(-1, Math.min(1, rx * (1 + Math.max(0, -ry) * 0.35)));
    controlInputRef.current.dialActiveEdge = true;
    controlInputRef.current.edgeAxis = mag;
  };

  const releaseEdgeDial = () => {
    edgePointerId.current = null;
    setDraggingEdge(false);
    controlInputRef.current.dialActiveEdge = false;
    controlInputRef.current.edgeAxis = 0;
  };

  const edgeSideLabel =
    isSki
      ? wedgeFactor > 0.14
        ? '双板犁式内刃'
        : absEdge < 5
          ? '平刃直滑'
          : edgeAngleDeg > 0
            ? '平行右立刃'
            : '平行左立刃'
      : absEdge < 5
        ? '平刃'
        : edgeAngleDeg > 0
          ? '前刃'
          : '后刃';

  const weightLabel =
    comFwd > 0.25 ? '前压' : comFwd < -0.25 ? '后压' : '居中';

  const skiWeightSummary =
    isSki && wedgeFactor > 0.18
      ? '犁式内八'
      : isSki && outsideSki !== 'both'
        ? `${weightLabel} · 外脚${outsideSki === 'left' ? '左板' : '右板'} ${outsideLoadPct}%`
        : weightLabel;

  const skiWeightSummaryMobile =
    isSki && wedgeFactor > 0.18
      ? '犁式内八'
      : isSki && outsideSki !== 'both'
        ? `${outsideSki === 'left' ? '左脚' : '右脚'} ${outsideLoadPct}%`
        : `重心 ${weightLabel}`;

  const edgeSideLabelMobile =
    isSki
      ? wedgeFactor > 0.14
        ? `内八 ${Math.round(wedgeFactor * 28)}°`
        : absEdge < 5
          ? '平刃 0°'
          : `${edgeAngleDeg > 0 ? '右刃' : '左刃'} ${absEdge}°`
      : `${absEdge}° ${edgeSideLabel}`;

  const statusBanner = (() => {
    if (carveMode === 'crash') {
      return {
        title: '碰撞障碍 · 紧急减速稳住',
        sub: '注意避开树木、缆车立柱与雪道边界',
        hot: true,
      };
    }
    if (carveMode === 'air') {
      return { title: '腾空滞空', sub: '空中姿态保持 · 准备落地吸压', hot: true };
    }
    if (carveMode === 'wedge' && isSki) {
      return {
        title: '双板犁式制动 · 双内刃切雪',
        sub: `内八制动 ${Math.round(wedgeFactor * 100)}% · 控速稳滑`,
        hot: true,
      };
    }
    if (isSki && backseatWarn) {
      return {
        title: '重心偏后 · 易后坐飘板',
        sub: 'W 前压胫骨顶紧雪鞋舌 · 恢复外脚咬刃',
        hot: true,
      };
    }
    if (carveMode === 'skid') {
      return {
        title: isSki ? '双板平行搓雪 · 侧刃急停' : '搓雪：转板 + 压刃',
        sub: isSki
          ? `双板横切 ${absSlip}° · ${absEdge}° ${edgeSideLabel}`
          : `板偏 ${absSlip}° · ${absEdge}°${edgeSideLabel} · 说慢就慢`,
        hot: true,
      };
    }
    if (carveMode === 'carve') {
      return {
        title: isSki
          ? `双板平行刻滑 · ${absEdge}° ${edgeSideLabel}`
          : `走刃刻滑 · ${absEdge}°${edgeSideLabel}`,
        sub: isSki
          ? outsideSki !== 'both'
            ? `外脚${outsideSki === 'left' ? '左板' : '右板'} ${outsideLoadPct}% 承重咬雪`
            : '双刃同步切雪过弯'
          : '雪刃咬合雪道 · 稳定抓地过弯',
        hot: false,
      };
    }
    if (comFwd > 0.35) {
      return {
        title: isSki ? '前压胫骨 · 平刃破风冲坡' : '前压重心 · 平刃冲坡',
        sub: isSki ? '重心压实鞋舌 · 双板高速直线滑行' : '重心前移 · 极速破风滑行',
        hot: false,
      };
    }
    return null;
  })();

  const haloX = 50 + comLat * 24;
  const haloY = 50 - comFwd * 24;
  const edgeGlow = Math.min(1, Math.max(absEdge / 48, wedgeFactor * 0.85));

  const bannerCard = statusBanner && (
    <div
      className={`px-3 py-1 sm:px-4 sm:py-1.5 rounded-2xl backdrop-blur-xl border text-center shadow-2xl transition-all max-w-[92vw] ${
        statusBanner.hot
          ? 'bg-[#0b111c]/85 border-[#ffd08a]/65 shadow-[0_0_24px_rgba(255,208,138,0.22)]'
          : 'bg-[#060b14]/80 border-white/15'
      }`}
    >
      <div
        className={`font-editorial text-[11px] sm:text-base font-bold tracking-wide leading-tight ${
          statusBanner.hot ? 'text-[#ffd08a]' : 'text-white'
        }`}
      >
        {statusBanner.title}
      </div>
      <div className="text-[9px] sm:text-[11px] text-slate-300 mt-0.5 truncate">
        {statusBanner.sub}
      </div>
    </div>
  );

  return (
    <div className="pointer-events-none flex flex-col gap-1.5 sm:gap-2 w-full">
      {/* Mobile-only Floating Technique Pill above dials so bottom row stays clean & unclipped */}
      {bannerCard && <div className="flex sm:hidden justify-center">{bannerCard}</div>}

      {/* Main Bottom Telemetry + Dual Dials Row */}
      <div className="flex items-end justify-between gap-1.5 sm:gap-4 w-full">
        {/* Bottom-Left Column: Speed Card + 「转板 / 双板 · 重心」 Dial */}
        <div className="flex flex-col items-start gap-1.5 sm:gap-2.5 shrink-0">
          <div className="px-2.5 py-1 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl bg-[#05080d]/80 backdrop-blur-xl border border-[#ffd08a]/20 shadow-2xl">
            <div className="flex items-baseline gap-1 sm:gap-1.5">
              <span className="text-2xl sm:text-5xl font-light tracking-tight text-white leading-none">
                {hud.speedKmh}
              </span>
              <span className="text-[8.5px] sm:text-[11px] tracking-[0.16em] text-[#ffd08a]/85 font-medium">
                KM/H
              </span>
            </div>
            <div className="mt-0.5 sm:mt-1 flex items-center gap-1.5 sm:gap-2 text-[9px] sm:text-[10px] tracking-[0.1em] uppercase text-slate-300">
              <span>风格 {hud.styleScore}</span>
              {hud.airborne ? (
                <span className="text-[#ffd08a] font-semibold">AIR</span>
              ) : (
                <span>{progressPct}%</span>
              )}
            </div>
          </div>

          <div className="flex flex-col items-center gap-1">
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#05080d]/75 border border-white/10 text-[9.5px] sm:text-[11px] tracking-wider text-white/90 shadow whitespace-nowrap max-w-[126px] sm:max-w-none truncate">
              <span className="hidden sm:inline font-medium">{isSki ? '双板 · 重心' : '转板 · 重心'}</span>
              <span className="hidden sm:inline text-[#ffd08a]">{skiWeightSummary}</span>
              <span className="sm:hidden font-medium text-[#ffd08a]">{skiWeightSummaryMobile}</span>
            </div>

            <div
              ref={turnDialRef}
              onPointerDown={(e) => {
                e.stopPropagation();
                turnPointerId.current = e.pointerId;
                e.currentTarget.setPointerCapture(e.pointerId);
                setDraggingTurn(true);
                updateTurnDial(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (turnPointerId.current === e.pointerId) {
                  updateTurnDial(e.clientX, e.clientY);
                }
              }}
              onPointerUp={(e) => {
                if (turnPointerId.current === e.pointerId) releaseTurnDial();
              }}
              onPointerCancel={(e) => {
                if (turnPointerId.current === e.pointerId) releaseTurnDial();
              }}
              title="拖拽控制转向方向（左右）与前后重心（上下），键盘 A/D/W/S 同步反馈"
              className={`pointer-events-auto relative w-[104px] h-[104px] min-[390px]:w-[110px] min-[390px]:h-[110px] sm:w-[130px] sm:h-[130px] rounded-full bg-[#060b14]/75 backdrop-blur-xl border shadow-2xl touch-none select-none cursor-grab active:cursor-grabbing transition-colors ${
                draggingTurn || absSlip > 12 || Math.abs(comFwd) > 0.2 || wedgeFactor > 0.15
                  ? 'border-[#ffd08a]/65'
                  : 'border-white/25'
              }`}
            >
              <svg viewBox="0 0 100 100" className="w-full h-full block">
                <circle
                  cx="50"
                  cy="50"
                  r="45"
                  fill="rgba(255,255,255,0.03)"
                  stroke="rgba(255,208,138,0.22)"
                  strokeWidth="1"
                />
                <line x1="50" y1="10" x2="50" y2="90" stroke="rgba(255,255,255,0.08)" strokeDasharray="2 3" />
                <line x1="10" y1="50" x2="90" y2="50" stroke="rgba(255,255,255,0.08)" strokeDasharray="2 3" />

                <g transform={`translate(50 50) rotate(${boardSlipDeg})`}>
                  {discipline === 'snowboard' ? (
                    <>
                      <rect
                        x="-10"
                        y="-36"
                        width="20"
                        height="72"
                        rx="10"
                        fill="rgba(18, 25, 38, 0.72)"
                        stroke="#ffd08a"
                        strokeWidth="1.8"
                      />
                      <path
                        d="M -10 -24 A 10 12 0 0 1 10 -24 L 10 -15 L -10 -15 Z"
                        fill="#f59e0b"
                        fillOpacity="0.92"
                      />
                      <line x1="-8" y1="-15" x2="8" y2="-15" stroke="#ffd08a" strokeWidth="1" strokeOpacity="0.7" />
                    </>
                  ) : (
                    <>
                      {([-7, 7] as const).map((baseX, idx) => {
                        const isLeft = idx === 0;
                        const sx = baseX + (isLeft ? -wedgeFactor * 2.5 : wedgeFactor * 2.5);
                        const skiAng = isLeft ? wedgeDeg : -wedgeDeg;
                        const isLoaded =
                          (isLeft && outsideSki === 'left') || (!isLeft && outsideSki === 'right');
                        return (
                          <g key={baseX} transform={`rotate(${skiAng} ${sx} 22)`}>
                            <rect
                              x={sx - 3.6}
                              y="-37"
                              width="7.2"
                              height="74"
                              rx="3.6"
                              fill={isLoaded ? 'rgba(245, 158, 11, 0.34)' : 'rgba(18, 25, 38, 0.75)'}
                              stroke="#ffd08a"
                              strokeWidth={isLoaded ? '2.1' : '1.4'}
                            />
                            <path
                              d={`M ${sx - 3.6} -28 A 3.6 7 0 0 1 ${sx + 3.6} -28 L ${sx + 3.6} -19 L ${sx - 3.6} -19 Z`}
                              fill={isLoaded ? '#ffd08a' : '#f59e0b'}
                            />
                          </g>
                        );
                      })}
                    </>
                  )}
                </g>

                <circle
                  cx={haloX}
                  cy={haloY}
                  r={draggingTurn ? 19 : 16}
                  fill={backseatWarn ? 'rgba(248, 113, 113, 0.24)' : 'rgba(255, 255, 255, 0.14)'}
                  stroke={backseatWarn ? 'rgba(248, 113, 113, 0.9)' : 'rgba(255, 255, 255, 0.75)'}
                  strokeWidth="1.6"
                />
                <circle
                  cx={50 + comLat * 10}
                  cy={50 - comFwd * 10}
                  r="4.2"
                  fill={backseatWarn ? '#fca5a5' : '#ffffff'}
                />
              </svg>
            </div>
          </div>
        </div>

        {/* Center Desktop Status Banner + Touch Jump Pill / Keyboard Whisper */}
        <div className="flex flex-col items-center gap-2 mb-1 sm:mb-2 shrink-0">
          {bannerCard && <div className="hidden sm:flex">{bannerCard}</div>}

          <button
            onPointerDown={(e) => {
              e.stopPropagation();
              controlInputRef.current.jumpQueued = true;
            }}
            className="pointer-events-auto lg:hidden w-14 h-14 sm:w-auto sm:h-auto sm:px-5 sm:py-2.5 rounded-full bg-[#ffd08a] text-[#05080d] font-semibold text-xs shadow-xl active:scale-95 transition flex items-center justify-center mb-3 whitespace-nowrap"
          >
            起跳
          </button>

          <div className="hidden lg:flex items-center gap-4 px-4 py-1.5 rounded-full bg-[#05080d]/75 backdrop-blur-xl border border-white/10 text-[11px] tracking-[0.1em] text-slate-300 whitespace-nowrap">
            <span>
              <strong className="text-[#ffd08a] font-medium">A / D</strong> 转板
            </span>
            <span>
              <strong className="text-[#ffd08a] font-medium">W / S</strong> 前后重心
            </span>
            <span>
              <strong className="text-[#ffd08a] font-medium">Q / E</strong> {isSki ? '双板立刃' : '立刃'}
            </span>
            <span>
              <strong className="text-[#ffd08a] font-medium">SPACE</strong> 起跳
            </span>
            <span>
              <strong className="text-[#ffd08a] font-medium">V / P</strong> 机位 · 摄影
            </span>
          </div>
        </div>

        {/* Bottom-Right Column: Altitude Card + 「立刃」 Dial */}
        <div className="flex flex-col items-end gap-1.5 sm:gap-2.5 shrink-0">
          <div className="px-2.5 py-1 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl bg-[#05080d]/80 backdrop-blur-xl border border-[#ffd08a]/20 shadow-2xl text-right">
            <div className="flex items-baseline justify-end gap-1 sm:gap-1.5">
              <span className="text-xl sm:text-4xl font-light tracking-tight text-white leading-none">
                {hud.altitudeM}
              </span>
              <span className="text-[8.5px] sm:text-[11px] tracking-[0.14em] text-[#ffd08a]/85 font-medium">
                M ALT
              </span>
            </div>
            <div className="mt-0.5 sm:mt-1 flex items-center justify-end gap-1.5 sm:gap-2 text-[9px] sm:text-[10px] tracking-[0.08em] uppercase text-slate-300 whitespace-nowrap">
              <span>落差 {verticalDropEst}M</span>
              <span>{hud.elapsedSec.toFixed(1)}S</span>
            </div>
          </div>

          <div className="flex flex-col items-center gap-1">
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#05080d]/75 border border-white/10 text-[9.5px] sm:text-[11px] tracking-wider text-white/90 shadow whitespace-nowrap max-w-[126px] sm:max-w-none truncate">
              <span className="hidden sm:inline font-medium">{isSki ? '双板立刃' : '立刃'}</span>
              <span className="hidden sm:inline text-[#ffd08a]">
                {isSki && wedgeFactor > 0.14
                  ? `内八 ${Math.round(wedgeFactor * 28)}°`
                  : `${absEdge}° ${edgeSideLabel}`}
              </span>
              <span className="sm:hidden font-medium text-[#ffd08a]">{edgeSideLabelMobile}</span>
            </div>

            <div
              ref={edgeDialRef}
              onPointerDown={(e) => {
                e.stopPropagation();
                edgePointerId.current = e.pointerId;
                e.currentTarget.setPointerCapture(e.pointerId);
                setDraggingEdge(true);
                updateEdgeDial(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (edgePointerId.current === e.pointerId) {
                  updateEdgeDial(e.clientX, e.clientY);
                }
              }}
              onPointerUp={(e) => {
                if (edgePointerId.current === e.pointerId) releaseEdgeDial();
              }}
              onPointerCancel={(e) => {
                if (edgePointerId.current === e.pointerId) releaseEdgeDial();
              }}
              title="左右拖拽主动压刃控制立刃角度（0°–62°），键盘 Q/E 与转向自动联动"
              className={`pointer-events-auto relative w-[104px] h-[104px] min-[390px]:w-[110px] min-[390px]:h-[110px] sm:w-[130px] sm:h-[130px] rounded-full bg-[#060b14]/75 backdrop-blur-xl border shadow-2xl touch-none select-none cursor-grab active:cursor-grabbing transition-colors ${
                draggingEdge || absEdge > 15 || wedgeFactor > 0.15
                  ? 'border-[#ffd08a]/65'
                  : 'border-white/25'
              }`}
            >
              <svg viewBox="0 0 100 100" className="w-full h-full block">
                <circle
                  cx="50"
                  cy="50"
                  r="45"
                  fill="rgba(255,255,255,0.03)"
                  stroke="rgba(255,208,138,0.22)"
                  strokeWidth="1"
                />
                <line
                  x1="8"
                  y1="54"
                  x2="92"
                  y2="54"
                  stroke="rgba(226, 238, 252, 0.35)"
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="24"
                  fill="rgba(255, 255, 255, 0.08)"
                  stroke="rgba(255, 255, 255, 0.72)"
                  strokeWidth="1.5"
                />

                {isSki ? (
                  <>
                    {([-18, 18] as const).map((cxOff, idx) => {
                      const isLeft = idx === 0;
                      const tilt =
                        wedgeFactor > 0.12
                          ? isLeft
                            ? wedgeEdgeDeg
                            : -wedgeEdgeDeg
                          : edgeAngleDeg;
                      const isLoaded =
                        (isLeft && outsideSki === 'left') || (!isLeft && outsideSki === 'right');
                      return (
                        <g key={cxOff} transform={`translate(${50 + cxOff} 54) rotate(${tilt})`}>
                          <rect
                            x="-13"
                            y="-3"
                            width="26"
                            height="6"
                            rx="3"
                            fill={isLoaded ? '#1e293b' : '#0f172a'}
                            stroke="#ffd08a"
                            strokeWidth={isLoaded ? '2.1' : 1.4 + edgeGlow * 0.6}
                          />
                          <line
                            x1="-11"
                            y1="3"
                            x2="11"
                            y2="3"
                            stroke="#fbbf24"
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
                        </g>
                      );
                    })}
                  </>
                ) : (
                  <g transform={`translate(50 54) rotate(${edgeAngleDeg})`}>
                    <path
                      d="M -32 0 Q 0 -10 32 0"
                      fill="none"
                      stroke="#f59e0b"
                      strokeOpacity={0.25 + edgeGlow * 0.65}
                      strokeWidth="3"
                    />
                    <rect
                      x="-36"
                      y="-3.5"
                      width="72"
                      height="7"
                      rx="3.5"
                      fill="#0f172a"
                      stroke="#ffd08a"
                      strokeWidth={1.6 + edgeGlow * 0.8}
                    />
                    <line
                      x1="-33"
                      y1="3.5"
                      x2="33"
                      y2="3.5"
                      stroke="#fbbf24"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  </g>
                )}
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
