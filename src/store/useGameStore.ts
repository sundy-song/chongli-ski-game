import { create } from 'zustand';
import type {
  GearCategory,
  GearItem,
  Gender,
  RiderProfile,
  ShowcaseBackdrop,
  ShowcasePose,
  SkiDiscipline,
  SnowboardStance,
} from '../types';
import { gearById, getGearByCategory } from '../data/catalog';
import { CHARACTERS_64, DEFAULT_CHARACTER_ID, getCharacterById } from '../data/characters';
import { parseShareUrlFromLocation } from '../utils/share';
import type { ChaseCamera } from '../three/chaseCamera';

export type AppView = 'menu' | 'outfit' | 'resorts' | 'play' | 'terrain';

export type CameraPreset = 'full' | 'head' | 'board' | 'back';

export interface RunResult {
  resortName: string;
  trailName: string;
  trailDifficulty: string;
  distanceM: number;
  elapsedSec: number;
  topSpeedKmh: number;
  styleScore: number;
  tricksLanded: number;
}

const DEFAULT_CHAR = getCharacterById(DEFAULT_CHARACTER_ID);

const DEFAULT_PROFILE: RiderProfile = {
  characterId: DEFAULT_CHAR.id,
  nickname: DEFAULT_CHAR.name,
  gender: DEFAULT_CHAR.gender,
  heightCm: DEFAULT_CHAR.defaultHeightCm,
  discipline: DEFAULT_CHAR.defaultDiscipline,
  stance: 'regular',
  headwearMode: 'beanie',
  gogglePosition: 'forehead',
  showcasePose: 'victory_chill',
  showcaseBackdrop: 'blindbox_pastel',
  loadout: { ...DEFAULT_CHAR.recommendedLoadout },
};

const initialParsed = parseShareUrlFromLocation(DEFAULT_PROFILE);

interface GameState {
  view: AppView;
  cameraMode: ChaseCamera;
  graphicsQuality: 'film' | 'clean';
  soundOn: boolean;
  profile: RiderProfile;
  fromShareLink: boolean;
  cameraPreset: CameraPreset;
  cameraPresetNonce: number;
  selectedResortId: string;
  selectedTrailId: string;
  lastRunResult: RunResult | null;

  setView: (view: AppView) => void;
  setCameraMode: (mode: ChaseCamera) => void;
  setGraphicsQuality: (quality: 'film' | 'clean') => void;
  setSoundOn: (on: boolean) => void;
  dismissShareBanner: () => void;
  selectCharacter: (characterId: string, applyRecommendedGear?: boolean) => void;
  randomizeCharacter: (applyRecommendedGear?: boolean) => void;
  setGender: (gender: Gender) => void;
  setHeightCm: (heightCm: number) => void;
  setDiscipline: (discipline: SkiDiscipline) => void;
  setStance: (stance: SnowboardStance) => void;
  setHeadwearMode: (mode: 'beanie' | 'helmet') => void;
  setGogglePosition: (pos: 'forehead' | 'eyes') => void;
  setShowcasePose: (pose: ShowcasePose) => void;
  setShowcaseBackdrop: (backdrop: ShowcaseBackdrop) => void;
  selectGear: (category: GearCategory, itemId: string) => void;
  randomizeOutfit: () => void;
  triggerCameraPreset: (preset: CameraPreset) => void;
  selectResortTrail: (resortId: string, trailId: string) => void;
  setLastRunResult: (result: RunResult | null) => void;
  getEquippedItems: () => GearItem[];
  getTotalPriceCny: () => number;
}

const CATEGORY_TO_LOADOUT_KEY: Record<GearCategory, keyof RiderProfile['loadout']> = {
  jacket: 'jacketId',
  pants: 'pantsId',
  helmet: 'helmetId',
  goggles: 'gogglesId',
  snowboard: 'snowboardId',
  snowboard_bindings: 'snowboardBindingsId',
  snowboard_boots: 'snowboardBootsId',
  skis: 'skisId',
  ski_boots: 'skiBootsId',
  ski_poles: 'skiPolesId',
};

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export const useGameStore = create<GameState>((set, get) => ({
  view: 'menu',
  cameraMode: 'chase',
  graphicsQuality: 'film',
  soundOn: true,
  profile: initialParsed.profile,
  fromShareLink: initialParsed.fromShareLink,
  cameraPreset: 'full',
  cameraPresetNonce: 0,
  selectedResortId: 'thaiwoo',
  selectedTrailId: 'tw-4c-huaerzi',
  lastRunResult: null,

  setView: (view) => set({ view }),
  setCameraMode: (cameraMode) => set({ cameraMode }),
  setGraphicsQuality: (graphicsQuality) => set({ graphicsQuality }),
  setSoundOn: (soundOn) => set({ soundOn }),
  dismissShareBanner: () => set({ fromShareLink: false }),

  selectCharacter: (characterId, applyRecommendedGear = true) =>
    set((state) => {
      const char = getCharacterById(characterId);
      return {
        profile: {
          ...state.profile,
          characterId: char.id,
          nickname: char.name,
          gender: char.gender,
          heightCm: char.defaultHeightCm,
          discipline: applyRecommendedGear ? char.defaultDiscipline : state.profile.discipline,
          loadout: applyRecommendedGear ? { ...char.recommendedLoadout } : state.profile.loadout,
        },
      };
    }),

  randomizeCharacter: (applyRecommendedGear = true) => {
    const picked = pickRandom(CHARACTERS_64);
    get().selectCharacter(picked.id, applyRecommendedGear);
  },

  setGender: (gender) =>
    set((state) => ({ profile: { ...state.profile, gender } })),

  setHeightCm: (heightCm) =>
    set((state) => ({
      profile: {
        ...state.profile,
        heightCm: Math.max(125, Math.min(200, Math.round(heightCm))),
      },
    })),

  setDiscipline: (discipline) =>
    set((state) => ({ profile: { ...state.profile, discipline } })),

  setStance: (stance) =>
    set((state) => ({ profile: { ...state.profile, stance } })),

  setHeadwearMode: (headwearMode) =>
    set((state) => ({ profile: { ...state.profile, headwearMode } })),

  setGogglePosition: (gogglePosition) =>
    set((state) => ({ profile: { ...state.profile, gogglePosition } })),

  setShowcasePose: (showcasePose) =>
    set((state) => ({ profile: { ...state.profile, showcasePose } })),

  setShowcaseBackdrop: (showcaseBackdrop) =>
    set((state) => ({ profile: { ...state.profile, showcaseBackdrop } })),

  selectGear: (category, itemId) =>
    set((state) => {
      const key = CATEGORY_TO_LOADOUT_KEY[category];
      const autoHelmet = category === 'helmet' ? { headwearMode: 'helmet' as const } : {};
      return {
        profile: {
          ...state.profile,
          ...autoHelmet,
          loadout: {
            ...state.profile.loadout,
            [key]: itemId,
          },
        },
      };
    }),

  randomizeOutfit: () =>
    set((state) => ({
      profile: {
        ...state.profile,
        loadout: {
          jacketId: pickRandom(getGearByCategory('jacket')).id,
          pantsId: pickRandom(getGearByCategory('pants')).id,
          helmetId: pickRandom(getGearByCategory('helmet')).id,
          gogglesId: pickRandom(getGearByCategory('goggles')).id,
          snowboardId: pickRandom(getGearByCategory('snowboard')).id,
          snowboardBindingsId: pickRandom(getGearByCategory('snowboard_bindings')).id,
          snowboardBootsId: pickRandom(getGearByCategory('snowboard_boots')).id,
          skisId: pickRandom(getGearByCategory('skis')).id,
          skiBootsId: pickRandom(getGearByCategory('ski_boots')).id,
          skiPolesId: pickRandom(getGearByCategory('ski_poles')).id,
        },
      },
    })),

  triggerCameraPreset: (cameraPreset) =>
    set((state) => ({
      cameraPreset,
      cameraPresetNonce: state.cameraPresetNonce + 1,
    })),

  selectResortTrail: (selectedResortId, selectedTrailId) =>
    set({ selectedResortId, selectedTrailId }),

  setLastRunResult: (lastRunResult) => set({ lastRunResult }),

  getEquippedItems: () => {
    const { discipline, loadout } = get().profile;
    const ids =
      discipline === 'snowboard'
        ? [
            loadout.jacketId,
            loadout.pantsId,
            loadout.helmetId,
            loadout.gogglesId,
            loadout.snowboardId,
            loadout.snowboardBindingsId,
            loadout.snowboardBootsId,
          ]
        : [
            loadout.jacketId,
            loadout.pantsId,
            loadout.helmetId,
            loadout.gogglesId,
            loadout.skisId,
            loadout.skiBootsId,
            loadout.skiPolesId,
          ];
    return ids
      .map((id) => (id ? gearById[id] : undefined))
      .filter((item): item is GearItem => Boolean(item));
  },

  getTotalPriceCny: () => {
    return get()
      .getEquippedItems()
      .reduce((sum, item) => sum + item.referencePriceCny, 0);
  },
}));
