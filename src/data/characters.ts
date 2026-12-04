import type {
  AgeGroup,
  CharacterPreset,
  ChibiAppearance,
  GearLoadout,
  Gender,
  MbtiGroup,
  MbtiType,
  SkiDiscipline,
} from '../types';

export interface MbtiMeta {
  type: MbtiType;
  group: MbtiGroup;
  title: string;
  color: string;
  bgSoft: string;
  badgeClass: string;
}

export const MBTI_GROUP_META: Record<
  MbtiGroup,
  { label: string; color: string; pillBg: string; border: string }
> = {
  analysts: {
    label: '紫老头 NT 策略派',
    color: '#8B5CF6',
    pillBg: 'bg-violet-500/12 text-violet-700',
    border: 'border-violet-300/70',
  },
  diplomats: {
    label: '绿蝴蝶 NF 浪漫派',
    color: '#10B981',
    pillBg: 'bg-emerald-500/12 text-emerald-700',
    border: 'border-emerald-300/70',
  },
  sentinels: {
    label: '蓝守护 SJ 稳健派',
    color: '#0EA5E9',
    pillBg: 'bg-sky-500/12 text-sky-700',
    border: 'border-sky-300/70',
  },
  explorers: {
    label: '黄探险 SP 玩家派',
    color: '#F59E0B',
    pillBg: 'bg-amber-500/12 text-amber-700',
    border: 'border-amber-300/70',
  },
};

export const MBTI_META_LIST: MbtiMeta[] = [
  { type: 'INTJ', group: 'analysts', title: '雪场策展人', color: '#7C3AED', bgSoft: '#EDE9FE', badgeClass: 'bg-violet-100 text-violet-800 border-violet-200' },
  { type: 'INTP', group: 'analysts', title: '刻滑极客', color: '#8B5CF6', bgSoft: '#F3E8FF', badgeClass: 'bg-purple-100 text-purple-800 border-purple-200' },
  { type: 'ENTJ', group: 'analysts', title: '黑道统帅', color: '#6D28D9', bgSoft: '#E0E7FF', badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  { type: 'ENTP', group: 'analysts', title: '整活鬼才', color: '#9333EA', bgSoft: '#FAE8FF', badgeClass: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200' },

  { type: 'INFJ', group: 'diplomats', title: '粉雪诗人', color: '#059669', bgSoft: '#D1FAE5', badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  { type: 'INFP', group: 'diplomats', title: '甜梦小鹿', color: '#10B981', bgSoft: '#ECFDF5', badgeClass: 'bg-teal-100 text-teal-800 border-teal-200' },
  { type: 'ENFJ', group: 'diplomats', title: '暖阳领滑员', color: '#14B8A6', bgSoft: '#CCFBF1', badgeClass: 'bg-cyan-100 text-cyan-800 border-cyan-200' },
  { type: 'ENFP', group: 'diplomats', title: '雪圈开心果', color: '#22C55E', bgSoft: '#DCFCE7', badgeClass: 'bg-green-100 text-green-800 border-green-200' },

  { type: 'ISTJ', group: 'sentinels', title: '面条雪质检员', color: '#0284C7', bgSoft: '#E0F2FE', badgeClass: 'bg-sky-100 text-sky-800 border-sky-200' },
  { type: 'ISFJ', group: 'sentinels', title: '木屋暖心官', color: '#0EA5E9', bgSoft: '#E0F7FA', badgeClass: 'bg-sky-100 text-sky-700 border-sky-200' },
  { type: 'ESTJ', group: 'sentinels', title: '缆车早鸟王', color: '#2563EB', bgSoft: '#DBEAFE', badgeClass: 'bg-blue-100 text-blue-800 border-blue-200' },
  { type: 'ESFJ', group: 'sentinels', title: 'OOTD 拍照官', color: '#38BDF8', bgSoft: '#F0F9FF', badgeClass: 'bg-sky-100 text-cyan-800 border-cyan-200' },

  { type: 'ISTP', group: 'explorers', title: '高冷平花侠', color: '#D97706', bgSoft: '#FEF3C7', badgeClass: 'bg-amber-100 text-amber-800 border-amber-200' },
  { type: 'ISFP', group: 'explorers', title: '日落美学控', color: '#F59E0B', bgSoft: '#FFEDD5', badgeClass: 'bg-orange-100 text-orange-800 border-orange-200' },
  { type: 'ESTP', group: 'explorers', title: '飞包狂飙客', color: '#EA580C', bgSoft: '#FEE2E2', badgeClass: 'bg-rose-100 text-rose-800 border-rose-200' },
  { type: 'ESFP', group: 'explorers', title: '雪场女团C位', color: '#EC4899', bgSoft: '#FCE7F3', badgeClass: 'bg-pink-100 text-pink-800 border-pink-200' },
];

export const MBTI_META_BY_TYPE: Record<MbtiType, MbtiMeta> = Object.fromEntries(
  MBTI_META_LIST.map((m) => [m.type, m])
) as Record<MbtiType, MbtiMeta>;

/** 8 curated high-aesthetic outfit loadouts matched to character vibes */
const OUTFIT_PRESETS: Record<string, GearLoadout> = {
  // 1. 冰川白 mint 街头平花（适配甜酷/潮玩）
  streetMint: {
    jacketId: 'jk-nobaday-pro',
    pantsId: 'pt-nobaday-baggy',
    helmetId: 'hm-oakley-mod5',
    gogglesId: 'gg-anon-m4',
    snowboardId: 'sb-burton-custom',
    snowboardBindingsId: 'bn-union-force',
    snowboardBootsId: 'sbt-thirtytwo-tm2',
    skisId: 'sk-faction-prodigy2',
    skiBootsId: 'skbt-dalbello-panterra',
    skiPolesId: 'pl-swix-techlite',
  },
  // 2. 沙灰暖棕 [ak] 高级极简（适配文艺/温柔/治愈）
  sandMinimal: {
    jacketId: 'jk-burton-ak-cyclic',
    pantsId: 'pt-volcom-gore',
    helmetId: 'hm-anon-merak',
    gogglesId: 'gg-oakley-flightdeck',
    snowboardId: 'sb-jones-flagship',
    snowboardBindingsId: 'bn-burton-stepon-genesis',
    snowboardBootsId: 'sbt-thirtytwo-tm2',
    skisId: 'sk-salomon-qst98',
    skiBootsId: 'skbt-tecnica-mach1',
    skiPolesId: 'pl-bd-traverse',
  },
  // 3. 始祖鸟明黄撞橘大山战袍（适配能量/领导/运动）
  alpineGold: {
    jacketId: 'jk-arcteryx-rush',
    pantsId: 'pt-burton-ak-bib',
    helmetId: 'hm-poc-obex',
    gogglesId: 'gg-oakley-flightdeck',
    snowboardId: 'sb-nitro-teampro',
    snowboardBindingsId: 'bn-burton-cartelx',
    snowboardBootsId: 'sbt-burton-photon',
    skisId: 'sk-atomic-redster-g9',
    skiBootsId: 'skbt-atomic-hawx120',
    skiPolesId: 'pl-leki-venom',
  },
  // 4. 北面信号蓝极地精英（适配冷静/学霸/竞技双板）
  navyPro: {
    jacketId: 'jk-tnf-brigandine',
    pantsId: 'pt-burton-ak-bib',
    helmetId: 'hm-smith-vantage',
    gogglesId: 'gg-dragon-pxv',
    snowboardId: 'sb-capita-doa',
    snowboardBindingsId: 'bn-burton-stepon-genesis',
    snowboardBootsId: 'sbt-burton-photon',
    skisId: 'sk-head-supershape',
    skiBootsId: 'skbt-lange-rs130',
    skiPolesId: 'pl-atomic-carbon',
  },
  // 5. 荒野橄榄绿工装潮流（适配松弛感/自然/银发老炮）
  oliveCargo: {
    jacketId: 'jk-burton-ak-cyclic',
    pantsId: 'pt-arcteryx-sabre',
    helmetId: 'hm-anon-merak',
    gogglesId: 'gg-smith-4dmag',
    snowboardId: 'sb-jones-flagship',
    snowboardBindingsId: 'bn-union-force',
    snowboardBootsId: 'sbt-deeluxe-empire',
    skisId: 'sk-salomon-qst98',
    skiBootsId: 'skbt-dalbello-panterra',
    skiPolesId: 'pl-bd-traverse',
  },
  // 6. 黑粉霓虹公园潮人（适配辣妹/酷盖/公园飞包）
  neonPark: {
    jacketId: 'jk-nobaday-pro',
    pantsId: 'pt-burton-ak-bib',
    helmetId: 'hm-oakley-mod5',
    gogglesId: 'gg-dragon-pxv',
    snowboardId: 'sb-capita-doa',
    snowboardBindingsId: 'bn-flux-xf',
    snowboardBootsId: 'sbt-vans-infuse',
    skisId: 'sk-faction-prodigy2',
    skiBootsId: 'skbt-atomic-hawx120',
    skiPolesId: 'pl-leki-venom',
  },
  // 7. 烈焰红黑竞技赛道（适配狂飙/黑道玩家）
  crimsonRace: {
    jacketId: 'jk-arcteryx-rush',
    pantsId: 'pt-arcteryx-sabre',
    helmetId: 'hm-smith-vantage',
    gogglesId: 'gg-anon-m4',
    snowboardId: 'sb-nitro-teampro',
    snowboardBindingsId: 'bn-flux-xf',
    snowboardBootsId: 'sbt-vans-infuse',
    skisId: 'sk-atomic-redster-g9',
    skiBootsId: 'skbt-lange-rs130',
    skiPolesId: 'pl-atomic-carbon',
  },
  // 8. 雾霾灰蓝冬奥轻奢（适配稳重/知性/优雅双板）
  glacierChic: {
    jacketId: 'jk-tnf-brigandine',
    pantsId: 'pt-nobaday-baggy',
    helmetId: 'hm-oakley-mod5',
    gogglesId: 'gg-smith-4dmag',
    snowboardId: 'sb-burton-custom',
    snowboardBindingsId: 'bn-union-force',
    snowboardBootsId: 'sbt-burton-photon',
    skisId: 'sk-head-supershape',
    skiBootsId: 'skbt-tecnica-mach1',
    skiPolesId: 'pl-swix-techlite',
  },
};

type RawCharacterTuple = [
  id: string,
  name: string,
  mbti: MbtiType,
  gender: Gender,
  ageGroup: AgeGroup,
  tagline: string,
  discipline: SkiDiscipline,
  outfitKey: keyof typeof OUTFIT_PRESETS,
  appearance: ChibiAppearance
];

const RAW_CHARACTERS: RawCharacterTuple[] = [
  // ==================== 1. INTJ (4) ====================
  ['intj-f-young', '墨璃', 'INTJ', 'female', 'young', '高冷黑紫美学，只滑机压压雪头班车', 'snowboard', 'neonPark', {
    skinTone: '#FDE7DC', blushColor: '#F49AA8', blushStyle: 'soft_cheek',
    eyeStyle: 'cool_cat', eyeColor: '#5B3A82', eyebrowStyle: 'straight_cool', mouthStyle: 'cool_smirk',
    hairStyle: 'bob_bangs', hairColor: '#1E1B2E', hairHighlightColor: '#8B5CF6',
    facialExtras: ['beauty_mark'], defaultHeadwear: 'cat_beanie', headwearColor: '#2E2347', headwearAccent: '#C4B5FD', earAccessory: 'silver_hoop',
  }],
  ['intj-m-young', '陆沉', 'INTJ', 'male', 'young', '路线早已算好角度，4G 兰巴达零失误下山', 'ski', 'navyPro', {
    skinTone: '#F7DCD0', blushColor: '#E89B96', blushStyle: 'soft_cheek',
    eyeStyle: 'sharp_hero', eyeColor: '#2B3A67', eyebrowStyle: 'straight_cool', mouthStyle: 'cool_smirk',
    hairStyle: 'curtain_part', hairColor: '#232634',
    facialExtras: ['round_glasses'], defaultHeadwear: 'patch_beanie', headwearColor: '#1E293B', headwearAccent: '#38BDF8', earAccessory: 'none',
  }],
  ['intj-m-kid', '小星河', 'INTJ', 'male', 'kid', '七岁就会算坡度的小小数据迷', 'snowboard', 'streetMint', {
    skinTone: '#FFE5D8', blushColor: '#FF9E9E', blushStyle: 'peach_across',
    eyeStyle: 'starry_bright', eyeColor: '#3B4275', eyebrowStyle: 'straight_cool', mouthStyle: 'gentle_smile',
    hairStyle: 'textured_crop', hairColor: '#2B2638',
    facialExtras: ['round_glasses'], defaultHeadwear: 'pom_beanie', headwearColor: '#312E81', headwearAccent: '#A5B4FC', earAccessory: 'none',
  }],
  ['intj-f-senior', '林岚教授', 'INTJ', 'female', 'senior', '银发优雅女战神，从崇礼开滑到北海道', 'ski', 'glacierChic', {
    skinTone: '#F6DDD2', blushColor: '#E59CA4', blushStyle: 'soft_cheek',
    eyeStyle: 'gentle_arc', eyeColor: '#4A5568', eyebrowStyle: 'soft_arch', mouthStyle: 'gentle_smile',
    hairStyle: 'silver_bun', hairColor: '#E2E8F0', hairHighlightColor: '#CBD5E1',
    facialExtras: ['round_glasses'], defaultHeadwear: 'pom_beanie', headwearColor: '#4C1D95', headwearAccent: '#DDD6FE', earAccessory: 'pearl_drop',
  }],

  // ==================== 2. INTP (4) ====================
  ['intp-f-young', '眠眠', 'INTP', 'female', 'young', '戴着针织帽听 Lo-fi，慢悠悠刷 4J 莎萨', 'snowboard', 'sandMinimal', {
    skinTone: '#FFE8DD', blushColor: '#FFA1A8', blushStyle: 'peach_across',
    eyeStyle: 'gentle_arc', eyeColor: '#4C3B6E', eyebrowStyle: 'soft_arch', mouthStyle: 'lollipop_chill',
    hairStyle: 'bob_bangs', hairColor: '#1F1D24',
    facialExtras: ['none'], defaultHeadwear: 'patch_beanie', headwearColor: '#E7D8C9', headwearAccent: '#FACC15', earAccessory: 'star_stud',
  }],
  ['intp-m-young', '周序', 'INTP', 'male', 'young', '研究固定器角度能聊两小时的器材党', 'snowboard', 'oliveCargo', {
    skinTone: '#F8DFD3', blushColor: '#EE9F9B', blushStyle: 'soft_cheek',
    eyeStyle: 'cool_cat', eyeColor: '#3D4856', eyebrowStyle: 'straight_cool', mouthStyle: 'gentle_smile',
    hairStyle: 'wolf_mullet', hairColor: '#2F3340',
    facialExtras: ['round_glasses'], defaultHeadwear: 'patch_beanie', headwearColor: '#374151', headwearAccent: '#A78BFA', earAccessory: 'silver_hoop',
  }],
  ['intp-f-kid', '小糯米', 'INTP', 'female', 'kid', '发呆五分钟，上板一秒丝滑换刃', 'ski', 'streetMint', {
    skinTone: '#FFE6DC', blushColor: '#FF9EAA', blushStyle: 'peach_across',
    eyeStyle: 'starry_bright', eyeColor: '#4B3F72', eyebrowStyle: 'soft_arch', mouthStyle: 'pout_kiss',
    hairStyle: 'twin_buns', hairColor: '#3A2E39',
    facialExtras: ['freckles'], defaultHeadwear: 'cat_beanie', headwearColor: '#D8B4FE', headwearAccent: '#FDF4FF', earAccessory: 'none',
  }],
  ['intp-m-mature', '老猫大叔', 'INTP', 'male', 'mature', '自己打蜡修刃的雪具店神秘老板', 'snowboard', 'sandMinimal', {
    skinTone: '#F2D2C2', blushColor: '#DF9186', blushStyle: 'sun_kissed',
    eyeStyle: 'warm_smile', eyeColor: '#4A3728', eyebrowStyle: 'thick_warm', mouthStyle: 'cool_smirk',
    hairStyle: 'curly_fluffy', hairColor: '#3F3735',
    facialExtras: ['light_stubble', 'round_glasses'], defaultHeadwear: 'earflap_hat', headwearColor: '#5B4B49', headwearAccent: '#C4B5FD', earAccessory: 'none',
  }],

  // ==================== 3. ENTJ (4) ====================
  ['entj-f-young', '顾飒', 'ENTJ', 'female', 'young', '八点准时顶门坐 4 索头班箱，绝不排队', 'ski', 'crimsonRace', {
    skinTone: '#FCE1D5', blushColor: '#EF8D90', blushStyle: 'soft_cheek',
    eyeStyle: 'sharp_hero', eyeColor: '#312E81', eyebrowStyle: 'straight_cool', mouthStyle: 'cool_smirk',
    hairStyle: 'high_ponytail', hairColor: '#221E29',
    facialExtras: ['beauty_mark'], defaultHeadwear: 'patch_beanie', headwearColor: '#1E1B4B', headwearAccent: '#F59E0B', earAccessory: 'silver_hoop',
  }],
  ['entj-m-young', '霍骁', 'ENTJ', 'male', 'young', '团建滑雪必须全员拿下华尔兹大回转', 'ski', 'alpineGold', {
    skinTone: '#F5D6C6', blushColor: '#E58F84', blushStyle: 'sun_kissed',
    eyeStyle: 'sharp_hero', eyeColor: '#262C40', eyebrowStyle: 'thick_warm', mouthStyle: 'cool_smirk',
    hairStyle: 'slick_back', hairColor: '#1E2028',
    facialExtras: ['none'], defaultHeadwear: 'patch_beanie', headwearColor: '#312E81', headwearAccent: '#FBBF24', earAccessory: 'none',
  }],
  ['entj-m-kid', '小霸王龙', 'ENTJ', 'male', 'kid', '才九岁就要带爸爸妈妈冲 10A 巴洛克', 'snowboard', 'alpineGold', {
    skinTone: '#FFE1D3', blushColor: '#FF9494', blushStyle: 'peach_across',
    eyeStyle: 'sharp_hero', eyeColor: '#3B2F63', eyebrowStyle: 'playful_raised', mouthStyle: 'big_grin',
    hairStyle: 'spiky_energetic', hairColor: '#2A2233',
    facialExtras: ['nose_bandaid'], defaultHeadwear: 'earflap_hat', headwearColor: '#4338CA', headwearAccent: '#FDE047', earAccessory: 'none',
  }],
  ['entj-f-mature', '沈姐', 'ENTJ', 'female', 'mature', '崇礼雪场俱乐部女掌门，带队刷遍八大场', 'ski', 'navyPro', {
    skinTone: '#F7DCD0', blushColor: '#EA9095', blushStyle: 'soft_cheek',
    eyeStyle: 'cool_cat', eyeColor: '#3C2F57', eyebrowStyle: 'straight_cool', mouthStyle: 'sweet_smile',
    hairStyle: 'pixie_short', hairColor: '#3A2D42', hairHighlightColor: '#A78BFA',
    facialExtras: ['cool_shades'], defaultHeadwear: 'pom_beanie', headwearColor: '#581C87', headwearAccent: '#FDE68A', earAccessory: 'pearl_drop',
  }],

  // ==================== 4. ENTP (4) ====================
  ['entp-f-young', '七喜', 'ENTP', 'female', 'young', '嘴里叼棒棒糖，在锐舞公园反脚起跳', 'snowboard', 'neonPark', {
    skinTone: '#FFE5DA', blushColor: '#FF99A4', blushStyle: 'peach_across',
    eyeStyle: 'sweet_wink', eyeColor: '#6D28D9', eyebrowStyle: 'playful_raised', mouthStyle: 'lollipop_chill',
    hairStyle: 'wolf_mullet', hairColor: '#272030', hairHighlightColor: '#EC4899',
    facialExtras: ['nose_bandaid'], defaultHeadwear: 'patch_beanie', headwearColor: '#EFE4D4', headwearAccent: '#EC4899', earAccessory: 'star_stud',
  }],
  ['entp-m-young', '阿野', 'ENTP', 'male', 'young', '脑洞比跳台还大，天天拍雪圈整活 Vlog', 'snowboard', 'streetMint', {
    skinTone: '#FBE0D3', blushColor: '#F39C98', blushStyle: 'peach_across',
    eyeStyle: 'sweet_wink', eyeColor: '#4338CA', eyebrowStyle: 'playful_raised', mouthStyle: 'big_grin',
    hairStyle: 'dread_beanie', hairColor: '#24222D', hairHighlightColor: '#38BDF8',
    facialExtras: ['freckles'], defaultHeadwear: 'patch_beanie', headwearColor: '#6D28D9', headwearAccent: '#3CE3B4', earAccessory: 'silver_hoop',
  }],
  ['entp-f-kid', '波波糖', 'ENTP', 'female', 'kid', '问东问西小话痨，护脸帽上贴满小笑脸', 'snowboard', 'neonPark', {
    skinTone: '#FFE9DE', blushColor: '#FF98A6', blushStyle: 'peach_across',
    eyeStyle: 'starry_bright', eyeColor: '#5B21B6', eyebrowStyle: 'playful_raised', mouthStyle: 'big_grin',
    hairStyle: 'afro_puff', hairColor: '#2B2230',
    facialExtras: ['freckles'], defaultHeadwear: 'cat_beanie', headwearColor: '#C084FC', headwearAccent: '#FEF08A', earAccessory: 'star_stud',
  }],
  ['entp-m-senior', '酷爷爷老K', 'ENTP', 'male', 'senior', '七十岁还在公园练 360 的银发老顽童', 'snowboard', 'neonPark', {
    skinTone: '#F2D5C7', blushColor: '#E5948F', blushStyle: 'sun_kissed',
    eyeStyle: 'sweet_wink', eyeColor: '#3B4252', eyebrowStyle: 'playful_raised', mouthStyle: 'big_grin',
    hairStyle: 'dread_beanie', hairColor: '#E5E7EB',
    facialExtras: ['silver_mustache', 'cool_shades'], defaultHeadwear: 'patch_beanie', headwearColor: '#7C3AED', headwearAccent: '#FACC15', earAccessory: 'silver_hoop',
  }],

  // ==================== 5. INFJ (4) ====================
  ['infj-f-young', '知雾', 'INFJ', 'female', 'young', '最爱微雪傍晚滑华尔兹，听雪板切雪声', 'ski', 'glacierChic', {
    skinTone: '#FFE8DF', blushColor: '#F5A3AC', blushStyle: 'soft_cheek',
    eyeStyle: 'starry_bright', eyeColor: '#2D6A4F', eyebrowStyle: 'soft_arch', mouthStyle: 'gentle_smile',
    hairStyle: 'long_wavy', hairColor: '#26232D', hairHighlightColor: '#6EE7B7',
    facialExtras: ['beauty_mark'], defaultHeadwear: 'pom_beanie', headwearColor: '#A7F3D0', headwearAccent: '#FFFFFF', earAccessory: 'pearl_drop',
  }],
  ['infj-m-young', '江屿', 'INFJ', 'male', 'young', '在 2160 山顶安静看云海的温柔双板少年', 'ski', 'sandMinimal', {
    skinTone: '#FCE2D6', blushColor: '#EE9B9D', blushStyle: 'soft_cheek',
    eyeStyle: 'gentle_arc', eyeColor: '#2C5E4F', eyebrowStyle: 'soft_arch', mouthStyle: 'gentle_smile',
    hairStyle: 'curtain_part', hairColor: '#2C2A32',
    facialExtras: ['round_glasses'], defaultHeadwear: 'pom_beanie', headwearColor: '#334E44', headwearAccent: '#D1FAE5', earAccessory: 'none',
  }],
  ['infj-f-kid', '小麋鹿', 'INFJ', 'female', 'kid', '每次上缆车都会和白桦林打招呼的小萌娃', 'ski', 'sandMinimal', {
    skinTone: '#FFE9E0', blushColor: '#FFA0AA', blushStyle: 'peach_across',
    eyeStyle: 'starry_bright', eyeColor: '#3A6B5C', eyebrowStyle: 'soft_arch', mouthStyle: 'sweet_smile',
    hairStyle: 'side_braid', hairColor: '#5C3A28',
    facialExtras: ['freckles'], defaultHeadwear: 'earflap_hat', headwearColor: '#6EE7B7', headwearAccent: '#FEF3C7', earAccessory: 'none',
  }],
  ['infj-m-mature', '程叔', 'INFJ', 'male', 'mature', '用胶片机记录太舞日落的温和雪友大叔', 'ski', 'oliveCargo', {
    skinTone: '#F3D4C6', blushColor: '#DF958C', blushStyle: 'sun_kissed',
    eyeStyle: 'warm_smile', eyeColor: '#3B5249', eyebrowStyle: 'thick_warm', mouthStyle: 'gentle_smile',
    hairStyle: 'textured_crop', hairColor: '#363230',
    facialExtras: ['light_stubble'], defaultHeadwear: 'patch_beanie', headwearColor: '#365314', headwearAccent: '#ECFCCB', earAccessory: 'none',
  }],

  // ==================== 6. INFP (4) ====================
  ['infp-f-young', '桃酥', 'INFP', 'female', 'young', '粉猫耳毛线帽绝配樱花腮红，出片率 100%', 'snowboard', 'streetMint', {
    skinTone: '#FFE9E2', blushColor: '#FF8FA3', blushStyle: 'peach_across',
    eyeStyle: 'sweet_wink', eyeColor: '#5B3E31', eyebrowStyle: 'soft_arch', mouthStyle: 'pout_kiss',
    hairStyle: 'bob_bangs', hairColor: '#1E1A1D',
    facialExtras: ['none'], defaultHeadwear: 'cat_beanie', headwearColor: '#E8A8B3', headwearAccent: '#FFF1F2', earAccessory: 'pearl_drop',
  }],
  ['infp-m-young', '林深', 'INFP', 'male', 'young', '滑进 9C 芭蕾的暖阳里，像在童话世界巡游', 'snowboard', 'sandMinimal', {
    skinTone: '#FFE4D9', blushColor: '#F69CA2', blushStyle: 'peach_across',
    eyeStyle: 'starry_bright', eyeColor: '#3F6251', eyebrowStyle: 'soft_arch', mouthStyle: 'sweet_smile',
    hairStyle: 'curly_fluffy', hairColor: '#4A3428',
    facialExtras: ['freckles'], defaultHeadwear: 'pom_beanie', headwearColor: '#99F6E4', headwearAccent: '#F8FAFC', earAccessory: 'none',
  }],
  ['infp-m-kid', '小云朵', 'INFP', 'male', 'kid', '雪地里滚一圈也不哭，爬起来继续比耶', 'snowboard', 'streetMint', {
    skinTone: '#FFEADF', blushColor: '#FF9AA8', blushStyle: 'peach_across',
    eyeStyle: 'starry_bright', eyeColor: '#2F5E4E', eyebrowStyle: 'soft_arch', mouthStyle: 'big_grin',
    hairStyle: 'curly_fluffy', hairColor: '#3B2820',
    facialExtras: ['none'], defaultHeadwear: 'earflap_hat', headwearColor: '#A7F3D0', headwearAccent: '#FFFFFF', earAccessory: 'none',
  }],
  ['infp-f-senior', '花花奶奶', 'INFP', 'female', 'senior', '戴毛线贝雷帽喝热可可的浪漫银发奶奶', 'ski', 'glacierChic', {
    skinTone: '#F8DFD6', blushColor: '#F09AA4', blushStyle: 'soft_cheek',
    eyeStyle: 'warm_smile', eyeColor: '#4A5568', eyebrowStyle: 'soft_arch', mouthStyle: 'sweet_smile',
    hairStyle: 'silver_bun', hairColor: '#EEF2F6',
    facialExtras: ['round_glasses'], defaultHeadwear: 'pom_beanie', headwearColor: '#86EFAC', headwearAccent: '#FDF2F8', earAccessory: 'pearl_drop',
  }],

  // ==================== 7. ENFJ (4) ====================
  ['enfj-f-young', 'Sundy 小迪', 'ENFJ', 'female', 'young', '戴星星火箭暖棕帽，把热爱和代码带到雪山', 'snowboard', 'sandMinimal', {
    skinTone: '#FFE6DB', blushColor: '#FF969A', blushStyle: 'peach_across',
    eyeStyle: 'sweet_wink', eyeColor: '#3E2723', eyebrowStyle: 'soft_arch', mouthStyle: 'big_grin',
    hairStyle: 'long_wavy', hairColor: '#1E1B1A',
    facialExtras: ['none'], defaultHeadwear: 'patch_beanie', headwearColor: '#D49B63', headwearAccent: '#FACC15', earAccessory: 'star_stud',
  }],
  ['enfj-m-young', '顾阳', 'ENFJ', 'male', 'young', '永远帮新手拍跟拍视频的暖男大队长', 'snowboard', 'alpineGold', {
    skinTone: '#FBE0D2', blushColor: '#EE958D', blushStyle: 'sun_kissed',
    eyeStyle: 'warm_smile', eyeColor: '#3B2F2F', eyebrowStyle: 'thick_warm', mouthStyle: 'big_grin',
    hairStyle: 'textured_crop', hairColor: '#29221E',
    facialExtras: ['none'], defaultHeadwear: 'pom_beanie', headwearColor: '#0F766E', headwearAccent: '#FDE047', earAccessory: 'none',
  }],
  ['enfj-f-kid', '小太阳', 'ENFJ', 'female', 'kid', '魔毯区小班长，每天给小伙伴们加油打气', 'ski', 'alpineGold', {
    skinTone: '#FFE7DC', blushColor: '#FF96A0', blushStyle: 'peach_across',
    eyeStyle: 'starry_bright', eyeColor: '#3A4D39', eyebrowStyle: 'soft_arch', mouthStyle: 'big_grin',
    hairStyle: 'twin_tails', hairColor: '#3B2820',
    facialExtras: ['none'], defaultHeadwear: 'pom_beanie', headwearColor: '#10B981', headwearAccent: '#FDE047', earAccessory: 'star_stud',
  }],
  ['enfj-m-mature', '韩教练', 'ENFJ', 'male', 'mature', '温柔耐心零差评，9D 恰恰带出百位雪友', 'ski', 'navyPro', {
    skinTone: '#F5D6C7', blushColor: '#E58E85', blushStyle: 'sun_kissed',
    eyeStyle: 'warm_smile', eyeColor: '#2E403B', eyebrowStyle: 'thick_warm', mouthStyle: 'sweet_smile',
    hairStyle: 'slick_back', hairColor: '#2E2A27',
    facialExtras: ['light_stubble'], defaultHeadwear: 'patch_beanie', headwearColor: '#115E59', headwearAccent: '#5EEAD4', earAccessory: 'none',
  }],

  // ==================== 8. ENFP (4) ====================
  ['enfp-f-young', '奶糖喵', 'ENFP', 'female', 'young', '徽章针织帽+小皮筋双丸子，开心果本果', 'snowboard', 'streetMint', {
    skinTone: '#FFE9E0', blushColor: '#FF919D', blushStyle: 'peach_across',
    eyeStyle: 'gentle_arc', eyeColor: '#3D2C2E', eyebrowStyle: 'playful_raised', mouthStyle: 'lollipop_chill',
    hairStyle: 'bob_bangs', hairColor: '#18181B',
    facialExtras: ['freckles'], defaultHeadwear: 'patch_beanie', headwearColor: '#EADBC8', headwearAccent: '#F59E0B', earAccessory: 'star_stud',
  }],
  ['enfp-m-young', '橘子汽水', 'ENFP', 'male', 'young', '从狐步笑到巴洛克，雪场气氛组天花板', 'snowboard', 'neonPark', {
    skinTone: '#FFE3D6', blushColor: '#FF9692', blushStyle: 'peach_across',
    eyeStyle: 'starry_bright', eyeColor: '#2B5948', eyebrowStyle: 'playful_raised', mouthStyle: 'big_grin',
    hairStyle: 'spiky_energetic', hairColor: '#C26D3A',
    facialExtras: ['nose_bandaid'], defaultHeadwear: 'cat_beanie', headwearColor: '#34D399', headwearAccent: '#FEF08A', earAccessory: 'silver_hoop',
  }],
  ['enfp-m-kid', '皮卡糖', 'ENFP', 'male', 'kid', '护耳帽一戴谁也不爱，看到跳台就想冲', 'snowboard', 'alpineGold', {
    skinTone: '#FFE8DC', blushColor: '#FF9498', blushStyle: 'peach_across',
    eyeStyle: 'sweet_wink', eyeColor: '#3B2F2F', eyebrowStyle: 'playful_raised', mouthStyle: 'big_grin',
    hairStyle: 'textured_crop', hairColor: '#4B3222',
    facialExtras: ['freckles'], defaultHeadwear: 'earflap_hat', headwearColor: '#F59E0B', headwearAccent: '#FEF9C3', earAccessory: 'none',
  }],
  ['enfp-f-senior', '蜜桃奶奶', 'ENFP', 'female', 'senior', '全雪场最有活力的老太太，滑雪还要跳段舞', 'snowboard', 'neonPark', {
    skinTone: '#F9E0D5', blushColor: '#F59AA4', blushStyle: 'peach_across',
    eyeStyle: 'sweet_wink', eyeColor: '#3B4252', eyebrowStyle: 'playful_raised', mouthStyle: 'big_grin',
    hairStyle: 'afro_puff', hairColor: '#F1F5F9', hairHighlightColor: '#F9A8D4',
    facialExtras: ['none'], defaultHeadwear: 'cat_beanie', headwearColor: '#F472B6', headwearAccent: '#FFF1F2', earAccessory: 'star_stud',
  }],

  // ==================== 9. ISTJ (4) ====================
  ['istj-f-young', '陈曦', 'ISTJ', 'female', 'young', '头盔护具必戴齐，每天滑满八小时不摸鱼', 'ski', 'navyPro', {
    skinTone: '#FCE4DA', blushColor: '#F0989D', blushStyle: 'soft_cheek',
    eyeStyle: 'sharp_hero', eyeColor: '#1E3A5F', eyebrowStyle: 'straight_cool', mouthStyle: 'gentle_smile',
    hairStyle: 'high_ponytail', hairColor: '#1E2430',
    facialExtras: ['none'], defaultHeadwear: 'pom_beanie', headwearColor: '#1D4ED8', headwearAccent: '#E0F2FE', earAccessory: 'none',
  }],
  ['istj-m-young', '沈严', 'ISTJ', 'male', 'young', '看天气预报精确到阵风几级，只走标准线', 'ski', 'glacierChic', {
    skinTone: '#F6DCD0', blushColor: '#E69691', blushStyle: 'soft_cheek',
    eyeStyle: 'sharp_hero', eyeColor: '#253659', eyebrowStyle: 'straight_cool', mouthStyle: 'cool_smirk',
    hairStyle: 'textured_crop', hairColor: '#1E2229',
    facialExtras: ['round_glasses'], defaultHeadwear: 'patch_beanie', headwearColor: '#0F172A', headwearAccent: '#38BDF8', earAccessory: 'none',
  }],
  ['istj-f-kid', '小豆丁', 'ISTJ', 'female', 'kid', '自己系雪鞋比大人还快的小小自律王', 'ski', 'glacierChic', {
    skinTone: '#FFE7DC', blushColor: '#FF9CA6', blushStyle: 'peach_across',
    eyeStyle: 'starry_bright', eyeColor: '#2B4C7E', eyebrowStyle: 'straight_cool', mouthStyle: 'sweet_smile',
    hairStyle: 'twin_buns', hairColor: '#26242B',
    facialExtras: ['none'], defaultHeadwear: 'earflap_hat', headwearColor: '#38BDF8', headwearAccent: '#FFFFFF', earAccessory: 'none',
  }],
  ['istj-m-senior', '张爷爷', 'ISTJ', 'male', 'senior', '三十年前就开始滑冰的退休老工程师', 'ski', 'navyPro', {
    skinTone: '#F2D5C8', blushColor: '#DE908A', blushStyle: 'sun_kissed',
    eyeStyle: 'warm_smile', eyeColor: '#334155', eyebrowStyle: 'thick_warm', mouthStyle: 'gentle_smile',
    hairStyle: 'slick_back', hairColor: '#E2E8F0',
    facialExtras: ['silver_mustache', 'round_glasses'], defaultHeadwear: 'earflap_hat', headwearColor: '#1E3A8A', headwearAccent: '#BAE6FD', earAccessory: 'none',
  }],

  // ==================== 10. ISFJ (4) ====================
  ['isfj-f-young', '温言', 'ISFJ', 'female', 'young', '背包里永远备着暖宝宝和润唇膏的贴心学姐', 'ski', 'glacierChic', {
    skinTone: '#FFE9E0', blushColor: '#F9A0AA', blushStyle: 'soft_cheek',
    eyeStyle: 'warm_smile', eyeColor: '#4A3B36', eyebrowStyle: 'soft_arch', mouthStyle: 'sweet_smile',
    hairStyle: 'side_braid', hairColor: '#4E3629',
    facialExtras: ['none'], defaultHeadwear: 'pom_beanie', headwearColor: '#BAE6FD', headwearAccent: '#FFFFFF', earAccessory: 'pearl_drop',
  }],
  ['isfj-m-young', '许诺', 'ISFJ', 'male', 'young', '阿尔卑斯小屋点热汤永远多点一份给你', 'snowboard', 'sandMinimal', {
    skinTone: '#FCE2D6', blushColor: '#EE9B98', blushStyle: 'soft_cheek',
    eyeStyle: 'warm_smile', eyeColor: '#3F322B', eyebrowStyle: 'thick_warm', mouthStyle: 'sweet_smile',
    hairStyle: 'curtain_part', hairColor: '#3A2C26',
    facialExtras: ['none'], defaultHeadwear: 'pom_beanie', headwearColor: '#0284C7', headwearAccent: '#E0F2FE', earAccessory: 'none',
  }],
  ['isfj-m-kid', '小汤圆', 'ISFJ', 'male', 'kid', '乖乖跟着教练走蛇形线的小暖宝', 'ski', 'streetMint', {
    skinTone: '#FFEADF', blushColor: '#FF9AA4', blushStyle: 'peach_across',
    eyeStyle: 'warm_smile', eyeColor: '#3B2F2F', eyebrowStyle: 'soft_arch', mouthStyle: 'sweet_smile',
    hairStyle: 'curly_fluffy', hairColor: '#3A2A24',
    facialExtras: ['none'], defaultHeadwear: 'pom_beanie', headwearColor: '#7DD3FC', headwearAccent: '#FEF9C3', earAccessory: 'none',
  }],
  ['isfj-f-mature', '舒姨', 'ISFJ', 'female', 'mature', '滑完两趟就去木屋泡养生茶的温柔阿姨', 'ski', 'glacierChic', {
    skinTone: '#F8DFD6', blushColor: '#ED98A0', blushStyle: 'soft_cheek',
    eyeStyle: 'warm_smile', eyeColor: '#433834', eyebrowStyle: 'soft_arch', mouthStyle: 'gentle_smile',
    hairStyle: 'silver_bun', hairColor: '#4A4448',
    facialExtras: ['none'], defaultHeadwear: 'pom_beanie', headwearColor: '#0EA5E9', headwearAccent: '#F0F9FF', earAccessory: 'pearl_drop',
  }],

  // ==================== 11. ESTJ (4) ====================
  ['estj-f-young', '厉飒', 'ESTJ', 'female', 'young', '行程表精确到每趟索道几点几分下山', 'ski', 'crimsonRace', {
    skinTone: '#FADCD0', blushColor: '#EC8F94', blushStyle: 'soft_cheek',
    eyeStyle: 'sharp_hero', eyeColor: '#2B3A55', eyebrowStyle: 'straight_cool', mouthStyle: 'cool_smirk',
    hairStyle: 'pixie_short', hairColor: '#1E2430',
    facialExtras: ['cool_shades'], defaultHeadwear: 'patch_beanie', headwearColor: '#1E3A8A', headwearAccent: '#F8FAFC', earAccessory: 'silver_hoop',
  }],
  ['estj-m-young', '赵峥', 'ESTJ', 'male', 'young', '效率至上，一天刷完太舞全部 22 条雪道', 'ski', 'alpineGold', {
    skinTone: '#F4D5C6', blushColor: '#E58E86', blushStyle: 'sun_kissed',
    eyeStyle: 'sharp_hero', eyeColor: '#253145', eyebrowStyle: 'thick_warm', mouthStyle: 'cool_smirk',
    hairStyle: 'slick_back', hairColor: '#1F242D',
    facialExtras: ['none'], defaultHeadwear: 'patch_beanie', headwearColor: '#0369A1', headwearAccent: '#FACC15', earAccessory: 'none',
  }],
  ['estj-f-kid', '朵朵队长', 'ESTJ', 'female', 'kid', '督促爸爸妈妈戴好头盔才能上索道的小管家', 'snowboard', 'alpineGold', {
    skinTone: '#FFE6DC', blushColor: '#FF97A1', blushStyle: 'peach_across',
    eyeStyle: 'starry_bright', eyeColor: '#2B4C7E', eyebrowStyle: 'straight_cool', mouthStyle: 'big_grin',
    hairStyle: 'twin_tails', hairColor: '#2E2322',
    facialExtras: ['none'], defaultHeadwear: 'earflap_hat', headwearColor: '#2563EB', headwearAccent: '#FDE047', earAccessory: 'none',
  }],
  ['estj-m-mature', '王总', 'ESTJ', 'male', 'mature', '穿顶级双板竞技套装的儒雅商务大哥', 'ski', 'crimsonRace', {
    skinTone: '#F2D3C5', blushColor: '#DF8E86', blushStyle: 'sun_kissed',
    eyeStyle: 'sharp_hero', eyeColor: '#2F3640', eyebrowStyle: 'thick_warm', mouthStyle: 'cool_smirk',
    hairStyle: 'slick_back', hairColor: '#2C2F36',
    facialExtras: ['light_stubble', 'cool_shades'], defaultHeadwear: 'patch_beanie', headwearColor: '#1E293B', headwearAccent: '#38BDF8', earAccessory: 'none',
  }],

  // ==================== 12. ESFJ (4) ====================
  ['esfj-f-young', '小荔枝', 'ESFJ', 'female', 'young', '负责全队 OOTD 搭配和雪场大片机位', 'snowboard', 'streetMint', {
    skinTone: '#FFE8DF', blushColor: '#FF95A2', blushStyle: 'peach_across',
    eyeStyle: 'starry_bright', eyeColor: '#4A3531', eyebrowStyle: 'soft_arch', mouthStyle: 'sweet_smile',
    hairStyle: 'long_wavy', hairColor: '#5B3A29', hairHighlightColor: '#FDE68A',
    facialExtras: ['beauty_mark'], defaultHeadwear: 'cat_beanie', headwearColor: '#93C5FD', headwearAccent: '#FFF1F2', earAccessory: 'pearl_drop',
  }],
  ['esfj-m-young', '宋哲', 'ESFJ', 'male', 'young', '热心指路侠，太舞每条雪道出口门清', 'ski', 'glacierChic', {
    skinTone: '#FCE2D6', blushColor: '#EE9794', blushStyle: 'soft_cheek',
    eyeStyle: 'warm_smile', eyeColor: '#3B4252', eyebrowStyle: 'thick_warm', mouthStyle: 'big_grin',
    hairStyle: 'curtain_part', hairColor: '#2C2A30',
    facialExtras: ['none'], defaultHeadwear: 'pom_beanie', headwearColor: '#38BDF8', headwearAccent: '#FFFFFF', earAccessory: 'none',
  }],
  ['esfj-m-kid', '小丸子', 'ESFJ', 'male', 'kid', '见人就挥手打招呼的崇礼小吉祥物', 'snowboard', 'streetMint', {
    skinTone: '#FFE9DF', blushColor: '#FF97A1', blushStyle: 'peach_across',
    eyeStyle: 'gentle_arc', eyeColor: '#3E2E2B', eyebrowStyle: 'soft_arch', mouthStyle: 'big_grin',
    hairStyle: 'textured_crop', hairColor: '#382B26',
    facialExtras: ['freckles'], defaultHeadwear: 'pom_beanie', headwearColor: '#60A5FA', headwearAccent: '#FEF08A', earAccessory: 'none',
  }],
  ['esfj-f-senior', '苏阿姨', 'ESFJ', 'female', 'senior', '每天带热姜茶请雪友喝的暖心银发女神', 'ski', 'glacierChic', {
    skinTone: '#F8DFD6', blushColor: '#F097A1', blushStyle: 'soft_cheek',
    eyeStyle: 'warm_smile', eyeColor: '#475569', eyebrowStyle: 'soft_arch', mouthStyle: 'sweet_smile',
    hairStyle: 'silver_bun', hairColor: '#E5E7EB',
    facialExtras: ['none'], defaultHeadwear: 'pom_beanie', headwearColor: '#7DD3FC', headwearAccent: '#FFFFFF', earAccessory: 'pearl_drop',
  }],

  // ==================== 13. ISTP (4) ====================
  ['istp-f-young', '冷飒', 'ISTP', 'female', 'young', '话少活好，10D 现代舞一遍流畅压刃到底', 'snowboard', 'oliveCargo', {
    skinTone: '#FCE2D6', blushColor: '#EE9598', blushStyle: 'soft_cheek',
    eyeStyle: 'cool_cat', eyeColor: '#36393F', eyebrowStyle: 'straight_cool', mouthStyle: 'lollipop_chill',
    hairStyle: 'wolf_mullet', hairColor: '#1E2024',
    facialExtras: ['nose_bandaid'], defaultHeadwear: 'patch_beanie', headwearColor: '#292524', headwearAccent: '#F97316', earAccessory: 'silver_hoop',
  }],
  ['istp-m-young', '江彻', 'ISTP', 'male', 'young', '酷到只留背影，贴地刻滑雪花四溅', 'snowboard', 'crimsonRace', {
    skinTone: '#F6DBCE', blushColor: '#E59089', blushStyle: 'sun_kissed',
    eyeStyle: 'cool_cat', eyeColor: '#2E3440', eyebrowStyle: 'straight_cool', mouthStyle: 'cool_smirk',
    hairStyle: 'wolf_mullet', hairColor: '#1A1C20',
    facialExtras: ['cool_shades'], defaultHeadwear: 'patch_beanie', headwearColor: '#18181B', headwearAccent: '#F59E0B', earAccessory: 'silver_hoop',
  }],
  ['istp-f-kid', '酷酷妹', 'ISTP', 'female', 'kid', '人小鬼大的滑板转单板小天才', 'snowboard', 'oliveCargo', {
    skinTone: '#FFE6DA', blushColor: '#F5989E', blushStyle: 'peach_across',
    eyeStyle: 'cool_cat', eyeColor: '#3A3230', eyebrowStyle: 'straight_cool', mouthStyle: 'cool_smirk',
    hairStyle: 'bob_bangs', hairColor: '#222024', hairHighlightColor: '#F59E0B',
    facialExtras: ['nose_bandaid'], defaultHeadwear: 'cat_beanie', headwearColor: '#27272A', headwearAccent: '#FACC15', earAccessory: 'none',
  }],
  ['istp-m-senior', '修板老陈', 'ISTP', 'male', 'senior', '白胡子飘逸、专刷黑道蘑菇的隐世高手', 'ski', 'oliveCargo', {
    skinTone: '#F0D1C2', blushColor: '#DB8E84', blushStyle: 'sun_kissed',
    eyeStyle: 'sharp_hero', eyeColor: '#334155', eyebrowStyle: 'thick_warm', mouthStyle: 'cool_smirk',
    hairStyle: 'slick_back', hairColor: '#E5E7EB',
    facialExtras: ['silver_mustache'], defaultHeadwear: 'earflap_hat', headwearColor: '#44403C', headwearAccent: '#F59E0B', earAccessory: 'none',
  }],

  // ==================== 14. ISFP (4) ====================
  ['isfp-f-young', '栗子', 'ISFP', 'female', 'young', '大地焦糖色穿搭爱好者，追着日落金光滑', 'snowboard', 'sandMinimal', {
    skinTone: '#FFE7DC', blushColor: '#FA9A9E', blushStyle: 'peach_across',
    eyeStyle: 'sweet_wink', eyeColor: '#5D4037', eyebrowStyle: 'soft_arch', mouthStyle: 'pout_kiss',
    hairStyle: 'side_braid', hairColor: '#6D4C3D', hairHighlightColor: '#D4A373',
    facialExtras: ['freckles'], defaultHeadwear: 'cat_beanie', headwearColor: '#E6CCB2', headwearAccent: '#B08968', earAccessory: 'pearl_drop',
  }],
  ['isfp-m-young', '夏木', 'ISFP', 'male', 'young', '背着吉他上山，在日落木屋弹唱一首雪季歌', 'snowboard', 'oliveCargo', {
    skinTone: '#FCE2D5', blushColor: '#F09792', blushStyle: 'peach_across',
    eyeStyle: 'gentle_arc', eyeColor: '#4E3B31', eyebrowStyle: 'soft_arch', mouthStyle: 'gentle_smile',
    hairStyle: 'curtain_part', hairColor: '#543D32',
    facialExtras: ['beauty_mark'], defaultHeadwear: 'patch_beanie', headwearColor: '#B5835A', headwearAccent: '#FDE68A', earAccessory: 'star_stud',
  }],
  ['isfp-m-kid', '小画家', 'ISFP', 'male', 'kid', '在雪地上用雪板画出巨大爱心的软萌男孩', 'snowboard', 'sandMinimal', {
    skinTone: '#FFE8DD', blushColor: '#FF989E', blushStyle: 'peach_across',
    eyeStyle: 'starry_bright', eyeColor: '#5D4037', eyebrowStyle: 'soft_arch', mouthStyle: 'sweet_smile',
    hairStyle: 'curly_fluffy', hairColor: '#6A4736',
    facialExtras: ['freckles'], defaultHeadwear: 'earflap_hat', headwearColor: '#E9C46A', headwearAccent: '#FFFFFF', earAccessory: 'none',
  }],
  ['isfp-f-mature', '薇拉姐姐', 'ISFP', 'female', 'mature', '自由插画师，最爱在白桦林旁慢慢兜风', 'ski', 'sandMinimal', {
    skinTone: '#FADFD4', blushColor: '#EE9598', blushStyle: 'soft_cheek',
    eyeStyle: 'cool_cat', eyeColor: '#4A3728', eyebrowStyle: 'soft_arch', mouthStyle: 'sweet_smile',
    hairStyle: 'long_wavy', hairColor: '#5C382A',
    facialExtras: ['beauty_mark'], defaultHeadwear: 'pom_beanie', headwearColor: '#D97706', headwearAccent: '#FEF3C7', earAccessory: 'pearl_drop',
  }],

  // ==================== 15. ESTP (4) ====================
  ['estp-f-young', '小辣椒', 'ESTP', 'female', 'young', '速度拉满不刹车！飞过跳台顺手比个耶', 'snowboard', 'alpineGold', {
    skinTone: '#FBE0D4', blushColor: '#F58F8E', blushStyle: 'sun_kissed',
    eyeStyle: 'sweet_wink', eyeColor: '#4A2C2A', eyebrowStyle: 'playful_raised', mouthStyle: 'big_grin',
    hairStyle: 'high_ponytail', hairColor: '#2B1D1B', hairHighlightColor: '#F97316',
    facialExtras: ['nose_bandaid'], defaultHeadwear: 'patch_beanie', headwearColor: '#EA580C', headwearAccent: '#FDE047', earAccessory: 'star_stud',
  }],
  ['estp-m-young', '阿风', 'ESTP', 'male', 'young', '只玩最高最快最刺激，崇礼野雪追风少年', 'snowboard', 'crimsonRace', {
    skinTone: '#F5D6C7', blushColor: '#EB8F84', blushStyle: 'sun_kissed',
    eyeStyle: 'sharp_hero', eyeColor: '#2C2623', eyebrowStyle: 'playful_raised', mouthStyle: 'big_grin',
    hairStyle: 'spiky_energetic', hairColor: '#231F20',
    facialExtras: ['cool_shades'], defaultHeadwear: 'patch_beanie', headwearColor: '#DC2626', headwearAccent: '#FFFFFF', earAccessory: 'silver_hoop',
  }],
  ['estp-m-kid', '小飞侠', 'ESTP', 'male', 'kid', '小小年纪敢冲大跳台，落雪比谁都稳', 'ski', 'crimsonRace', {
    skinTone: '#FFE5D9', blushColor: '#FF9090', blushStyle: 'peach_across',
    eyeStyle: 'starry_bright', eyeColor: '#3B2B28', eyebrowStyle: 'playful_raised', mouthStyle: 'big_grin',
    hairStyle: 'spiky_energetic', hairColor: '#3B2820',
    facialExtras: ['nose_bandaid'], defaultHeadwear: 'earflap_hat', headwearColor: '#EF4444', headwearAccent: '#FACC15', earAccessory: 'none',
  }],
  ['estp-m-senior', '风火老爹', 'ESTP', 'male', 'senior', '68 岁还能飙到 75km/h 的墨镜硬核老爷子', 'ski', 'alpineGold', {
    skinTone: '#F0D0C0', blushColor: '#DF8B82', blushStyle: 'sun_kissed',
    eyeStyle: 'sharp_hero', eyeColor: '#334155', eyebrowStyle: 'thick_warm', mouthStyle: 'big_grin',
    hairStyle: 'slick_back', hairColor: '#F1F5F9',
    facialExtras: ['silver_mustache', 'cool_shades'], defaultHeadwear: 'patch_beanie', headwearColor: '#D97706', headwearAccent: '#1E293B', earAccessory: 'none',
  }],

  // ==================== 16. ESFP (4) ====================
  ['esfp-f-young', '桃桃酱', 'ESFP', 'female', 'young', '粉猫耳帽+嘟嘟唇，站在雪地就是偶像舞台', 'snowboard', 'neonPark', {
    skinTone: '#FFEAE2', blushColor: '#FF859D', blushStyle: 'peach_across',
    eyeStyle: 'sweet_wink', eyeColor: '#3E2723', eyebrowStyle: 'playful_raised', mouthStyle: 'pout_kiss',
    hairStyle: 'twin_buns', hairColor: '#1E1A1D', hairHighlightColor: '#F472B6',
    facialExtras: ['beauty_mark'], defaultHeadwear: 'cat_beanie', headwearColor: '#F4A6B8', headwearAccent: '#FFF1F2', earAccessory: 'star_stud',
  }],
  ['esfp-m-young', '小闪', 'ESFP', 'male', 'young', '全套荧光潮流装备，夜场灯光下最靓的崽', 'snowboard', 'neonPark', {
    skinTone: '#FFE4D8', blushColor: '#FF9498', blushStyle: 'peach_across',
    eyeStyle: 'sweet_wink', eyeColor: '#332927', eyebrowStyle: 'playful_raised', mouthStyle: 'big_grin',
    hairStyle: 'dread_beanie', hairColor: '#252329', hairHighlightColor: '#FACC15',
    facialExtras: ['none'], defaultHeadwear: 'patch_beanie', headwearColor: '#F59E0B', headwearAccent: '#EC4899', earAccessory: 'silver_hoop',
  }],
  ['esfp-f-kid', '草莓糖', 'ESFP', 'female', 'kid', '双马尾粉球帽，滑雪先摆三个可爱剪刀手', 'snowboard', 'streetMint', {
    skinTone: '#FFEBE3', blushColor: '#FF8EA3', blushStyle: 'peach_across',
    eyeStyle: 'starry_bright', eyeColor: '#3E2723', eyebrowStyle: 'soft_arch', mouthStyle: 'sweet_smile',
    hairStyle: 'twin_tails', hairColor: '#3B2820',
    facialExtras: ['none'], defaultHeadwear: 'cat_beanie', headwearColor: '#FB7185', headwearAccent: '#FFF1F2', earAccessory: 'star_stud',
  }],
  ['esfp-f-senior', '潮酷Cici奶奶', 'ESFP', 'female', 'senior', '银发双丸子配粉墨镜，雪圈最时髦的奶奶', 'snowboard', 'neonPark', {
    skinTone: '#F8DFD6', blushColor: '#F58FA0', blushStyle: 'peach_across',
    eyeStyle: 'sweet_wink', eyeColor: '#475569', eyebrowStyle: 'playful_raised', mouthStyle: 'pout_kiss',
    hairStyle: 'silver_bun', hairColor: '#F8FAFC', hairHighlightColor: '#F472B6',
    facialExtras: ['cool_shades'], defaultHeadwear: 'cat_beanie', headwearColor: '#EC4899', headwearAccent: '#FEF08A', earAccessory: 'silver_hoop',
  }],
];

const AGE_BADGE_MAP: Record<AgeGroup, string> = {
  kid: '萌娃少年',
  young: '潮流青年',
  mature: '质感熟龄',
  senior: '银发老炮',
};

const AGE_DEFAULT_HEIGHT: Record<AgeGroup, Record<Gender, number>> = {
  kid: { female: 138, male: 142 },
  young: { female: 165, male: 178 },
  mature: { female: 166, male: 178 },
  senior: { female: 160, male: 172 },
};

export const CHARACTERS_64: CharacterPreset[] = RAW_CHARACTERS.map(
  ([id, name, mbti, gender, ageGroup, tagline, defaultDiscipline, outfitKey, appearance]) => {
    const meta = MBTI_META_BY_TYPE[mbti];
    return {
      id,
      name,
      mbti,
      mbtiGroup: meta.group,
      mbtiLabel: meta.title,
      gender,
      ageGroup,
      ageBadge: AGE_BADGE_MAP[ageGroup],
      tagline,
      defaultHeightCm: AGE_DEFAULT_HEIGHT[ageGroup][gender],
      defaultDiscipline,
      appearance,
      recommendedLoadout: { ...OUTFIT_PRESETS[outfitKey] },
    };
  }
);

export const characterById: Record<string, CharacterPreset> = Object.fromEntries(
  CHARACTERS_64.map((c) => [c.id, c])
);

/** Default spotlight character inspired by Sundy's 3D persona */
export const DEFAULT_CHARACTER_ID = 'enfj-f-young';

export function getCharacterById(id?: string): CharacterPreset {
  if (id && characterById[id]) return characterById[id];
  return characterById[DEFAULT_CHARACTER_ID] ?? CHARACTERS_64[0];
}
