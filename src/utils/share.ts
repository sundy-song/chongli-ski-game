import type {
  RiderProfile,
  ShareableLoadoutPayload,
  ShowcaseBackdrop,
  ShowcasePose,
} from '../types';
import { gearById } from '../data/catalog';
import { characterById, DEFAULT_CHARACTER_ID } from '../data/characters';

function toBase64Url(json: string): string {
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(encoded: string): string {
  const padded =
    encoded.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((encoded.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * 将当前盲盒 Q 版角色与真实穿搭状态编码为可永久分享的 URL
 */
export function buildShareUrl(profile: RiderProfile): string {
  const payload: ShareableLoadoutPayload = {
    v: 3,
    av: profile.avatarStyle === 'chibi' ? 'cb' : 'rl',
    ch: profile.characterId,
    g: profile.gender === 'female' ? 'f' : 'm',
    h: profile.heightCm,
    d: profile.discipline === 'ski' ? 'sk' : 'sb',
    st: profile.discipline === 'snowboard' ? (profile.stance === 'goofy' ? 'g' : 'r') : undefined,
    hw: profile.headwearMode === 'helmet' ? 'hm' : 'bn',
    gp: profile.gogglePosition === 'eyes' ? 'ey' : 'fh',
    eq: {
      jk: profile.loadout.jacketId,
      pt: profile.loadout.pantsId,
      hm: profile.loadout.helmetId,
      gg: profile.loadout.gogglesId,
      bd:
        profile.discipline === 'snowboard'
          ? profile.loadout.snowboardId
          : profile.loadout.skisId,
      bn:
        profile.discipline === 'snowboard'
          ? profile.loadout.snowboardBindingsId
          : undefined,
      bt:
        (profile.discipline === 'snowboard'
          ? profile.loadout.snowboardBootsId
          : profile.loadout.skiBootsId) ?? '',
      pl: profile.discipline === 'ski' ? profile.loadout.skiPolesId : undefined,
    },
    bg: profile.showcaseBackdrop,
    ps: profile.showcasePose,
  };

  const token = toBase64Url(JSON.stringify(payload));
  const url = new URL(window.location.href);
  url.searchParams.set('ootd', token);
  return url.toString();
}

const VALID_BACKDROPS: ShowcaseBackdrop[] = [
  'blindbox_pastel',
  'chongli_summit',
  'lodge_deck',
  'studio_clean',
];

const VALID_POSES: ShowcasePose[] = [
  'idle_holding_gear',
  'strapped_in_ready',
  'carving_action',
  'victory_chill',
];

/**
 * 从当前浏览器 URL 解析 ?ootd=... 分享参数（兼容 v1 与 v2）
 */
export function parseShareUrlFromLocation(
  fallback: RiderProfile
): { profile: RiderProfile; fromShareLink: boolean } {
  try {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('ootd');
    if (!token) {
      return { profile: fallback, fromShareLink: false };
    }
    const raw = JSON.parse(fromBase64Url(token)) as Partial<ShareableLoadoutPayload>;
    if ((raw.v !== 1 && raw.v !== 2 && raw.v !== 3) || !raw.eq) {
      return { profile: fallback, fromShareLink: false };
    }

    const safeGear = (id: string | undefined, fb: string | undefined): string =>
      id && gearById[id] ? id : (fb ?? '');

    const characterId =
      raw.ch && characterById[raw.ch] ? raw.ch : DEFAULT_CHARACTER_ID;
    const discipline = raw.d === 'sk' ? 'ski' : 'snowboard';
    const heightCm = Math.max(125, Math.min(200, Number(raw.h) || fallback.heightCm));

    const profile: RiderProfile = {
      characterId,
      nickname: '好友分享穿搭',
      avatarStyle: raw.av === 'cb' ? 'chibi' : 'realistic',
      gender: raw.g === 'f' ? 'female' : 'male',
      heightCm,
      discipline,
      stance: raw.st === 'g' ? 'goofy' : 'regular',
      headwearMode: raw.hw === 'hm' ? 'helmet' : 'beanie',
      gogglePosition: raw.gp === 'ey' ? 'eyes' : 'forehead',
      showcaseBackdrop: VALID_BACKDROPS.includes(raw.bg as ShowcaseBackdrop)
        ? (raw.bg as ShowcaseBackdrop)
        : fallback.showcaseBackdrop,
      showcasePose: VALID_POSES.includes(raw.ps as ShowcasePose)
        ? (raw.ps as ShowcasePose)
        : fallback.showcasePose,
      loadout: {
        jacketId: safeGear(raw.eq.jk, fallback.loadout.jacketId),
        pantsId: safeGear(raw.eq.pt, fallback.loadout.pantsId),
        helmetId: safeGear(raw.eq.hm, fallback.loadout.helmetId),
        gogglesId: safeGear(raw.eq.gg, fallback.loadout.gogglesId),
        snowboardId:
          discipline === 'snowboard'
            ? safeGear(raw.eq.bd, fallback.loadout.snowboardId)
            : fallback.loadout.snowboardId,
        snowboardBindingsId:
          discipline === 'snowboard'
            ? safeGear(raw.eq.bn, fallback.loadout.snowboardBindingsId)
            : fallback.loadout.snowboardBindingsId,
        snowboardBootsId:
          discipline === 'snowboard'
            ? safeGear(raw.eq.bt, fallback.loadout.snowboardBootsId)
            : fallback.loadout.snowboardBootsId,
        skisId:
          discipline === 'ski'
            ? safeGear(raw.eq.bd, fallback.loadout.skisId)
            : fallback.loadout.skisId,
        skiBootsId:
          discipline === 'ski'
            ? safeGear(raw.eq.bt, fallback.loadout.skiBootsId)
            : fallback.loadout.skiBootsId,
        skiPolesId:
          discipline === 'ski'
            ? safeGear(raw.eq.pl, fallback.loadout.skiPolesId)
            : fallback.loadout.skiPolesId,
      },
    };

    return { profile, fromShareLink: true };
  } catch {
    return { profile: fallback, fromShareLink: false };
  }
}
