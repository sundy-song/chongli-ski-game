import React from 'react';
import type { RiderProfile } from '../../types';
import { ChibiRiderModel } from './ChibiRiderModel';
import { ColdSmokeRiderModel } from './ColdSmokeRiderModel';

interface RiderAvatarProps {
  profile: RiderProfile;
  carveLean?: number;
  edgeAngle?: number;
  boardSlipRad?: number;
  comFwd?: number;
  crouchFactor?: number;
  airborne?: boolean;
  speedKmh?: number;
  inGameMode?: boolean;
  headlampIntensity?: number;
}

/**
 * Unified Dual-Style Rider Switch:
 * - 'realistic': 22,300-tri 28-bone Tripo3D PBR rider with analytical IK & dynamic brand recoloring
 * - 'chibi': 64-MBTI Q-style blind-box chibi rider
 */
export const RiderAvatar: React.FC<RiderAvatarProps> = ({
  profile,
  carveLean = 0,
  edgeAngle,
  boardSlipRad = 0,
  comFwd = 0,
  crouchFactor = 0,
  airborne = false,
  speedKmh = 0,
  inGameMode = false,
  headlampIntensity = 0,
}) => {
  if (profile.avatarStyle === 'chibi') {
    return (
      <ChibiRiderModel
        key="chibi"
        profile={profile}
        carveLean={carveLean}
        edgeAngle={edgeAngle}
        boardSlipRad={boardSlipRad}
        crouchFactor={crouchFactor}
        inGameMode={inGameMode}
      />
    );
  }

  return (
    <ColdSmokeRiderModel
      key="realistic"
      profile={profile}
      carveLean={carveLean}
      edgeAngle={edgeAngle}
      boardSlipRad={boardSlipRad}
      comFwd={comFwd}
      crouchFactor={crouchFactor}
      airborne={airborne}
      speedKmh={speedKmh}
      inGameMode={inGameMode}
      headlampIntensity={headlampIntensity}
    />
  );
};
