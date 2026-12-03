/**
 * 真实品牌滑雪装备数据模型（支持程序化 PBR 预览 + 未来高精度 GLB 模型无缝替换）
 */

import type { SkiDiscipline } from './character';

export type GearCategory =
  | 'jacket'
  | 'pants'
  | 'helmet'
  | 'goggles'
  | 'snowboard'
  | 'snowboard_bindings'
  | 'snowboard_boots'
  | 'skis'
  | 'ski_boots'
  | 'ski_poles';

export type ApplicableDiscipline = SkiDiscipline | 'both';

export type MaterialFinish = 'matte' | 'glossy' | 'satin' | 'metallic' | 'goretex_shell' | 'mirror_iridium';

export type GraphicPattern =
  | 'solid'
  | 'colorblock'
  | 'camo'
  | 'racing_stripe'
  | 'geometric_art'
  | 'woodgrain'
  | 'topographic';

/** 视觉外观描述（用于首版 Three.js 程序化材质渲染与真实配色还原） */
export interface GearVisualSpec {
  /** 真实官方配色名称 */
  colorwayName: string;
  /** 主色调 HEX */
  primaryColor: string;
  /** 辅助色调 HEX */
  secondaryColor?: string;
  /** 点缀色/Logo 色 HEX */
  accentColor?: string;
  /** 表面质感 */
  finish: MaterialFinish;
  /** 图案风格 */
  pattern?: GraphicPattern;
  /** 雪镜镜片镀膜色与透光率 VLT%（仅 goggles 适用） */
  lensSpec?: {
    tintName: string;
    mirrorColor: string;
    vltPercent: number;
    lensShape: 'cylindrical' | 'spherical' | 'toric';
  };
  /** 3D 资产路径（预留给高精度真实建模 GLB 与 PBR 贴图） */
  assets: {
    modelGlb?: string;
    albedoMap?: string;
    normalMap?: string;
    roughnessMap?: string;
    thumbnailUrl?: string;
  };
}

/** 装备专业属性（既展示给玩家，也参与阶段 3 滑行手感微调） */
export interface GearPerformanceSpec {
  /** 硬度 1-10（适用于雪板、雪鞋、固定器） */
  flexRating?: number;
  /** 适用地形标签 */
  terrainStyle?: ('all_mountain' | 'freestyle' | 'freeride' | 'carving' | 'park' | 'racing')[];
  /** 可选尺寸列表（例如雪板 cm、雪杖 cm、服装 S/M/L） */
  availableSizes: string[];
  /** 防水透气指数（仅雪服适用，如 "28K/20K GORE-TEX"） */
  waterproofRating?: string;
  /** 物理手感微调系数（默认 1.0，保持平衡不破坏公平性） */
  gameplayModifiers?: {
    edgeGrip?: number;      // 刻滑抓雪力 0.9 ~ 1.1
    stability?: number;     // 高速稳定性 0.9 ~ 1.1
    popAgility?: number;    // 弹性与转向灵活度 0.9 ~ 1.1
  };
}

export interface GearItem {
  id: string;
  brand: string;
  brandCountry: string;
  model: string;
  season: string;
  category: GearCategory;
  discipline: ApplicableDiscipline;
  /** 参考零售价（人民币，仅用于穿搭清单展示“全身装备总价”） */
  referencePriceCny: number;
  /** 亮点简介 */
  description: string;
  visual: GearVisualSpec;
  specs: GearPerformanceSpec;
}

export interface GearCatalog {
  version: string;
  updatedAt: string;
  disclaimer: string;
  items: GearItem[];
}
