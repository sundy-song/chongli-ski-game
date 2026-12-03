/**
 * 角色设定、穿搭配置与分享链接数据结构
 */

export type Gender = 'male' | 'female';

export type SkiDiscipline = 'snowboard' | 'ski';

/** 单板站姿：左脚在前 (regular) 或 右脚在前 (goofy) */
export type SnowboardStance = 'regular' | 'goofy';

/** 3D 展示台预设动作 */
export type ShowcasePose =
  | 'idle_holding_gear'   // 抱板/扛板站姿
  | 'strapped_in_ready'   // 穿上固定器/踩板准备滑行姿
  | 'carving_action'      // 动态刻滑抓拍姿
  | 'victory_chill';      // 轻松打卡摆拍姿

/** 3D 展示台预设场景背景 */
export type ShowcaseBackdrop =
  | 'chongli_summit'      // 崇礼红花梁/雪山顶蓝天白雪
  | 'lodge_deck'          // 山顶木屋露台
  | 'studio_clean';       // 极简影棚（适合导出穿搭海报）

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
  nickname?: string;
  gender: Gender;
  /** 身高（厘米），范围 150 ~ 200 */
  heightCm: number;
  discipline: SkiDiscipline;
  stance?: SnowboardStance;
  loadout: GearLoadout;
  showcasePose: ShowcasePose;
  showcaseBackdrop: ShowcaseBackdrop;
}

/**
 * 分享链接紧凑编码载荷（压缩字段名，可直接 Base64URL 编码进 ?ootd=...）
 */
export interface ShareableLoadoutPayload {
  /** Schema 版本号，便于向后兼容 */
  v: 1;
  g: 'm' | 'f';
  h: number;
  d: 'sb' | 'sk';
  st?: 'r' | 'g';
  /** 装备短 ID 映射 */
  eq: {
    jk: string;
    pt: string;
    hm: string;
    gg: string;
    bd?: string; // snowboard or skis
    bn?: string; // bindings (snowboard)
    bt: string;  // boots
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
