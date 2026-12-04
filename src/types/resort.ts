/**
 * 崇礼滑雪场与真实雪道数据模型（兼顾选道 UI 展示与 3D 程序化地形生成）
 */

export type TrailDifficulty =
  | 'beginner'      // 初级道（绿道）
  | 'intermediate'  // 中级道（蓝道）
  | 'advanced'      // 高级道（红道）
  | 'expert'        // 专家/黑道（黑钻）
  | 'park';         // 地形公园/U池/野雪

export type TerrainFeature =
  | 'groomed'       // 机压平整雪道
  | 'wide_cruiser'  // 宽阔畅滑道
  | 'steep_pitch'   // 陡坡段
  | 'moguls'        // 蘑菇道/雪包
  | 'trees_glade'   // 树林/林间野雪
  | 'terrain_park'  // 公园跳台与道具
  | 'halfpipe'      // U型池
  | 'fis_racing'    // 国际雪联 FIS 认证赛道
  | 'ice_track'     // 冰状雪速降赛道
  | 'overpass'      // 雪道立交桥
  | 'night_lit';    // 灯光夜场

/**
 * 3D 程序化雪道生成参数（供阶段 3 Three.js / Rapier 生成差异化雪道）
 */
export interface ProceduralTrailProfile {
  /** 蜿蜒程度 0（笔直）~ 1（连续 S 弯） */
  curviness: number;
  /** 雪面起伏/滚包强度 0 ~ 1 */
  undulation: number;
  /** 两侧植被密度 0 ~ 1（崇礼特色：白桦林与樟子松） */
  treeDensity: number;
  /** 植被类型 */
  biome: 'birch_pine' | 'alpine_ridge' | 'olympic_venue' | 'town_resort';
  /** 推荐默认天气/时段 */
  defaultAtmosphere: 'sunny_bluebird' | 'golden_sunset' | 'light_snow' | 'night_floodlight';
  /** 可复现随机种子（确保同一雪道每次生成地形一致） */
  seed: number;
}

export interface SkiTrail {
  id: string;
  /** 雪场官方雪道编号（如 4C、B5、22A 等） */
  code?: string;
  name: string;
  englishName?: string;
  difficulty: TrailDifficulty;
  /** 雪道长度（米） */
  lengthM: number;
  /** 平均宽度（米） */
  avgWidthM?: number;
  /** 平均坡度（度） */
  avgSlopeDeg: number;
  /** 最大坡度（度） */
  maxSlopeDeg?: number;
  /** 垂直落差（米） */
  verticalDropM?: number;
  /** 起点海拔（米） */
  topAltitudeM?: number;
  /** 地形特征标签 */
  features: TerrainFeature[];
  fisCertified?: boolean;
  nightOpen?: boolean;
  description: string;
  proceduralProfile: ProceduralTrailProfile;
}

export interface SkiResort {
  id: string;
  name: string;
  englishName: string;
  /** 所在区域位置 */
  location: string;
  /** 经纬度（供后续对接 DEM 高程数据与 OpenSkiMap GPS 轨迹） */
  coordinates: {
    lat: number;
    lng: number;
  };
  /** 最高海拔（米） */
  maxAltitudeM: number;
  /** 最低/雪具大厅海拔（米） */
  baseAltitudeM: number;
  /** 最大垂直落差（米） */
  verticalDropM: number;
  /** 官方宣称总雪道数 */
  totalTrailsOfficial: number;
  /** 雪道总长度（公里） */
  totalLengthKm?: number;
  /** 雪道命名主题（如龙、花卉、舞蹈、音乐、星座、意大利城市） */
  namingTheme: string;
  /** 是否开放夜场 */
  hasNightSkiing: boolean;
  /** 核心特色亮点 */
  highlights: string[];
  summary: string;
  /** 已结构化录入的代表性/核心雪道列表 */
  trails: SkiTrail[];
}

export interface ChongliResortsDataset {
  region: string;
  version: string;
  updatedAt: string;
  dataNote: string;
  resorts: SkiResort[];
}
