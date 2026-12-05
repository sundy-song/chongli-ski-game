/**
 * 角色设定、64 位 MBTI Q 版人物体系、穿搭配置与分享链接数据结构
 */

export type Gender = 'male' | 'female';

export type SkiDiscipline = 'snowboard' | 'ski';

/** 人物渲染风格：高精写实 (Cold Smoke 28-bone Tripo PBR) / Q版盲盒潮玩 */
export type AvatarStyle = 'realistic' | 'chibi';

/** Cold Smoke 7 时段光影主题 */
export type SkyThemeId = 'day' | 'golden' | 'sunset' | 'dusk' | 'night' | 'dawn' | 'sunrise';

/** 动态雪况天气 */
export type WeatherMode = 'clear' | 'light' | 'heavy';

/** 多机位视角模式 */
export type CameraViewMode = 'chase' | 'low' | 'fpv' | 'tip';

/** 轨迹卡采样点 */
export interface RunTraceSample {
  x: number;
  y: number;
  z: number;
  speedKmh: number;
  airborne: boolean;
  t: number;
}

/** 单板站姿：左脚在前 (regular) 或 右脚在前 (goofy) */
export type SnowboardStance = 'regular' | 'goofy';

/** 16 型 MBTI 人格类型 */
export type MbtiType =
  | 'INTJ'
  | 'INTP'
  | 'ENTJ'
  | 'ENTP'
  | 'INFJ'
  | 'INFP'
  | 'ENFJ'
  | 'ENFP'
  | 'ISTJ'
  | 'ISFJ'
  | 'ESTJ'
  | 'ESFJ'
  | 'ISTP'
  | 'ISFP'
  | 'ESTP'
  | 'ESFP';

/** MBTI 四大维度的视觉配色分组 */
export type MbtiGroup = 'analysts' | 'diplomats' | 'sentinels' | 'explorers';

/** 老中青幼四代年龄层 */
export type AgeGroup = 'kid' | 'young' | 'mature' | 'senior';

export type EyeStyle =
  | 'starry_bright'
  | 'sweet_wink'
  | 'cool_cat'
  | 'gentle_arc'
  | 'sharp_hero'
  | 'warm_smile';

export type EyebrowStyle = 'soft_arch' | 'straight_cool' | 'playful_raised' | 'thick_warm';

export type MouthStyle =
  | 'sweet_smile'
  | 'big_grin'
  | 'pout_kiss'
  | 'cool_smirk'
  | 'lollipop_chill'
  | 'gentle_smile';

export type HairStyle =
  | 'bob_bangs'
  | 'long_wavy'
  | 'high_ponytail'
  | 'twin_buns'
  | 'twin_tails'
  | 'side_braid'
  | 'pixie_short'
  | 'wolf_mullet'
  | 'textured_crop'
  | 'curtain_part'
  | 'spiky_energetic'
  | 'slick_back'
  | 'silver_bun'
  | 'dread_beanie'
  | 'curly_fluffy'
  | 'afro_puff';

export type HeadwearStyle =
  | 'cat_beanie'
  | 'patch_beanie'
  | 'pom_beanie'
  | 'earflap_hat'
  | 'helmet';

export type FacialExtra =
  | 'none'
  | 'freckles'
  | 'beauty_mark'
  | 'nose_bandaid'
  | 'round_glasses'
  | 'cool_shades'
  | 'light_stubble'
  | 'silver_mustache';

export type EarAccessory = 'none' | 'star_stud' | 'pearl_drop' | 'silver_hoop';

/** 盲盒风 Q 版人物外观特征配置 */
export interface ChibiAppearance {
  skinTone: string;
  blushColor: string;
  blushStyle: 'peach_across' | 'soft_cheek' | 'sun_kissed';
  eyeStyle: EyeStyle;
  eyeColor: string;
  eyebrowStyle: EyebrowStyle;
  mouthStyle: MouthStyle;
  hairStyle: HairStyle;
  hairColor: string;
  hairHighlightColor?: string;
  facialExtras: FacialExtra[];
  defaultHeadwear: HeadwearStyle;
  headwearColor: string;
  headwearAccent: string;
  earAccessory: EarAccessory;
}

/** 64 位预设 Q 版角色卡 */
export interface CharacterPreset {
  id: string;
  name: string;
  mbti: MbtiType;
  mbtiGroup: MbtiGroup;
  mbtiLabel: string;
  gender: Gender;
  ageGroup: AgeGroup;
  ageBadge: string;
  tagline: string;
  defaultHeightCm: number;
  defaultDiscipline: SkiDiscipline;
  appearance: ChibiAppearance;
  recommendedLoadout: GearLoadout;
}

/** 3D 展示台预设动作 */
export type ShowcasePose =
  | 'idle_holding_gear' // 抱板/扛板站姿
  | 'strapped_in_ready' // 穿上固定器/踩板准备滑行姿
  | 'carving_action' // 动态刻滑抓拍姿
  | 'victory_chill'; // 轻松打卡摆拍姿

/** 3D 展示台预设场景背景 */
export type ShowcaseBackdrop =
  | 'blindbox_pastel' // 奶油冰蓝盲盒展台（默认高颜值棚拍风）
  | 'chongli_summit' // 太舞玉石梁/雪山顶蓝天白雪
  | 'lodge_deck' // 2160 山顶日落木屋露台
  | 'studio_clean'; // 极简雪白影棚（适合导出穿搭海报）

/** 玩家装备槽位映射（按单双板约束） */
export interface GearLoadout {
  // 通用穿戴装备
  jacketId: string;
  pantsId: string;
  helmetId: string;
  gogglesId: string;

  // 单板专属装备（discipline === 'snowboard' 时必填）
  snowboardId?: string;
  snowboardBindingsId?: string;
  snowboardBootsId?: string;

  // 双板专属装备（discipline === 'ski' 时必填）
  skisId?: string;
  skiBootsId?: string;
  skiPolesId?: string;
}

/** 玩家完整角色与穿搭档案 */
export interface RiderProfile {
  characterId: string;
  nickname?: string;
  avatarStyle: AvatarStyle;
  gender: Gender;
  /** 身高（厘米），范围 125 ~ 200（支持萌娃与成人） */
  heightCm: number;
  discipline: SkiDiscipline;
  stance?: SnowboardStance;
  headwearMode: 'beanie' | 'helmet';
  gogglePosition: 'forehead' | 'eyes';
  loadout: GearLoadout;
  showcasePose: ShowcasePose;
  showcaseBackdrop: ShowcaseBackdrop;
}

/**
 * 分享链接紧凑编码载荷（压缩字段名，可直接 Base64URL 编码进 ?ootd=...）
 */
export interface ShareableLoadoutPayload {
  /** Schema 版本号，向后兼容 v1/v2/v3 */
  v: 1 | 2 | 3;
  av?: 'rl' | 'cb';
  ch?: string;
  g: 'm' | 'f';
  h: number;
  d: 'sb' | 'sk';
  st?: 'r' | 'g';
  hw?: 'bn' | 'hm';
  gp?: 'fh' | 'ey';
  /** 装备短 ID 映射 */
  eq: {
    jk: string;
    pt: string;
    hm: string;
    gg: string;
    bd?: string; // snowboard or skis
    bn?: string; // bindings (snowboard)
    bt: string; // boots
    pl?: string; // poles (ski)
  };
  bg?: ShowcaseBackdrop;
  ps?: ShowcasePose;
}

/** 推荐雪板长度计算结果（厘米） */
export interface BoardSizeRecommendation {
  minCm: number;
  idealCm: number;
  maxCm: number;
  note: string;
}
