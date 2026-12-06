import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.resolve(__dirname, '..', 'data', 'gear-catalog.json');

const SIZES = {
  wear: ['XS', 'S', 'M', 'L', 'XL'],
  wearWide: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
  helmet: ['S (51-55cm)', 'M (55-59cm)', 'L (59-63cm)'],
  goggles: ['标准亚洲版 (Asian Fit)', '宽幅通用 (L)'],
  snowboard: ['146cm', '150cm', '154cm', '156cm', '158W', '162W'],
  bindings: ['S', 'M', 'L'],
  bootsSb: ['24.0', '25.0', '26.0', '27.0', '28.0', '29.0'],
  skis: ['163cm', '170cm', '177cm', '184cm'],
  bootsSki: ['24.5', '25.5', '26.5', '27.5', '28.5'],
  poles: ['110cm', '115cm', '120cm', '125cm'],
};

function makeWear({
  id,
  brand,
  brandCountry,
  model,
  category,
  colorwayName,
  primaryColor,
  secondaryColor,
  accentColor,
  finish,
  pattern,
  silhouette,
  price,
  waterproofRating,
  terrainStyle,
  craftDetails,
  description,
  sizes = SIZES.wear,
}) {
  return {
    id,
    brand,
    brandCountry,
    model,
    season: '2025/26',
    category,
    discipline: 'both',
    referencePriceCny: price,
    description,
    visual: {
      colorwayName,
      primaryColor,
      secondaryColor,
      accentColor,
      finish,
      pattern,
      silhouette,
      assets: {},
    },
    specs: {
      availableSizes: sizes,
      waterproofRating,
      terrainStyle,
      craftDetails,
    },
  };
}

function makeHelmet({
  id,
  brand,
  brandCountry,
  model,
  colorwayName,
  primaryColor,
  secondaryColor,
  accentColor,
  finish,
  pattern,
  silhouette,
  price,
  terrainStyle,
  craftDetails,
  description,
}) {
  return {
    id,
    brand,
    brandCountry,
    model,
    season: '2025/26',
    category: 'helmet',
    discipline: 'both',
    referencePriceCny: price,
    description,
    visual: {
      colorwayName,
      primaryColor,
      secondaryColor,
      accentColor,
      finish,
      pattern,
      silhouette,
      assets: {},
    },
    specs: {
      availableSizes: SIZES.helmet,
      terrainStyle,
      craftDetails,
    },
  };
}

function makeGoggles({
  id,
  brand,
  brandCountry,
  model,
  colorwayName,
  primaryColor,
  secondaryColor,
  accentColor,
  pattern = 'solid',
  silhouette,
  lensShape,
  tintName,
  mirrorColor,
  vltPercent,
  price,
  terrainStyle,
  craftDetails,
  description,
}) {
  return {
    id,
    brand,
    brandCountry,
    model,
    season: '2025/26',
    category: 'goggles',
    discipline: 'both',
    referencePriceCny: price,
    description,
    visual: {
      colorwayName,
      primaryColor,
      secondaryColor,
      accentColor,
      finish: 'mirror_iridium',
      pattern,
      silhouette,
      lensSpec: {
        tintName,
        mirrorColor,
        vltPercent,
        lensShape,
      },
      assets: {},
    },
    specs: {
      availableSizes: SIZES.goggles,
      terrainStyle,
      craftDetails,
    },
  };
}

function makeHardware({
  id,
  brand,
  brandCountry,
  model,
  category,
  discipline,
  colorwayName,
  primaryColor,
  secondaryColor,
  accentColor,
  finish,
  pattern,
  silhouette,
  price,
  flexRating,
  terrainStyle,
  craftDetails,
  description,
  sizes,
  modifiers,
}) {
  return {
    id,
    brand,
    brandCountry,
    model,
    season: '2025/26',
    category,
    discipline,
    referencePriceCny: price,
    description,
    visual: {
      colorwayName,
      primaryColor,
      secondaryColor,
      accentColor,
      finish,
      pattern,
      silhouette,
      assets: {},
    },
    specs: {
      flexRating,
      terrainStyle,
      availableSizes: sizes,
      craftDetails,
      ...(modifiers ? { gameplayModifiers: modifiers } : {}),
    },
  };
}

// ============================================================================
// Helper to expand concise SKU definitions per brand cleanly (100% authentic names)
// ============================================================================
function expandBrandGroups(groups, builder) {
  const out = [];
  for (const g of groups) {
    for (const s of g.skus) {
      out.push(builder(g, s));
    }
  }
  return out;
}

// ============================================================================
// 1. JACKETS — 13 Brands × 4 = 52 SKUs
// Preserved IDs: jk-arcteryx-rush, jk-burton-ak-cyclic, jk-tnf-brigandine, jk-nobaday-pro
// ============================================================================
const jacketGroups = [
  {
    brand: "Arc'teryx",
    country: '加拿大',
    skus: [
      ['jk-arcteryx-rush', 'Rush Jacket GORE-TEX PRO', 'Boxcar / Dynasty 明黄橘', '#E8B923', '#D94E2A', '#1C1F24', 'goretex_shell', 'colorblock', 'shell_alpine', 6800, '28,000mm GORE-TEX PRO Most Rugged', ['freeride', 'all_mountain'], ['3L压胶硬壳', 'StormHood风帽', '腋下透气'], '旗舰野雪硬壳，标志性高可视撞色拼块与高山防风防水性能。'],
      ['jk-arcteryx-sabre-sv', 'Sabre SV Jacket', 'Yukon 旷野褐', '#6B4C2B', '#2B241E', '#F59E0B', 'goretex_shell', 'solid', 'freeride_long', 6400, '28,000mm GORE-TEX PRO N100d', ['freeride', 'all_mountain'], ['长款野雪廓形', '100D耐磨尼龙', 'RECCO救援'], '重磅大山粉雪长款硬壳，耐磨面料抵御树林刮蹭。'],
      ['jk-arcteryx-sentinel', 'Sentinel Jacket 女子硬壳', 'Atmosphere / Velvet 冰灰紫', '#C8CDD6', '#6D3B5E', '#F8FAFC', 'goretex_shell', 'colorblock', 'shell_alpine', 5800, '28,000mm GORE-TEX 3L Flannel Back', ['all_mountain', 'freeride'], ['微绒内里', '立体修身剪裁', '防雪裙'], '针对女性立体肩腰线剪裁的三层绒背硬壳，轻量兼顾保暖。'],
      ['jk-arcteryx-macai-down', 'Macai Down Jacket 羽绒硬壳', 'Black Sapphire 午夜藏青', '#152238', '#0D1320', '#94A3B8', 'goretex_shell', 'baffle_quilt', 'puffer_down', 8900, '28,000mm GORE-TEX + 750蓬羽绒', ['all_mountain', 'carving'], ['750蓬鹅绒', '可拆兜帽', '压胶外层'], '寒潮日崇礼必备羽绒硬壳，外防水内锁温零臃肿。'],
    ],
  },
  {
    brand: 'Burton [ak]',
    country: '美国',
    skus: [
      ['jk-burton-ak-cyclic', '[ak] Cyclic GORE-TEX 2L Jacket', 'Summit Taupe / True Black 沙灰黑', '#B8ADA0', '#1E2022', '#E5532D', 'goretex_shell', 'colorblock', 'shell_alpine', 3980, '28,000mm GORE-TEX 2L', ['all_mountain', 'freestyle'], ['2L全压胶', ' Living Lining调温', '风雪卡袋'], '崇礼出镜率最高的单板常青神衣，立体剪裁兼顾活动度与防风雪。'],
      ['jk-burton-ak-hover', '[ak] Hover GORE-TEX PRO 3L', 'Kelp / Moss 森林苔绿', '#3E5641', '#1D2920', '#EAB308', 'goretex_shell', 'topographic', 'freeride_long', 5480, '28,000mm GORE-TEX PRO 3L', ['freeride', 'all_mountain'], ['轻量化3L', '等高线压纹', 'YKK防水拉链'], '高强度爬坡与深粉雪专用旗舰，轻薄挺括不束缚动作。'],
      ['jk-burton-ak-swash', '[ak] Swash GORE-TEX 2L 夹棉', 'Saffron / Cobalt 藏蓝琥珀', '#1D4ED8', '#0F172A', '#F59E0B', 'goretex_shell', 'colorblock', 'shell_alpine', 4280, '28,000mm GORE-TEX 2L + PrimaLoft', ['all_mountain', 'carving'], ['分区保暖', '抗寒背心层', '人体工学袖'], '躯干加密保暖配灵活无填充袖管，零下二十度稳滑全天。'],
      ['jk-burton-ak-kimmy-anorak', '[ak] Kimmy 2L GORE-TEX Anorak', 'Soft Lavender 雾霭紫拼黑', '#9F86C0', '#231942', '#FFD166', 'goretex_shell', 'geometric_art', 'anorak_park', 3780, '28,000mm GORE-TEX 2L', ['park', 'freestyle'], ['袋鼠前袋', '侧拉链穿脱', '宽松套头'], '联名斜裁套头雪服，前胸大容量袋鼠仓兼具公园潮感。'],
    ],
  },
  {
    brand: 'The North Face',
    country: '美国',
    skus: [
      ['jk-tnf-brigandine', 'Summit Verbier FUTURELIGHT Jacket', 'Summit Navy / Hero Blue 信号蓝', '#1B5299', '#0E1D33', '#F4F6F8', 'goretex_shell', 'colorblock', 'shell_alpine', 5698, 'FUTURELIGHT 3L 纳米透气膜', ['freeride', 'all_mountain'], ['纳米微孔膜', '高山帽兜', '压胶胸袋'], '巅峰高山系列，高饱和信号蓝在白雪背景中极具辨识度。'],
      ['jk-tnf-ceptor', 'Ceptor Jacket 撞色硬壳', 'Radiant Orange / Obsidian 烈焰橘', '#EA580C', '#18181B', '#F8FAFC', 'goretex_shell', 'colorblock', 'freeride_long', 3898, 'DryVent 3L 25,000mm', ['freestyle', 'all_mountain'], ['DryVent 3L', '宽松野雪版', '护脸领口'], '经典三拼块街头硬壳，橘黑撞色在夜场灯光下格外醒目。'],
      ['jk-tnf-nuptse-ski', 'Himalayan Insulated Puffer 滑雪羽绒', 'Summit Gold / Matte Black 巅峰金', '#D97706', '#111827', '#FFFFFF', 'satin', 'baffle_quilt', 'puffer_down', 4498, 'DryVent 2L + 700蓬鹅绒', ['all_mountain', 'park'], ['立体方格充绒', '高立领防风', '复古方块标'], '标志性宽格立裁羽绒雪服，保暖量与街头气场兼备。'],
      ['jk-tnf-dragline', 'Dragline Anorak 迷彩套头壳', 'Timber Camo 丛林迷彩', '#4B5E42', '#263022', '#F97316', 'matte', 'camo', 'anorak_park', 3298, 'DryVent 3L 防水防风', ['park', 'freeride'], ['立体地形迷彩', '袋鼠肚兜', '双侧透气'], '高山丛林迷彩套头硬壳，大落肩版型尽显单板随性张力。'],
    ],
  },
  {
    brand: 'Norrøna',
    country: '挪威',
    skus: [
      ['jk-norrona-lofoten-pro', 'lofoten GORE-TEX PRO Jacket', 'Bamboo Green / Olive 极光青', '#2E7D6B', '#183C34', '#F97316', 'goretex_shell', 'colorblock', 'freeride_long', 6680, '28,000mm GORE-TEX PRO', ['freeride', 'all_mountain'], ['挪威峡湾剪裁', 'X形胸透气', '可接背带裤'], '北欧海盗级野雪旗舰，标志性鲜亮撞色拉链极易识别。'],
      ['jk-norrona-tamok', 'tamok GORE-TEX Performance Shell', 'Camelflage 沙漠驼棕', '#A47E58', '#523A28', '#D97706', 'matte', 'solid', 'freeride_long', 5980, '28,000mm GORE-TEX ePE', ['freeride', 'park'], ['复古工装长摆', '加厚肩肘部', '无氟防水膜'], '把北欧工装夹克基因融入野雪硬壳，长下摆不惧深粉雪倒灌。'],
      ['jk-norrona-lyngen', 'lyngen GORE-TEX Jacket 登山雪服', 'Hawaiian Surf 极地冰蓝', '#0284C7', '#0C4A6E', '#FDE047', 'goretex_shell', 'topographic', 'shell_alpine', 5280, '28,000mm GORE-TEX Active', ['all_mountain', 'freeride'], ['超轻透气', '头盔适配帽', '激光压胶袋'], '为道外越野攀登打造的高透气轻量外壳。'],
      ['jk-norrona-more', 'møre GORE-TEX Jacket', 'Rhubarb / Wine 酒红浆果', '#7F1D3A', '#3B0D1D', '#FBBF24', 'goretex_shell', 'colorblock', 'shell_alpine', 6180, '28,000mm GORE-TEX 3L', ['freeride', 'carving'], ['全山修身利落', '立体袖肘', '内置拭镜布'], '全山向北欧立体硬壳，深酒红配色质感沉稳高级。'],
    ],
  },
  {
    brand: 'Peak Performance',
    country: '瑞典',
    skus: [
      ['jk-peak-vertical-pro', 'Vertical GORE-TEX PRO 3L Jacket', 'Warm Sand / Espresso 暖沙咖啡', '#C9B39B', '#3E2E23', '#F59E0B', 'goretex_shell', 'colorblock', 'shell_alpine', 6200, '28,000mm GORE-TEX PRO', ['freeride', 'carving'], ['瑞典极简几何', '对讲机隐藏线道', 'COHAESIVE扣件'], '斯堪的纳维亚高山美学代表，低饱和拼色百搭各种雪裤。'],
      ['jk-peak-alpine', 'Alpine GORE-TEX 3L Jacket', 'Pine Needle 松针墨绿', '#1F4D3D', '#0E241C', '#FDE68A', 'goretex_shell', 'solid', 'shell_alpine', 5600, '28,000mm GORE-TEX 3L C-Knit', ['all_mountain', 'carving'], ['C-Knit柔顺背衬', '全压胶止水拉链', '滑雪通行证臂袋'], '北欧旗舰机能雪服，C-Knit 内衬穿脱丝滑无摩擦声。'],
      ['jk-peak-gravity', 'Gravity GORE-TEX 3L Jacket', 'Coral Flame / Navy 珊瑚红', '#E14D3B', '#1B2845', '#F8FAFC', 'goretex_shell', 'chevron_alpine', 'freeride_long', 4980, '28,000mm GORE-TEX 3L', ['freeride', 'all_mountain'], ['胸前V字警示块', '加宽袖口', '防风面罩领'], '灵感来自专业巡逻队的高可视度安全雪服。'],
      ['jk-peak-rad-puffer', 'R&D Down Parka 滑雪羽绒', 'Obsidian Slate 玄墨灰', '#27303F', '#111827', '#38BDF8', 'satin', 'baffle_quilt', 'puffer_down', 7200, '20,000mm 3L + 800蓬鹅绒', ['all_mountain', 'carving'], ['800蓬热焊接格', '无缝防水羽绒', '高立领'], '热压焊无针孔羽绒雪服，杜绝钻绒同时锁住高山极寒风雪。'],
    ],
  },
  {
    brand: 'Descente',
    country: '日本',
    skus: [
      ['jk-descente-swiss', 'Swiss Ski Team Replica Jacket', 'Alpine Crimson 瑞士队红', '#D11E28', '#14171C', '#FFFFFF', 'glossy', 'chevron_alpine', 'race_slim', 7990, '20,000mm Dermizax 4向弹力', ['racing', 'carving'], ['S.I.O一裁版型', '瑞士队竞速斜纹', 'Heat Navi发热'], '迪桑特标志性双板竞技复刻，贴合破风S.I.O立体剪裁。'],
      ['jk-descente-sio-allmtn', 'S.I.O Insulated Jacket', 'Glacier Ivory 冰川象牙白', '#F1F3F6', '#334155', '#E11D48', 'satin', 'racing_stripe', 'race_slim', 5890, '20,000mm 4-Way Stretch', ['carving', 'all_mountain'], ['双板竞技修身', '呼吸激光透孔', '背部3D护肩'], '雪场大神高颜值双板战袍，肩肘流线线条优雅干练。'],
      ['jk-descente-schematech', 'Schematech Sky Shell', 'Carbon Graphite 炭黑织纹', '#1C2026', '#0D1014', '#F59E0B', 'metallic', 'carbon_weave', 'shell_alpine', 6590, '28,000mm Schematech无缝织造', ['carving', 'all_mountain'], ['无缝分区编织', '金属感拉链', '碳纤维纹理'], '一整张面料分区变换耐磨度的日系黑科技滑雪外壳。'],
      ['jk-descente-waterproof-down', 'Mizusawa Ski Down 滑雪羽绒', 'Deep Emerald 翡翠墨', '#0F4C42', '#062621', '#E2E8F0', 'satin', 'baffle_quilt', 'puffer_down', 8600, '20,000mm 热熔水泽羽绒', ['all_mountain', 'carving'], ['水泽热压无缝格', '双前襟透气拉链', '极寒锁温'], '承袭水泽羽绒热粘合工艺的高级双板保暖羽绒。'],
    ],
  },
  {
    brand: 'Goldwin',
    country: '日本',
    skus: [
      ['jk-goldwin-gore-pro', 'G-Fource GORE-TEX 3L Jacket', 'Cedar Bark 杉木棕', '#6E5239', '#2E231A', '#FBBF24', 'goretex_shell', 'solid', 'shell_alpine', 6900, '28,000mm GORE-TEX PRO', ['carving', 'all_mountain'], ['日系极简弧线门襟', '隐形压胶袋', '肩部无接缝'], '日本国家级滑雪工艺，极克制的弧形门襟线条高级耐看。'],
      ['jk-goldwin-baro', 'Baro Insulated 2-Tone Jacket', 'Frost Blue / Slate 冰霜蓝灰', '#5B8FB9', '#1E293B', '#F8FAFC', 'satin', 'colorblock', 'race_slim', 5200, '20,000mm Dermizax + PrimaLoft', ['carving', 'all_mountain'], ['双色立体切线', '肩部缓震垫', '极细压胶'], '兼顾轻度保暖与流畅卡宾视觉轮廓的日系全山雪服。'],
      ['jk-goldwin-atlas', 'Atlas Jacket 竞速修身雪服', 'Race Yellow / Black 竞速黄黑', '#EAB308', '#111827', '#FFFFFF', 'glossy', 'racing_stripe', 'race_slim', 5600, '20,000mm 4向弹力防水膜', ['racing', 'carving'], ['高弹修身破风', '快拆护臂位', '激光微孔透湿'], '专为门旗旗门训练打造的日系竞技款。'],
      ['jk-goldwin-perturb', 'Pertex Shield 3L Light Shell', 'Oyster White 蚝白极简', '#ECEAE4', '#4B5563', '#D97706', 'matte', 'solid', 'freeride_long', 4800, '20,000mm Pertex Shield 3L', ['freeride', 'all_mountain'], ['极轻柔肤壳感', '极简隐藏扣件', '宽松微廓形'], '城市机能与雪山兼穿的高质感白系硬壳。'],
    ],
  },
  {
    brand: 'Volcom',
    country: '美国',
    skus: [
      ['jk-volcom-l-gore', 'L GORE-TEX Jacket', 'Burnt Sienna / Black 焦糖黑', '#C2592A', '#18181B', '#FDE047', 'goretex_shell', 'colorblock', 'freeride_long', 3180, '28,000mm GORE-TEX 2L', ['all_mountain', 'freestyle'], ['Zip Tech裤衣拉链', '钻石石标刺绣', '滑手宽松剪裁'], '单板玩家入门必看 GORE-TEX 性价比标杆，自带专利防进雪连接拉链。'],
      ['jk-volcom-guiding-camo', 'Guide GORE-TEX Jacket', 'Night Forest Camo 暗林迷彩', '#2C3E35', '#131A16', '#38BDF8', 'goretex_shell', 'camo', 'freeride_long', 5280, '28,000mm GORE-TEX 3L', ['freeride', 'all_mountain'], ['无线电对讲袋', '面罩Face Tech', '三层全压胶'], '向导级向导三层硬壳，深色迷彩在树林线低调用又硬核。'],
      ['jk-volcom-brighton-anorak', 'Brighton Pullover Anorak', 'Cobalt / Acid Lime 钴蓝荧光', '#1E40AF', '#0F172A', '#A3E635', 'matte', 'geometric_art', 'anorak_park', 2190, '15,000mm V-Science 2L', ['park', 'freestyle'], ['美式公园宽松', '前置大肚兜', '侧面通风全开'], '年轻潮滑高复购套头款，宽大落肩做抓板姿态极帅。'],
      ['jk-volcom-arthur', 'Arthur Longo 20K Pullover', 'Vintage Cream / Navy 复古奶白', '#EAE4D8', '#1E293B', '#DC2626', 'matte', 'racing_stripe', 'anorak_park', 2490, '20,000mm V-Science 20K', ['freestyle', 'park'], ['大神签名复古款', '罗纹收口下摆', '超大可拆帽'], '单板风格大师签名宽短夹克式套头，自带90年代复古街头气场。'],
    ],
  },
  {
    brand: '686',
    country: '美国',
    skus: [
      ['jk-686-glcr-hydrastash', 'GLCR Hydrastash Sync Jacket', 'Canyon Terracotta 峡谷赤陶', '#B44B34', '#27272A', '#FBBF24', 'goretex_shell', 'topographic', 'shell_alpine', 3680, '20,000mm infiDRY 20K + 隐藏水袋', ['freeride', 'all_mountain'], ['内置隐藏水袋', '石墨烯蓄热格', '雪裙防风'], '加州单板黑科技品牌，衣服内摆直接集成软水袋系统。'],
      ['jk-686-dojo', 'Dojo Shell Jacket 道场宽松硬壳', 'Sage Olive / Chalk 鼠尾草绿', '#6E7F6E', '#E5E7EB', '#18181B', 'matte', 'colorblock', 'freeride_long', 2890, '20,000mm infiDRY 20K', ['park', 'freestyle'], ['极简大宽松版', '腰部防滑抽绳', '加宽袖口'], '专为日式与公园大廓形穿搭设计的宽松雪服。'],
      ['jk-686-hydra-therma', 'GLCR Hydra Thermagraph', 'Electric Cobalt / Charcoal 电光蓝', '#2563EB', '#1F2937', '#F97316', 'goretex_shell', 'geometric_art', 'shell_alpine', 2980, '20,000mm infiDRY + Thermagraph保暖', ['all_mountain', 'freestyle'], ['斜拉链防卡下巴', '人体热力分区垫', '触屏手机仓'], '686最具代表性的斜开拉链轮廓，防止冷风直吹拉链头。'],
      ['jk-686-smart-3in1', 'Smarty 3-in-1 Form Jacket', 'Charcoal / Cyber Lime 炭灰绿', '#374151', '#111827', '#84CC16', 'matte', 'colorblock', 'shell_alpine', 2680, '20,000mm 可拆抓绒内胆三合一', ['all_mountain', 'park'], ['三合一抓绒内胆', '10+功能口袋', '超强实用'], '四季冷暖通吃的经典三合一款。'],
    ],
  },
  {
    brand: 'Picture Organic',
    country: '法国',
    skus: [
      ['jk-picture-track', 'Track Jacket 拼接雪服', 'Honey Gold / Pine 蜂蜜金松绿', '#D99B26', '#1E3A34', '#F8FAFC', 'matte', 'colorblock', 'shell_alpine', 2790, '20,000mm DryPlay生物基膜', ['all_mountain', 'freeride'], ['甘蔗提取环保膜', '法式三段撞色', '加长后摆'], '法国环保潮牌，温暖蜂蜜黄拼深松绿在雪山摄影极具胶片感。'],
      ['jk-picture-naikoon', 'Naikoon Stretch 20K Jacket', 'Terracotta / Fog 砖红迷雾', '#BA5243', '#2F3640', '#CBD5E1', 'satin', 'geometric_art', 'shell_alpine', 2990, '20,000mm 高弹环保硬壳', ['freeride', 'all_mountain'], ['全身四向弹力', '热图排汗背衬', '可调节防雪袖套'], '动作舒展零紧绷的高弹硬壳。'],
      ['jk-picture-goods', 'Goods JKT 法式斜拼', 'Nordic Blue / Ochre 极光靛黄', '#2B4C7E', '#CA8A04', '#F1F5F9', 'matte', 'chevron_alpine', 'anorak_park', 2490, '20,000mm DryPlay + 保暖', ['all_mountain', 'freestyle'], ['法式几何对角拼', '加棉保暖', '胸袋大容量'], '醒目斜角几何拼色设计，在雪道百米外即可一眼认出队友。'],
      ['jk-picture-mineral', 'Mineral Puff 保暖羽绒', 'Alpine Rose / Plum 玫瑰梅', '#C45B7A', '#4A1D38', '#FDE68A', 'satin', 'baffle_quilt', 'puffer_down', 2690, '10,000mm + 再生蓬松棉', ['all_mountain', 'park'], ['圆润面包格廓形', '柔和莫兰迪拼', '轻量御寒'], '甜酷少女风高颜值保暖雪服。'],
    ],
  },
  {
    brand: 'Bogner',
    country: '德国',
    skus: [
      ['jk-bogner-team', 'Tim-D Down Ski Jacket', 'Alpine White / Gold 奢白金徽', '#F5F4F0', '#18181B', '#D4AF37', 'glossy', 'baffle_quilt', 'puffer_down', 12800, '20,000mm 奢华亮面防泼水+鹅绒', ['carving', 'all_mountain'], ['B字金属拉链头', '白金奢华绗缝', '修身德国精工'], '德国顶奢滑雪羽绒，亮泽面料配镀金B字拉链尽显贵族气场。'],
      ['jk-bogner-fire-ice', 'FIRE+ICE Luka Jacket', 'Midnight Blue / Flame 极夜火焰', '#101C36', '#7F1D1D', '#F59E0B', 'satin', 'racing_stripe', 'race_slim', 6800, '20,000mm 4向弹力保暖壳', ['carving', 'racing'], ['袖臂拼条饰带', '高光泽拉链', '收腰短款'], 'FIRE+ICE 年轻运动支线，干练修身自带阿勒卑斯度假松弛感。'],
      ['jk-bogner-sael', 'Sael 金属质感拼色羽绒', 'Champagne Silver 香槟铂金', '#D6D1C4', '#27272A', '#EAB308', 'metallic', 'baffle_quilt', 'puffer_down', 10800, '20,000mm 金属光泽面层', ['carving', 'all_mountain'], ['香槟金属涂层', '高领防风绒', '显瘦侧腰褶'], '阳光下泛着细腻香槟珠光的高级滑雪羽绒。'],
      ['jk-bogner-jann', 'Jann High-Neck Shell', 'Espresso / Brass 深咖铜金', '#3B2820', '#1A1310', '#D4AF37', 'satin', 'solid', 'race_slim', 8200, '20,000mm 3L弹力膜', ['carving', 'all_mountain'], ['德国立体收腰', '金属Logo徽章', '无缝贴合'], '低调高级深咖啡色调，崇礼雪场老钱风穿搭代表。'],
    ],
  },
  {
    brand: 'Helly Hansen',
    country: '挪威',
    skus: [
      ['jk-hh-alfa-lifaloft', 'Alpha 4.0 LifaLoft Jacket', 'Alert Red / Slate 警报红', '#DC2626', '#1F2937', '#FACC15', 'satin', 'colorblock', 'race_slim', 4200, '20,000mm HellyTech PRO + LifaLoft', ['carving', 'all_mountain'], ['Life Pocket手机保温袋', 'LifaLoft轻量暖绒', '双臂高视肩标'], '欧美专业滑雪教练与巡逻队高频穿着，内置锂电防低温关机手机袋。'],
      ['jk-hh-elevation', 'Elevation Infinity Shell 2.0', 'Glacier Cyan / Navy 极光青', '#0EA5E9', '#0F172A', '#F97316', 'goretex_shell', 'colorblock', 'freeride_long', 5600, 'LIFA INFINITY PRO 永久防水膜', ['freeride', 'all_mountain'], ['零化学涂层永久防水', '高领激光透气', 'RECCO反光'], '无需反复补喷防泼水剂的新一代 LIFA 硬壳。'],
      ['jk-hh-kicking-horse', 'Kicking Horse Jacket', 'Deep Ochre / Navy 深赭石拼青', '#B45309', '#1E293B', '#F8FAFC', 'matte', 'chevron_alpine', 'freeride_long', 3400, '15,000mm HellyTech Performance', ['all_mountain', 'freeride'], ['加长道外护臀摆', '双侧大腿级散热窗', '肩带防磨强化'], '宽松道外款，兼具极地耐候与舒适版型。'],
      ['jk-hh-ridge-infinity', 'Ridge Infinity Shell', 'Crisp Frost / Graphite 霜白石墨', '#E2E8F0', '#334155', '#F97316', 'goretex_shell', 'colorblock', 'shell_alpine', 4800, 'LIFA INFINITY 无氟三层', ['freeride', 'carving'], ['全山轻量硬壳', '高可视荧光帽沿', '护目镜收纳网'], '北欧洁净霜白配色配醒目橘红细节拉链。'],
    ],
  },
  {
    brand: 'NOBADAY',
    country: '中国',
    skus: [
      ['jk-nobaday-pro', 'Pro Series 3L Anorak 潮酷套头', 'Glacier White / Cyber Mint 冰川薄荷', '#F2F4F7', '#2C353D', '#3CE3B4', 'matte', 'geometric_art', 'anorak_park', 2299, '20,000mm / 20,000g 3L', ['park', 'freestyle'], ['冰川潮牌套头', '霓虹薄荷细节', '宽大平花下摆'], '年轻雪友最爱的街头宽松套头雪服，冷白配赛博薄荷绿极出片。'],
      ['jk-nobaday-aurora', 'Aurora Iridescent Shell 极光反光壳', 'Aurora Violet / Obsidian 幻夜紫', '#4C1D95', '#0F172A', '#22D3EE', 'metallic', 'gradient_aurora', 'freeride_long', 2699, '20,000mm 3L 全息幻彩膜', ['park', 'freestyle'], ['幻彩极光渐变', '宽松Park剪裁', '夜场高反光条'], '崇礼夜场滑行神器，落日与雪道灯光下呈极光紫青渐变。'],
      ['jk-nobaday-baggy-puffer', 'Street Oversize Puffer 潮酷羽绒', 'Matte Onyx / Neon Peach 曜石蜜桃', '#18181B', '#27272A', '#FB7185', 'matte', 'baffle_quilt', 'puffer_down', 2499, '15,000mm + 700蓬鸭绒', ['park', 'all_mountain'], ['韩系潮感宽松格', '高领遮面', '立体贴标'], '冬季日常出街与公园平花通穿。'],
      ['jk-nobaday-panda', 'Chongli Alpine Shell 国潮拼色壳', 'Snow Ivory / Ink Black 水墨熊猫', '#F8FAFC', '#111827', '#E11D48', 'matte', 'colorblock', 'anorak_park', 1999, '20,000mm 3L 防水透气', ['all_mountain', 'park'], ['国潮水墨撞色', '内胆扣接', '雪票感应袖袋'], '专为崇礼雪场温度调校的国潮黑白拼接款。'],
    ],
  },
];

const jackets = expandBrandGroups(jacketGroups, (g, s) =>
  makeWear({
    id: s[0],
    brand: g.brand,
    brandCountry: g.country,
    model: s[1],
    category: 'jacket',
    colorwayName: s[2],
    primaryColor: s[3],
    secondaryColor: s[4],
    accentColor: s[5],
    finish: s[6],
    pattern: s[7],
    silhouette: s[8],
    price: s[9],
    waterproofRating: s[10],
    terrainStyle: s[11],
    craftDetails: s[12],
    description: s[13],
  })
);

// ============================================================================
// 2. PANTS — 13 Brands × 4 = 52 SKUs
// Preserved IDs: pt-burton-ak-bib, pt-arcteryx-sabre, pt-volcom-gore, pt-nobaday-baggy
// ============================================================================
const pantsGroups = [
  {
    brand: 'Burton [ak]',
    country: '美国',
    skus: [
      ['pt-burton-ak-bib', '[ak] Freebird GORE-TEX 3L Stretch Bib', 'True Black 曜石黑', '#1A1C1F', '#2B2F36', '#D1D5DB', 'goretex_shell', 'solid', 'bib_overall', 4680, '28,000mm GORE-TEX 3L', ['freeride', 'all_mountain'], ['高腰背带Bib', '4向弹力拼接', '坐雪不透湿'], '百搭纯黑三层弹力背带雪裤，适配各种配色的硬壳上衣。'],
      ['pt-burton-ak-cyclic-pt', '[ak] Cyclic GORE-TEX 2L Pant', 'Kelp 苔藓橄榄', '#4A5D4E', '#1F2922', '#F59E0B', 'goretex_shell', 'solid', 'freeride_shell', 3180, '28,000mm GORE-TEX 2L', ['all_mountain', 'freestyle'], ['2L全压胶', '立体膝盖折省', '防雪靴罩'], '高频搭配经典裤型，耐磨防刮裤脚轻松塞下固定器。'],
      ['pt-burton-ak-tusk', '[ak] Tusk GORE-TEX PRO 3L Bib', 'Summit Taupe 沙砾驼灰', '#A89F91', '#262626', '#EA580C', 'goretex_shell', 'colorblock', 'bib_overall', 5280, '28,000mm GORE-TEX PRO', ['freeride', 'all_mountain'], ['3L专业背带', '可拆防雪胸袋', 'Cordura裤脚'], '道外攀登与粉雪专用高耐用三层背带裤。'],
      ['pt-burton-ak-kimmy-bib', '[ak] Kimmy GORE-TEX 3L Bib', 'Dusty Rose 灰粉莫兰迪', '#C98A92', '#42282D', '#F8FAFC', 'goretex_shell', 'solid', 'bib_overall', 4480, '28,000mm GORE-TEX 3L', ['all_mountain', 'freestyle'], ['显腿长高腰线', '侧边方便开合', '女款修身裤型'], '女生单板高腰背带裤口碑之作，显比例同时坐雪保暖。'],
    ],
  },
  {
    brand: "Arc'teryx",
    country: '加拿大',
    skus: [
      ['pt-arcteryx-sabre', 'Sabre Pant GORE-TEX', 'Forage 荒野橄榄绿', '#4D5744', '#282D24', '#C2A868', 'goretex_shell', 'solid', 'alpine_tailored', 4800, '28,000mm N80p-X GORE-TEX 3L', ['all_mountain', 'freeride'], ['微绒暖背衬', 'Keprotec防割脚片', '立体膝弯'], '内衬微绒暖感硬壳雪裤，单双板通吃的常青质感绿。'],
      ['pt-arcteryx-rush-bib', 'Rush Bib Pant GORE-TEX PRO', 'Black / Dynasty 黑红拼', '#16181D', '#B91C1C', '#EAB308', 'goretex_shell', 'colorblock', 'bib_overall', 5800, '28,000mm GORE-TEX PRO', ['freeride', 'all_mountain'], ['高胸口防风挡', '全侧透气拉链', '轻量化剪裁'], '为严苛高山滑降打造的顶级背带硬壳裤。'],
      ['pt-arcteryx-sentinel-pt', 'Sentinel Pant 女子立体雪裤', 'Smoke Bluff 暖米沙白', '#DDD6C8', '#3F3A32', '#F97316', 'goretex_shell', 'solid', 'alpine_tailored', 4500, '28,000mm GORE-TEX 3L', ['all_mountain', 'carving'], ['修长微阔裤管', '防钢刃割片', '高级奶沙白'], '搭配深色或撞色上衣都能轻松拍出高级雪景照。'],
      ['pt-arcteryx-micon', 'Micon LiTRIC Bib', 'Graphite Slate 深铅灰', '#374151', '#111827', '#38BDF8', 'goretex_shell', 'solid', 'freeride_shell', 5200, '28,000mm 3L 最轻耐磨', ['freeride', 'all_mountain'], ['腿部大容积风琴袋', '兼容冰爪脚踝', '透气高'], '专为道外大斜坡转弯无阻力打造的轻量化腿型。'],
    ],
  },
  {
    brand: 'Volcom',
    country: '美国',
    skus: [
      ['pt-volcom-gore', 'L GORE-TEX Snow Pant', 'Caramel / Sand 焦糖卡其', '#B5844C', '#232323', '#FFFFFF', 'matte', 'solid', 'baggy_cargo', 2490, 'GORE-TEX 2L', ['all_mountain', 'freestyle'], ['经典滑手直筒', 'Zip Tech连接', '美式大地卡其'], '经典美式滑手版型，焦糖卡其色调自带复古工装氛围。'],
      ['pt-volcom-rain-bib', 'Rain GORE-TEX Bib Overall', 'Espresso / Black 浓缩棕', '#4E3629', '#1A1A1A', '#F59E0B', 'goretex_shell', 'colorblock', 'bib_overall', 3290, '28,000mm GORE-TEX 2L', ['freestyle', 'park'], ['背带风琴兜', '膝盖加厚布片', '宽松微堆脚'], '既抗湿寒又兼具嘻哈宽裤版型的背带雪裤。'],
      ['pt-volcom-arthur-pt', 'Arthur Longo Baggy Pant', 'Navy Vintage 复古学院藏青', '#1E3A5F', '#0F172A', '#E5E7EB', 'matte', 'racing_stripe', 'baggy_cargo', 2190, '20,000mm V-Science', ['park', 'freestyle'], ['超大松弛堆叠', '松紧收束裤脚', '双色侧饰条'], '踩着单板自带懒散随性氛围的复古宽松灯笼款。'],
      ['pt-volcom-elm-bib', 'Elm Stretch GORE-TEX Bib', 'Teak 柚木棕褐', '#8C5332', '#2D1E17', '#FDE68A', 'goretex_shell', 'solid', 'alpine_tailored', 2990, '28,000mm 弹力GORE-TEX', ['all_mountain', 'freestyle'], ['弹力微喇剪裁', '修身显瘦', '防风高腰'], '修身弹力雪裤典范，弯膝刻滑毫无绷紧感。'],
    ],
  },
  {
    brand: 'NOBADAY',
    country: '中国',
    skus: [
      ['pt-nobaday-baggy', 'Loose Fit Baggy Snow Pant', 'Mist Grey 雾霾浅灰', '#CBD2D9', '#7B8794', '#1F2933', 'matte', 'solid', 'baggy_cargo', 1299, '15,000mm / 15,000g', ['park', 'freestyle'], ['超宽堆叠裤脚', '双侧工装风琴袋', '百搭冰霜灰'], '超宽松堆叠裤脚廓形，冰霜浅灰配色专为平花与公园打造。'],
      ['pt-nobaday-cargo-black', 'Street Cargo Loose Pant', 'Matte Coal 炭黑工装', '#18181B', '#3F3F46', '#3CE3B4', 'matte', 'colorblock', 'baggy_cargo', 1399, '20,000mm 耐磨防风', ['park', 'freestyle'], ['工装多兜设计', '裤脚抽绳束口', '薄荷绿标牌'], '平花玩家偏爱的超阔腿碳黑工装雪裤。'],
      ['pt-nobaday-ice-bib', 'Cyber Bib Overall', 'Glacier Lilac 冰雾浅紫', '#B8B5E1', '#312E81', '#22D3EE', 'matte', 'colorblock', 'bib_overall', 1699, '20,000mm 3L防风防水', ['park', 'freestyle'], ['潮流背带版型', '防雪内衬套', '立体膝盖'], '温柔冰紫搭配黑白雪服极度清冷出片。'],
      ['pt-nobaday-parachute', 'Parachute Baggy Ski Pant', 'Sandstone 沙石暖米', '#D6C7B2', '#57534E', '#EA580C', 'matte', 'solid', 'baggy_cargo', 1199, '15,000mm 防泼水涂层面', ['park', 'freestyle'], ['降落伞抽绳膝盖褶', '轻薄飘逸滑感', '高性价比'], '公园玩家高口碑降落伞抽绳阔腿裤。'],
    ],
  },
  {
    brand: '686',
    country: '美国',
    skus: [
      ['pt-686-dojo-pant', 'Dojo Pant 超宽松工装裤', 'Putty Chalk 石膏暖白', '#E5DFD5', '#4B5563', '#111827', 'matte', 'solid', 'baggy_cargo', 1990, '20,000mm infiDRY 20K', ['park', 'freestyle'], ['宽腿立裁', '内置腰带织带', '500D护脚'], '跟各种卫衣套头雪服绝配的高垂感阔腿白裤。'],
      ['pt-686-hot-lap-bib', 'Hot Lap Insulated Bib', 'Golden Brown 黄金工装棕', '#9A6324', '#261C12', '#FFFFFF', 'matte', 'solid', 'bib_overall', 2390, '15,000mm infiDRY + 保暖', ['all_mountain', 'park'], ['500D马蹄脚口', '双层膝垫', '暖手胸袋'], '经久耐造且温度够暖的美式背带裤。'],
      ['pt-686-gore-core', 'GORE-TEX Core Pant', 'Slate Blue 岩板石青', '#475569', '#1E293B', '#F97316', 'goretex_shell', 'solid', 'freeride_shell', 2590, '28,000mm GORE-TEX 2L', ['all_mountain', 'freeride'], ['BOA雪鞋开合窗', '石墨烯腰垫', '全压胶'], '实用细节拉满，裤脚专门开槽方便随时扭 BOA 旋钮。'],
      ['pt-686-ghost-camo', 'Ghost 2.5L Shell Pant', 'Woodland Camo 林地迷彩', '#4A5D3F', '#1F261A', '#EAB308', 'matte', 'camo', 'baggy_cargo', 2190, '20,000mm infiDRY 轻弹壳', ['freestyle', 'park'], ['迷彩轻量防风', '松紧抽绳裤口', '风琴工装袋'], '帅气林地迷彩单品，单配黑/白/亮黄上衣皆宜。'],
    ],
  },
  {
    brand: 'The North Face',
    country: '美国',
    skus: [
      ['pt-tnf-verbier-bib', 'Summit Verbier FUTURELIGHT Bib', 'Summit Navy / Blue 海军蓝', '#0E1D33', '#1B5299', '#F8FAFC', 'goretex_shell', 'colorblock', 'bib_overall', 4498, 'FUTURELIGHT 3L 高山纳米膜', ['freeride', 'all_mountain'], ['高透气纳米膜', '防雪冰爪护脚', '高山挂环'], '与 Summit Verbier 硬壳上衣原配巅峰套装背带裤。'],
      ['pt-tnf-freedom-ins', 'Freedom Insulated Pant', 'Timber Tan 森林棕褐', '#9C734B', '#27201A', '#F97316', 'matte', 'solid', 'freeride_shell', 1898, 'DryVent 2L + 保暖棉', ['all_mountain', 'park'], ['经典直筒版型', 'Heatseeker保暖', '百搭性价比'], '北面全球销量常青款，温暖舒适不易踩雷。'],
      ['pt-tnf-cepor-bib', 'Ceptor Bib', 'Obsidian / Burnt Orange 黑橘', '#18181B', '#EA580C', '#F8FAFC', 'goretex_shell', 'colorblock', 'bib_overall', 3298, 'DryVent 3L 25,000mm', ['freeride', 'freestyle'], ['撞色胸口袋', '耐磨裤脚贴片', '宽松滑手风'], '烈焰橘点缀墨黑基调，上身效果硬朗酷飒。'],
      ['pt-tnf-freedom-chalk', 'Freedom Bib', 'Gardenia White 栀子奶白', '#F4F0E8', '#334155', '#0EA5E9', 'matte', 'solid', 'bib_overall', 2298, 'DryVent 2L', ['all_mountain', 'freestyle'], ['高颜值奶白', '大容量工装腿袋', '大腿内透气'], '纯净奶白背带雪裤，阳光雪道拍照质感满分。'],
    ],
  },
  {
    brand: 'Norrøna',
    country: '挪威',
    skus: [
      ['pt-norrona-lofoten-bib', 'lofoten GORE-TEX PRO Pant', 'Indigo Night 深海靛青', '#1B2D48', '#0D1726', '#F97316', 'goretex_shell', 'solid', 'freeride_shell', 5680, '28,000mm GORE-TEX PRO', ['freeride', 'all_mountain'], ['可拆背带高腰', 'Vectran防切割脚口', '橘标拉链'], '挪威顶级粉雪战裤，深靛青耐脏耐磨抗风雪。'],
      ['pt-norrona-tamok-bib', 'tamok GORE-TEX PRO Bib', 'Olive Night 暗夜军绿', '#3B4631', '#1D2218', '#D97706', 'matte', 'colorblock', 'bib_overall', 6180, '28,000mm GORE-TEX PRO', ['freeride', 'all_mountain'], ['美式工装大背带', '4重加强膝部', '风琴腿袋'], '粗犷工装与顶级硬壳材质结合体，粉雪滑行霸气十足。'],
      ['pt-norrona-møre-pt', 'møre GORE-TEX Salopette', 'Caviar Black 鱼子酱黑', '#121316', '#272930', '#E11D48', 'goretex_shell', 'solid', 'bib_overall', 5480, '28,000mm GORE-TEX 3L', ['carving', 'freeride'], ['贴合运动脚踝', '可换拉链头', '透气侧帘'], '极简纯黑高腰Salopette，适合配所有亮色双板上衣。'],
      ['pt-norrona-lyngen-flex', 'lyngen flex1 Touring Pant', 'Amber Gold 琥珀芥末', '#B87A24', '#332414', '#F8FAFC', 'matte', 'colorblock', 'alpine_tailored', 3980, 'Flex1防风弹力软壳 + 局部GORE-TEX', ['freeride', 'all_mountain'], ['修身大步幅剪裁', '透气防风', '显腿长'], '适合春雪和登山滑行的高弹性软壳雪裤。'],
    ],
  },
  {
    brand: 'Picture Organic',
    country: '法国',
    skus: [
      ['pt-picture-testy-bib', 'Testy 20K Bib', 'Brick Terracotta 陶土红', '#9F4234', '#2D1A18', '#F8FAFC', 'matte', 'solid', 'bib_overall', 2690, '20,000mm DryPlay环保膜', ['all_mountain', 'freeride'], ['法式暖陶色调', '弹力莱卡背衬', '免踩裤脚扣'], '温暖独特的法式红陶配色，和蓝绿白上衣都能撞出电影色调。'],
      ['pt-picture-welcome-bib', 'Welcome 3L Bib', 'Lichen Green 地衣浅绿', '#758E7B', '#233028', '#FDE047', 'goretex_shell', 'colorblock', 'bib_overall', 3190, '20,000mm 3L生物基膜', ['freeride', 'all_mountain'], ['I-Fit抬脚不拖地', '再生聚酯纤维', '全压胶'], '清新地衣绿背带款，细节贴心且环保。'],
      ['pt-picture-object', 'Object Pant', 'Safran Amber 藏红花黄', '#D97706', '#292524', '#1E293B', 'matte', 'solid', 'freeride_shell', 1990, '20,000mm + 40g保暖', ['all_mountain', 'park'], ['亮眼姜黄下装', '加绒腰围', '雪裙卡扣'], '雪场极高回头率的温暖姜黄色雪裤。'],
      ['pt-picture-treva', 'Treva Slim Pant', 'Dark Plum 暗夜李紫', '#4A2545', '#1F0F1D', '#F472B6', 'satin', 'solid', 'alpine_tailored', 1890, '10,000mm 修身保暖', ['carving', 'all_mountain'], ['微弹修身', '舒适绒腰', '法式色彩'], '优雅李子紫修身双板女款雪裤。'],
    ],
  },
  {
    brand: 'Peak Performance',
    country: '瑞典',
    skus: [
      ['pt-peak-vertical-bib', 'Vertical GORE-TEX PRO 3L Bib', 'Obsidian / Sand 玄黑沙配', '#181C24', '#C9B39B', '#F59E0B', 'goretex_shell', 'colorblock', 'bib_overall', 5400, '28,000mm GORE-TEX PRO', ['freeride', 'carving'], ['Cordura防割护脚', '拉链手机安全袋', '北欧利落剪裁'], '瑞典极简几何拼接背带裤，严丝合缝抵御强风。'],
      ['pt-peak-alpine-pt', 'Alpine GORE-TEX 3L Pant', 'Deep Olive 深松果绿', '#28362B', '#111612', '#EAB308', 'goretex_shell', 'solid', 'alpine_tailored', 4600, '28,000mm GORE-TEX 3L C-Knit', ['all_mountain', 'carving'], ['内衬顺滑C-Knit', '立体膝关节', '魔术贴调节腰'], '兼具自由滑空间与双板利落线条的全山雪裤。'],
      ['pt-peak-anima', 'Anima Insulated Pant', 'Arctic White 极地冷白', '#F1F5F9', '#64748B', '#F97316', 'satin', 'solid', 'alpine_tailored', 2980, 'HIPE 10,000mm + 60g棉', ['carving', 'all_mountain'], ['防泼污白色涂层面', '高腰收腹', '优雅微喇'], '双板女生超爱的高腰冷白显瘦裤型。'],
      ['pt-peak-gravity-pt', 'Gravity GORE-TEX 3L Pant', 'Cobalt Blue 深钴蓝', '#1E3A8A', '#0F172A', '#FB923C', 'goretex_shell', 'colorblock', 'freeride_shell', 4200, '28,000mm GORE-TEX 3L', ['freeride', 'all_mountain'], ['双腿外侧通风', '金属质感护片', 'RECCO反光器'], '深钴蓝稳重中带有几分竞技质感。'],
    ],
  },
  {
    brand: 'Helly Hansen',
    country: '挪威',
    skus: [
      ['pt-hh-legendary', 'Legendary Insulated Pant', 'Slate Charcoal 石墨黑灰', '#2B303A', '#14171C', '#FACC15', 'satin', 'solid', 'alpine_tailored', 1890, '15,000mm HellyTech + PrimaLoft', ['carving', 'all_mountain'], ['修身不臃肿', '大腿内侧拉链', '性价比爆款'], '多年占据欧系双板销量榜首的修身保暖雪裤。'],
      ['pt-hh-odin-mountain', 'Odin Mountain Infinity Bib', 'Alert Flame 警报烈焰橘', '#C2410C', '#1C1917', '#FDE047', 'goretex_shell', 'colorblock', 'bib_overall', 4200, 'LIFA INFINITY 无氟3L', ['freeride', 'all_mountain'], ['大雪崩信标袋', '高可视警报橘', '冰爪增强边'], '白雪大雾天也具备极佳视觉辨识度的向导背带裤。'],
      ['pt-hh-sogn-cargo', 'Sogn Cargo Shell Pant', 'Navy Ink 深海藏青', '#172554', '#0B132B', '#38BDF8', 'matte', 'solid', 'baggy_cargo', 2390, '20,000mm HellyTech PRO', ['all_mountain', 'freestyle'], ['风琴大腿兜', '宽松舒适版', '防雪鞋套'], '口袋容量丰富、板型耐看的北欧工装壳裤。'],
      ['pt-hh-elevation-bib', 'Elevation Infinity 2.0 Bib', 'Glacier Grey 冰川灰蓝', '#94A3B8', '#1E293B', '#F97316', 'goretex_shell', 'colorblock', 'bib_overall', 4400, 'LIFA INFINITY PRO 3L', ['freeride', 'all_mountain'], ['激光防雪口', '弹力斜纹背带', '轻质3L'], '干练高级冰川灰，配深浅上衣均不违和。'],
    ],
  },
  {
    brand: 'Quiksilver',
    country: '澳大利亚',
    skus: [
      ['pt-quiksilver-forever-pt', 'Forever Stretch GORE-TEX Pant', 'Classic Black / Chalk 纯黑弹力', '#1A1B1E', '#374151', '#FFFFFF', 'goretex_shell', 'solid', 'freeride_shell', 2390, '28,000mm 弹力GORE-TEX', ['all_mountain', 'freestyle'], ['弹力平纹面料', '直筒滑手廓形', '超高性价比Gore-Tex'], '用亲民价格拿下正统 2L GORE-TEX 弹力体验。'],
      ['pt-quiksilver-high-altitude', 'High Altitude 90s Baggy Pant', 'Acid Cobalt / Ice 复古90电光蓝', '#1D4ED8', '#E2E8F0', '#FACC15', 'matte', 'racing_stripe', 'baggy_cargo', 1690, '15,000mm DryFlight 15K', ['park', 'freestyle'], ['90s冲浪复刻版', '松紧收口脚边', '拼条织带'], '街头冲浪氛围浓郁的超宽松双拼条滑手裤。'],
      ['pt-quiksilver-utility-bib', 'Utility Bib Snow Pant', 'Mocha Earth 摩卡大地棕', '#785A40', '#292019', '#F59E0B', 'matte', 'solid', 'bib_overall', 2090, '20,000mm DryFlight 20K', ['all_mountain', 'park'], ['摩卡温润大地色', '胸前双拉链袋', '加厚膝盖'], '深受单板男生欢迎的摩卡背带裤。'],
      ['pt-quiksilver-travis', 'Highline Travis Rice PRO Bib', 'Charcoal Camo 深碳迷彩', '#27272A', '#111827', '#38BDF8', 'goretex_shell', 'camo', 'bib_overall', 3990, '28,000mm GORE-TEX 3L PRO', ['freeride', 'all_mountain'], ['野雪传奇签名', '信标防跌袋', '全防水拉链'], '野雪大神联名旗舰三层背带裤。'],
    ],
  },
  {
    brand: 'Patagonia',
    country: '美国',
    skus: [
      ['pt-patagonia-powslayer', 'PowSlayer GORE-TEX PRO Bibs', 'Wavy Blue 浪涌钴青', '#155E75', '#083344', '#F97316', 'goretex_shell', 'solid', 'bib_overall', 5600, '28,000mm GORE-TEX PRO 再生尼龙', ['freeride', 'all_mountain'], ['100%再生环保尼龙', '极轻耐摩', 'Recco内置'], '户外极客心头好，轻量环保与硬核表现兼得。'],
      ['pt-patagonia-stormshift', 'Storm Shift GORE-TEX Pants', 'Pinewood 深松枝绿', '#2F4838', '#142019', '#FBBF24', 'goretex_shell', 'solid', 'freeride_shell', 3600, '28,000mm ePE GORE-TEX 2L', ['all_mountain', 'freeride'], ['柔顺羊绒感背衬', '零PFC环保防水', '立体臀膝剪裁'], '环保新一代 ePE GORE-TEX 与亲肤暖感内里组合。'],
      ['pt-patagonia-untouched', 'Untracked GORE-TEX 3L Bibs', 'Basalt Grey 玄武岩灰', '#4B5563', '#1F2937', '#EF4444', 'goretex_shell', 'solid', 'bib_overall', 4800, '28,000mm 3L + 绒里', ['freeride', 'all_mountain'], ['弹性软壳胸挡', '四向防风', '耐磨裤边'], '柔和弹力胸挡令坐姿绑固定器更加轻松。'],
      ['pt-patagonia-snowbelle', 'Insulated Powder Town Pant', 'Sienna Clay 陶土焦糖', '#9A3412', '#431407', '#FDE047', 'matte', 'solid', 'alpine_tailored', 2400, 'H2No 2L + 60g棉', ['all_mountain', 'carving'], ['H2No 自主防水膜', '温暖抗风', '简洁轮廓'], '舒适暖和的日常崇礼雪道主力雪裤。'],
    ],
  },
  {
    brand: 'Armada',
    country: '美国',
    skus: [
      ['pt-armada-emmonds', 'Emmons 3L Bib', 'Obsidian / Cream 黑白撞色', '#171717', '#F5F5F4', '#EAB308', 'goretex_shell', 'colorblock', 'bib_overall', 3280, '20,000mm 3L 全压胶', ['park', 'freeride'], ['双板公园大神款', '加固 Cordura 护片', '宽松微垂腿型'], '由双板自由式顶流团队联合打造，裤脚抗双板钢刃刮擦极强。'],
      ['pt-armada-grands', 'Grands 3L Pant', 'Cinder Charcoal 炭渣深灰', '#33363D', '#18181B', '#38BDF8', 'goretex_shell', 'solid', 'baggy_cargo', 2880, '20,000mm 3L 耐磨壳', ['freestyle', 'freeride'], ['双板 Baggy 裤型', '立体双膝加固', '大口袋'], '让双板玩家也能轻松穿出公园大宽松廓形。'],
      ['pt-armada-sumter', 'Sumter Bib', 'Forest Moss 林地青', '#3F4F3C', '#1F291E', '#FB923C', 'matte', 'solid', 'bib_overall', 2680, '15,000mm + 轻量保暖', ['park', 'all_mountain'], ['双板自由式剪裁', '快穿侧扣', '耐磨护脚'], '低调森系背带款，公园道具与全山皆宜。'],
      ['pt-armada-delway', 'Delway GORE-TEX 3L Pant', 'Royal Ink 深邃宝蓝', '#1D4ED8', '#0F172A', '#FACC15', 'goretex_shell', 'colorblock', 'freeride_shell', 3580, '28,000mm GORE-TEX 3L', ['freeride', 'all_mountain'], ['GORE-TEX 3L', '全开透气拉链', '宽口防雪裙'], '深海蓝硬朗质感与双板宽板绝配。'],
    ],
  },
];

const pants = expandBrandGroups(pantsGroups, (g, s) =>
  makeWear({
    id: s[0],
    brand: g.brand,
    brandCountry: g.country,
    model: s[1],
    category: 'pants',
    colorwayName: s[2],
    primaryColor: s[3],
    secondaryColor: s[4],
    accentColor: s[5],
    finish: s[6],
    pattern: s[7],
    silhouette: s[8],
    price: s[9],
    waterproofRating: s[10],
    terrainStyle: s[11],
    craftDetails: s[12],
    description: s[13],
  })
);

// ============================================================================
// 3. HELMETS — 13 Brands × 4 = 52 SKUs
// Preserved IDs: hm-smith-vantage, hm-oakley-mod5, hm-poc-obex, hm-anon-merak
// ============================================================================
const helmetGroups = [
  {
    brand: 'Smith',
    country: '美国',
    skus: [
      ['hm-smith-vantage', 'Vantage MIPS', 'Matte Black 哑光黑', '#1B1D20', '#2F343A', '#E04F26', 'matte', 'solid', 'aero_vent', 2299, ['all_mountain', 'freeride'], ['Koroyd蜂窝吸能', 'MIPS防旋转冲击', '21孔可调风道'], '蜂窝 Koroyd 吸能结构 + MIPS + BOA 360° 调节，雪圈常青旗舰盔。'],
      ['hm-smith-nexus', 'Nexus MIPS', 'Matte Slate / Chalk 冰灰撞色', '#64748B', '#1E293B', '#38BDF8', 'matte', 'colorblock', 'aero_vent', 2699, ['freeride', 'all_mountain'], ['全覆盖Koroyd内胆', 'BOA微调旋钮', '磁吸下巴扣'], 'Smith 顶配全山头盔，前后分区拨片调节前后通风道。'],
      ['hm-smith-maze', 'Method MIPS 公园帽檐', 'Matte Sandstone 砂岩浅灰', '#C8C1B8', '#33363B', '#F97316', 'matte', 'solid', 'brim_park', 1299, ['park', 'freestyle'], ['超轻400g一体化', '街头微帽檐', '8孔透气'], '极简流线街头公园盔，轻如无物且贴合亚洲头型。'],
      ['hm-smith-survey', 'Survey MIPS Visor 一体镜盔', 'Matte Charcoal 炭灰黑', '#252930', '#111827', '#F59E0B', 'satin', 'solid', 'visor_shield', 2599, ['carving', 'all_mountain'], ['可翻折ChromaPop护目镜', 'MIPS安全', '近视眼镜兼容'], '近视雪友福音，大曲面一体化光学镜面翻折流畅。'],
    ],
  },
  {
    brand: 'Oakley',
    country: '美国',
    skus: [
      ['hm-oakley-mod5', 'MOD5 MIPS 模块化风道盔', 'Matte White / Gold 珍珠白', '#F4F5F7', '#1F2329', '#D97706', 'matte', 'colorblock', 'brim_park', 2190, ['all_mountain', 'freeride'], ['可换MBS双规格帽檐', 'MIPS防护', 'Skull Matrix贴合'], '标志性可更换大/小帽檐（MBS），完美消除头盔与雪镜间缝隙。'],
      ['hm-oakley-mod7', 'MOD7 Integrated Visor 集成镜盔', 'Matte Black / Prizm Torch', '#141518', '#27272A', '#EF4444', 'matte', 'racing_stripe', 'visor_shield', 3980, ['carving', 'all_mountain'], ['Secure-Connect磁吸一体镜', 'Prizm高对比镜片', 'BOA 360'], '颠覆传统分体设计，全集成 Prizm 一体面罩科技感爆表。'],
      ['hm-oakley-mod3', 'MOD3 MIPS 极简全山盔', 'Satin Sage 鼠尾草浅绿', '#7D9285', '#27302A', '#F8FAFC', 'satin', 'solid', 'brim_park', 1690, ['all_mountain', 'park'], ['Polartec速干内衬', '360°微调', '轻量简约帽檐'], '造型柔和时尚的新一代全山轻盔，配单双板都很出片。'],
      ['hm-oakley-arc5-pro', 'ARC5 Pro FIS 碳纤维竞赛盔', 'Forged Carbon / Gold 锻造碳黑', '#18181B', '#2E2E32', '#FACC15', 'metallic', 'carbon_weave', 'fis_race', 3290, ['racing', 'carving'], ['M-Forge复合碳壳', 'FIS RH2013认证', '可装下巴护弓'], '与顶尖大回转选手共同研发的硬壳全包耳竞赛盔。'],
    ],
  },
  {
    brand: 'POC',
    country: '瑞典',
    skus: [
      ['hm-poc-obex', 'Obex BC MIPS 极光安全盔', 'Hydrogen White 极简纯白', '#F8FAFC', '#334155', '#FF5722', 'matte', 'solid', 'aero_vent', 2180, ['freeride', 'all_mountain'], ['内置NFC医疗识别芯片', '芳纶防穿刺层', 'TwICEme安全芯片'], '极简北欧蛋壳造型，内置 NFC 医疗卡与 RECCO 双重守护。'],
      ['hm-poc-fornix', 'Fornix MIPS 经典雪山盔', 'Uranium Black / Orange 铀黑橘标', '#16171A', '#2D3138', '#FF5722', 'matte', 'solid', 'aero_vent', 1680, ['all_mountain', 'freeride'], ['芳纶骨架加固', '6组滑动风门', '360°调节'], '芳纶纤维桥接模内成型，轻量强悍的雪场标配。'],
      ['hm-poc-levator', 'Levator MIPS 全景面罩盔', 'Lead Blue / Mirror 铅灰蓝', '#3E526A', '#1E293B', '#38BDF8', 'glossy', 'colorblock', 'visor_shield', 4280, ['carving', 'all_mountain'], ['Clarity卡尔蔡司镜面', 'Alcantara奢侈内衬', '多区风道'], '瑞典极简雕塑感面罩盔，配 Alcantara 翻毛内衬尽显奢华。'],
      ['hm-poc-skull-dura', 'Skull Dura Comp MIPS 竞技盔', 'Fluorescent Orange 荧光橘', '#FF5722', '#18181B', '#FFFFFF', 'glossy', 'racing_stripe', 'fis_race', 2980, ['racing', 'carving'], ['Race Lock无松动锁扣', 'EPP多重冲击内胆', 'FIS认证'], '崇礼竞技门旗场上辨识度极高的荧光橘大赛盔。'],
    ],
  },
  {
    brand: 'Anon',
    country: '美国',
    skus: [
      ['hm-anon-merak', 'Merak WaveCel 旗舰风道盔', 'Summit Olive 暗夜军绿', '#434A3C', '#1C2019', '#F59E0B', 'matte', 'solid', 'aero_vent', 2580, ['freeride', 'all_mountain'], ['WaveCel折叠防旋网', 'Fidlock单手磁吸扣', 'BOA微调'], '搭载黑科技 WaveCel 蜂窝折叠缓冲，戴手套单手盲拆 Fidlock 卡扣。'],
      ['hm-anon-oslo', 'Oslo WaveCel 极简帽檐盔', 'Cream Frost 奶白质感', '#EFECE6', '#27272A', '#E5532D', 'matte', 'solid', 'brim_park', 1880, ['park', 'all_mountain'], ['WaveCel核心防护', '微帽檐防反光', '极轻配重'], '圆润呆萌却拥有强力缓冲的潮牌轻盈雪盔。'],
      ['hm-anon-logan', 'Logan WaveCel', 'Forest Teal 深森青绿', '#1E4E52', '#0E2629', '#FDE047', 'matte', 'solid', 'aero_vent', 1980, ['all_mountain', 'freestyle'], ['隐藏被动风道', '贴合亚洲圆头型', '磁吸扣'], '对亚洲圆头极度友好、不夹太阳穴的高颜值半盔。'],
      ['hm-anon-helix-prime', 'Prime MIPS 混合壳', 'Matte Ink Navy 墨蓝', '#1E293B', '#0F172A', '#38BDF8', 'matte', 'colorblock', 'aero_vent', 2180, ['all_mountain', 'freeride'], ['ABS+PC混合耐砸壳', '18孔双控风道', '长毛绒耳罩'], '上ABS防磕碰下PC减重，经久耐用的全山经典。'],
    ],
  },
  {
    brand: 'Giro',
    country: '美国',
    skus: [
      ['hm-giro-tor', 'Tor Spherical MIPS', 'Matte Midnight 午夜星蓝', '#162447', '#0B1224', '#F97316', 'matte', 'solid', 'aero_vent', 2290, ['all_mountain', 'freeride'], ['球面双壳Spherical MIPS', 'Fidlock磁吸', '恒温控制拨杆'], '双层球面滑动 MIPS 技术，受到斜向撞击时如关节般泄力。'],
      ['hm-giro-ledge', 'Ledge FS MIPS 公园滑板盔', 'Matte Powder Mint 薄荷青灰', '#7CC6B8', '#1F2937', '#FFFFFF', 'matte', 'solid', 'brim_park', 990, ['park', 'freestyle'], ['硬派ABS硬壳', '可拆风镜挂扣', '街头性价比'], '硬派圆润滑板感头盔，公园蹭铁摔撞耐操不心疼。'],
      ['hm-giro-orbit', 'Orbit MIPS Visor', 'Pearl White 珍珠亮白', '#F8FAFC', '#334155', '#0EA5E9', 'glossy', 'solid', 'visor_shield', 2790, ['carving', 'all_mountain'], ['蔡司Vivid全景镜面', '密封防风发泡条', '单手旋钮'], '全景无死角蔡司镜面与头盔无缝合盖。'],
      ['hm-giro-avance', 'Avance Spherical MIPS 竞赛盔', 'Carbon Matte 黑碳竞赛', '#1A1C22', '#2E323B', '#EF4444', 'metallic', 'carbon_weave', 'fis_race', 4690, ['racing', 'carving'], ['TeXtreme碳纤维外壳', 'EPP多冲击层', 'FIS认证'], '顶级碳纤双壳球面竞速盔，世界杯同款规格。'],
    ],
  },
  {
    brand: 'Sweet Protection',
    country: '挪威',
    skus: [
      ['hm-sweet-trooper2', 'Trooper 2Vi MIPS', 'Dirt Black 战甲炭黑', '#191A1D', '#2F3238', '#FACC15', 'matte', 'topographic', 'brim_park', 2880, ['freeride', 'all_mountain'], ['碳纤增强外壳', '2Vi多层变密度缓冲', '磁吸扣'], '欧洲最硬核野雪头盔，标志性硬朗战甲帽檐极酷。'],
      ['hm-sweet-grimnir2', 'Grimnir 2Vi TE 全碳野雪盔', 'Natural Carbon 碳纤原色', '#14171D', '#374151', '#EF4444', 'metallic', 'carbon_weave', 'brim_park', 4280, ['freeride', 'all_mountain'], ['预浸碳纤维手工外壳', '头灯专配凹槽', '顶级减震'], '纯手工预浸碳纤维天花板野雪盔，质感无敌。'],
      ['hm-sweet-switcher', 'Switcher MIPS', 'Woodland Green 林绿', '#3E5242', '#1B241D', '#FBBF24', 'matte', 'solid', 'aero_vent', 2180, ['all_mountain', 'freeride'], ['22风口一键开合', '混合壳减重', '贴合耳罩'], '一拨开启全头 22 处透气孔的顶级舒适盔。'],
      ['hm-sweet-volata', 'Volata 2Vi FIS 竞赛盔', 'Satin White / Red 冠军白红', '#F5F6F8', '#18181B', '#DC2626', 'satin', 'racing_stripe', 'fis_race', 3480, ['racing', 'carving'], ['前门旗弹性防冲击块', '紧急快拆颊垫', 'FIS认证'], '专业大回转撞旗防护块增强，保护额骨不被旗杆弹伤。'],
    ],
  },
  {
    brand: 'Salomon',
    country: '法国',
    skus: [
      ['hm-salomon-brigade-m', 'Brigade MIPS', 'Beluga Olive 深海灰绿', '#3F4B45', '#1C221F', '#F97316', 'matte', 'solid', 'brim_park', 1298, ['park', 'all_mountain'], ['MaxFit贴耳调节', '街头极简帽檐', 'EPS 4D吸能'], '极具辨识度的法式极简轻帽檐盔，舒适贴耳。'],
      ['hm-salomon-driver-pro', 'Driver Pro Sigma 一体盔', 'Black / Sigma Poppy 黑红', '#16181C', '#334155', '#F43F5E', 'satin', 'colorblock', 'visor_shield', 2998, ['carving', 'all_mountain'], ['Motion Shield可翻SIGMA镜', '4D防撞内胆', 'BOA微调'], '自带美颜滤镜般通透的 SIGMA 高对比一体面罩盔。'],
      ['hm-salomon-husky', 'Husk Prime MIPS', 'Rainy Day 冰雨浅灰', '#94A3B8', '#334155', '#38BDF8', 'matte', 'colorblock', 'aero_vent', 1998, ['freeride', 'carving'], ['360°智能风道', 'Smart Safety 360', 'Merino羊毛衬'], '高透气羊毛内衬配简约利落风道。'],
      ['hm-salomon-mtn-lab', 'MTN Lab 山岳滑雪超轻盔', 'Fiery Red / Navy 登山火红', '#DC2626', '#0F172A', '#FFFFFF', 'matte', 'colorblock', 'backcountry_light', 1798, ['freeride', 'all_mountain'], ['攀冰+滑雪双认证', '仅365g超轻', '头灯弹性挂钩'], '自带头灯挂耳的登山越野超轻安全盔。'],
    ],
  },
  {
    brand: 'Atomic',
    country: '奥地利',
    skus: [
      ['hm-atomic-revent-amid', 'Revent GT AMID', 'Redster Racing Red 红魔竞速', '#D9261C', '#18181B', '#FFFFFF', 'glossy', 'racing_stripe', 'aero_vent', 1990, ['carving', 'all_mountain'], ['AMID双密度泡沫', '超贴合Live Fit', '360°调节'], '比传统标准高出 40% 抗斜向冲击力的高性价比奥地利名盔。'],
      ['hm-atomic-savor-visor', 'Savor Visor Stereo', 'Silver Grey / Blue 银灰蓝', '#9CA3AF', '#1E293B', '#3B82F6', 'satin', 'solid', 'visor_shield', 2290, ['carving', 'all_mountain'], ['9层立体镜面镀膜', 'Holo Core蛋盒缓冲', '舒适耳套'], '光学防起雾镜片+戴眼镜空间宽裕的全山面罩盔。'],
      ['hm-atomic-four-amid', 'Four AMID PRO 潮酷帽檐', 'Sand / Forest 沙棕森林', '#C4A882', '#263829', '#F59E0B', 'matte', 'colorblock', 'brim_park', 1790, ['freestyle', 'park'], ['可拆海绵衬垫', '野雪公园混血盔', '微帽檐'], '把街头复古帽檐造型和AMID强防护完美融为一体。'],
      ['hm-atomic-redster-wc', 'Redster WC AMID 竞赛', 'Atomic Crimson 红黑竞速', '#B91C1C', '#111827', '#FACC15', 'glossy', 'racing_stripe', 'fis_race', 2890, ['racing', 'carving'], ['碳纤芳纶复合壳', 'SHRED下巴兼容', 'FIS RH13'], '红魔竞技阵营标配竞赛盔。'],
    ],
  },
  {
    brand: 'HEAD',
    country: '奥地利',
    skus: [
      ['hm-head-radar', 'RADAR 5K Photo 一体盔', 'Dark Slate / Sunset 暗灰橘', '#272C35', '#0F172A', '#F97316', 'matte', 'colorblock', 'visor_shield', 2680, ['carving', 'all_mountain'], ['5K增亮变色一体镜', '双层微风封条', 'Sphere Fit'], '业界口碑极佳的面罩头盔之一，视野像戴雪镜一样防风。'],
      ['hm-head-compact-evo', 'Compact EVO MIPS', 'Glacier Mint 冰川薄荷', '#86C8BC', '#1E293B', '#FFFFFF', 'matte', 'solid', 'aero_vent', 1380, ['all_mountain', 'carving'], ['显头小流线轮廓', 'MIPS护脑', '270°舒适内衬'], '专治头大痛点的超流线低轮廓显小头盔。'],
      ['hm-head-rev', 'REV MIPS', 'Matte Obsidian 曜石黑', '#171717', '#334155', '#EAB308', 'matte', 'solid', 'aero_vent', 1680, ['freeride', 'all_mountain'], ['全可控顶部风道', '可拆防风衬', '3D包耳'], '稳重低风阻、四季雪场通用不出错的实力盔。'],
      ['hm-head-downforce', 'Downforce FIS 竞速盔', 'Neon Speed Yellow 荧光黄', '#FACC15', '#18181B', '#FFFFFF', 'glossy', 'racing_stripe', 'fis_race', 2980, ['racing', 'carving'], ['可装可拆下颚护框', 'FIS RH2013', '高刚性EPS'], '滑大回转和回转竞赛的高能见度冠军黄头盔。'],
    ],
  },
  {
    brand: 'Uvex',
    country: '德国',
    skus: [
      ['hm-uvex-wanted-visor', 'Wanted Visor Pro V 变色面罩', 'Titan Matte / Gold 钛金沙', '#6B7280', '#1F2937', '#F59E0B', 'metallic', 'solid', 'visor_shield', 2590, ['carving', 'all_mountain'], ['Variomatic自动感光变色镜', 'IAS立体适配', '德国精工'], '德国黑科技智能光致变色护目面罩，晴天阴天一副通吃。'],
      ['hm-uvex-jakk', 'Jakk+ IAS 轻量化雪盔', 'Cobalt Slate 钴蓝灰', '#2563EB', '#1E293B', '#F8FAFC', 'matte', 'colorblock', 'aero_vent', 1590, ['all_mountain', 'freeride'], ['+材质高韧轻壳', '可拆洗内衬', '眼镜框兼容'], '仅四百克出头的德系严谨全山雪盔。'],
      ['hm-uvex-p1us', 'P1us 2.0 高性价比德系', 'Matte Glacier White 极地白', '#F1F5F9', '#475569', '#0EA5E9', 'matte', 'solid', 'aero_vent', 1390, ['carving', 'all_mountain'], ['+材质加厚安全', '可控通风道', '单手按扣'], '轻盈白皙的欧洲雪道长青高口碑款。'],
      ['hm-uvex-invictus', 'Invictus MIPS 竞赛全盔', 'Race Cyan / Black 青蓝竞速', '#06B6D4', '#09090B', '#FACC15', 'glossy', 'racing_stripe', 'fis_race', 3290, ['racing', 'carving'], ['紧急颊垫快抽', 'FIS竞赛规格', '极小迎风面积'], '流线风洞水滴型竞技盔。'],
    ],
  },
  {
    brand: 'Bolle',
    country: '法国',
    skus: [
      ['hm-bolle-atmosh', 'ATMOS Pure', 'Matte Stone 暖石灰', '#B0A99F', '#292524', '#F97316', 'matte', 'solid', 'aero_vent', 1390, ['all_mountain', 'carving'], ['Click-to-Fit旋钮', '9个动态透气孔', '法式优雅'], '温润暖石配色加上流线风道，法式雪道美学感十足。'],
      ['hm-bolle-v-line', 'V-LINE Carbon 全碳面罩盔', 'Satin Black Carbon 暗夜碳', '#18181B', '#374151', '#38BDF8', 'metallic', 'carbon_weave', 'visor_shield', 3980, ['carving', 'all_mountain'], ['ABS碳纤维面板', '光致变色PHOTOMAX镜', '金属拉丝徽章'], '奢华高阶一体盔，碳纤维细节配上光致变色大面罩。'],
      ['hm-bolle-might-visor', 'MIGHT VISOR Premium MIPS', 'Matte Burgundy 勃艮第红', '#6D1D3A', '#260A14', '#FDE68A', 'matte', 'solid', 'visor_shield', 2390, ['carving', 'all_mountain'], ['高对比度一体面罩', 'MIPS保护', '高饱和勃艮第红'], '浓烈勃艮第红在崇礼白雪上非常显贵显白。'],
      ['hm-bolle-backline', 'Mute 街头滑雪盔', 'Matte Mint 奶油薄荷', '#8CD3C5', '#1F2937', '#FFFFFF', 'matte', 'solid', 'brim_park', 990, ['park', 'freestyle'], ['经典复古街头壳', '可拆耳垫', '高耐摔ABS'], '颜值清爽的马卡龙街头公园款。'],
    ],
  },
  {
    brand: 'Bern',
    country: '美国',
    skus: [
      ['hm-bern-watts', 'Watts 2.0 MIPS 棒球帽檐盔', 'Matte Olive 橄榄工装绿', '#4F5D46', '#1F261B', '#F97316', 'matte', 'solid', 'brim_park', 1190, ['park', 'freestyle'], ['标志性长棒球硬檐', '全季内衬互换', 'Compass旋钮'], 'Bern 首创的棒球帽硬檐经典轮廓，单板公园街头风天花板。'],
      ['hm-bern-macon', 'Macon 2.0 MIPS 无帽檐极简', 'Matte Clay 陶土棕橘', '#B85B3F', '#2D1A14', '#F8FAFC', 'matte', 'solid', 'brim_park', 990, ['park', 'all_mountain'], ['超低轮廓显头小', '极简圆壳', '四季可用'], '轻量 375g 无多余棱角圆壳，配任何防风雪镜都不挤鼻梁。'],
      ['hm-bern-hudson', 'Hendrix Carbon MIPS', 'Matte Carbon 哑光黑碳', '#1B1D21', '#2E323A', '#FACC15', 'matte', 'carbon_weave', 'brim_park', 1890, ['freeride', 'park'], ['Ribbed通风脊线', '短檐低风阻', '轻量化MIPS'], '兼具棒球帽檐街头感与专业级轻量化防护。'],
      ['hm-bern-lenox', 'Lenox MIPS 女生棒球帽盔', 'Matte Lavender 粉紫莫兰迪', '#A894C4', '#2E233D', '#FFFFFF', 'matte', 'solid', 'brim_park', 1090, ['park', 'all_mountain'], ['少女柔和短帽檐', '绒面暖感耳垫', 'MIPS'], '超减龄小巧棒球帽式雪盔，拍照甜酷耐看。'],
    ],
  },
  {
    brand: 'Sandbox',
    country: '加拿大',
    skus: [
      ['hm-sandbox-classic2', 'Classic 2.0 MIPS 惠斯勒经典盔', 'Matte Dune 沙漠奶杏', '#DFD3BE', '#3F3A32', '#111827', 'matte', 'solid', 'brim_park', 1299, ['park', 'freestyle'], ['惠斯勒平花街头符号', '低矮微型帽檐', '专利风道'], '单板平花文化绕不开的加拿大老牌，帽檐压眼造型最正宗。'],
      ['hm-sandbox-legend', 'Legend Snow Asian Fit', 'Matte Cobalt 复古宝石蓝', '#25529C', '#0E1C36', '#FFFFFF', 'matte', 'solid', 'brim_park', 1099, ['park', 'freestyle'], ['专为亚洲宽圆头调校', '滑板硬壳基因', '经典耳片'], '完全按亚洲头部曲率开发的无夹头街头板盔。'],
      ['hm-sandbox-icon', 'Icon Low Rider', 'Matte Burgundy / Cream 酒红', '#7F233A', '#EFEAE2', '#F59E0B', 'satin', 'colorblock', 'brim_park', 1199, ['park', 'all_mountain'], ['无感轻量发泡', '隐形排汗风道', '可拆镜扣'], '色彩醇厚极具街头滑板杂志风韵。'],
      ['hm-sandbox-apex', 'Classic 2.0 Apex Carbon', 'Stealth Slate 潜行碳黑', '#181A1F', '#272A30', '#3CE3B4', 'metallic', 'carbon_weave', 'brim_park', 1699, ['park', 'freeride'], ['BOA精调', 'Fidlock磁吸扣', '碳纹哑光面'], '把街头帽檐升级满配 BOA 与磁吸卡扣的进阶款。'],
    ],
  },
];

const helmets = expandBrandGroups(helmetGroups, (g, s) =>
  makeHelmet({
    id: s[0],
    brand: g.brand,
    brandCountry: g.country,
    model: s[1],
    colorwayName: s[2],
    primaryColor: s[3],
    secondaryColor: s[4],
    accentColor: s[5],
    finish: s[6],
    pattern: s[7],
    silhouette: s[8],
    price: s[9],
    terrainStyle: s[10],
    craftDetails: s[11],
    description: s[12],
  })
);

// ============================================================================
// 4. GOGGLES — 13 Brands × 4 = 52 SKUs
// Preserved IDs: gg-oakley-flightdeck, gg-smith-4dmag, gg-anon-m4, gg-dragon-pxv
// ============================================================================
const gogglesGroups = [
  {
    brand: 'Oakley',
    country: '美国',
    skus: [
      ['gg-oakley-flightdeck', 'Flight Deck L Prizm', 'Matte Black / Prizm Torch Iridium', '#141518', '#FF4D24', '#FACC15', 'solid', 'frameless_spherical', 'spherical', 'Prizm Snow Torch Iridium', '#FF5722', 17, 1680, ['all_mountain', 'freeride'], ['战斗机舱球面视野', 'Prizm增反差色镜', '无框贴盔'], '灵感源自战斗机头盔护目镜的超大球面无框雪镜，Prizm Torch 红火铱金高辨识。'],
      ['gg-oakley-line-miner', 'Line Miner L Prizm', 'Factory Pilot / Prizm Sage Gold', '#1E293B', '#D4A843', '#FFFFFF', 'racing_stripe', 'frameless_cylindrical', 'cylindrical', 'Prizm Sage Gold', '#C9A23F', 14, 1480, ['park', 'freestyle'], ['经典复古柱面大框', '极致贴脸阔视野', 'Prizm香槟金'], '无数公园职业滑手的首选柱面框型，经典不过时。'],
      ['gg-oakley-flight-path', 'Flight Path L Prizm', 'Dark Brush / Prizm Jade Iridium', '#2D3A32', '#10B981', '#E2E8F0', 'solid', 'toric_mag', 'toric', 'Prizm Snow Jade', '#10B981', 13, 1780, ['racing', 'carving'], ['Ridgelock EV增强俯视', '超强防破碎', '翡翠镀膜'], '世界杯高山选手合作设计，加大下方俯视视野防止卡门旗。'],
      ['gg-oakley-target-line', 'Target Line L', 'Crystal White / Prizm Dark Grey', '#F1F5F9', '#38BDF8', '#1E293B', 'solid', 'retro_framed', 'cylindrical', 'Prizm Dark Grey', '#64748B', 11, 1180, ['all_mountain', 'carving'], ['极简扁平上框', '无缝贴合MOD头盔', '超清深灰镜'], '硬朗扁平上梁复古镜框，搭配纯白配镜极度干练。'],
    ],
  },
  {
    brand: 'Smith',
    country: '美国',
    skus: [
      ['gg-smith-4dmag', '4D MAG ChromaPop 磁吸雪镜', 'Chalk / Sun Red Mirror', '#ECEFF4', '#E11D48', '#F59E0B', 'solid', 'toric_mag', 'toric', 'ChromaPop Sun Red', '#E11D48', 16, 2380, ['all_mountain', 'freeride'], ['BirdsEye下弯超广角', 'MAG 8点磁吸快换', 'ChromaPop增强雪纹'], '底部镜面独有下弯 BirdsEye 视角拓宽 25%，MAG 磁吸 2 秒换片。'],
      ['gg-smith-io-mag', 'I/O MAG XL ChromaPop', 'Black / Everyday Rose Gold', '#18181B', '#E87966', '#CBD5E1', 'solid', 'frameless_spherical', 'spherical', 'ChromaPop Everyday Rose Gold', '#FB7185', 36, 1980, ['all_mountain', 'freeride'], ['5X超强防雾内镜', '大框OTG兼容眼镜', '全天候玫瑰金'], '崇礼阴天与多云天气表现惊艳的玫瑰金增 contrast 球面大镜。'],
      ['gg-smith-squad-mag', 'Squad MAG 磁吸柱面', 'Slate / Sun Green Mirror', '#334155', '#22C55E', '#FACC15', 'colorblock', 'toric_mag', 'cylindrical', 'ChromaPop Sun Green', '#22C55E', 9, 1780, ['park', 'freestyle'], ['街头硬派柱面轮廓', '双锁+磁吸防脱落', '附送夜场增亮片'], '单板年轻人人手一副的磁吸柱面镜，颜值帅炸且牢靠不飞片。'],
      ['gg-smith-proxy', 'Proxy ChromaPop', 'Alpine Olive / Sun Black Gold', '#4B5742', '#D97706', '#FFFFFF', 'solid', 'frameless_spherical', 'spherical', 'ChromaPop Sun Black Gold', '#D97706', 12, 1380, ['all_mountain', 'carving'], ['AirEvac防起雾风道', '亚洲加厚鼻托棉', '黑金低调镜'], '贴合亚洲鼻梁的经典黄金比例球面无框。'],
    ],
  },
  {
    brand: 'Anon',
    country: '美国',
    skus: [
      ['gg-anon-m4', 'M4 Toric MFI 磁吸雪镜', 'Black / Perceive Sunny Onyx', '#18181B', '#0EA5E9', '#38BDF8', 'solid', 'toric_mag', 'toric', 'Perceive Sunny Onyx', '#0284C7', 6, 2480, ['freeride', 'all_mountain'], ['柱/球面两片互换框架', 'MFI磁吸护脸直连', 'MAGNA-TECH磁吸'], '既能装复曲面也能换柱面镜片的神奇磁吸框架，磁吸护脸彻底防呼气起雾。'],
      ['gg-anon-m5', 'M5 Cylindrical MFI', 'Moss Green / Perceive Blue', '#3D5242', '#38BDF8', '#FACC15', 'solid', 'toric_mag', 'cylindrical', 'Perceive Variable Blue', '#38BDF8', 21, 2280, ['park', 'all_mountain'], ['Flat Toric复合曲率', 'MFI磁吸一体护脸', '亚洲高鼻棉'], '把复曲光学清晰度装进街头风扁柱面边框的全新一代神镜。'],
      ['gg-anon-sync', 'Sync MFI 磁吸柱面', 'Chalk White / Pink Amber', '#F3F4F6', '#F472B6', '#1F2937', 'solid', 'frameless_cylindrical', 'cylindrical', 'Perceive Sunny Red', '#EC4899', 14, 1580, ['park', 'freestyle'], ['全M-Fusion滑扣磁吸', '超大柱面颜值', '送MFI磁吸围脖'], '颜值温柔又高性价比的磁吸护脸套装首选。'],
      ['gg-anon-m4s', 'M4S Cylindrical 小框磁吸', 'Rosewood / Perceive Violet', '#6D283A', '#A855F7', '#FFFFFF', 'solid', 'toric_mag', 'cylindrical', 'Perceive Variable Violet', '#A855F7', 34, 2380, ['all_mountain', 'park'], ['中小脸专属显脸小', 'MFI磁吸护脸', '紫色增contrast片'], '针对窄小脸型或女生精调的 M4 黄金缩小版本。'],
    ],
  },
  {
    brand: 'Dragon',
    country: '美国',
    skus: [
      ['gg-dragon-pxv', 'PXV Panotech Lumalens 全景镜', 'Static Grey / Lumalens Flash Blue', '#334155', '#06B6D4', '#A855F7', 'solid', 'toric_mag', 'toric', 'Lumalens Flash Blue', '#06B6D4', 48, 1790, ['freestyle', 'all_mountain'], ['220°超广角Panotech', '冰蓝电镀流光', '2小时超级防雾'], '专利 Panotech 复曲面设计实现 220° 惊人广角，冰蓝青紫幻彩。'],
      ['gg-dragon-nfx2', 'NFX2 Swiftlock 街头柱面', 'Obsidian / Lumalens Red Ion', '#111827', '#DC2626', '#F97316', 'racing_stripe', 'retro_framed', 'cylindrical', 'Lumalens Red Ion', '#EF4444', 23, 1590, ['park', 'freestyle'], ['Swiftlock拨杆快拆', '加厚双层海绵', '硬派工业框'], '街头滑手图腾柱面雪镜，镜框侧面有机械杠杆换镜扣。'],
      ['gg-dragon-rvx-mag', 'RVX MAG OTG 磁吸', 'Sandstone / Lumalens Gold Ion', '#C8B9A6', '#F59E0B', '#1F2937', 'solid', 'frameless_cylindrical', 'cylindrical', 'Lumalens Gold Ion', '#F59E0B', 15, 1990, ['all_mountain', 'freeride'], ['磁吸Swiftlock双锁', '佩戴眼镜兼容', '亮金防炫片'], '即便翻滚摔倒也绝对不会飞丢镜片的磁吸机械双锁。'],
      ['gg-dragon-dxt', 'DX3 OTG 轻量潮流镜', 'Mint Frost / Silver Ion', '#A7F3D0', '#94A3B8', '#1E293B', 'solid', 'retro_framed', 'cylindrical', 'Lumalens Silver Ion', '#CBD5E1', 20, 990, ['park', 'all_mountain'], ['极轻贴脸无框感', 'OTG近视友好', '奶油薄荷镜带'], '入门无压力但酷感十足的轻量雪镜。'],
    ],
  },
  {
    brand: 'POC',
    country: '瑞典',
    skus: [
      ['gg-poc-fovea-clarity', 'Fovea Clarity 蔡司联合镜', 'Hydrogen White / Spektris Orange', '#F8FAFC', '#FF5722', '#1E293B', 'solid', 'frameless_spherical', 'spherical', 'Clarity Spektris Orange', '#FF5722', 22, 1680, ['carving', 'all_mountain'], ['Carl Zeiss蔡司调色', '柔韧TPU耐寒镜框', '橙橘高对比'], '瑞典雪圈口碑爆棚的球面蔡司镀膜，冷风中镜框不变硬。'],
      ['gg-poc-opsine-clarity', 'Opsin Clarity 复古柱面', 'Uranium Black / Gold Mirror', '#16171A', '#D97706', '#FF5722', 'solid', 'retro_framed', 'cylindrical', 'Clarity Spektris Gold', '#D97706', 13, 1480, ['park', 'all_mountain'], ['北欧极简圆润TPU框', '三层海绵垫', '蔡司黄金镜'], '带点复古机械感的圆角方镜，与 POC 白色或黑盔配合完美。'],
      ['gg-poc-nexal', 'Nexal Clarity 颊部护翼镜', 'Lead Blue / Violet Mirror', '#334155', '#8B5CF6', '#FFFFFF', 'colorblock', 'retro_framed', 'cylindrical', 'Clarity Spektris Violet', '#8B5CF6', 25, 1880, ['racing', 'freeride'], ['可拆脸颊防风翼', '额外通风拨片', '极简工业'], '独特颧骨下方防风小护翼设计，能防止寒风直吹太阳穴与颧骨。'],
      ['gg-poc-zonula', 'Zonula Clarity 环保框架', 'Lemon Yellow / Blue', '#FACC15', '#2563EB', '#111827', 'solid', 'toric_mag', 'toric', 'Clarity Highly Intense Blue', '#2563EB', 18, 1780, ['all_mountain', 'freeride'], ['外伸抓握框耳', '生物基TPU材料', '超大视觉框'], '框边外留抓耳避免手指摸到防雾镀膜，实用且色彩明快。'],
    ],
  },
  {
    brand: 'Electric',
    country: '美国',
    skus: [
      ['gg-electric-kleveland', 'Kleveland II 冠军磁吸镜', 'Matte Black / Atomic Ice', '#18181B', '#38BDF8', '#FACC15', 'colorblock', 'frameless_cylindrical', 'cylindrical', 'Brose / Ice Chrome', '#38BDF8', 17, 1680, ['park', 'freestyle'], ['冬奥冠军Marcus签名', '无框磁吸超轻', '冰晶银蓝片'], '单板奥运大神 Kleveland 个人同名款，极轻窄边超级百搭。'],
      ['gg-electric-egg', 'EG2-T Toric 经典大圆球', 'Chalk Cream / Rose Chrome', '#EFEAE0', '#F43F5E', '#1F2937', 'solid', 'frameless_spherical', 'spherical', 'Rose Gold Chrome', '#F43F5E', 24, 1580, ['all_mountain', 'freestyle'], ['最小化边框最大化镜', '标志闪电徽', '玫瑰金属镀膜'], '以“More Lens Less Frame”著称的加州浪人风格大球面。'],
      ['gg-electric-rotoprism', 'Roteck', 'Forest Camo / Copper Chrome', '#3A4A3A', '#D97706', '#FFFFFF', 'camo', 'toric_mag', 'toric', 'Pink / Copper Chrome', '#D97706', 26, 1780, ['freeride', 'park'], ['热成型注入框', '防过敏抓绒垫', '迷彩提花镜带'], '迷彩加州潮牌镜带配高亮玫瑰铜镜面，质感出挑。'],
      ['gg-electric-hex', 'HEX 经典街头框', 'Matte Burgundy / Gold', '#6D1D3A', '#EAB308', '#111827', 'solid', 'retro_framed', 'cylindrical', 'Brose Gold Chrome', '#EAB308', 14, 1180, ['park', 'freestyle'], ['经典复古平框', '超软3层泡棉', '高性价比'], '简洁有力的复古平框雪镜，全山通勤无压力。'],
    ],
  },
  {
    brand: 'Giro',
    country: '美国',
    skus: [
      ['gg-giro-contour', 'Contour RS 蔡司复曲面', 'Black Mono / Vivid Royal', '#18181B', '#3B82F6', '#E2E8F0', 'solid', 'toric_mag', 'toric', 'ZEISS Vivid Royal', '#3B82F6', 16, 1790, ['all_mountain', 'carving'], ['Toric Zeiss镜面', 'EVAK耐水防雾孔', '快拆磁吸'], '蔡司 Vivid 滤光让雪地凹凸起伏细节看得分毫不差。'],
      ['gg-giro-method', 'Method 复古大框', 'White Heritage / Vivid Ember', '#F8FAFC', '#F97316', '#18181B', 'racing_stripe', 'retro_framed', 'cylindrical', 'ZEISS Vivid Ember', '#EA580C', 27, 1390, ['park', 'freestyle'], ['80s复古彩条织带', 'Slash Seal快速换镜', '大框视野'], '复刻街头胶片配色与彩条镜带的爆火单品。'],
      ['gg-giro-axis', 'Axis 無框磁吸', 'Midnight Ink / Vivid Onyx', '#1E293B', '#64748B', '#FACC15', 'solid', 'frameless_cylindrical', 'cylindrical', 'ZEISS Vivid Onyx', '#64748B', 14, 1690, ['all_mountain', 'freeride'], ['4颗自对准强磁', '无框极简外观', '附带夜场片'], '无明显黑边的简洁镜面加上快速磁吸换片系统。'],
      ['gg-giro-article', 'Article II 亚洲版球面', 'Dusty Sage / Vivid Pink', '#7A9081', '#EC4899', '#FFFFFF', 'solid', 'frameless_spherical', 'spherical', 'ZEISS Vivid Pink', '#EC4899', 32, 1490, ['all_mountain', 'park'], ['Vivid增亮粉紫片', '兼容头盔完美', '高鼻海绵'], '女生超爱的清甜莫兰迪鼠尾草镜带配 Vivid 亮粉镜片。'],
    ],
  },
  {
    brand: 'Spy+',
    country: '美国',
    skus: [
      ['gg-spy-marauder', 'Marauder Elite 快乐镜', 'Matte Black / Happy Bronze Red', '#171717', '#EF4444', '#FDE047', 'solid', 'toric_mag', 'toric', 'HAPPY+ Bronze Red Spectra', '#EF4444', 18, 1980, ['freeride', 'park'], ['Deadbolt死锁磁吸防掉', 'HAPPY快乐波段透光', '十字标志'], 'HAPPY+ 快乐镜片专门放大舒畅波长光线，连阴天看雪也明亮。'],
      ['gg-spy-legacy', 'Legacy SE 超宽球面', 'White Gold / Happy Rose Gold', '#F8FAFC', '#EAB308', '#1F2937', 'solid', 'frameless_spherical', 'spherical', 'HAPPY Rose w/ Dark Blue', '#3B82F6', 20, 1780, ['all_mountain', 'freeride'], ['SPY最宽视野', 'Lock Steady防指纹按锁', '白金优雅带'], '不碰镜面就能单指滑动锁钮完成换片的大视野雪镜。'],
      ['gg-spy-raider', 'Raider 街头极简框', 'Olive Camo / Happy Silver', '#4D5B41', '#CBD5E1', '#F97316', 'camo', 'retro_framed', 'cylindrical', 'HAPPY Bronze Silver', '#94A3B8', 15, 1080, ['park', 'freestyle'], ['经典窄框造型', 'RISE透气风道', '耐用抗摔'], '极具美式自由式气质、镜带纹路狂野酷飒。'],
      ['gg-spy-marshall', 'Marshall 亚洲贴合', 'Deep Violet / Emerald', '#4C1D95', '#10B981', '#FACC15', 'solid', 'frameless_spherical', 'spherical', 'HAPPY Rose Green Spectra', '#10B981', 16, 1480, ['all_mountain', 'park'], ['黄金中大号尺寸', '不顶鼻不压颧骨', '高对比红绿镀膜'], '极适合东方面孔的中尺寸战神镜。'],
    ],
  },
  {
    brand: 'Sweet Protection',
    country: '挪威',
    skus: [
      ['gg-sweet-clockwork', 'Clockwork RIG Reflect', 'Obsidian / RIG Aquamarine', '#15171C', '#06B6D4', '#FFFFFF', 'solid', 'toric_mag', 'toric', 'RIG Aquamarine', '#06B6D4', 9, 1980, ['racing', 'carving'], ['2.8mm加厚防弹TORIC', 'RIG真彩降噪科技', '高目视精度'], '像特种护目镜一般有着 2.8mm 防冲击加厚片和 RIG 锐化视觉。'],
      ['gg-sweet-interstellar', 'Interstellar RIG 星际无框', 'Matte White / RIG Topaz', '#F3F4F6', '#F97316', '#18181B', 'solid', 'frameless_spherical', 'spherical', 'RIG Topaz', '#F97316', 12, 2280, ['freeride', 'all_mountain'], ['碳纤维强化镜框桥', 'ExcenterLock快换', '烈日托帕石镜'], '星际战舰感大球面，与 Trooper 头盔无缝契合。'],
      ['gg-sweet-connor', 'Connor RIG 无框中号', 'Slate Olive / RIG Amethyst', '#475548', '#8B5CF6', '#FACC15', 'solid', 'toric_mag', 'toric', 'RIG Amethyst', '#8B5CF6', 25, 1680, ['all_mountain', 'freeride'], ['首款完全无外框RIG', '极大视野比', '紫水晶镀膜'], '镜片与脸庞紧密贴合，极简质感不累赘。'],
      ['gg-sweet-durden', 'Durden RIG 极硬朗柱面', 'Bronze / RIG Bixbite', '#785A40', '#EC4899', '#111827', 'solid', 'retro_framed', 'cylindrical', 'RIG Bixbite', '#EC4899', 25, 1380, ['park', 'all_mountain'], ['极高镜片挂带一体线', '复古厚重硬朗风', '防起雾孔阵'], '将镜带直接卡入镜框内侧的干净干练柱面款。'],
    ],
  },
  {
    brand: 'Salomon',
    country: '法国',
    skus: [
      ['gg-salomon-radium-pro', 'Radium Pro SIGMA', 'Black / Sigma Sky Blue', '#18181B', '#0EA5E9', '#FFFFFF', 'solid', 'frameless_spherical', 'spherical', 'SIGMA Sky Blue', '#0EA5E9', 16, 1598, ['all_mountain', 'carving'], ['SIGMA雪纹增高反差', '无框极简感', 'Custom ID 贴合棉'], '专为雪山冷白高反光研发的 SIGMA 天空蓝增高对比片。'],
      ['gg-salomon-sentry-pro', 'Sentry Pro SIGMA 磁吸', 'Olive Moss / Sigma Poppy Red', '#3F4D3F', '#F43F5E', '#F8FAFC', 'colorblock', 'retro_framed', 'cylindrical', 'SIGMA Poppy Red', '#F43F5E', 19, 1498, ['park', 'freestyle'], ['双锁定复古柱面', '附赠备用片', '宽硅胶防滑带'], '外观犀利时尚的硬派复古大平框雪镜。'],
      ['gg-salomon-lo-fi', 'Lo Fi SIGMA 极简贴脸', 'Cream / Sigma Emerald', '#F4EFE6', '#10B981', '#1F2937', 'solid', 'retro_framed', 'cylindrical', 'SIGMA Emerald', '#10B981', 12, 1198, ['park', 'all_mountain'], ['超贴脸低廓形', 'A型剪裁不卡鼻梁', '祖母绿高调膜'], '小巧轻盈却不损失上下视野，戴上脸部比例非常利落。'],
      ['gg-salomon-aksium-2', 'Aksium 2.0 Photo 感光', 'Deep Navy / Photochromic Blue', '#1E3A8A', '#3B82F6', '#FACC15', 'solid', 'frameless_cylindrical', 'cylindrical', 'Photochromic Sky', '#60A5FA', 28, 1298, ['all_mountain', 'carving'], ['自动光致变色镜片', '早场到夕阳一副搞定', '柔韧框体'], '能从清晨微光自动变色到正午烈日的实用之王。'],
    ],
  },
  {
    brand: 'Bolle',
    country: '法国',
    skus: [
      ['gg-bolle-nevada', 'Nevada Phantom+ 光致变色', 'White Gold / Phantom Fire', '#F8FAFC', '#F97316', '#D4AF37', 'solid', 'frameless_cylindrical', 'cylindrical', 'Phantom+ Fire Red', '#F97316', 15, 1790, ['all_mountain', 'carving'], ['NXT材料防爆光变片', '极薄流线边框', '金白典雅'], '法式优雅典范，NXT 偏光光致变色片清晰度堪比相机镜头。'],
      ['gg-bolle-torus-neo', 'TORUS NEO 磁吸护眼', 'Matte Slate / Volt Ice Blue', '#334155', '#06B6D4', '#FFFFFF', 'solid', 'toric_mag', 'toric', 'Volt+ Cold White Ice', '#06B6D4', 16, 1990, ['freeride', 'all_mountain'], ['AI调校Volt增彩滤光', 'EyeLatch机械锁', '超广角复曲'], '通过人工智能算法调配波长的 Volt 镜片，红橙雪坡阴影尽收眼底。'],
      ['gg-bolle-madison', 'Bedrock Plus', 'Forest Berry 莓果粉紫', '#7E2258', '#EC4899', '#FFFFFF', 'solid', 'retro_framed', 'cylindrical', 'Vermillon Gun', '#FB7185', 22, 890, ['all_mountain', 'park'], ['流线小巧女框', 'Flow-Tech透气', '高性价比'], '活泼俏皮莓果粉紫边框，轻松点亮浅色头盔穿搭。'],
      ['gg-bolle-y6', 'Eco Blanca 环保无框', 'Oatmeal Beige 燕麦奶杏', '#DFD5C5', '#D97706', '#292524', 'solid', 'frameless_spherical', 'spherical', 'Sunrise Rose Copper', '#EA580C', 22, 1390, ['all_mountain', 'carving'], ['生物尼龙环保架', '温柔燕麦色带', '日出铜镀膜'], '极简环保燕麦奶茶色调配日出铜金球面。'],
    ],
  },
  {
    brand: 'Zeal Optics',
    country: '美国',
    skus: [
      ['gg-zeal-beacon', 'Beacon RLC 磁吸', 'Dark Night / Optimum Polarized', '#111827', '#10B981', '#38BDF8', 'solid', 'frameless_spherical', 'spherical', 'Optimum Polarized Jade', '#10B981', 12, 2080, ['freeride', 'all_mountain'], ['Observer斜角俯视视野', 'Rail Lock System滑轨', '全环保植物框'], '镜面角度倾仰配合下坡姿态优化，向下看雪板完全零死角。'],
      ['gg-zeal-lookout', 'Lookout 柱面极简', 'Stone Olive / Phoenix Mirror', '#525E4E', '#F97316', '#FFFFFF', 'solid', 'retro_framed', 'cylindrical', 'Optimum Phoenix', '#F97316', 18, 1580, ['park', 'all_mountain'], ['植物树脂弹性框', '火凤凰橘光', '三层棉'], '科罗拉多州专注环保光学的小众高级品牌。'],
      ['gg-zeal-portal', 'Portal XL 滑轨快换', 'Glacier Slate / Alchemy', '#475569', '#8B5CF6', '#F8FAFC', 'solid', 'frameless_spherical', 'spherical', 'Optimum Alchemy', '#8B5CF6', 24, 1880, ['all_mountain', 'freeride'], ['RLS导轨3秒换镜', '紫金魔法片', '偏光去反光'], '偏光与增色结合的滑轨快换雪镜，炫目雪反光消除干净。'],
      ['gg-zeal-cloche', 'Cloche 中小框复曲', 'Canyon Peach 峡谷暖橘', '#D97757', '#FBBF24', '#1F2937', 'solid', 'toric_mag', 'toric', 'Optimum Polarized Gold', '#F59E0B', 14, 1680, ['all_mountain', 'park'], ['女性与小脸极佳适配', '防紫外100%', '植物棉镜带'], '温和日落橘框，佩戴显脸色红润健康。'],
    ],
  },
  {
    brand: 'Out Of',
    country: '意大利',
    skus: [
      ['gg-outof-electra', 'Electra 电子液晶秒变镜', 'Carbon Black / IRID Electro', '#141518', '#0EA5E9', '#22D3EE', 'carbon_weave', 'toric_mag', 'toric', 'IRID Electronic LCD', '#22D3EE', 18, 3980, ['carving', 'freeride'], ['太阳能芯片0.09秒变光', '无电池黑科技', '意式科幻前卫'], '意大利颠覆黑科技：利用光能液晶屏 0.09 秒自动瞬时调光，进树林瞬间变亮。'],
      ['gg-outof-open', 'Open 无框极速换片', 'Chalk White / The One Fuoco', '#F8FAFC', '#EF4444', '#1E293B', 'solid', 'frameless_cylindrical', 'cylindrical', 'The One Fuoco Red', '#EF4444', 19, 1780, ['all_mountain', 'park'], ['机械翻锁1秒脱卸', '偏光+光变The One', '意式宽边'], '侧扣轻拨即可弹出整张镜片，兼顾偏光和光致变色。'],
      ['gg-outof-katana', 'Katana 刀锋柱面', 'Deep Charcoal / Violet Gold', '#27272A', '#A855F7', '#FACC15', 'solid', 'retro_framed', 'cylindrical', 'Violet Storm Gold', '#A855F7', 22, 1480, ['park', 'freestyle'], ['刀锋切角边框', '硅胶波纹带', '超高防雾涂层'], '如武士刀锋般犀利张扬的意式运动框型。'],
      ['gg-outof-void', 'Void 无框流线', 'Emerald / Gold Mirror', '#065F46', '#FACC15', '#FFFFFF', 'solid', 'frameless_cylindrical', 'cylindrical', 'Silver / Gold Mirror', '#FACC15', 14, 1280, ['all_mountain', 'park'], ['55g超轻量化', '大视角无挡', '意式美学'], '极轻如无物，几乎感受不到鼻梁负担。'],
    ],
  },
];

const goggles = expandBrandGroups(gogglesGroups, (g, s) =>
  makeGoggles({
    id: s[0],
    brand: g.brand,
    brandCountry: g.country,
    model: s[1],
    colorwayName: s[2],
    primaryColor: s[3],
    secondaryColor: s[4],
    accentColor: s[5],
    pattern: s[6],
    silhouette: s[7],
    lensShape: s[8],
    tintName: s[9],
    mirrorColor: s[10],
    vltPercent: s[11],
    price: s[12],
    terrainStyle: s[13],
    craftDetails: s[14],
    description: s[15],
  })
);

// ============================================================================
// 5. SNOWBOARDS — 13 Brands × 4 = 52 SKUs
// Preserved IDs: sb-burton-custom, sb-capita-doa, sb-jones-flagship, sb-nitro-teampro
// ============================================================================
const snowboardGroups = [
  {
    brand: 'Burton',
    country: '美国',
    skus: [
      ['sb-burton-custom', 'Custom Camber 全能传奇', 'Obsidian / Warm Amber 黑金', '#14171C', '#E8B923', '#FFFFFF', 'glossy', 'racing_stripe', 'directional_freeride', 5880, 6, ['all_mountain', 'carving'], ['45°碳纤维Carbon Highlights', 'Channel滑轨系统', '正弓弹性'], '自1996年起统治全山单板界的图腾型号，黑金配色经典霸气。'],
      ['sb-burton-deep-thinker', 'Family Tree Deep Thinker', 'Forest Teal / Birch 森林白桦', '#1E3F3B', '#EFECE6', '#F97316', 'woodgrain', 'woodgrain', 'directional_freeride', 5680, 7, ['freeride', 'all_mountain'], ['木纹方向性粉雪头', 'Danny Davis签名', '极易浮起'], '轻微方向性全山粉雪大玩具，松软蘑菇与树林穿行自如。'],
      ['sb-burton-fish-3d', 'Family Tree 3D Fish 燕尾粉雪板', 'Glacier Ivory / Cobalt 冰白钴蓝', '#F1F5F9', '#1D4ED8', '#F59E0B', 'satin', 'topographic', 'swallowtail_powder', 6180, 6, ['freeride', 'carving'], ['3D船底凹凸翘', '双燕尾V切板尾', '深度粉雪神板'], '立体 3D 船头配经典燕尾切口，划水般碾过及腰深雪。'],
      ['sb-burton-process', 'Process Camber 公园全能', 'Panda Matte / Cyber Red 熊猫红', '#18181B', '#F8FAFC', '#EF4444', 'matte', 'geometric_art', 'true_twin', 4680, 4, ['park', 'freestyle'], ['Super Fly II 700G超轻芯', '对称Twin跳台', '熊猫高反差板底'], '纯对称公园大神之选，起跳轻盈，正反脚落雪无缝衔接。'],
    ],
  },
  {
    brand: 'CAPiTA',
    country: '奥地利',
    skus: [
      ['sb-capita-doa', 'D.O.A. (Defenders of Awesome)', 'Graphite / Neon Flame 霓虹烈焰', '#1E2025', '#EF4444', '#F8FAFC', 'glossy', 'geometric_art', 'true_twin', 4499, 5.5, ['park', 'all_mountain'], ['Resort V1复合正弓', '奥地利无碳母舰工厂', '碳纤双梁'], '连续多年获奖的全能自由式人气王，弹跳炸裂颜值出众。'],
      ['sb-capita-super-doa', 'Super D.O.A. 超轻碳甲板', 'Stealth Carbon / Gold 碳金', '#0F1115', '#D4AF37', '#38BDF8', 'metallic', 'carbon_weave', 'true_twin', 7299, 6, ['park', 'carving'], ['3D热塑蜂窝芯', 'SuperCarbon锻造碳', '超轻高回弹'], '把航空蜂窝材料与3D芯材塞进全能板身，板头轻如羽毛。'],
      ['sb-capita-navigator', 'The Navigator 定向粉雪', 'Alpine Pine / Copper 松绿古铜', '#214038', '#C26D3A', '#F8FAFC', 'satin', 'topographic', 'swallowtail_powder', 4899, 5.5, ['freeride', 'all_mountain'], ['沉尾燕尾廓形', '软木减震边墙', '道外穿林'], '优雅燕尾斜坡切割机，兼顾压雪道流畅刻滑。'],
      ['sb-capita-birds-feather', 'Birds of a Feather 女神全能', 'Pearl Violet / Gold 幻紫鎏金', '#5B21B6', '#F8FAFC', '#FACC15', 'glossy', 'gradient_aurora', 'true_twin', 4299, 5, ['park', 'all_mountain'], ['D.O.A.女款同源核芯', '高光珠光板面', '全山跳台'], '女生公园全能榜首板，弹性干脆且外观绚丽夺目。'],
    ],
  },
  {
    brand: 'Jones',
    country: '美国',
    skus: [
      ['sb-jones-flagship', 'Flagship 大山旗舰板', 'Ash Woodgrain / Slate 白蜡木纹', '#7A5438', '#1E293B', '#F59E0B', 'matte', 'woodgrain', 'directional_freeride', 6280, 8, ['freeride', 'carving'], ['3D Contour 3.0立体底', '牵引锯齿边刃', '白蜡木贴面'], '全球公认野雪高山王者，标志性实木纹理板面高级沉稳。'],
      ['sb-jones-storm-chaser', 'Storm Chaser 暴风雪燕尾', 'Navy / Charcoal Ochre 深燕尾', '#1B2D45', '#0F172A', '#F97316', 'matte', 'topographic', 'swallowtail_powder', 5480, 7, ['freeride', 'carving'], ['超宽短冲浪胖头', '深V燕尾排水排雪', 'Christenson联合造型'], '冲浪板大师操刀的激进燕尾粉雪神器，刻滑倾角同样恐怖。'],
      ['sb-jones-mountain-twin', 'Mountain Twin 全能对称', 'Deep Crimson / Charcoal 深绯红', '#991B1B', '#18181B', '#F8FAFC', 'satin', 'colorblock', 'directional_freeride', 4680, 6, ['all_mountain', 'freestyle'], ['3D边沿防卡刃', '正反双头都能滑', '道内道外通吃'], '滑公园落正反脚也能爽冲道外树林的万能全能板。'],
      ['sb-jones-stratos', 'Stratos 混合速滑雕刻', 'Ice Blue / Slate 冰川灰蓝', '#60A5FA', '#1E293B', '#FFFFFF', 'glossy', 'chevron_alpine', 'directional_freeride', 5280, 7, ['carving', 'freeride'], ['轻盈飘逸板尾', '高速换刃极稳', '碳纤Stringers'], '既拥有粉雪板敏捷换刃，又不输刻滑板咬雪力的均衡作品。'],
    ],
  },
  {
    brand: 'Nitro',
    country: '美国',
    skus: [
      ['sb-nitro-teampro', 'Team Pro 全能高配', 'Obsidian / Cobalt Blue 曜石钴蓝', '#111827', '#2563EB', '#FACC15', 'glossy', 'racing_stripe', 'true_twin', 4980, 8, ['carving', 'park'], ['Diamond碳纤斜向条', '高密度烧结Sintered Speed II', '正弓强力支撑'], '崇礼大坡高速换刃与U池飞跃的高响应竞技全能板。'],
      ['sb-nitro-beast', 'The Beast 公园怪兽', 'Electric Orange / Ink 烈焰虎纹', '#EA580C', '#18181B', '#FFFFFF', 'glossy', 'geometric_art', 'true_twin', 5480, 8, ['park', 'freestyle'], ['防撞Railkiller超厚边刃', '反弯加硬跳台头', '街头道具抗造'], '双倍厚度边刃专门硬刚雪场大杆子和大黑跳台。'],
      ['sb-nitro-santoku', 'Quiver Cannon 173 大长枪', 'Warm Walnut / Rust 胡桃深棕', '#5C4033', '#291D18', '#EF4444', 'matte', 'woodgrain', 'swallowtail_powder', 5280, 7, ['freeride', 'carving'], ['超帅深V鱼尾', '复古山岳涂装', '如刀切粉雪'], 'Quiver 浪人支线，夸张而优雅的复古大山鱼尾板型。'],
      ['sb-nitro-mercy', 'Mercy 少女平花公园', 'Lilac Mint 薄荷紫韵', '#C4B5FD', '#312E81', '#34D399', 'satin', 'gradient_aurora', 'true_twin', 3980, 4, ['park', 'freestyle'], ['Cam-Out平顺弹性', 'Whiplash削薄腰部', '女生易压平花'], '中间削薄、两端扎实，做点板拧转极其省力的少女平花板。'],
    ],
  },
  {
    brand: 'Lib Tech',
    country: '美国',
    skus: [
      ['sb-lib-orca', 'T.Rice Orca 虎鲸宽短粉雪', 'Glacier Black / Orca White 虎鲸黑白', '#0B0F17', '#F8FAFC', '#38BDF8', 'glossy', 'geometric_art', 'volume_shifted', 6280, 7, ['freeride', 'carving'], ['波浪冰刃Magne-Traction', '短4-6cm宽身虎鲸轮廓', 'WHALE TAIL小鲸尾'], '雪场传奇Travis Rice签名宽短鲸尾神板，波浪钢刃在冰面上稳如泰山。'],
      ['sb-lib-trs', 'T.Rice Pro 自由式全山', 'Midnight Navy / Gold 午夜星金', '#1E3A8A', '#0F172A', '#FACC15', 'glossy', 'chevron_alpine', 'true_twin', 5480, 7, ['all_mountain', 'freestyle'], ['7齿波浪刃抓冰', '马力级玄武岩纤维', '美国手造'], '华盛顿州手工厂制造，任何冻硬搓衣板雪道都能咬雪刻弯。'],
      ['sb-lib-skate-banana', 'Skate Banana 复古全能', 'Retro Neon Yellow 霓虹蕉黄', '#FACC15', '#18181B', '#EF4444', 'matte', 'colorblock', 'true_twin', 4280, 5, ['park', 'freestyle'], ['BTX摇篮底超零卡刃', '传奇平花启蒙版', '醒目亮黄'], '经典反弓香蕉板，做平花旋转防卡刃容错率极高。'],
      ['sb-lib-golden-orca', 'Golden Orca 黄金虎鲸', 'Charcoal / Imperial Gold 御金鲸', '#1F2937', '#D97706', '#FFFFFF', 'metallic', 'woodgrain', 'swallowtail_powder', 7280, 7.5, ['freeride', 'freestyle'], ['双向小翘尾Power Kink', '超轻泡桐芯', '全山反脚可滑'], '不仅前冲狂暴，反脚 Switch 落在陡坡粉雪也毫不含糊。'],
    ],
  },
  {
    brand: 'Salomon',
    country: '法国',
    skus: [
      ['sb-salomon-assassin', 'Assassin 刺客全能', 'Obsidian Slate / Jade 墨绿玄铁', '#1E2429', '#10B981', '#F8FAFC', 'satin', 'topographic', 'true_twin', 4680, 6, ['park', 'all_mountain'], ['竹材Bamboo弹性条', 'Rock Out Camber', '全地形刺客'], '板型线条凌厉、换刃轻快精准的高人气全能刺客。'],
      ['sb-salomon-dancehaul', 'Dancehaul 阔型趣味板', 'Burnt Rust / Cream 复古铁锈红', '#A64B2A', '#EFECE6', '#111827', 'matte', 'colorblock', 'volume_shifted', 4380, 5.5, ['freestyle', 'freeride'], ['加宽肥短Volume-Shifted', '锥形燕尾感Tail', '趣味随性滑行'], '专为大脚友和“开心乱滑”打造的加宽复古趣味板。'],
      ['sb-salomon-huck-knife', 'Huck Knife Pro 公园跳台', 'Chalk White / Flame Red 白红', '#F8FAFC', '#DC2626', '#18181B', 'glossy', 'racing_stripe', 'true_twin', 4980, 6.5, ['park', 'freestyle'], ['Quad Camber四段弹性', '超薄弹跳鼻尾', '职业跳台赛板'], '几乎在每次世界街头视频大赛都能看到它的身影。'],
      ['sb-salomon-hps-takaharu', 'HPS Takaharu Nakai 浪人版', 'Cedar Earth / Birch 雪松赤土', '#6E4F3A', '#F1F5F9', '#22C55E', 'matte', 'woodgrain', 'swallowtail_powder', 5980, 6.5, ['freeride', 'carving'], ['竹+软木粉雪缓震', '大弧线优雅雕刻', '微燕尾浮力'], '中井孝治大师联名，用极简木纹板演绎流水般的压弯曲线。'],
    ],
  },
  {
    brand: 'Bataleon',
    country: '荷兰',
    skus: [
      ['sb-bataleon-evil-twin', 'Evil Twin+ 3BT防卡神板', 'Stealth Slate / Neon Gold 炭金', '#1F2329', '#F59E0B', '#FFFFFF', 'glossy', 'geometric_art', 'true_twin', 5480, 5.5, ['park', 'freestyle'], ['独家3BT船底+SideKick', '极难卡刃换刃快', '超轻核心'], '荷兰 3D 船底鼻祖代表作，板底两边微微翘起让换刃极其丝滑。'],
      ['sb-bataleon-goliath', 'Goliath+ 全能船底', 'Cobalt / Pearl White 钴蓝白', '#1D4ED8', '#F8FAFC', '#38BDF8', 'satin', 'colorblock', 'directional_freeride', 5880, 6.5, ['all_mountain', 'carving'], ['3BT全山稳态底', '碳纤维纵梁', '高速无抖动'], '兼具 3BT 防卡宽容与全山刻滑刚性的中坚力作。'],
      ['sb-bataleon-party-wave', 'Party Wave+ 派对波浪', 'Coral Sunset / Navy 日落橘', '#EA580C', '#0F172A', '#FDE047', 'matte', 'chevron_alpine', 'volume_shifted', 4480, 4.5, ['freeride', 'park'], ['肥短3D派对版型', '短6cm挑尺码', '极速浮起'], '像站在冲浪板一样把雪波浪掀起来玩的快乐胖短板。'],
      ['sb-bataleon-disaster', 'Disaster 平花软糖板', 'Mint Cloud / Lilac 奶油薄荷', '#86EFAC', '#A855F7', '#18181B', 'matte', 'gradient_aurora', 'true_twin', 3980, 3, ['park', 'freestyle'], ['超软平花专属', '宽平Jib甜点区', '不易卡杆'], '做 Press 点板像踩弹簧床般轻松惬意。'],
    ],
  },
  {
    brand: 'K2',
    country: '美国',
    skus: [
      ['sb-k2-alchemist', 'Alchemist 炼金术师刻滑', 'Black Titanium 钛黑拉丝', '#14161A', '#4B5563', '#F59E0B', 'metallic', 'carbon_weave', 'directional_freeride', 6280, 8.5, ['carving', 'freeride'], ['SpaceGlass航空级板头', '碳纤力量叉', '硬核高频阻尼'], 'K2 最顶配刻滑野雪重剑，板身全段稳定如轨道车。'],
      ['sb-k2-passport-jp', 'Passport JP 全山日系调校', 'Sandalwood / Ink 檀木水墨', '#8C6D4F', '#18181B', '#E11D48', 'matte', 'woodgrain', 'directional_freeride', 4880, 6.5, ['all_mountain', 'carving'], ['8mm微锥形单向', 'A1环保白杨心', '顺滑贴雪'], '颜值古雅温润，适合崇礼中高级道拉出修长 C 型弯。'],
      ['sb-k2-manifest', 'Manifest Team', 'Deep Teal / Mustard 青芥', '#0F4C5C', '#EAB308', '#FFFFFF', 'satin', 'colorblock', 'directional_freeride', 4680, 7, ['freestyle', 'all_mountain'], ['ICG 20三轴碳纤编织', '高强落地吸收', '对称式双向微偏移'], '跳大崖落雪包依然屹立不倒的重型全山自由式板。'],
      ['sb-k2-excavator', 'Excavator 挖掘机宽粉板', 'Industrial Ochre / Charcoal 工业黄', '#CA8A04', '#1F2937', '#F8FAFC', 'matte', 'topographic', 'volume_shifted', 5280, 7, ['carving', 'freeride'], ['极深切弯半径', '防打脚加宽板腰', '暴雪推土机'], '能让你把身体几乎躺平贴雪刻滑的大宽脚神器。'],
    ],
  },
  {
    brand: 'Ride',
    country: '美国',
    skus: [
      ['sb-ride-warpig', 'Warpig 战猪短宽神板', 'Stealth Anthracite / Red 炭灰红', '#27272A', '#18181B', '#EF4444', 'matte', 'topographic', 'volume_shifted', 4580, 6, ['freestyle', 'freeride'], ['Slim Walls全氨基甲酸酯边墙', '短肥平头战猪', '全能霸王'], '单板圈销量神话，一块短胖平头板直接替代两块不同板。'],
      ['sb-ride-superpig', 'Superpig 超猪碳版', 'Matte Slate / Cyber Amber 黑金猪', '#14171D', '#2E3440', '#F59E0B', 'metallic', 'carbon_weave', 'volume_shifted', 5480, 7.5, ['carving', 'freeride'], ['正弓强化刻滑齿', '双碳斜向阵列', '高速超猪'], '给 Warpig 装上 V8 引擎的升级版，高速压弯快准狠。'],
      ['sb-ride-shadowban', 'Shadowban 全山百搭', 'Frost Grey / Burgundy 霜灰酒红', '#CBD5E1', '#7F1D1D', '#18181B', 'satin', 'geometric_art', 'directional_freeride', 4480, 5.5, ['all_mountain', 'park'], ['Carbon Array 3敏捷传导', '无缝聚氨酯减震', '日常全山首选'], '口碑极高的新手进阶到大神全山通用板。'],
      ['sb-ride-peace-seeker', 'Peace Seeker 深槽雕刻板', 'Cream Birch / Emerald 奶白翡翠', '#F4F1EA', '#065F46', '#111827', 'glossy', 'woodgrain', 'swallowtail_powder', 5380, 7.5, ['carving', 'freeride'], ['双向钢刃增强边墙', '短紧凑小燕尾', '超狂立刃切弯'], 'J.J.大师操刀极简雕刻神器，入弯干净得出奇。'],
    ],
  },
  {
    brand: 'YES.',
    country: '瑞士',
    skus: [
      ['sb-yes-standard', 'Standard UnInc 全能标准', 'Navy Gold / Bone 海军金骨', '#1E293B', '#EFEAE2', '#F59E0B', 'satin', 'colorblock', 'directional_freeride', 4580, 6.5, ['all_mountain', 'freestyle'], ['MidBite收腰防打脚加抓力', 'Slambacks后移孔位', '全山万能'], '独创 MidBite 在两脚间微缩板腰，踩冰面极抓雪却不会卡板头。'],
      ['sb-yes-pyl', 'P.Y.L. UnInc (Pick Your Line)', 'Charcoal Wood / Crimson 炭木深红', '#2E2623', '#991B1B', '#F8FAFC', 'matte', 'woodgrain', 'directional_freeride', 5280, 7.5, ['freeride', 'carving'], ['UnderBite内切弧边', '锥形高速线切', '硬核野雪'], '指哪滑哪的高速硬雪精准制导武器。'],
      ['sb-yes-greats', 'Greats UnInc 非对称双板头', 'Asym Chalk / Neon 青白红', '#F1F5F9', '#0EA5E9', '#EF4444', 'glossy', 'geometric_art', 'true_twin', 4980, 7, ['park', 'carving'], ['Asym非对称前后刃半径', '后脚刃跟自动加深咬雪', '公园雕刻王'], '针对人体前后脚解剖力学专门调校的后刃更深半径设计。'],
      ['sb-yes-20-20', '20/20 PowderHull 粉雪船尾', 'Ice Cyan / Slate 冰蓝船底', '#38BDF8', '#1E293B', '#FFFFFF', 'satin', 'chevron_alpine', 'swallowtail_powder', 5480, 6, ['freeride', 'freestyle'], ['前后双端3D船底凸起', '对称能反脚粉雪', '浮力奇观'], '正反双头都能像气垫船般浮在水雪上的梦幻之作。'],
    ],
  },
  {
    brand: 'GNU',
    country: '美国',
    skus: [
      ['sb-gnu-gremlin', 'Gremlin C3 小恶魔雕刻', 'Acid Lime / Obsidian 幽灵荧光', '#22C55E', '#111827', '#FACC15', 'glossy', 'geometric_art', 'volume_shifted', 4980, 7, ['carving', 'freeride'], ['C3强力正弓为主复合弧', 'Magne-Traction锯齿刃', '凶猛啃雪'], '名字叫小恶魔、性格却极其稳重咬雪的高能雕刻宽板。'],
      ['sb-gnu-riders-choice', 'Riders Choice C2X 车手之选', 'Midnight / Neon Coral 夜珊瑚', '#171717', '#FB7185', '#38BDF8', 'glossy', 'colorblock', 'true_twin', 5180, 6.5, ['park', 'all_mountain'], ['非对称脚后跟边刃', '超轻高弹环保芯', '美式手工'], '集齐 GNU 非对称、波浪刃、混合弹性三大杀器于一身。'],
      ['sb-gnu-banked-country', 'Banked Country 追弯竞赛', 'Forest Emerald / Gold 翠林金', '#064E3B', '#D97706', '#FFFFFF', 'satin', 'topographic', 'directional_freeride', 5480, 7.5, ['carving', 'freeride'], ['追逐赛U弯专用', '碳纤渐进板尾', '高速抗颤'], '专门用于在雪道大弯墙(Banked Slalom)极速压弯竞速。'],
      ['sb-gnu-velvet', 'Velvet C2 少女丝绒全能', 'Velvet Mauve / Rose 丝绒蔷薇', '#9D4EDD', '#EC4899', '#F8FAFC', 'satin', 'gradient_aurora', 'true_twin', 4180, 4.5, ['park', 'freestyle'], ['C2双区不对称弧', '轻松换刃极温柔', '高颜值梦幻涂'], '丝绒般顺滑不卡刃，连黑道硬雪也能用波浪刃稳稳刹车。'],
    ],
  },
  {
    brand: 'Nidecker',
    country: '瑞士',
    skus: [
      ['sb-nidecker-blade', 'The Blade 瑞士超跑刻滑', 'Metallic Silver / Race Red 银红超跑', '#D1D5DB', '#DC2626', '#18181B', 'metallic', 'racing_stripe', 'alpine_carver', 6880, 9, ['carving', 'racing'], ['锤头平头极长有效边', '瑞士竞速铝箔减震', '贴地摸雪'], '瑞士工业精度的化身，夸张加长有效边刃专为单板大贴地刻滑。'],
      ['sb-nidecker-mosquito', 'The Mosquito 雪蚊燕尾', 'Sunburst / Charcoal 落日木纹', '#C2592A', '#262626', '#FACC15', 'matte', 'woodgrain', 'swallowtail_powder', 5280, 6.5, ['freeride', 'carving'], ['极致灵巧深燕尾', '148cm短身超强浮力', '树林穿梭精灵'], '如蜻蜓点水般轻快，狭小密林间拐小急弯毫不含糊。'],
      ['sb-nidecker-thruster', 'Thruster 高速推进器', 'Graphite / Gold Foil 黑金箔', '#1E293B', '#D4AF37', '#F8FAFC', 'metallic', 'chevron_alpine', 'directional_freeride', 5680, 7.5, ['carving', 'all_mountain'], ['3D Spoon勺状鼻尖', '凯夫拉减震区', '高速稳定'], '为热爱 70km/h+ 飙速度压弯的玩家打造。'],
      ['sb-nidecker-merc', 'Merc 全能舒适入门进阶', 'Slate / Sky Blue 蓝灰素雅', '#475569', '#38BDF8', '#FFFFFF', 'matte', 'colorblock', 'directional_freeride', 3480, 5, ['all_mountain', 'park'], ['Absorbnid防震层', '正摇复合弧', '友好容错'], '极高完成度的瑞士全山进阶神板，颜值耐看。'],
    ],
  },
  {
    brand: 'Korua Shapes',
    country: '瑞士',
    skus: [
      ['sb-korua-cafe-racer', 'Cafe Racer 机车刻滑神板', 'Pure Chalk / Race Red 标志白红', '#F8FAFC', '#DC2626', '#18181B', 'glossy', 'solid', 'alpine_carver', 4980, 8, ['carving', 'all_mountain'], ['极简纯白板面红底', '加宽不打脚立刃角', '手摸雪面刻滑神器'], '纯白极简美学配亮红板底，雪圈单板贴地刻滑绕不开的经典。'],
      ['sb-korua-pencil', 'Pencil 铅笔剑尾雪板', 'Pure Chalk / Ruby Red 白面红锋', '#F5F4F0', '#991B1B', '#111827', 'glossy', 'solid', 'swallowtail_powder', 4980, 7, ['carving', 'freeride'], ['标志性优雅长尖头', '深V小燕尾尾翅', '雕刻+粉雪双绝'], '雪圈公认最美的几块雪板轮廓之一，切弯划雪极度优雅。'],
      ['sb-korua-dart', 'Dart 飞镖燕尾', 'Snow White / Vermilion 朱红白', '#FFFFFF', '#EA580C', '#18181B', 'glossy', 'solid', 'swallowtail_powder', 4980, 7.5, ['freeride', 'carving'], ['激进阔燕尾', '短尺寸极佳大弯浮力', '纯洁极简涂'], '将古典冲浪感与现代硬雪抓地结合，深燕尾拉尾浪极帅。'],
      ['sb-korua-otto-plus', 'Otto Plus 超轻全黑全山', 'Stealth Matte Carbon 极夜哑黑', '#121316', '#272930', '#DC2626', 'matte', 'carbon_weave', 'true_twin', 6880, 7, ['carving', 'freestyle'], ['Plus钛合金+碳纤核心', '全黑高级极简风', '自由刻滑双能'], 'Plus 顶级限量碳黑版，如隐形战机般静音飙速。'],
    ],
  },
];

const snowboards = expandBrandGroups(snowboardGroups, (g, s) =>
  makeHardware({
    id: s[0],
    brand: g.brand,
    brandCountry: g.country,
    model: s[1],
    category: 'snowboard',
    discipline: 'snowboard',
    colorwayName: s[2],
    primaryColor: s[3],
    secondaryColor: s[4],
    accentColor: s[5],
    finish: s[6],
    pattern: s[7],
    silhouette: s[8],
    price: s[9],
    flexRating: s[10],
    terrainStyle: s[11],
    craftDetails: s[12],
    description: s[13],
    sizes: SIZES.snowboard,
    modifiers: {
      edgeGrip: Number((0.94 + (s[10] - 4) * 0.025).toFixed(2)),
      stability: Number((0.92 + (s[10] - 4) * 0.028).toFixed(2)),
      popAgility: Number((1.06 - Math.max(0, s[10] - 6) * 0.02).toFixed(2)),
    },
  })
);

// ============================================================================
// 6. SNOWBOARD BINDINGS — 12 Brands (4×5 + 8×4 = 52 SKUs)
// Preserved IDs: bn-burton-stepon-genesis, bn-union-force, bn-burton-cartelx, bn-flux-xf
// ============================================================================
const bindingGroups = [
  {
    brand: 'Burton',
    country: '美国',
    skus: [
      ['bn-burton-stepon-genesis', 'Step On Genesis EST 快穿', 'Matte Black / Slate 哑光黑', '#1A1C1F', '#334155', '#F97316', 'matte', 'solid', 'step_on', 3280, 7, ['all_mountain', 'carving'], ['零绑带三点快穿', 'Kickback悬吊镂空高背', '下缆车不停步'], '无绑带一踩即锁，搭配镂空 Kickback 减震高背舒适度满分。'],
      ['bn-burton-cartelx', 'Cartel X Re:Flex 传奇全能', 'Nightfall / White 曜石白字', '#111827', '#E2E8F0', '#EF4444', 'matte', 'colorblock', 'classic_strap', 2680, 8, ['all_mountain', 'freeride'], ['Hammock 2.0网状腕带', 'Smooth Glide金属棘轮', '45%玻纤短底座'], '二十余年单板界力量型全能王者，压弯传导直接迅猛。'],
      ['bn-burton-malavita', 'Malavita Leather 公园神框', 'Cognac Suede / Black 焦糖翻毛', '#8C5230', '#18181B', '#FBBF24', 'satin', 'solid', 'classic_strap', 2580, 6, ['park', 'freestyle'], ['脚跟网兜包裹', 'AutoCANT自动倾角垫', '舒适耐抓板'], '公园滑手偏爱的包裹软弹高背，压外脚踝极具空间感。'],
      ['bn-burton-stepon-x', 'Step On X Re:Flex 碳纤快穿', 'Stealth Carbon 碳黑金色', '#121316', '#374151', '#D4AF37', 'metallic', 'carbon_weave', 'step_on', 3980, 9, ['carving', 'freeride'], ['50/50碳纤尼龙高背', 'Carbon底座秒级传导', '旗舰快穿'], '把 Step On 快穿带到竞技刻滑强度，丝毫不泄力。'],
      ['bn-burton-lexa-x', 'Lexa X EST 女子全能战框', 'Dusk Violet 暮光紫', '#5B21B6', '#1F2937', '#F8FAFC', 'matte', 'solid', 'classic_strap', 2480, 7, ['all_mountain', 'freestyle'], ['女性小腿友好低高背', 'B3强凝胶减震', '轻量全能'], '长期蝉联女款单板固定器口碑第一。'],
    ],
  },
  {
    brand: 'Union',
    country: '意大利',
    skus: [
      ['bn-union-force', 'Force 2025 全能经典', 'Matte Cyan 极光冰蓝', '#2A8AA4', '#164E63', '#FFFFFF', 'matte', 'solid', 'classic_strap', 2380, 7, ['all_mountain', 'freestyle'], ['镁合金棘轮顺滑耐寒', 'Stage 9极强底座', '终身底座质保'], '全新升级的二代 Force，高颜值极光蓝加超韧底座可传三代板。'],
      ['bn-union-atlas-pro', 'Atlas Pro 锻造碳猛兽', 'Forged Carbon / Gold 黑金碳', '#141518', '#374151', '#D97706', 'metallic', 'carbon_weave', 'carbon_highback', 3280, 9, ['carving', 'freeride'], ['锻造碳纤高背+底盘气囊', '镁合金锁扣', '100km/h稳控'], '大雪场爆滑与高速刻滑党的梦中情框。'],
      ['bn-union-strata', 'Strata 公园防震滑框', 'Brick Red 烈焰砖红', '#B91C1C', '#18181B', '#F8FAFC', 'matte', 'solid', 'classic_strap', 2080, 5.5, ['park', 'freestyle'], ['Mini-Disk最小接触面', 'Vaporlite减震底盘', '释放雪板原生弹'], '让雪板弯折区完全不被锁死，点板和跃台落地软如踩棉花。'],
      ['bn-union-falcor', 'Falcor 雅虎燕尾联名', 'Silver Birch / Charcoal 银桦碳', '#D1D5DB', '#1F2937', '#38BDF8', 'metallic', 'carbon_weave', 'carbon_highback', 3180, 7.5, ['freeride', 'freestyle'], ['锻造碳脊柱+弹性柔背', 'Travis Rice同款', '刚柔并济'], '中间一条刚性碳梁负责压刃，两侧边缘柔韧给平花让路。'],
      ['bn-union-trilogy', 'Trilogy 女子经典全能', 'Warm Sand 暖沙白', '#D6CBB8', '#292524', '#F59E0B', 'matte', 'solid', 'classic_strap', 2280, 6.5, ['all_mountain', 'freestyle'], ['Force女款全血统', '贴合女性靴廓形', '极耐冻'], '和各色女生雪板颜值百搭的高耐用暖沙色框。'],
    ],
  },
  {
    brand: 'FLUX',
    country: '日本',
    skus: [
      ['bn-flux-xf', 'XF 高速精准卡宾', 'Neon Orange / Matte Black 黑橘', '#F97316', '#18181B', '#FFFFFF', 'glossy', 'colorblock', 'carbon_highback', 2480, 8, ['carving', 'all_mountain'], ['日系Waffle华夫饼绑带', 'Boost无阻底部导轨', '超高立刃传导'], '日系刻滑神框！后跟一毫米动作即刻精准咬进雪里。'],
      ['bn-flux-cv', 'CV 高跟侧翼雕刻', 'Midnight Grey 深邃钛灰', '#374151', '#111827', '#38BDF8', 'matte', 'solid', 'carbon_highback', 2780, 8.5, ['carving', 'all_mountain'], ['加高15mm防后跟蹭雪杯', '大倾角雕刻不Drag', 'Beerle棘轮'], '为了解决刻滑鞋跟磕雪，Flux 专门垫高脚杯的纯正雕刻血统框。'],
      ['bn-flux-ds', 'DS 街头平花灵魂', 'Chalk Cream / Cobalt 冰奶白', '#EFECE6', '#1D4ED8', '#18181B', 'matte', 'colorblock', 'classic_strap', 2180, 4.5, ['park', 'freestyle'], ['日系平花公认神器', '超柔耐拧转高背', '免工具微调'], '从北海道到崇礼平花手几乎人脚一双的日系灵动之框。'],
      ['bn-flux-xv', 'XV 全钛金碳纤旗舰', 'Gold Carbon 铂金碳黑', '#18181B', '#D4AF37', '#FFFFFF', 'metallic', 'carbon_weave', 'carbon_highback', 3980, 9.5, ['carving', 'freeride'], ['高含碳超级高背', '钛合金螺丝标配', '极致零虚位'], '轻到让人怀疑手感的钛金全碳刻滑终极武器。'],
      ['bn-flux-ds-ltd', 'DS LTD 碳混底盘限定', 'Sandstone / Gold 砂岩黑金', '#A89F91', '#18181B', '#D4AF37', 'metallic', 'colorblock', 'carbon_highback', 2680, 5.5, ['park', 'freestyle'], ['木纹碳混合底盘', '平花兼顾高频切弯', '限量涂装'], '在 DS 灵活平花框架底盘中加入碳纤加硬，出弯瞬间爆发弹跳。'],
    ],
  },
  {
    brand: 'Rome',
    country: '美国',
    skus: [
      ['bn-rome-katana', 'Katana 刀锋可调全能', 'Crimson Matte / Black 红黑', '#991B1B', '#141518', '#F8FAFC', 'matte', 'colorblock', 'carbon_highback', 2680, 7.5, ['all_mountain', 'freestyle'], ['AsymWrap半包金属悬梁', '16种腕带锁孔位', 'AuxTech镂空蜂窝带'], '外硬内软的半包全铝桥架，能随时按滑行口味调整 16 种脚感。'],
      ['bn-rome-cleaver', 'Cleaver 大碳雕砍刀', 'Gunmetal / Volt 枪灰电光', '#334155', '#0F172A', '#A3E635', 'metallic', 'carbon_weave', 'carbon_highback', 2980, 9, ['carving', 'freeride'], ['FullWrap全钢铝环架', '碳注入硬核高背', '高速暴力切弯'], '极硬全包围铝框架，稳接巨型悬崖跳落。'],
      ['bn-rome-vice', 'Vice 自由全山弹力', 'Olive Ochre 橄榄赭石', '#4D5C43', '#D97706', '#FFFFFF', 'matte', 'solid', 'classic_strap', 2180, 6, ['park', 'freestyle'], ['AuxTech不卡脚背网带', '轻松压平花', 'AsymWrap灵活'], '兼顾平花横向柔和度与正脚切弯刚度。'],
      ['bn-rome-black-label', 'Black Label 黑标工艺限定', 'Obsidian Titanium 黑钛', '#0D1014', '#4B5563', '#EAB308', 'metallic', 'carbon_weave', 'carbon_highback', 3480, 8.5, ['freeride', 'carving'], ['定制金属铝高背', 'D3O太空吸能防震底', '限量编号'], '镶嵌 D3O 震动吸收垫的高端铝骨黑武士。'],
      ['bn-rome-hydra', 'Hydra 女子全山弹性框', 'Mist Rose / Chalk 玫瑰灰', '#C98A92', '#F4F1EA', '#1E293B', 'matte', 'solid', 'classic_strap', 1980, 5.5, ['all_mountain', 'park'], ['AsymWrap贴合女性靴型', '温柔减震足床', '莫兰迪玫瑰'], '配色温柔高级、脚踝完全零压迫点的新手进阶框。'],
    ],
  },
  {
    brand: 'NOW',
    country: '加拿大',
    skus: [
      ['bn-now-brigade', 'Brigade SkateTech 跷跷板', 'Chalk White / Teal 白绿', '#F1F5F9', '#0D9488', '#111827', 'matte', 'colorblock', 'classic_strap', 2180, 6, ['park', 'all_mountain'], ['SkateTech中央滑板桥杠杆', '双倍加压钢刃', '不累脚弓'], '独创滑板桥主轴传导原理，发力轻巧却对前后钢刃施压加倍。'],
      ['bn-now-drive', 'Drive Pro 高山杠杆', 'Slate Black / Orange 黑橘', '#1E293B', '#EA580C', '#FFFFFF', 'matte', 'colorblock', 'carbon_highback', 2880, 8.5, ['freeride', 'carving'], ['Jeremy Jones专用同源桥', '硬橡胶脚底垫', '精准立刃'], '冰面上稳得像吸盘般的杠杆传导机制。'],
      ['bn-now-select-pro', 'Select Pro 轻巧全山', 'Espresso Matte 浓缩咖啡', '#4A3228', '#1F140F', '#FDE047', 'matte', 'solid', 'classic_strap', 2480, 7, ['freestyle', 'all_mountain'], ['1套高背配两种软硬缓冲', '减震不震膝盖', '舒适绑带'], '全天压雪与波浪雪堆不震脚底板。'],
      ['bn-now-condo', 'Conda 女子舒适杠杆', 'Rose Quartz 烟熏玫瑰', '#BE6E7D', '#2D1A1E', '#FFFFFF', 'satin', 'solid', 'classic_strap', 2080, 6, ['all_mountain', 'freestyle'], ['专为女生小脚调校杠杆', '轻量尼龙高背', '省力压刃'], '女滑手从入门用到黑道畅滑的高效率省力框。'],
    ],
  },
  {
    brand: 'Bent Metal',
    country: '美国',
    skus: [
      ['bn-bm-transfer', 'Transfer 全能传输', 'Deep Cobalt / Neon 黄蓝', '#1D4ED8', '#18181B', '#FACC15', 'matte', 'geometric_art', 'classic_strap', 2280, 7, ['all_mountain', 'freestyle'], ['可换双向弹性Drive Plate底座', '金属The Cube斜度钮', 'Mervin艺印高背'], '一块可随时抽取更换软硬芯板的独特固定器，像给滑板调避震。'],
      ['bn-bm-solution', 'Solution 碳纤解决者', 'Carbon Obsidian 纯碳黑', '#121316', '#374151', '#38BDF8', 'metallic', 'carbon_weave', 'carbon_highback', 3180, 8.5, ['freeride', 'carving'], ['碳纤Drive Plate', 'Dual Band力反馈腕带', '极轻响应'], 'Lib Tech Tiger 虎鲸绝配的碳纤维快反应固定器。'],
      ['bn-bm-axtion', 'Axtion 轻盈自由式', 'Pine Mint 松针薄荷', '#34D399', '#111827', '#FFFFFF', 'matte', 'solid', 'classic_strap', 2080, 6.5, ['park', 'all_mountain'], ['非对称脚弓支撑', '轻巧快穿棘轮', '艺术高背'], '明快清爽薄荷色调搭配精细力学传力片。'],
      ['bn-bm-forte', 'Forte 艺术女框', 'Lavender Mist 幻紫薄雾', '#A78BFA', '#1E1B4B', '#F8FAFC', 'satin', 'gradient_aurora', 'classic_strap', 2180, 6, ['all_mountain', 'park'], ['艺术家彩绘高背', '轻量柔软腕带', '高颜值'], '艺术质感满分的女士全山框。'],
    ],
  },
  {
    brand: 'Nidecker',
    country: '瑞士',
    skus: [
      ['bn-nidecker-supermatic', 'Supermatic 双用自动快穿', 'Matte Slate / Gold 钛灰金', '#272C33', '#111827', '#EAB308', 'matte', 'solid', 'rear_entry', 3280, 7.5, ['all_mountain', 'carving'], ['穿任意雪鞋一踩自动咬扣', '兼容传统棘轮微调', '懒人黑科技'], '不需要专用雪鞋！穿普通单板鞋踩进底盘后跟踏板瞬间自动锁死。'],
      ['bn-nidecker-kaon-cx', 'Kaon-CX 碳战框', 'Stealth Black / Red 黑红', '#141518', '#DC2626', '#FFFFFF', 'metallic', 'carbon_weave', 'carbon_highback', 2880, 9, ['carving', 'racing'], ['不对称碳纤背脊', 'Alu-Buckle轻合金扣', '瑞士精准传力'], '瑞士刻滑长剑的最佳搭档，零延迟压入冰面。'],
      ['bn-nidecker-kaon-x', 'Kaon-X 街区通用', 'Sand Dune 沙丘米棕', '#C4B39A', '#292524', '#F8FAFC', 'matte', 'solid', 'classic_strap', 1980, 6.5, ['all_mountain', 'park'], ['无死角AuxTech一体带', '耐寒不易脆裂', '沙丘高级感'], '全天候顺滑好用、色彩低调有品质。'],
      ['bn-nidecker-supermatic-white', 'Supermatic Glacier 白金自动', 'Glacier White 极地白', '#F4F5F7', '#334155', '#F97316', 'glossy', 'colorblock', 'rear_entry', 3280, 7.5, ['all_mountain', 'freestyle'], ['穿任何雪鞋一脚蹬入', '后高背弹性双拉索', '白武士配色'], '白色后入自动锁快穿版本，与浅色系雪板绝配。'],
    ],
  },
  {
    brand: 'Salomon',
    country: '法国',
    skus: [
      ['bn-salomon-highlander', 'Highlander 暗影软跟', 'Deep Olive / Black 墨绿黑', '#36453A', '#18181B', '#E2E8F0', 'matte', 'solid', 'classic_strap', 2680, 7.5, ['freeride', 'all_mountain'], ['ShadowFit 柔软凯夫拉足杯', '像滑板轮子一样柔韧包裹', '3D立刃传递'], '独创柔软凯夫拉后跟杯（ShadowFit），给你前所未有的脚踝横向自由与前压刚性。'],
      ['bn-salomon-hologram', 'Hologram 公园灵魂', 'Ice Silver / Slate 银灰', '#D1D5DB', '#1E293B', '#38BDF8', 'satin', 'colorblock', 'classic_strap', 2480, 6, ['park', 'freestyle'], ['ShadowFit凯夫拉杯', '极度服帖自由式', '高颜值银灰'], '单板公园和粉雪平花的公认最佳柔性神框。'],
      ['bn-salomon-district', 'District Pro Team', 'Burnt Orange / Navy 火焰橙', '#EA580C', '#0F172A', '#FFFFFF', 'matte', 'colorblock', 'classic_strap', 2280, 6, ['park', 'freestyle'], ['柔软包跟杯', '极易出弯压平花', '法式色彩'], '兼具性价比与流畅脚感的自由式框架。'],
      ['bn-salomon-mirage', 'Mirage 女子幻影框', 'Mist Lilac / Chalk 幻影粉紫', '#DDD6FE', '#4C1D95', '#F8FAFC', 'matte', 'solid', 'classic_strap', 2180, 5.5, ['all_mountain', 'freestyle'], ['不卡女生小腿肚子', '超顺滑腕带', '幻紫仙女配'], '彻底解决传统硬质脚跟杯磨腿痛点的女款。'],
    ],
  },
  {
    brand: 'K2',
    country: '美国',
    skus: [
      ['bn-k2-cinch-tc', 'Cinch TS 后入快穿', 'Matte Black 曜石黑', '#18181B', '#374151', '#0EA5E9', 'matte', 'solid', 'rear_entry', 2380, 7, ['all_mountain', 'freeride'], ['Tripod三点吸能底盘', '后倾高背掀开一脚套入', '铝合金导轨'], '既有高跟稳定性又有后入掀背便捷度的经典款。'],
      ['bn-k2-lien-atz', 'Lien AT', 'Sage Slate 鼠尾草灰', '#6B7F75', '#1F2937', '#F59E0B', 'matte', 'solid', 'classic_strap', 2180, 7, ['freeride', 'carving'], ['Tripod脚掌三点减震垫', '贴合发力弧', '无痛腕带'], '把三点仿生脚掌落地点做进底盘，全天硬滑不酸脚底。'],
      ['bn-k2-formula', 'Formula 方程式全能', 'Deep Charcoal / Ochre 赭灰', '#374151', '#CA8A04', '#FFFFFF', 'matte', 'colorblock', 'classic_strap', 1980, 6.5, ['all_mountain', 'park'], ['十几年常青主力框', 'ProFusion超轻底盘', '顺滑金属棘轮'], '稳扎稳打的全能经典模型。'],
      ['bn-k2-clicker-xhb', 'Clicker X HB 快穿', 'Titanium Grey 钛金属灰', '#4B5563', '#111827', '#F97316', 'metallic', 'solid', 'step_on', 2580, 7.5, ['all_mountain', 'carving'], ['足底前后双不锈钢咬扣', '零腕带快穿', '雪地踩踏自动排雪'], '全金属足底双卡点快穿系统。'],
    ],
  },
  {
    brand: 'Ride',
    country: '美国',
    skus: [
      ['bn-ride-c8', 'C-8 铝塑混血全山', 'Matte Slate / Ochre 钛赭', '#334155', '#18181B', '#EAB308', 'matte', 'colorblock', 'classic_strap', 2480, 8, ['freeride', 'carving'], ['铝合金跟杯+复合底盘', '正反翻腕带切换软硬', '极准传力'], '可翻转的腕带设计，正装顺滑柔顺、反装立刻锁紧竞速。'],
      ['bn-ride-a8', 'A-8 全铝战甲', 'Anodized Obsidian 阳极黑铝', '#141518', '#52525B', '#EF4444', 'metallic', 'solid', 'carbon_highback', 2880, 8.5, ['carving', 'freeride'], ['全航空铝合金骨架', '零形变高速响应', '2.5°内倾防膝损鞋垫'], '全金属阳极氧化边框带来的极度机械美学和硬朗手感。'],
      ['bn-ride-a6', 'A-6 全铝全能框', 'Brushed Silver / Red 拉丝银', '#CBD5E1', '#1E293B', '#EF4444', 'metallic', 'racing_stripe', 'classic_strap', 2280, 6.5, ['park', 'all_mountain'], ['A系列轻量全铝框', '两片式柔韧高背', '防卡脚背腕带'], '结合金属直给传力与灵活高背的均衡全铝款。'],
      ['bn-ride-c6', 'C-6 柔和复合', 'Moss Green 苔藓绿', '#4D5E4A', '#18181B', '#F8FAFC', 'matte', 'solid', 'classic_strap', 2080, 6, ['all_mountain', 'park'], ['Slimeback聚氨酯吸能高背', '脚掌全减震垫', '轻量化'], '如同穿了厚气垫运动鞋般缓冲感十足的固定器。'],
    ],
  },
  {
    brand: 'Nitro',
    country: '美国',
    skus: [
      ['bn-nitro-team', 'Team 全能气垫神框', 'Ultra Black / Red 极黑红', '#111827', '#27272A', '#EF4444', 'matte', 'colorblock', 'classic_strap', 2280, 7, ['all_mountain', 'freestyle'], ['后跟真实AIR气垫缓震', '内藏钢丝绳棘轮带', '零断裂风险'], '后跟自带空气气垫！棘轮齿带内部包覆不锈钢丝拉不断。'],
      ['bn-nitro-team-pro', 'Team Pro 竞赛级', 'White / Cobalt 白蓝竞速', '#F1F5F9', '#2563EB', '#18181B', 'glossy', 'racing_stripe', 'carbon_highback', 2680, 8.5, ['carving', 'park'], ['加强刚性Pro高背', '钢丝绳齿带', '双层AIR气垫'], '把公园落地的冲力全变成温柔回弹的高规气垫框。'],
      ['bn-nitro-ramon-cosmic', 'Phantom+ 碳纤气垫', 'Matte Slate Gold 幻影黑金', '#1F2329', '#374151', '#D4AF37', 'metallic', 'carbon_weave', 'carbon_highback', 3180, 8, ['freeride', 'carving'], ['全框玻璃纤维+碳增强', '4°内倾脚垫', '顶级缓震'], '能把膝盖内侧压力全消化的舒适旗舰。'],
      ['bn-nitro-poison', 'Poison 毒药女框', 'Acid Violet / Black 紫夜毒药', '#7E22CE', '#18181B', '#FACC15', 'matte', 'solid', 'classic_strap', 2280, 6.5, ['park', 'all_mountain'], ['女士气垫底盘', '缆绳加固带', '极轻响应'], '外型犀利、护踝力十足的女生高阶框架。'],
    ],
  },
  {
    brand: 'Arbor',
    country: '美国',
    skus: [
      ['bn-arbor-cypress', 'Cypress 柏木全能雕刻', 'Walnut Stain / Brass 核桃木金', '#5E402B', '#1C1917', '#D97706', 'satin', 'woodgrain', 'classic_strap', 2380, 7.5, ['freeride', 'carving'], ['BioStrap植物基腕带', '铝镁棘轮扣', 'System X底盘'], '散发加州生态工匠韵味的核桃木色硬朗雪框。'],
      ['bn-arbor-hemlock', 'Hemlock 铁杉街头公园', 'Slate Teal / Ochre 石青黄', '#334E58', '#CA8A04', '#FFFFFF', 'matte', 'solid', 'classic_strap', 1980, 5.5, ['park', 'freestyle'], ['非对称柔和后背', '镁合金扣件', '舒适包覆'], '价格实惠却配齐全金属防滑扣环的精致作品。'],
      ['bn-arbor-sequoia', 'Sequoia 女子红杉', 'Rosewood Clay 红杉玫瑰棕', '#88433E', '#291716', '#FDE68A', 'matte', 'solid', 'classic_strap', 1980, 5.5, ['all_mountain', 'park'], ['温柔木质色调', '单柱腕带零压力点', '轻量'], '与任意浅灰、卡其或奶油板组成温润山系大片。'],
      ['bn-arbor-spruce', 'Spruce 云杉经典', 'Matte Black 极黑', '#18181B', '#374151', '#F8FAFC', 'matte', 'solid', 'classic_strap', 1680, 5, ['all_mountain', 'park'], ['全能软硬适中', 'X-Cross力分布', '可靠耐用'], '稳重低门槛的高质感全黑之选。'],
    ],
  },
];

const snowboardBindings = expandBrandGroups(bindingGroups, (g, s) =>
  makeHardware({
    id: s[0],
    brand: g.brand,
    brandCountry: g.country,
    model: s[1],
    category: 'snowboard_bindings',
    discipline: 'snowboard',
    colorwayName: s[2],
    primaryColor: s[3],
    secondaryColor: s[4],
    accentColor: s[5],
    finish: s[6],
    pattern: s[7],
    silhouette: s[8],
    price: s[9],
    flexRating: s[10],
    terrainStyle: s[11],
    craftDetails: s[12],
    description: s[13],
    sizes: SIZES.bindings,
    modifiers: {
      edgeGrip: Number((0.95 + (s[10] - 5) * 0.02).toFixed(2)),
      stability: Number((0.95 + (s[10] - 5) * 0.022).toFixed(2)),
      popAgility: Number((1.05 - Math.max(0, s[10] - 6) * 0.015).toFixed(2)),
    },
  })
);

// ============================================================================
// 7. SNOWBOARD BOOTS — 12 Brands (4×5 + 8×4 = 52 SKUs)
// Preserved IDs: sbt-burton-photon, sbt-thirtytwo-tm2, sbt-vans-infuse, sbt-deeluxe-empire
// ============================================================================
const sbBootGroups = [
  {
    brand: 'Burton',
    country: '美国',
    skus: [
      ['sbt-burton-photon', 'Photon Step On BOA 双旋钮', 'Black / Timber 曜石木纹', '#1A1C1F', '#333840', '#A87C4F', 'matte', 'solid', 'step_on_cleat', 3480, 7, ['all_mountain', 'carving'], ['Step On脚尖双翼+跟扣', 'Dual Zone双区BOA', 'Vibram防滑抓地底'], '支持一踩锁扣的快穿高阶战靴，双 BOA 独立拉紧脚背与小腿。'],
      ['sbt-burton-ion-boa', 'Ion BOA 极速全能旗舰', 'Stealth Black / Crimson 黑红', '#141518', '#DC2626', '#E5E7EB', 'satin', 'colorblock', 'dual_boa', 4280, 8, ['carving', 'freeride'], ['Tuff Cuff小腿稳固衬套', '热塑Life内胆', '全山顶配标杆'], '无数雪圈老炮儿一生推的 Ion，刚穿下地就很硬朗稳定。'],
      ['sbt-burton-ruler-boa', 'Ruler BOA 国民全能靴', 'Navy / Chalk 藏青白', '#1E3A8A', '#F1F5F9', '#F59E0B', 'matte', 'colorblock', 'dual_boa', 2680, 6, ['all_mountain', 'park'], ['B3防震凝胶跟底', '暖热箔反光层', '极友好包裹'], '性价比与舒适度极高、新手进阶首双必试热门款。'],
      ['sbt-burton-swath-stepon', 'Swath Step On 公园快穿', 'Slate / Amber 岩灰琥珀', '#475569', '#1E293B', '#F59E0B', 'matte', 'solid', 'step_on_cleat', 3180, 5.5, ['park', 'freestyle'], ['Ultraweave无接缝网布', 'Step On快穿轻量', '灵活脚踝'], '比传统皮革靴轻 20%，做公园平花自由不闷脚。'],
      ['sbt-burton-felix-stepon', 'Felix Step On 女子旗舰', 'Moss Olive 森林绿', '#3F4F41', '#1A201A', '#F4F6F8', 'satin', 'solid', 'step_on_cleat', 3280, 7, ['all_mountain', 'carving'], ['女足小腿低口调校', 'Step On一踩锁紧', '热反光保温'], '专为女性脚型与小腿肚打造的暖和快穿鞋王。'],
    ],
  },
  {
    brand: 'ThirtyTwo',
    country: '美国',
    skus: [
      ['sbt-thirtytwo-tm2', 'TM-2 Double BOA Stevens', 'Obsidian / Rust 墨黑铁锈', '#18181B', '#9A3412', '#FFFFFF', 'matte', 'colorblock', 'dual_boa', 2980, 7, ['all_mountain', 'park'], ['Intuition热塑超贴合内胆', '米其林轮胎防滑大底', '中硬全能标杆'], '口碑第一的舒适型米其林鞋底战靴，几乎不用漫长磨合期。'],
      ['sbt-thirtytwo-lashed', 'Lashed Double BOA', 'Alabaster / Black 复古白黑', '#EFEAE0', '#18181B', '#EF4444', 'matte', 'colorblock', 'dual_boa', 2580, 6, ['park', 'freestyle'], ['全球最畅销自由式靴', '3D模压鞋舌', '复古经典黑白'], '全美连续十年街头与公园最受欢迎的中软神靴。'],
      ['sbt-thirtytwo-lashed-lace', 'Lashed 传统系带街头版', 'Caramel / Gum 焦糖生胶', '#9A5B32', '#261C14', '#D97706', 'satin', 'solid', 'classic_lace', 2180, 5.5, ['park', 'freestyle'], ['原生系带细调松紧', '防撞鞋头包胶', '滑板鞋复古外观'], '老派平花滑手坚持使用的传统鞋带精细包裹感。'],
      ['sbt-thirtytwo-mullair', 'Mullair Pro 远征高山靴', 'Slate / Olive 岩橄榄', '#374151', '#3F4F41', '#FACC15', 'matte', 'colorblock', 'dual_boa', 3480, 8.5, ['freeride', 'carving'], ['防水外挡片', '超耐磨Vibram外底', '硬核支撑'], '粉雪远征向导首选高支撑靴。'],
      ['sbt-thirtytwo-zeplin', 'TM-2 Wide 宽楦亚洲脚', 'Stone Charcoal 石炭灰', '#4B5563', '#111827', '#38BDF8', 'matte', 'solid', 'dual_boa', 2980, 7, ['all_mountain', 'freeride'], ['加宽前掌亚洲楦型', '零外侧挤压痛', 'Intuition暖芯'], '彻底拯救亚洲宽脚面高足弓雪友不夹脚的神器。'],
    ],
  },
  {
    brand: 'Vans',
    country: '美国',
    skus: [
      ['sbt-vans-infuse', 'Infuse Snowsurf 混动战靴', 'Black / Gum 曜石焦糖底', '#18181B', '#27272A', '#B47B48', 'matte', 'colorblock', 'classic_lace', 3380, 7.5, ['freeride', 'park'], ['鞋带+侧BOA混合锁定', '可插拔脚踝硬度片', '华夫饼复古外底'], '经典滑板鞋基因与专业单板技术的混血旗舰。'],
      ['sbt-vans-hi-standard-og', 'Hi-Standard OG 经典棋盘靴', 'Checkered Chalk / Black 棋盘奶白', '#F4F1EA', '#111827', '#EF4444', 'matte', 'geometric_art', 'classic_lace', 2080, 5, ['park', 'freestyle'], ['标志性Vans鞋侧条纹', '生胶底抓地感', '街头颜值王'], '一眼看过去就知道这是穿了 Vans 的浓烈美式街头风格。'],
      ['sbt-vans-aura-pro', 'Aura Pro BOA 双旋钮', 'Forest / Gum 墨绿生胶底', '#223B32', '#141518', '#D97706', 'matte', 'solid', 'dual_boa', 2580, 6, ['all_mountain', 'park'], ['V2 UltraCush缓震层', '侧边Instep锁扣防抬跟', '实用百搭'], '彻底稳住脚跟不拔跟的高性价比 BOA 靴。'],
      ['sbt-vans-verse', 'Verse Bryan Iguchi 粉雪靴', 'Sand / Raven 荒漠灰黑', '#A89F91', '#18181B', '#F97316', 'goretex_shell', 'colorblock', 'dual_boa', 3680, 8.5, ['freeride', 'carving'], ['全包裹防风雪拉链闸片', '强抓地冰爪底', '野雪探险级'], '带外层防水防雪罩的强悍高山雪靴。'],
      ['sbt-vans-encore-pro', 'Encore Pro W 双BOA', 'Caramel / Marshmallow 焦糖奶白', '#A46434', '#F4EFE6', '#18181B', 'matte', 'colorblock', 'dual_boa', 2480, 5.5, ['all_mountain', 'park'], ['女款双区快速旋钮', '轻量华夫格止滑底', '复古温柔焦糖'], '焦糖拼接奶白配色温柔耐看，穿着逛小镇也极其轻便。'],
    ],
  },
  {
    brand: 'DEELUXE',
    country: '奥地利',
    skus: [
      ['sbt-deeluxe-empire', 'Empire LARA / CTF 定制内胆', 'Mocha Brown / Black 摩卡黑', '#5C4033', '#18181B', '#F59E0B', 'satin', 'solid', 'speed_lace', 3280, 7.5, ['carving', 'freeride'], ['奥地利热塑定制内胆', 'C3双区快速拉绳', 'D-Tex防水膜'], '雪圈热塑定制第一品牌！热塑 15 分钟彻底还原你的每一根脚骨轮廓。'],
      ['sbt-deeluxe-edge-pro', 'Edge Pro 高速刻滑靴', 'Carbon Slate 碳灰', '#1E293B', '#0F172A', '#EF4444', 'matte', 'carbon_weave', 'dual_boa', 4180, 9, ['carving', 'racing'], ['9/10级超硬后跟支撑板', 'Battle Sole减震大底', '刻滑零泄力'], '单板极限贴地刻滑选手专用高频硬靴。'],
      ['sbt-deeluxe-dna-pro', 'D.N.A. Pro 街头平花软靴', 'Chalk / Neon Violet 奶白紫', '#F1F5F9', '#7E22CE', '#18181B', 'matte', 'colorblock', 'speed_lace', 2680, 4.5, ['park', 'freestyle'], ['超低自重单板平花鞋', 'Jib Tongue软顺鞋舌', '滑板鞋造型'], '平花转动如滑板般随心所欲的当红潮流款。'],
      ['sbt-deeluxe-id', 'ID BOA 亚洲圆楦全能', 'Forest Olive 森林绿', '#3F4E3F', '#1A201A', '#FDE047', 'matte', 'solid', 'dual_boa', 2880, 5.5, ['all_mountain', 'freestyle'], ['Flex Booster可插硬片', '防寒热反射内垫', '高弹耐操'], '连续 15 季畅销全球的轻快热塑经典。'],
      ['sbt-deeluxe-aretha', 'ID LARA BOA 女神款', 'Lavender Chalk 薰衣草沙白', '#C4B5FD', '#EFECE6', '#F59E0B', 'satin', 'colorblock', 'dual_boa', 2780, 5, ['all_mountain', 'park'], ['女足热塑不卡脚背', '高颜值紫奶撞色', '轻量鞋底'], '专为女生研发的超舒适热塑双BOA靴。'],
    ],
  },
  {
    brand: 'Ride',
    country: '美国',
    skus: [
      ['sbt-ride-lasso-pro', 'Lasso Pro 双BOA防抬跟', 'Midnight Black / Gum 极黑生胶', '#18181B', '#27272A', '#B47B48', 'matte', 'solid', 'dual_boa', 2980, 8, ['freeride', 'carving'], ['Tongue Tied把脚跟死死锚在鞋尾', '米其林大底', '宽楦版可选'], '独家斜绕脚踝锁止拉索，告别任何踮脚跟烦恼。'],
      ['sbt-ride-insano', 'Insano 极限9.5硬靴', 'Stealth Slate 钛钢灰', '#272C35', '#0F172A', '#EF4444', 'metallic', 'carbon_weave', 'dual_boa', 3680, 9.5, ['carving', 'racing'], ['业界天花板级别超硬鞋舌', '碳纤维鞋壳强化', '高速立刃刀锋'], '最硬核单板双 BOA 战靴之一，稳抗暴走级雪况。'],
      ['sbt-ride-anthem', 'Anthem 入门全能单BOA', 'Sandstone Clay 沙泥棕', '#B89F86', '#292524', '#FFFFFF', 'matte', 'solid', 'dual_boa', 1880, 5, ['all_mountain', 'park'], ['Intuition Plush舒适绒', '轻量单旋钮快穿', '温和易上手'], '轻柔舒适不磨脚踝，性价比首选。'],
      ['sbt-ride-cadence', 'Cadence 女子硬核双BOA', 'Deep Burgundy 深勃艮第红', '#6D1D3A', '#1F0A12', '#F8FAFC', 'satin', 'solid', 'dual_boa', 2980, 7.5, ['carving', 'all_mountain'], ['女士版Lasso Pro同级配置', '米其林止滑纹', '极佳脚踝锁止'], '兼顾深邃葡萄酒红颜值与硬核高阶滑行。'],
    ],
  },
  {
    brand: 'K2',
    country: '美国',
    skus: [
      ['sbt-k2-maysis', 'Maysis 亚洲第一销量神靴', 'Espresso / Black 浓缩棕黑', '#4B3629', '#141518', '#F59E0B', 'matte', 'colorblock', 'dual_boa', 2880, 7, ['all_mountain', 'freeride'], ['Conda BOA专门勒住脚踝跟腱', 'Intuition防臭泡棉', '极其贴合亚洲脚'], '以全球销量榜首闻名，侧边 Conda BOA 把脚跟锁得丝丝入扣。'],
      ['sbt-k2-thraxis', 'Thraxis 三旋钮旗舰', 'Carbon Obsidian 暗夜黑', '#111827', '#374151', '#38BDF8', 'metallic', 'solid', 'dual_boa', 3780, 9, ['carving', 'freeride'], ['业界罕见三BOA独立分区锁定', 'Endo超长寿命骨架', '高山稳控'], '分别控制鞋面、内胆Conda与胫骨三区锁紧。'],
      ['sbt-k2-boundary', 'Boundary 舒适畅滑', 'Slate Olive 石青绿', '#4A554E', '#1E293B', '#FACC15', 'matte', 'solid', 'dual_boa', 2580, 6, ['all_mountain', 'freestyle'], ['HDR高耐磨橡胶面', '极软内垫不压足背', '双区快调'], '脚背偏高玩家极度友善的宽容靴型。'],
      ['sbt-k2-contour', 'Contour 女子旗舰全山', 'Cream / Slate 奶白石青', '#EFECE6', '#475569', '#F43F5E', 'satin', 'colorblock', 'dual_boa', 2880, 7, ['all_mountain', 'carving'], ['女款Conda BOA不掉跟', '防滑冰抓底', '温润奶油拼色'], '雪道与颜值兼具的高口碑女靴。'],
    ],
  },
  {
    brand: 'DC',
    country: '美国',
    skus: [
      ['sbt-dc-judge', 'Judge Step On BOA', 'Olive Night / Gum 军绿生胶', '#3F4F3C', '#18181B', '#B47B48', 'matte', 'solid', 'step_on_cleat', 3180, 6.5, ['park', 'all_mountain'], ['DC x Step On联合快穿', 'Vibram强抓取橡胶', 'Aerotech防潮气孔'], '既有复古 DC 滑板厚鞋舌轮廓，又能直接踩入 Burton Step On。'],
      ['sbt-dc-control', 'Control BOA 公园潮靴', 'White / Red / Black 经典白红', '#F8FAFC', '#DC2626', '#18181B', 'satin', 'racing_stripe', 'dual_boa', 2380, 5.5, ['park', 'freestyle'], ['超轻Unilite波浪白底', '双区BOA快穿', '滑板文化图腾'], '经典 DC 白红黑涂装，踩着平花极其醒目。'],
      ['sbt-dc-travis', 'Travis Rice BOA 高山靴', 'Navy / Gold 深蓝金色', '#1E3A8A', '#0F172A', '#EAB308', 'goretex_shell', 'colorblock', 'dual_boa', 3480, 8.5, ['freeride', 'all_mountain'], ['Stormproof全密封拉链防进雪', '双区BOA', '高山绝缘垫'], '专门为穿涉齐膝深粉雪防水而造。'],
      ['sbt-dc-phase-pro', 'Phase Pro', 'Black / Neon Mint 黑绿', '#18181B', '#27272A', '#34D399', 'matte', 'solid', 'dual_boa', 2180, 5, ['park', 'freestyle'], ['超轻EVA缓震', '街头感极简外观', '入手无压力'], '性价比出众且自重很轻的街头入门鞋。'],
    ],
  },
  {
    brand: 'Salomon',
    country: '法国',
    skus: [
      ['sbt-salomon-dialogue', 'Dialogue Dual BOA 宽楦全能', 'Deep Teal / Black 墨青', '#164E63', '#111827', '#F97316', 'matte', 'solid', 'dual_boa', 2780, 6, ['park', 'all_mountain'], ['精准渐进弯曲护壳', 'WIDE宽脚可选', 'Fit To Ride紧凑短外长'], '同码数外靴体长缩减 10%，大幅减少立刃时鞋尖磨雪风险。'],
      ['sbt-salomon-echo', 'Echo Dual BOA 全山旗舰', 'Dark Earth / Black 焦土大地', '#574C41', '#18181B', '#38BDF8', 'goretex_shell', 'colorblock', 'dual_boa', 3480, 8, ['freeride', 'carving'], ['天然无毒回收大底', '环保软木内垫', '高硬度侧翼'], '环保材质却丝毫不损支撑刚度的全山扛把子。'],
      ['sbt-salomon-launch-boa', 'Launch BOA SJ 街头首选', 'Ice Grey / Flame 灰橘', '#94A3B8', '#1E293B', '#F97316', 'matte', 'colorblock', 'dual_boa', 2480, 5, ['park', 'freestyle'], ['STR8JKT脚踝独立防掉跟绑带', '高弹性', '街头平花热款'], 'Salomon 专利内外双绕 STR8JKT 系统把脚背压得舒舒服服。'],
      ['sbt-salomon-ivy-boa', 'Ivy BOA SJ 女子爆款', 'Cream Oat / Rose 燕麦玫瑰', '#EFECE6', '#BE123C', '#1F2937', 'satin', 'colorblock', 'dual_boa', 2480, 5.5, ['all_mountain', 'park'], ['STR8JKT女神不磨腿绑定', '超级保暖羊毛衬', '绝美燕麦奶配'], '崇礼女雪友保有率最高的神仙颜值鞋之一。'],
    ],
  },
  {
    brand: 'Nitro',
    country: '美国',
    skus: [
      ['sbt-nitro-team-tls', 'Team TLS 经典快速抽拉', 'Charcoal / Ochre 炭灰橘标', '#27272A', '#18181B', '#F59E0B', 'matte', 'solid', 'speed_lace', 2780, 7.5, ['all_mountain', 'freestyle'], ['Nitro TLS双区免缠抽拉绳', 'Therm-IC电加热预留槽', 'Bail Out一键松鞋'], '双抽拉抽绳一拽即紧，下缆车一提拉环瞬间放松休息。'],
      ['sbt-nitro-capital', 'Capital TLS 顶级重甲靴', 'Stealth Slate / Crimson 碳红', '#141518', '#991B1B', '#E2E8F0', 'metallic', 'carbon_weave', 'speed_lace', 3780, 9, ['carving', 'freeride'], ['AIR全掌气垫', '可插拔外护翼调硬度', '防水反光层'], '脚底藏了全掌空气气垫的黑科技高分子战靴。'],
      ['sbt-nitro-tangent-boa', 'Sentinel BOA 舒适入门', 'Forest Black / Gold 黑金', '#1E2922', '#111827', '#EAB308', 'matte', 'solid', 'dual_boa', 2180, 5, ['all_mountain', 'park'], ['Cloud 5轻量保暖芯', 'Re/Lace鞋内不脱外鞋紧拉', '易穿脱'], '戴手套也能轻松穿脱调整松紧的实用派。'],
      ['sbt-nitro-crown-tls', 'Crown TLS 女款气质靴', 'Ice Mist / Rose 冰雾玫瑰', '#E2E8F0', '#E11D48', '#1E293B', 'satin', 'colorblock', 'speed_lace', 2680, 6, ['all_mountain', 'freestyle'], ['AIR鞋跟减震气囊', 'Women Cloud 6内胆', '不冻脚温控'], '寒风吹不透的柔暖加绒女士快拉靴。'],
    ],
  },
  {
    brand: 'Nidecker',
    country: '瑞士',
    skus: [
      ['sbt-nidecker-kita-apx', 'Kita APX 大山极速靴', 'Obsidian / Gold 钛金黑', '#121316', '#334155', '#D4AF37', 'metallic', 'carbon_weave', 'dual_boa', 3480, 8.5, ['freeride', 'carving'], ['全鞋防水一体注塑壳体', 'Vibram Icetrek冰面底', 'Supermatic最佳搭档'], '全防水塑胶外甲，穿插固定器卡扣时完全不磨损外皮。'],
      ['sbt-nidecker-altai', 'Altai 阿勒泰双BOA全能', 'Chalk White / Sand 奶白沙', '#F3F4F6', '#A89F91', '#18181B', 'matte', 'colorblock', 'dual_boa', 2480, 6.5, ['all_mountain', 'carving'], ['不对称贴合鞋面设计', '不夹痛脚踝骨', '高颜值极简'], '以阿勒泰雪山命名的瑞士高颜值极简白灰款。'],
      ['sbt-nidecker-index', 'Index 冰爪重甲快穿', 'Deep Charcoal 深铅灰', '#27272A', '#111827', '#F97316', 'goretex_shell', 'solid', 'dual_boa', 3780, 9, ['freeride', 'all_mountain'], ['前脚掌橡胶防撞盾', '防雪高腰筒拉链', '硬核野雪'], '适合严酷山地徒步爬山的旗舰靴。'],
      ['sbt-nidecker-cascade-w', 'Cascade W 女子轻暖', 'Sage Mist 雾松绿', '#8DA399', '#272E2A', '#FFFFFF', 'matte', 'solid', 'dual_boa', 2280, 5.5, ['all_mountain', 'park'], ['轻盈柔顺一体外底', '3D护踝海绵', '清新松绿'], '颜值清新、温和不挤脚的高实用选择。'],
    ],
  },
  {
    brand: 'Northwave',
    country: '意大利',
    skus: [
      ['sbt-northwave-domain', 'Domain 2 Spin 意大利雕王靴', 'Titanium Olive 钛橄榄', '#465245', '#18181B', '#F97316', 'matte', 'colorblock', 'dual_boa', 3280, 8.5, ['carving', 'freeride'], ['意大利硬汉支撑感', '360°环绕防滑拉锁', 'Vibram防滑外底'], '欧洲平花和极速卡宾玩家极其迷恋的高支撑意式名靴。'],
      ['sbt-northwave-decade-pro', 'Decade Pro 经典全山', 'Stealth Black / Crimson 黑红', '#141518', '#DC2626', '#FFFFFF', 'satin', 'solid', 'speed_lace', 2780, 7.5, ['all_mountain', 'carving'], ['SuperLace极速拉锁', '防跟移540锁止', '30年迭代神作'], '拉紧一根线就能像虎钳般咬住脚背的高效率之靴。'],
      ['sbt-northwave-edge-hybrid', 'Edge Hybrid 混合街头', 'Chalk / Sky Blue 冰白蓝', '#F1F5F9', '#0EA5E9', '#1E293B', 'matte', 'colorblock', 'dual_boa', 2480, 6, ['park', 'freestyle'], ['SPIN旋钮+系带混血', '双密度避震底', '时尚干练'], '意大利街头审美配扎实的双密度跳台减震垫。'],
      ['sbt-northwave-devine', 'Devine SLS 女士全能', 'Pearl Taupe 珍珠奶茶棕', '#C4B3A2', '#3F342A', '#FFFFFF', 'satin', 'solid', 'speed_lace', 2480, 6.5, ['all_mountain', 'carving'], ['轻量女款鞋底', 'SuperLace一秒系紧', '高级奶棕'], '显脚小、配任意雪裤都很时髦的温柔奶茶色雪靴。'],
    ],
  },
  {
    brand: 'Bataleon',
    country: '荷兰',
    skus: [
      ['sbt-bataleon-acid', 'Acid BOA 高端刻滑', 'Obsidian / Neon Lime 曜石荧光', '#14161A', '#27272A', '#84CC16', 'metallic', 'carbon_weave', 'dual_boa', 3280, 8, ['carving', 'freeride'], ['热塑碳骨架外底', '无缝TPU焊接鞋面', '高能吸睛绿'], '无缝熔接科技外层，一点都不怕融雪泥水渗缝。'],
      ['sbt-bataleon-salsa', 'Salsa BOA Team 公园全能', 'Chalk / Gold 冰白金', '#EFECE6', '#D4AF37', '#18181B', 'satin', 'colorblock', 'dual_boa', 2680, 6.5, ['park', 'all_mountain'], ['3D模压后跟防塌', 'EVA橡胶复合抓地', '双BOA极简白'], '简洁大气、上脚轻快的荷兰全能主力鞋。'],
      ['sbt-bataleon-mosh', 'Mosh BOA 街头软滑', 'Burgundy / Tan 酒红棕', '#6D1D3A', '#B47B48', '#F8FAFC', 'matte', 'colorblock', 'dual_boa', 2380, 5, ['park', 'freestyle'], ['街头滑手宽松脚感', '柔和弯曲回弹', '极佳吸能'], '玩平花和雪场大包毫无压力。'],
      ['sbt-bataleon-aurora-w', 'Aurora W BOA 女子舒适', 'Mist Lilac 雾光淡紫', '#C4B5FD', '#1E1B4B', '#FFFFFF', 'matte', 'solid', 'dual_boa', 2480, 5.5, ['all_mountain', 'park'], ['女款舒适加厚绒', '无缝防水鞋头', '高颜值梦幻'], '温柔雾光紫加上轻松双 BOA 收紧。'],
    ],
  },
];

const snowboardBoots = expandBrandGroups(sbBootGroups, (g, s) =>
  makeHardware({
    id: s[0],
    brand: g.brand,
    brandCountry: g.country,
    model: s[1],
    category: 'snowboard_boots',
    discipline: 'snowboard',
    colorwayName: s[2],
    primaryColor: s[3],
    secondaryColor: s[4],
    accentColor: s[5],
    finish: s[6],
    pattern: s[7],
    silhouette: s[8],
    price: s[9],
    flexRating: s[10],
    terrainStyle: s[11],
    craftDetails: s[12],
    description: s[13],
    sizes: SIZES.bootsSb,
  })
);

// ============================================================================
// 8. SKIS — 13 Brands × 4 = 52 SKUs
// Preserved IDs: sk-atomic-redster-g9, sk-salomon-qst98, sk-head-supershape, sk-faction-prodigy2
// ============================================================================
const skiGroups = [
  {
    brand: 'Atomic',
    country: '奥地利',
    skus: [
      ['sk-atomic-redster-g9', 'Redster G9 Revoshock S', 'Racing Red / Carbon 竞赛红碳', '#D9261C', '#18181B', '#FFFFFF', 'glossy', 'racing_stripe', 'race_slalom', 9200, 9, ['racing', 'carving'], ['Revoshock弹簧钢减震模块', '双层钛合金Ti板芯', '68mm窄腰刻刀'], '世界杯大回转技术下放！搭载 Revoshock 弹簧钢消震片，冰面刻滑如轨道列车般贴服。'],
      ['sk-atomic-redster-s9', 'Redster S9 Revoshock 回转', 'Crimson / Matte Black 回转红黑', '#B91C1C', '#111827', '#FACC15', 'glossy', 'chevron_alpine', 'race_slalom', 8800, 9, ['racing', 'carving'], ['12.5m短半径闪电回转', 'Revoshock消震', '极速立刃'], '崇礼中高级陡坡高速搓小弯与连续卡宾的超高速手术刀。'],
      ['sk-atomic-bent-100', 'Bent 100 全地域粉雪双翘', 'Sage Birch / Art 艺术家雪松', '#5D7A6E', '#1F2937', '#F97316', 'matte', 'topographic', 'twin_tip_park', 5800, 6.5, ['freestyle', 'freeride'], ['HRZN 3D船型全山头', '艺术家手绘板面', '双翘倒滑可跳台'], 'Chris Benchetler 操刀的高颜值全山双翘板，道内卡宾与公园雪道全能王。'],
      ['sk-atomic-maverick-95', 'Maverick 95 Ti 全地域全能', 'Graphite Teal 钛青石', '#334155', '#0D9488', '#FFFFFF', 'satin', 'colorblock', 'all_mountain', 6400, 7.5, ['all_mountain', 'carving'], ['OMatic钛木轻芯', '95mm全能腰宽', '早雪烂雪全吃'], '一板滑遍崇礼硬机压道与午后搓雪烂雪。'],
    ],
  },
  {
    brand: 'Salomon',
    country: '法国',
    skus: [
      ['sk-salomon-qst98', 'QST 98 全地域野雪粉雪', 'Alpine Pine / Sunset Orange 森林橘', '#1E3F3B', '#F97316', '#E2E8F0', 'matte', 'topographic', 'powder_fat', 5600, 7, ['freeride', 'all_mountain'], ['软木水杉减震尖(Cork Damplifier)', 'C/FX亚麻碳纤维编织', '98mm宽腰顺滑'], '兼顾粉雪漂浮与雪道刻滑的法系明星全地域双板，森林墨绿拼落日橙极有高级感。'],
      ['sk-salomon-smax-12', 'S/Max 12 道内极速雕刻', 'Obsidian / Cobalt 黑蓝竞速', '#141518', '#2563EB', '#F8FAFC', 'glossy', 'racing_stripe', 'race_slalom', 6800, 8, ['carving', 'all_mountain'], ['Edge Amplifier GS发力槽', '双层钛板加压', '72mm全能快刃'], '大幅降低立刃体力损耗，让中阶双板玩家一秒感受双脚同时咬进雪道的快感。'],
      ['sk-salomon-stance-90', 'Stance 90', 'Metallic Copper / Slate 铜黑', '#B45309', '#1E293B', '#FFFFFF', 'metallic', 'colorblock', 'all_mountain', 5400, 7.5, ['all_mountain', 'carving'], ['双Ti窗口减重碳骨架', '长途巡航超稳', '耐高速颤振'], '偏重速度感与稳态的铁汉型全能全山双板。'],
      ['sk-salomon-dept-2', 'Depart 1.0 双板公园双翘', 'Ice Chalk / Neon Blue 冰白蓝', '#F1F5F9', '#0EA5E9', '#18181B', 'glossy', 'geometric_art', 'twin_tip_park', 5200, 6, ['park', 'freestyle'], ['厚刃钢防杆磕', '对称微翘双头', '轻量高弹'], '充满新鲜设计感与公园涂鸦审美的新世代自由式双板。'],
    ],
  },
  {
    brand: 'HEAD',
    country: '奥地利',
    skus: [
      ['sk-head-supershape', 'Supershape e-Speed 石墨烯', 'Speed Graphite / Volt Green 荧光绿', '#1E2022', '#C5E828', '#FFFFFF', 'satin', 'racing_stripe', 'race_slalom', 7900, 8.5, ['carving', 'racing'], ['EMC主动电子压电消震', '诺贝尔石墨烯超轻芯', '68mm全速雕刻'], '搭载诺贝尔石墨烯与主动电子消震科技，压雪道极速大弯天花板级武器。'],
      ['sk-head-worldcup-rebels', 'Worldcup Rebels e-Race Pro', 'Pure Speed White / Volt 白绿', '#F8FAFC', '#C5E828', '#111827', 'glossy', 'racing_stripe', 'race_slalom', 9500, 9.5, ['racing', 'carving'], ['正统赛事竞赛级平底', 'EMC主动电消震', '白色涂装冠军板'], '纯白涂装配荧光绿赛事标，气场威严的奥地利旗门王。'],
      ['sk-head-kore-93', 'KORE 93 极轻碳晶野雪', 'Matte Slate Olive 哑灰青', '#3F4D47', '#18181B', '#EAB308', 'matte', 'carbon_weave', 'all_mountain', 6200, 8, ['freeride', 'all_mountain'], ['Karuba轻木+Koroyd+石墨烯', '省去重金属却超刚硬', '极轻挥重'], '比同宽金属板轻 20% 却完全不发飘的道外神板。'],
      ['sk-head-oblivion-94', 'Oblivion 94 公园双翘', 'Chalk / Neon Coral 奶白珊瑚', '#EFECE6', '#F43F5E', '#1E293B', 'glossy', 'geometric_art', 'twin_tip_park', 4900, 6, ['park', 'freestyle'], ['抗砸加厚顶边', '流畅对称双翘', '木芯韧性强'], '公园 U 型池与大型跳台稳落地的自由式之盾。'],
    ],
  },
  {
    brand: 'Faction',
    country: '瑞士',
    skus: [
      ['sk-faction-prodigy2', 'Prodigy 2 公园全能渐变版', 'Sunset Aurora / Gradient 日落霓虹', '#F472B6', '#FDE047', '#3B82F6', 'glossy', 'gradient_aurora', 'twin_tip_park', 5400, 6, ['park', 'freestyle'], ['谷爱凌同源设计团队', '抗撞Surf Zones双翘', '杨木韧性芯'], '雪圈最高颜值双板！梦幻晚霞渐变涂装加上灵动跳台回弹，崇礼出片绝佳搭配。'],
      ['sk-faction-prodigy1', 'Prodigy 1 街头平花', 'Glacier Mint / Lavender 薄荷紫', '#34D399', '#8B5CF6', '#18181B', 'glossy', 'geometric_art', 'twin_tip_park', 4900, 5.5, ['park', 'freestyle'], ['88mm黄金公园窄腰', '快速切铁杠与转体', '奥地利环保工厂造'], '更轻盈灵活的街头风格双板，旋转挥重小得惊人。'],
      ['sk-faction-dancer-2', 'Dancer 2 双钛金全山', 'Crimson / Matte Navy 深红蓝', '#DC2626', '#1E293B', '#F8FAFC', 'satin', 'chevron_alpine', 'all_mountain', 6200, 7.5, ['all_mountain', 'carving'], ['双层极薄Ti金属片', '96mm稳滑全山', '亮红涂装酷炫'], '既有双板公园优雅板面又有钛合金稳重高速巡航质感。'],
      ['sk-faction-la-machine', 'La Machine 3 Mega 野雪', 'Ochre Birch / Black 赭石山野', '#CA8A04', '#18181B', '#FFFFFF', 'matte', 'topographic', 'powder_fat', 6400, 6.5, ['freeride', 'all_mountain'], ['全长碳纤超轻109mm腰宽', '大起翘Rocker', '如履平地压深雪'], '极具瑞士独立厂牌审美的大腰野雪机器。'],
    ],
  },
  {
    brand: 'Völkl',
    country: '德国',
    skus: [
      ['sk-volkl-racetiger-sl', 'Racetiger SL 竞赛虎回转', 'Neon Orange / Obsidian 烈焰虎', '#FF4D00', '#18181B', '#FACC15', 'glossy', 'racing_stripe', 'race_slalom', 8900, 9, ['racing', 'carving'], ['Tailored Carbon Tips精准编织碳头', '3D.Glass强扭转刚度', '一脚秒入弯'], '德国传奇“老虎”回转王！弯前入雪如吸铁石般瞬间拉出锐利弧度。'],
      ['sk-volkl-peregrine-82', 'Peregrine 82 游隼全地形', 'Stealth Black / Crimson 黑红游隼', '#141518', '#DC2626', '#E5E7EB', 'metallic', 'chevron_alpine', 'all_mountain', 7400, 8, ['carving', 'all_mountain'], ['3段复合侧切半径', '精准碳编织头部', '大小弯自由切换'], '三条半径刻在一条边刃上：微斜滑大弯、深立刃秒变小回转。'],
      ['sk-volkl-m7-mantra', 'M7 Mantra 魔咒全能传奇', 'Pine Slate / Ochre 松青金色', '#2C3E35', '#D97706', '#F8FAFC', 'matte', 'topographic', 'all_mountain', 6600, 8.5, ['all_mountain', 'freeride'], ['Tailored Titanal Frame钛合金框架', '96mm铁血稳态', '德系工业美学'], '硬派男双板全地域图腾，乱雪雪包碾压过去如履平地。'],
      ['sk-volkl-revolt-96', 'Revolt 96 街头涂鸦双翘', 'Art Neon / Black 涂鸦电光', '#18181B', '#38BDF8', '#F43F5E', 'glossy', 'geometric_art', 'twin_tip_park', 4800, 6, ['park', 'freestyle'], ['每年联名街头艺术家绘图', '经典公园铁架板', '对称重心'], '板面犹如艺术画作的自由式常胜板。'],
    ],
  },
  {
    brand: 'Rossignol',
    country: '法国',
    skus: [
      ['sk-rossignol-hero-st', 'Hero Elite ST Ti 金鸡回转', 'Racing Crimson / Slate 红鸡标', '#E11D48', '#1E293B', '#FFFFFF', 'glossy', 'racing_stripe', 'race_slalom', 7600, 8.5, ['carving', 'racing'], ['LCT中央抗扭控制条', 'V-Titanal强支撑', '68mm闪电短弯'], '法国国宝金鸡竞技系列，中央 LCT 龙骨消除换刃回弹余震。'],
      ['sk-rossignol-forza-70', 'Forza 70° Ti 大倾角雕刻', 'Obsidian / Neon Cyan 黑青', '#111827', '#06B6D4', '#F97316', 'metallic', 'chevron_alpine', 'race_slalom', 7200, 8.5, ['carving', 'all_mountain'], ['加宽铲头与超大板身侧切', '70°贴雪倾角专用', 'LCT控稳'], '专为了让普通全山选手也能放胆倾倒到 70 度手摸雪面设计。'],
      ['sk-rossignol-sender-94', 'Sender 94 Ti 全能野雪', 'Sandstone / Olive 沙丘松绿', '#B5A894', '#36453A', '#F59E0B', 'matte', 'topographic', 'all_mountain', 5800, 7.5, ['freeride', 'all_mountain'], ['Air Tip蜂窝减重头', '顺滑压碎乱雪', '法式优雅配色'], '前板头掏空蜂窝蜂胶结构，转头极其省力轻盈。'],
      ['sk-rossignol-blackops-98', 'Sender Soul / Blackops 98', 'Slate Matte / Amber 炭黄', '#272C35', '#F59E0B', '#FFFFFF', 'matte', 'colorblock', 'twin_tip_park', 5600, 7, ['freestyle', 'freeride'], ['自由式+野雪混血', '双Ti高回弹', '耐用ABS'], '又能飞崖又能进公园的法式狠货。'],
    ],
  },
  {
    brand: 'Blizzard',
    country: '奥地利',
    skus: [
      ['sk-blizzard-thunderbird-r15', 'Thunderbird R15 雷鸟雕刻', 'Cobalt Metallic / Gold 雷鸟蓝金', '#1E40AF', '#0F172A', '#D97706', 'metallic', 'racing_stripe', 'race_slalom', 7800, 8.5, ['carving', 'racing'], ['TrueBlend全能渐变木芯', 'Active Carbon Armor甲', '76mm道内王'], '通过数十根不同密度木条精确调校软硬梯度，如丝般精准。'],
      ['sk-blizzard-rustler-10', 'Rustler 10 野雪自由王', 'Deep Teal / Ochre 深海金', '#134E4A', '#F59E0B', '#F8FAFC', 'matte', 'topographic', 'powder_fat', 6200, 7.5, ['freeride', 'all_mountain'], ['FluxForm分区镂空钛框架', '既能冲陡雪也能俏皮跳转', '人气满分'], '欧美各大滑雪杂志连续多年满分推荐的 102mm 全地域野雪神器。'],
      ['sk-blizzard-anomaly-88', 'Anomaly 88 全山稳健', 'Stealth Slate / Crimson 钛灰红', '#334155', '#DC2626', '#FFFFFF', 'satin', 'colorblock', 'all_mountain', 6000, 8, ['all_mountain', 'carving'], ['全山新旗舰接班Brahma', '硬雪啃咬力拉满', '稳控崇礼风雪冰面'], '专为抓硬雪、刮冰面打造的铁腕全能双板。'],
      ['sk-blizzard-hustle-10', 'Black Pearl 88 / Sheeva', 'Midnight Violet 极夜紫', '#4C1D95', '#0F172A', '#38BDF8', 'satin', 'gradient_aurora', 'all_mountain', 5400, 6.5, ['all_mountain', 'carving'], ['TrueBlend女子定制木芯', '连续7年全美销量第1女双', '不耗大腿'], '女士全地域口碑神板，既柔和不颠腿，速度拉高后又不发晃。'],
    ],
  },
  {
    brand: 'Nordica',
    country: '意大利',
    skus: [
      ['sk-nordica-spitfire-dc', 'Dobermann Spitfire DC 74 Pro', 'Crimson Black / Gold 红黑杜宾', '#DC2626', '#18181B', '#FACC15', 'glossy', 'racing_stripe', 'race_slalom', 7900, 8.5, ['carving', 'racing'], ['Double Core脉冲橡胶核心', '多半径切换自如', '74mm强咬刃'], '意大利名门杜宾犬家族！两块木芯之间夹一层弹力阻尼橡胶消震极佳。'],
      ['sk-nordica-enforcer-94', 'Enforcer 94 执法者传奇', 'Anthracite / Red 炭灰血红', '#27272A', '#B91C1C', '#FFFFFF', 'matte', 'colorblock', 'all_mountain', 6400, 8, ['all_mountain', 'freeride'], ['Pulse Core脉冲消震双钛', '雪圈常青“万金油”', '切冰破乱雪全胜'], '不知道选什么双板选它绝对不出错的高稳态霸主。'],
      ['sk-nordica-unleashed-98', 'Unleashed 98 自由大宽板', 'Ice Blue / Slate 冰川蓝', '#0EA5E9', '#1E293B', '#FDE047', 'satin', 'geometric_art', 'twin_tip_park', 5800, 7, ['freestyle', 'freeride'], ['单钛合金赋能全双翘', '踩雪腾空如履平地', '涂装现代'], '给双板公园自由式加上钛合金稳态的狂野板。'],
      ['sk-nordica-santa-ana', 'Santa Ana 88 女子经典', 'Teal Rose / Cream 青玫瑰', '#0D9488', '#F43F5E', '#F8FAFC', 'satin', 'topographic', 'all_mountain', 5600, 6.5, ['all_mountain', 'carving'], ['和Enforcer同源女款旗舰', '更轻的碳底', '极优雅渐变'], '女子双板大神圈里点名率极高的全地域优雅之作。'],
    ],
  },
  {
    brand: 'K2',
    country: '美国',
    skus: [
      ['sk-k2-reckoner-102', 'Reckoner 102 自由大玩具', 'Neon Sunset / Carbon 黑橙紫', '#18181B', '#F97316', '#A855F7', 'matte', 'geometric_art', 'twin_tip_park', 5200, 6, ['freestyle', 'freeride'], ['碳纤X型双向加强条(Spectral Braid)', '松软玩趣但跳台稳', '双翘造型'], '通过编织纤维夹角控制板头尾扭转柔韧，好玩不发死。'],
      ['sk-k2-mindbender-99ti', 'Mindbender 99Ti 折心全山', 'Forest Moss / Amber 苔藓琥珀', '#2E4034', '#F59E0B', '#FFFFFF', 'satin', 'chevron_alpine', 'all_mountain', 6000, 8, ['freeride', 'carving'], ['Y-Beam Y型金属分布片', '前部咬雪后尾好漂移', '全山强将'], '金属仅延展到前边刃保证咬雪力，尾端分叉带来流畅漂移感。'],
      ['sk-k2-disruption-mti', 'Disruption MTi 全速轨道', 'Graphite / Crimson 极速钛灰', '#1F2937', '#EF4444', '#E5E7EB', 'metallic', 'racing_stripe', 'race_slalom', 6800, 8.5, ['carving', 'racing'], ['Dark Matter碳黑阻尼垫', '零抖动贴冰行', '74mm强切'], '加装宇宙暗物质材质般的高吸能边头块。'],
      ['sk-k2-omen-team', 'Omen Team 公园全能', 'Chalk / Electric Lime 粉笔绿', '#F4F4F5', '#84CC16', '#18181B', 'glossy', 'geometric_art', 'twin_tip_park', 4600, 6.5, ['park', 'freestyle'], ['抗猛撞碳纤强化脚底', '轻量敏捷', '新锐公园版'], '专注 U 池和街头铁杆的大胆潮色板。'],
    ],
  },
  {
    brand: 'Armada',
    country: '美国',
    skus: [
      ['sk-armada-arv-96', 'ARV 96 双板自由式神板', 'Chalk / Ochre / Ink 水墨白橘', '#F4F1EA', '#EA580C', '#18181B', 'glossy', 'geometric_art', 'twin_tip_park', 5400, 6.5, ['park', 'freestyle'], ['Smear Tech 3D斜切板尖', '超厚2.5mm抗撞边刃', '自由式图腾'], '双板自由式领域的 Burton Custom，进公园必认识 ARV 家族。'],
      ['sk-armada-edollo', 'Edollo Henrik 签名款', 'Gold Foil / Matte Slate 黑金涂鸦', '#141518', '#D4AF37', '#38BDF8', 'metallic', 'geometric_art', 'twin_tip_park', 5600, 5, ['park', 'freestyle'], ['软端鼻好搓奶油平花(Butter)', '冬奥大神同款', '街头感炸裂'], '最适合玩双板平花点板（Butter）和旋转起跳的梦幻板。'],
      ['sk-armada-declivity-92', 'Declivity 92 Ti 锐利全能', 'Deep Burgundy / Carbon 酒红黑', '#6D1D3A', '#111827', '#F8FAFC', 'satin', 'racing_stripe', 'all_mountain', 6200, 7.5, ['all_mountain', 'carving'], ['全长超稳Titanal加AR100边墙', '低调深红极质感', '刻滑同样猛'], '外表温柔却藏着高速全金属强心的大黑马。'],
      ['sk-armada-whitewalker', 'JJ UL / Whitewalker 116 轻粉', 'Arctic White / Cyan 冰川极光白', '#F8FAFC', '#06B6D4', '#1E293B', 'matte', 'topographic', 'powder_fat', 6900, 6.5, ['freeride', 'freestyle'], ['3D圆弧削尖不插雪', '极轻野雪跳台', 'Sammy大神同款'], '白如冰原却无比狂野的 116mm 超宽双板粉雪大船。'],
    ],
  },
  {
    brand: 'Black Crows',
    country: '法国',
    skus: [
      ['sk-bc-mirus-cor', 'Mirus Cor 燕尾创意神板', 'Neon Coral / Slate 极艳珊瑚粉', '#FF4F4F', '#18181B', '#FFFFFF', 'glossy', 'chevron_alpine', 'twin_tip_park', 7600, 7, ['carving', 'freestyle'], ['燕尾分叉尾翼+短13m半径', '双板平花+刻滑跨界奇才', '法国霞慕尼设计'], '双板界最火最帅的网红图腾！分叉燕尾加极小半径，玩平花切弯无敌帅。'],
      ['sk-bc-camox', 'Camox 自由全能乌鸦', 'Cobalt Orange / Chalk 蓝橘斜纹', '#1D4ED8', '#F97316', '#F8FAFC', 'matte', 'chevron_alpine', 'all_mountain', 6200, 6.5, ['all_mountain', 'freestyle'], ['97mm全山黄金比例', '灵动弹跳板身', '经典斜V标识'], '几乎满足霞慕尼高山日常 90% 场景的一双搞定板。'],
      ['sk-bc-octo', 'Octo 轻盈公路雕刀', 'Mint Cyan / Olive 黑青斜纹', '#2DD4BF', '#27302A', '#FFFFFF', 'satin', 'chevron_alpine', 'race_slalom', 6800, 7.5, ['carving', 'all_mountain'], ['14m紧密卡宾曲线', '轻量无钛高弹木芯', '高辨识潮涂'], '把公路自行车般灵动的卡宾美感注入法系极简斜条。'],
      ['sk-bc-anima', 'Anima 大山狂鸦粉雪', 'Obsidian / Neon Pink 黑粉', '#111827', '#EC4899', '#FACC15', 'matte', 'chevron_alpine', 'powder_fat', 7200, 8, ['freeride', 'all_mountain'], ['115mm宽体狂暴稳态', '碳凯夫拉加固', '极具艺术品味'], '在野雪道外飞坡疾驰的黑粉配色高级雪板。'],
    ],
  },
  {
    brand: 'Stöckli',
    country: '瑞士',
    skus: [
      ['sk-stockli-laser-sc', 'Laser SC 瑞士手工巅峰', 'Metallic Gunmetal / Red 枪灰红', '#3F444E', '#18181B', '#DC2626', 'metallic', 'solid', 'race_slalom', 14800, 8.5, ['carving', 'racing'], ['瑞士原厂手工锻造', '橡胶+钛夹层极致顺滑', '丝绸般雪感'], '双板界的劳斯莱斯！瑞士纯手工精磨，贴雪如丝绒般静音丝滑。'],
      ['sk-stockli-laser-wrt', 'Laser WRT Pro 旗舰竞技', 'Onyx Carbon / Crimson 曜石碳红', '#111827', '#B91C1C', '#EAB308', 'metallic', 'carbon_weave', 'race_slalom', 16800, 9.5, ['racing', 'carving'], ['Odermatt冠军灵感', 'Full Edge Contact', '完美力矩'], '男子大回转世界冠军同款血统，冰面切弯快准稳。'],
      ['sk-stockli-montero-ax', 'Montero AX 全山瑞士奢板', 'Midnight Blue / Silver 深邃蓝银', '#1E3A8A', '#CBD5E1', '#FFFFFF', 'metallic', 'solid', 'all_mountain', 13600, 7.5, ['carving', 'all_mountain'], ['Tip and Tail Flex技术', '80mm道内全能神器', '高级金属拉丝'], '既有 80mm 从容过碎雪，又不丢失 1 分瑞士手工精密立刃感。'],
      ['sk-stockli-stormrider-95', 'Stormrider 95 风暴骑手', 'Slate Titanium / Gold 钛金沙', '#64748B', '#D97706', '#18181B', 'metallic', 'topographic', 'all_mountain', 12800, 8, ['freeride', 'carving'], ['Ti表面直印免漆工艺', 'Titec拉丝钛合金表层', '瑞士工艺巅峰'], '板面直接把图形印在拉丝钛合金上，工业质感傲视群雄。'],
    ],
  },
  {
    brand: 'Line',
    country: '美国',
    skus: [
      ['sk-line-blade', 'Blade 超大铲头黑科技雕', 'Obsidian / Gold / Copper 黑铜锋', '#141518', '#D97706', '#F8FAFC', 'satin', 'chevron_alpine', 'race_slalom', 6200, 7.5, ['carving', 'freestyle'], ['Gas Pedal Metal钛合金网片', '154mm巨大铲头+超小半径', '大弧度神板'], '外形极怪却极好用！巨大铲头自动把你吸进 13 米半径紧密雕刻里。'],
      ['sk-line-chronic-94', 'Chronic 94 公园畅玩王', 'Vibrant Violet / Cyan 霓虹紫青', '#7C3AED', '#06B6D4', '#18181B', 'glossy', 'geometric_art', 'twin_tip_park', 4800, 5.5, ['park', 'freestyle'], ['Thin Tip削薄鼻尖降重', 'Thick-Cut加厚防撞边墙', '全山公园万金油'], '年轻街头滑手的超级玩伴，色彩潮感拉满。'],
      ['sk-line-sakana', 'Sakana 鱼尾造型大师', 'Ash Wood / Emerald 白蜡翠绿鱼', '#C4A882', '#065F46', '#18181B', 'matte', 'woodgrain', 'twin_tip_park', 6400, 6.5, ['freeride', 'carving'], ['Pollard操刀独创双燕尾', '碳亚麻防震加强', '颜值绝杀'], '雪场上看一眼就能记住的鱼尾造型艺术双板。'],
      ['sk-line-blend', 'Blend 软糖平花双板', 'Chalk Cream / Cobalt 奶油蓝', '#EFECE6', '#2563EB', '#F43F5E', 'matte', 'geometric_art', 'twin_tip_park', 4500, 3.5, ['park', 'freestyle'], ['超级Q弹软板头点地Butter', '街头压杆神作', '轻巧'], '双板也能像单板一样在雪面上轻松做各种平花扭转动作。'],
    ],
  },
];

const skis = expandBrandGroups(skiGroups, (g, s) =>
  makeHardware({
    id: s[0],
    brand: g.brand,
    brandCountry: g.country,
    model: s[1],
    category: 'skis',
    discipline: 'ski',
    colorwayName: s[2],
    primaryColor: s[3],
    secondaryColor: s[4],
    accentColor: s[5],
    finish: s[6],
    pattern: s[7],
    silhouette: s[8],
    price: s[9],
    flexRating: s[10],
    terrainStyle: s[11],
    craftDetails: s[12],
    description: s[13],
    sizes: SIZES.skis,
    modifiers: {
      edgeGrip: Number((0.95 + (s[10] - 5) * 0.025).toFixed(2)),
      stability: Number((0.93 + (s[10] - 5) * 0.028).toFixed(2)),
      popAgility: Number((1.06 - Math.max(0, s[10] - 7) * 0.02).toFixed(2)),
    },
  })
);

// ============================================================================
// 9. SKI BOOTS — 12 Brands (4×5 + 8×4 = 52 SKUs)
// Preserved IDs: skbt-lange-rs130, skbt-atomic-hawx120, skbt-tecnica-mach1, skbt-dalbello-panterra
// ============================================================================
const skiBootGroups = [
  {
    brand: 'Lange',
    country: '法国',
    skus: [
      ['skbt-lange-rs130', 'RS 130 LV 传奇蓝靴', 'Power Blue / Orange 兰芝蓝橘', '#0056B3', '#FF5500', '#FFFFFF', 'glossy', 'racing_stripe', 'race_4buckle', 5280, 9.5, ['racing', 'carving'], ['Dual Core双密度注塑', '4枚铝合金微调扣', '纯正赛道包裹'], '双板届无可争议的蓝色图腾战靴，Dual Core 双密度注塑提供迅猛回弹传导。'],
      ['skbt-lange-shadow-120', 'Shadow 120 MV 省力新贵', 'Deep Slate / Crimson 深灰橘红', '#1E293B', '#DC2626', '#E2E8F0', 'satin', 'colorblock', 'allmtn_4buckle', 4680, 8, ['all_mountain', 'carving'], ['悬挂双轴叶片Suspension Blade', '省力却不泄力', '热塑无缝内靴'], '用更少的小腿力量撬动更高强度的板刃咬雪。'],
      ['skbt-lange-xt3-130', 'XT3 Free 130 行走切换', 'Khaki Olive / Vibrant Blue 橄榄蓝', '#4B5E42', '#0EA5E9', '#FFFFFF', 'matte', 'colorblock', 'touring_tech', 5480, 8.5, ['freeride', 'all_mountain'], ['Active Power V-Lock滑雪行走锁', 'GripWalk防滑底', 'TechPin孔位'], '翻起后扣即可大步流星逛小镇，锁上立刻变身硬核高山靴。'],
      ['skbt-lange-rs110-sc', 'RS 110 SC 短筒竞速', 'Lange Blue / White 经典蓝白', '#0056B3', '#F8FAFC', '#FF5500', 'glossy', 'racing_stripe', 'race_4buckle', 4280, 8, ['carving', 'racing'], ['短靴筒SC友好女鞋/青少年', '4合金竞技扣', '精准不空跟'], '不磨小腿肚子的高精竞技级包裹战靴。'],
      ['skbt-lange-lx-100', 'LX 100 HV 宽脚舒适王', 'Matte Black / Slate 磨砂黑', '#18181B', '#475569', '#0EA5E9', 'matte', 'solid', 'allmtn_4buckle', 3480, 6.5, ['all_mountain', 'carving'], ['102mm宽楦HV舒畅', '易穿脱软片开合', '温暖绒里'], '亚洲宽胖脚型的救星，整天滑行零挤痛感。'],
    ],
  },
  {
    brand: 'Atomic',
    country: '奥地利',
    skus: [
      ['skbt-atomic-hawx120', 'Hawx Prime 120 S BOA', 'Obsidian / Red 曜石暗红', '#1A1C1F', '#DC2626', '#9CA3AF', 'matte', 'colorblock', 'allmtn_4buckle', 4590, 8.5, ['all_mountain', 'carving'], ['Prolite超轻骨架结构', 'Memory Fit热塑外+内壳', '100mm中楦'], '轻量化 Prolite 外壳兼顾稳固支撑与高舒适度，亚洲中脚型口碑极佳。'],
      ['skbt-atomic-hawx-ultra-boa', 'Hawx Ultra 130 BOA', 'Anthracite / Amber 炭灰琥珀', '#27272A', '#D97706', '#FFFFFF', 'matte', 'solid', 'allmtn_4buckle', 5290, 9, ['carving', 'freeride'], ['前脚BOA旋钮均匀环绕锁脚', '98mm窄楦高精准', '极轻仅1700g'], '下排改用金属 BOA 彻底解决脚背压血管发麻疼痛。'],
      ['skbt-atomic-redster-sti', 'Redster STI 130 世界杯竞速', 'Atomic Red / White 红魔', '#D9261C', '#FFFFFF', '#18181B', 'glossy', 'racing_stripe', 'race_4buckle', 5690, 9.5, ['racing', 'carving'], ['超低鞋底重心更贴雪', '极薄93mm竞赛壳', '极高瞬态回弹'], '奥地利旗门战队同款鲜红涂装。'],
      ['skbt-atomic-hawx-xtd', 'Hawx Prime XTD 130 登山款', 'Forest Slate / Rust 森林铁锈', '#36453A', '#EA580C', '#F8FAFC', 'matte', 'colorblock', 'touring_tech', 5490, 8.5, ['freeride', 'all_mountain'], ['Free/Lock 4.5行走机构', '全山地+高山滑降两全', 'Vibram底'], '兼顾全山强支撑与道外登山涉雪走步的万能双模靴。'],
      ['skbt-atomic-hawx-magna-110', 'Hawx Magna 110 宽大舒适', 'Slate Black / Mint 石青薄荷', '#1E293B', '#34D399', '#F8FAFC', 'matte', 'solid', 'allmtn_4buckle', 3690, 7, ['all_mountain', 'carving'], ['102mm宽大包容脚膛', '轻盈如Hawx系列', '易入脚'], '大脚背高足弓双板玩家不再受“买小挤痛、买大漏风”困扰。'],
    ],
  },
  {
    brand: 'Tecnica',
    country: '意大利',
    skus: [
      ['skbt-tecnica-mach1', 'Mach1 MV 130 TD', 'Graphite / Orange 钛灰亮橘', '#2B303A', '#FF6600', '#FFFFFF', 'satin', 'colorblock', 'allmtn_4buckle', 4890, 9, ['carving', 'all_mountain'], ['T-Drive碳纤后脊防前扑泄力', 'C.A.S.点位冲压可热塑外+内', '零空跟'], '意大利精准定制鞋王！C.A.S. 壳体可在脚踝骨骼处精准定型。'],
      ['skbt-tecnica-mach-boa', 'Mach BOA HV 120', 'Midnight Ink / Lime 墨青绿', '#1E293B', '#84CC16', '#FFFFFF', 'matte', 'colorblock', 'allmtn_4buckle', 4590, 8, ['all_mountain', 'carving'], ['下半部BOA H+i1高强度绞盘', '103mm宽脚天堂', '极其跟脚'], '宽楦配合精确旋钮微调，全山长滑毫无疲劳感。'],
      ['skbt-tecnica-cochise-130', 'Cochise 130 DYN GW 野雪王', 'Rust Crimson / Black 铁锈红', '#B91C1C', '#141518', '#FACC15', 'matte', 'solid', 'touring_tech', 5190, 9, ['freeride', 'all_mountain'], ['50°徒步行走大摆角', 'Dynafit官方认证插孔', '强悍4扣锁紧'], '欧美滑行杂志年度最佳道外自由靴得主。'],
      ['skbt-tecnica-mach-sport-lv', 'Mach Sport LV 100', 'Glacier Navy / White 极夜白蓝', '#1E3A8A', '#F8FAFC', '#F97316', 'matte', 'colorblock', 'allmtn_4buckle', 3290, 6.5, ['all_mountain', 'carving'], ['Double Quick Instep超易穿脱软舌', '保暖Celliant内衬', '极佳性价比'], '零度以下也不变硬的亲民温和型全山名靴。'],
      ['skbt-tecnica-zero-g', 'Zero G Tour Pro 超轻野雪', 'Signal Yellow / Obsidian 柠檬碳', '#FACC15', '#18181B', '#FF6600', 'matte', 'colorblock', 'touring_tech', 5980, 9, ['freeride', 'all_mountain'], ['双只合计仅2640g惊人羽量', '碳纤维脚腕护壳', '55°超大步幅'], '滑降硬度达到正统130级但重量像登山鞋的意大利神鞋。'],
    ],
  },
  {
    brand: 'Dalbello',
    country: '意大利',
    skus: [
      ['skbt-dalbello-panterra', 'Panterra 120 ID 三片卡布里', 'Moss Green / Sand 军绿沙棕', '#3B483A', '#C8A986', '#18181B', 'matte', 'colorblock', 'cabrio_3buckle', 3980, 8, ['all_mountain', 'freestyle'], ['经典Cabrio三片式鞋舌', '99-101mm可调前脚宽度扣', 'Walk模式'], '独创 Cabrio 三片式外摆鞋舌结构：穿脱丝滑不压脚背、渐进弹性极佳。'],
      ['skbt-dalbello-il-moro', 'IL Moro Pro 3Dwrap 公园鞋', 'Acid Gold / Ink Black 电光金', '#EAB308', '#111827', '#FFFFFF', 'glossy', 'geometric_art', 'cabrio_3buckle', 4680, 7.5, ['park', 'freestyle'], ['双向避震脚垫吸收大落差', '三段反穿中扣把跟锁死', '双板公园王者'], '大跳台重摔保护脚胫(Shin Bang)的无冕之王。'],
      ['skbt-dalbello-krypton-130', 'Krypton 130 TI ID', 'Olive Rust / Matte Black 深橄榄', '#46543D', '#18181B', '#EA580C', 'matte', 'colorblock', 'cabrio_3buckle', 4980, 9, ['freeride', 'park'], ['可换三种软硬鞋舌块', '全包裹热塑ID螺旋内胆', '全能野雪'], '把竞速精确度塞进顺滑 Cabrio 三扣造型的高阶靴。'],
      ['skbt-dalbello-veloce-120', 'Veloce 120 GW 道内精雕', 'Obsidian / Cobalt 黑蓝', '#18181B', '#2563EB', '#F8FAFC', 'glossy', 'racing_stripe', 'race_4buckle', 4280, 8.5, ['carving', 'all_mountain'], ['Dual-Injection硬韧底+柔上口', '轻巧4扣紧致包裹', '意式风范'], '传统 4 扣道内高速竞速支线。'],
      ['skbt-dalbello-lupo-pro', 'Lupo Pro HD 碳袖自由靴', 'Chalk White / Crimson 白红', '#F1F5F9', '#DC2626', '#111827', 'satin', 'colorblock', 'touring_tech', 5680, 9, ['freeride', 'park'], ['可彻底拔下前鞋舌变成超宽走山靴', '全碳纤维高背', 'GripWalk+Tech'], '拆掉前面板就是超舒适登山靴，卡上去一秒变 130 硬核滑行靴！'],
    ],
  },
  {
    brand: 'Nordica',
    country: '意大利',
    skus: [
      ['skbt-nordica-promachine-130', 'Promachine 130 窄脚导弹', 'Black / Crimson / Silver 黑红银', '#141518', '#DC2626', '#D1D5DB', 'glossy', 'racing_stripe', 'race_4buckle', 5180, 9.5, ['carving', 'racing'], ['98mm修身超跟脚楦', 'Primaloft加暖内靴', 'Tri-Force三密度注塑'], '兼有世界杯竞速敏锐回弹又不至于像赛道鞋那样冰冷挤压。'],
      ['skbt-nordica-speedmachine-boa', 'Speedmachine 3 BOA 130', 'Slate Charcoal / Red 炭灰红', '#334155', '#EF4444', '#FFFFFF', 'satin', 'colorblock', 'allmtn_4buckle', 4980, 9, ['all_mountain', 'carving'], ['全山全能王配BOA前扣', '软木加韧内胆3D定型', '零压力点'], '软木填充内靴踩几趟就会完美记住脚踝线条。'],
      ['skbt-nordica-hf-110', 'HF 110 一脚蹬后入懒人神靴', 'Deep Titanium / Gold 钛金黑', '#1F2937', '#D97706', '#F8FAFC', 'matte', 'solid', 'cabrio_3buckle', 4280, 7.5, ['all_mountain', 'carving'], ['后掀全张大口一键踩锁', '用手杖也能压开解锁', '零弯腰穿脱'], '彻底免弯腰掰鞋口：脚伸进去，一脚踩后门自动锁定出发！'],
      ['skbt-nordica-unlimited-130', 'Unlimited 130 DYN 野雪远征', 'Pine Slate / Orange 青松橘', '#2E4038', '#F97316', '#FFFFFF', 'matte', 'colorblock', 'touring_tech', 5380, 8.5, ['freeride', 'all_mountain'], ['65°徒步活动角', '可换Michelin鞋底', '钢丝快速中段勒紧'], '轻快灵活的全能粉雪攀登降落战靴。'],
    ],
  },
  {
    brand: 'Salomon',
    country: '法国',
    skus: [
      ['skbt-salomon-spro-supra-boa', 'S/Pro Supra BOA 120', 'Midnight Navy / Gold 午夜金', '#0F172A', '#D4AF37', '#FFFFFF', 'matte', 'colorblock', 'allmtn_4buckle', 4798, 8.5, ['carving', 'all_mountain'], ['ExoWrap双层包覆+BOA旋钮', '无缝My CustomFit内衬', '极佳足弓包裹'], '不再把脚背压平，而是像手握那样从侧底下向上包紧足弓。'],
      ['skbt-salomon-spro-alpha', 'S/Pro Alpha 130 EL', 'Deep Slate / Crimson 碳红', '#1F2937', '#EF4444', '#F8FAFC', 'glossy', 'racing_stripe', 'race_4buckle', 4898, 9.5, ['carving', 'racing'], ['98mm极窄贴脚前掌不发麻', '3D立刃快速传导', 'Powerstrap强绑定'], '针对窄小脚和极高足背痛点重点优化，解放脚背动脉。'],
      ['skbt-salomon-shift-alpha', 'Shift Alpha BOA 130', 'Alpine Olive / Orange 军绿橘', '#3F4F3E', '#F97316', '#FFFFFF', 'matte', 'colorblock', 'touring_tech', 5398, 9, ['freeride', 'all_mountain'], ['Twinlock铝合金Ski/Walk锁', 'GripWalk+Tech槽', '野雪重器'], '结合 Alpine 硬度与 Tour 行走机构的法系王牌。'],
      ['skbt-salomon-mtn-summit', 'S/Lab MTN Summit Pro', 'Glacier Blue / Slate 极光蓝', '#0284C7', '#1E293B', '#FDE047', 'matte', 'solid', 'touring_tech', 5198, 7.5, ['freeride', 'all_mountain'], ['整只仅约1050g轻量越野', 'BOA微调绑带', '75°大行走幅'], '专为崇礼道外徒步野雪登顶打造的羽量战靴。'],
    ],
  },
  {
    brand: 'Rossignol',
    country: '法国',
    skus: [
      ['skbt-rossignol-hero-wc', 'Hero World Cup 130 MV', 'Meteor Grey / Red 陨石灰红', '#4B5563', '#E11D48', '#FFFFFF', 'glossy', 'racing_stripe', 'race_4buckle', 4980, 9.5, ['racing', 'carving'], ['Dual Core弹性注塑', '100mm亲和竞技楦', '世界冠军系列'], '法式赛道的精准与舒适平衡极好的高速靴。'],
      ['skbt-rossignol-vizion-120', 'VIZION 4B 120 全新免掰后开', 'Obsidian / Crimson 黑红', '#141518', '#DC2626', '#E5E7EB', 'satin', 'colorblock', 'allmtn_4buckle', 4680, 8, ['all_mountain', 'carving'], ['看似传统4扣却能后仰大开免用力穿', 'Step-In黑科技', '全性能不妥协'], '革命性黑科技！拥有纯正 4 扣硬度但松开顶扣后整片后片倒开方便穿脱。'],
      ['skbt-rossignol-alltrack-pro', 'Alltrack Pro 120 LT', 'Sage Pine / Amber 青松金', '#2F4838', '#F59E0B', '#F8FAFC', 'matte', 'colorblock', 'touring_tech', 4280, 8, ['freeride', 'all_mountain'], ['轻量化Generative Grid网格壳', 'Thinsulate防寒绒', '50°行走模式'], '用仿生网状削薄壳体同时维持强悍的滑行刚度。'],
      ['skbt-rossignol-pure-pro', 'Pure Pro Heat 100 女子电加热', 'Pearl White / Copper 白铜', '#F3F4F6', '#D97706', '#1F2937', 'satin', 'solid', 'allmtn_4buckle', 4480, 7, ['carving', 'all_mountain'], ['内置锂电发热鞋垫', '美利奴羊毛衬里', '再也不怕冷脚趾'], '自带蓝牙控温内置电热内胆，女生在负二十度崇礼大风天暖暖滑全天。'],
    ],
  },
  {
    brand: 'HEAD',
    country: '奥地利',
    skus: [
      ['skbt-head-raptor-wcr', 'Raptor WCR 130S 猛禽赛道', 'Speed White / Volt 白绿', '#F8FAFC', '#C5E828', '#111827', 'glossy', 'racing_stripe', 'race_4buckle', 5480, 9.5, ['racing', 'carving'], ['热塑性防震Liquid Fit液体石蜡脚踝填充', '96mm锐利赛道楦', 'FIS稳度'], '把液体石蜡注射进脚踝袋，彻底填满每一处细微缝隙的赛道利器。'],
      ['skbt-head-kaliber-130-boa', 'Kaliber 130 MV BOA', 'Matte Slate / Volt 岩灰霓虹', '#272C35', '#C5E828', '#FFFFFF', 'matte', 'colorblock', 'allmtn_4buckle', 5280, 9, ['all_mountain', 'carving'], ['双BOA独立上下分区控制', 'Bi-Injected刚性架构', '100mm百搭'], '将上下两个 BOA 旋钮都做到极致的旗舰级新概念雪靴。'],
      ['skbt-head-formula-120', 'Formula 120 MV GW', 'Anthracite / Orange 炭灰橘', '#334155', '#F97316', '#F8FAFC', 'satin', 'solid', 'allmtn_4buckle', 4280, 8, ['all_mountain', 'carving'], ['可调硬度120↔130', '加宽脚趾空间防冻', 'Liquid Fit兼容'], '留出了足够活动脚趾回温空间的精准大回转靴。'],
      ['skbt-head-edge-lyt-110', 'Edge LYT 110 全山轻松穿', 'Matte Black / Cyan 墨黑青', '#18181B', '#06B6D4', '#FFFFFF', 'matte', 'solid', 'allmtn_4buckle', 3180, 7, ['all_mountain', 'carving'], ['Smart Frame轻巧回弹', '102mm易穿舒适楦', '双板进阶神器'], '不累脚、一脚滑滑梯般套进去的全能国民双板靴。'],
    ],
  },
  {
    brand: 'K2',
    country: '美国',
    skus: [
      ['skbt-k2-recon-130-boa', 'Recon 130 BOA 轻量全山王', 'Obsidian / Sand 墨黑沙', '#141518', '#C4B39A', '#F97316', 'matte', 'colorblock', 'allmtn_4buckle', 4680, 9, ['carving', 'freeride'], ['Powerlite四种厚度一体壳仅1650g', 'BOA微调', '热塑完美包裹'], '史上最轻盈的 130 硬度高山靴之一，挥腿不觉得靴子重。'],
      ['skbt-k2-revolve-tw', 'Revolve Team 自由式神鞋', 'Matte Cream / Olive 奶茶橄榄', '#EFEAE0', '#3F4D3F', '#EAB308', 'matte', 'colorblock', 'cabrio_3buckle', 4280, 7, ['park', 'freestyle'], ['传承经典Full Tilt三片肋纹舌', 'Intuition Pro热塑极暖', '防胫骨砸伤'], '吸收了传奇品牌 Full Tilt 基因的双板公园之王，无数职业选手标配。'],
      ['skbt-k2-mindbender-130-boa', 'Mindbender 130 BOA 登山王', 'Forest Moss / Amber 森绿金', '#223B32', '#F59E0B', '#F8FAFC', 'matte', 'solid', 'touring_tech', 5180, 8.5, ['freeride', 'all_mountain'], ['50°徒步切换锁', 'Multifit加宽兼容', 'GripWalk底'], '用 BOA 与 50° 摆角征战崇礼周边高山粉雪谷。'],
      ['skbt-k2-method', 'Method B&E 公园宽脚版', 'Midnight Violet / Gold 幻紫', '#4C1D95', '#FACC15', '#18181B', 'matte', 'geometric_art', 'cabrio_3buckle', 3680, 6.5, ['park', 'freestyle'], ['102mm宽大自由式三片壳', '超柔滑肋条回弹', '平花公园首选'], '双板平花、倒滑与跳台最不磨脚的宽脚三扣靴。'],
    ],
  },
  {
    brand: 'Fischer',
    country: '奥地利',
    skus: [
      ['skbt-fischer-rc4-curv-boa', 'RC4 The Curv 130 VAC BOA', 'Stealth Black / Volt 黑绿蜂标', '#111827', '#C5E828', '#FFFFFF', 'matte', 'racing_stripe', 'allmtn_4buckle', 5280, 9, ['carving', 'racing'], ['Vacuum 真空塑形完全复刻脚型', 'BOA精锁前脚掌', 'GripWalk'], '独家 Vacuum 真空高压热塑外壳科技，连外层硬壳都能抽真空贴住脚骨。'],
      ['skbt-fischer-rc4-podium', 'RC4 Podium RD 130', 'Signal Yellow / Ink 冠军柠檬黄', '#FACC15', '#111827', '#FFFFFF', 'glossy', 'racing_stripe', 'race_4buckle', 5880, 9.5, ['racing', 'carving'], ['纯种赛事涂装醒目黄', '极窄92mm赛用空间', '零延时传送'], '门旗赛道上极为吸睛的一抹冠军亮黄色战靴。'],
      ['skbt-fischer-ranger-130', 'Ranger 130 DYN GW', 'Alpine Sage / Copper 鼠尾草铜', '#526D5F', '#D97706', '#18181B', 'matte', 'colorblock', 'touring_tech', 4880, 8.5, ['freeride', 'all_mountain'], ['防滑Vibram一体GripWalk底', '整合式Walking手柄', '轻量野雪'], '无论走石阶还是踩雪坡都极为防滑稳当的道外重器。'],
      ['skbt-fischer-rc-one-110', 'RC One 110 VAC', 'Charcoal / Slate 炭灰', '#374151', '#1E293B', '#38BDF8', 'matte', 'solid', 'allmtn_4buckle', 3580, 7.5, ['all_mountain', 'carving'], ['宽适101mm脚楦', '悬浮脚背开口易穿脱', 'VACUUM定型'], '兼有真空定制科技与舒适宽松开口的高性能全山款。'],
    ],
  },
  {
    brand: 'Scarpa',
    country: '意大利',
    skus: [
      ['skbt-scarpa-quattro-pro', '4-Quattro Pro 四扣混合越野', 'Slate Cyan / Black 青黑', '#0E7490', '#18181B', '#FACC15', 'matte', 'colorblock', 'touring_tech', 5980, 8.5, ['freeride', 'all_mountain'], ['碳纤注入Pebax Rnew材质', '业界少数兼GripWalk+Tech槽', '超轻全山王'], '同时兼容所有普通高山固定器和 Tech 徒步固定器的意式神作。'],
      ['skbt-scarpa-maestrale-rs', 'Maestrale RS Alpine Touring', 'Pure White / Sky Blue 白蓝', '#F8FAFC', '#0284C7', '#18181B', 'satin', 'colorblock', 'touring_tech', 5480, 8, ['freeride', 'all_mountain'], ['山岳登山滑雪界教科书', '60°超高无阻行走摆角', '1450g'], '野雪徒步圈近二十年公认的传奇标准配置。'],
      ['skbt-scarpa-tx-pro', '4-Quattro XT 高强刻滑', 'Neon Orange / Carbon 橘碳', '#EA580C', '#111827', '#FFFFFF', 'glossy', 'chevron_alpine', 'touring_tech', 5780, 9, ['carving', 'freeride'], ['碳格栅强化后脊椎', '高硬度直接下滑力', 'GripWalk'], '下山爆发力丝毫不输沉重高山双板靴。'],
      ['skbt-scarpa-gears', 'Gea RS 女子山岳之选', 'Seafoam Teal / Chalk 海沫蓝白', '#2DD4BF', '#F1F5F9', '#1E293B', 'satin', 'solid', 'touring_tech', 5180, 7.5, ['freeride', 'all_mountain'], ['高保暖美利奴热塑内胆', '轻盈爬升', '海沫女神绿'], '女生进军粉雪与野雪沟壑的最强护脚战友。'],
    ],
  },
  {
    brand: 'Roxa',
    country: '意大利',
    skus: [
      ['skbt-roxa-rfit-120', 'R/Fit 120 意式轻量全山', 'Stealth Matte / Neon 炫黑绿', '#18181B', '#27272A', '#84CC16', 'matte', 'colorblock', 'allmtn_4buckle', 3280, 8, ['all_mountain', 'carving'], ['Grilamid高分子超轻耐低温', 'BioFit极易脚膛撑宽', '超高性价比'], '意大利百年制靴圣地阿索罗原产，冬季超低温下外壳不变砖头。'],
      ['skbt-roxa-r3-130', 'R3 130 TI IR 野雪三片壳', 'Lime Charcoal / Orange 黑橙绿', '#1F2937', '#F97316', '#84CC16', 'matte', 'colorblock', 'cabrio_3buckle', 4480, 8.5, ['freeride', 'park'], ['史上最轻之一1520g三扣自由靴', '直达Intuition内胆', 'Ski-Hike锁'], '将三片式舒适与越野轻量化融合到极致的硬核黑马。'],
      ['skbt-roxa-element-120', 'Element 120 IR 公园自由', 'Glacier Chalk / Cobalt 冰白蓝', '#F1F5F9', '#2563EB', '#111827', 'satin', 'geometric_art', 'cabrio_3buckle', 3780, 7.5, ['park', 'freestyle'], ['双向防撞缓震垫', '极稳脚踝防侧翻扣', '干净白蓝'], '极具意式线条感的自由式三片壳。'],
      ['skbt-roxa-rfit-mv-95w', 'R/Fit 95 W 女神轻柔', 'Cream Rose / Slate 奶油玫瑰', '#EFEAE2', '#EC4899', '#334155', 'satin', 'solid', 'allmtn_4buckle', 2680, 6.5, ['all_mountain', 'carving'], ['小腿后扩空间大不卡肉', '超级保暖绒垫', '高颜值奶油'], '专为新手到中阶女双板玩家调校。'],
    ],
  },
];

const skiBoots = expandBrandGroups(skiBootGroups, (g, s) =>
  makeHardware({
    id: s[0],
    brand: g.brand,
    brandCountry: g.country,
    model: s[1],
    category: 'ski_boots',
    discipline: 'ski',
    colorwayName: s[2],
    primaryColor: s[3],
    secondaryColor: s[4],
    accentColor: s[5],
    finish: s[6],
    pattern: s[7],
    silhouette: s[8],
    price: s[9],
    flexRating: s[10],
    terrainStyle: s[11],
    craftDetails: s[12],
    description: s[13],
    sizes: SIZES.bootsSki,
  })
);

// ============================================================================
// 10. SKI POLES — 12 Brands (4×5 + 8×4 = 52 SKUs)
// Preserved IDs: pl-leki-venom, pl-bd-traverse, pl-swix-techlite, pl-atomic-carbon
// ============================================================================
const poleGroups = [
  {
    brand: 'LEKI',
    country: '德国',
    skus: [
      ['pl-leki-venom', 'Venom Vario 3D 毒液伸缩', 'Neon Red / Carbon 红黑碳', '#E11D48', '#18181B', '#FACC15', 'metallic', 'racing_stripe', 'telescopic_touring', 1680, 8, ['all_mountain', 'carving'], ['Trigger 3D防脱手智能快拆腕带', 'HTS 6.5航空铝+PRC1000碳杆', 'SpeedLock2锁'], '雪杖界德国工艺代表！手推按钮一秒卡扣上腕带，摔倒自动多维释放防伤拇指。'],
      ['pl-leki-wcr-gs', 'WCR Lite GS 3D 大回转弯杖', 'Race Crimson / Neon Yellow 冠军黄红', '#DC2626', '#111827', '#FDE047', 'glossy', 'racing_stripe', 'race_gs_curved', 1380, 9, ['racing', 'carving'], ['流线型S弯大回转弯杖弧度', 'ProG贴手竞赛握把', '风阻最小化'], '双板大回转标志性的优雅 S 形弯曲杆身，能完美收进躯干怀抱降低风阻。'],
      ['pl-leki-carbon-14', 'Carbon 14 3D 极轻全碳', 'Matte Carbon / Silver 碳纤银', '#18181B', '#D1D5DB', '#EF4444', 'metallic', 'carbon_weave', 'carbon_ultralight', 1480, 7.5, ['carving', 'all_mountain'], ['100%纯碳纤细杆', '挥动几乎零重量', 'Trigger 3D握把'], '每根只有一百多克！大幅度摆臂点杖无比轻盈迅猛。'],
      ['pl-leki-spitfire-vario', 'Spitfire Vario 3D 自由野雪', 'Mint Slate / Coral 青黑橘', '#0EA5E9', '#1E293B', '#F97316', 'satin', 'colorblock', 'telescopic_touring', 1280, 7, ['freeride', 'park'], ['附赠大小雪篮瞬间替换', 'Trigger S防脱手', '110-140cm无极伸缩'], '从公园倒滑缩到 110cm 到深粉雪伸到 135cm 随心调。'],
      ['pl-leki-worldcup-sl', 'WCR TBS SL 3D 护手回转杖', 'Signal Red / Obsidian 黑红盾', '#B91C1C', '#141518', '#FFFFFF', 'glossy', 'chevron_alpine', 'alpine_straight', 1480, 9, ['racing', 'carving'], ['标配强硬回转防撞护弓装位', '16mm粗高强HTS 6.5铝', '硬磕门旗不折'], '回转撞门旗选手指定硬汉直杖。'],
    ],
  },
  {
    brand: 'Black Diamond',
    country: '美国',
    skus: [
      ['pl-bd-traverse', 'Traverse Pro 越野铝杖', 'Aluminum / Slate / Blue 钛灰蓝', '#9CA3AF', '#1E293B', '#38BDF8', 'metallic', 'solid', 'telescopic_touring', 980, 8, ['freeride', 'all_mountain'], ['FlickLock Pro金属外锁绝不打滑', '95mm宽粉雪篮', '加长泡沫下抓握'], '道外野雪黄金标配！爬坡遇陡坡无需收杖，直接抓下方泡沫套继续发力。'],
      ['pl-bd-razor-carbon', 'Razor Carbon Pro 碳铝混编', 'Ink Black / Tangerine 黑橘', '#18181B', '#27272A', '#F97316', 'metallic', 'carbon_weave', 'telescopic_touring', 1180, 8, ['freeride', 'all_mountain'], ['上段强铝防碰下段纯碳减重', 'FlickLock外锁', '粉雪宽篮'], '上抗摔下极轻的黄金比例越野杖。'],
      ['pl-bd-expedition-3', 'Expedition 3 折叠三节远征', 'Obsidian Gold 远征琥珀', '#272C35', '#111827', '#EAB308', 'matte', 'solid', 'telescopic_touring', 1080, 7.5, ['freeride', 'all_mountain'], ['三节最短收纳62cm可挂背包', '双金属外锁', '四季滑雪徒步通用'], '单板粉雪背包必备外挂神杖，用完缩折不打头盔。'],
      ['pl-bd-fixed-carbon', 'Fixed Length Carbon 纯碳直杖', 'Slate Olive / White 岩青白', '#3F4F41', '#18181B', '#F8FAFC', 'matte', 'carbon_weave', 'carbon_ultralight', 1120, 7.5, ['carving', 'freeride'], ['纯100%超轻碳杆', '极简泡沫无压感把手', '全山快杖'], '去掉一切累赘机关的极轻定长全碳主力杖。'],
      ['pl-bd-traverse-wr', 'Traverse WR 2 磁吸快穿版', 'Burgundy / Titanium 红钛', '#7F1D1D', '#4B5563', '#FFFFFF', 'satin', 'colorblock', 'alpine_straight', 1180, 7.5, ['freeride', 'all_mountain'], ['Whippet螺丝头预留冰镐', '加厚双指握把', '防摔稳健'], '可直接在顶部拧装滑降防滑冰镐的极限高山款。'],
    ],
  },
  {
    brand: 'SWIX',
    country: '挪威',
    skus: [
      ['pl-swix-techlite', 'Techlite Pro 竞技直杖', 'Nordic Blue / Slate 极光北欧蓝', '#2563EB', '#1E293B', '#FACC15', 'matte', 'racing_stripe', 'alpine_straight', 880, 7, ['all_mountain', 'carving'], ['7075高强轻航空铝', 'DD4多手指防滑橡胶把', '北欧经典白蓝'], '瑞典北欧涂装兼有 7075 航空铝抗撞性，点杖反馈极其清晰。'],
      ['pl-swix-worldcup-gs', 'World Cup Pro GS 大回转弯', 'Race Crimson / Gold 冠军金红', '#DC2626', '#111827', '#FACC15', 'glossy', 'racing_stripe', 'race_gs_curved', 1380, 9.5, ['racing', 'carving'], ['S-Bend风洞级弯角', '赛用小风阻锥篮', 'DD4防脱把'], '极具运动速度感与美感的大回转弯杆。'],
      ['pl-swix-sonic-r1', 'Sonic R1 Carbon 极轻全碳', 'Graphite Neon Cyan 黑青碳', '#141518', '#06B6D4', '#FFFFFF', 'metallic', 'carbon_weave', 'carbon_ultralight', 1480, 8, ['carving', 'freeride'], ['SWIX顶级高模碳管', 'MultiGrip多手位泡沫把', '极简轻量'], '握在手里仿佛不存在重量的瑞典碳艺杰作。'],
      ['pl-swix-triac-alpine', 'Excalibur DD4 全山经典', 'Chalk White / Ink 白黑极简', '#F8FAFC', '#18181B', '#DC2626', 'satin', 'solid', 'alpine_straight', 780, 7, ['all_mountain', 'carving'], ['高强度复合碳纤维', '摔不折超高韧性', '纯白极美'], '纯白极简双板美学神器，和白雪融为一体的干练优雅。'],
      ['pl-swix-worldcup-sl', 'World Cup Pro SL 回转', 'Obsidian / Crimson 黑红盾', '#18181B', '#DC2626', '#FFFFFF', 'glossy', 'racing_stripe', 'alpine_straight', 1180, 9, ['racing', 'carving'], ['18mm加粗赛级防旗杆铝壁', 'DD4竞技扣把', '全黑冷峻涂装'], '专门硬打高山回转塑料旗杆的重型专业回转直杖。'],
    ],
  },
  {
    brand: 'Atomic',
    country: '奥地利',
    skus: [
      ['pl-atomic-carbon', 'Cloud / Redster Carbon SQS', 'Obsidian / Crimson 曜石碳红', '#111827', '#E11D48', '#F8FAFC', 'matte', 'carbon_weave', 'carbon_ultralight', 990, 8, ['carving', 'all_mountain'], ['安全快脱SQS腕带', '4*级碳纤维超轻杆身', '60mm雪道篮'], '安全快脱 SQS 技术！一旦跌倒手被拽住瞬间自动弹开防腕损伤。'],
      ['pl-atomic-redster-q-gs', 'Redster Q Carbon GS 弯杖', 'Racing Red / White 红白赛道', '#D9261C', '#FFFFFF', '#18181B', 'glossy', 'racing_stripe', 'race_gs_curved', 1290, 9, ['racing', 'carving'], ['标准大回转流线弯弓', '6*超高强铝碳复合', '红魔赛道标'], '和 Redster G9 双板天生绝配的大回转流线弯杖。'],
      ['pl-atomic-bct-freeride', 'BCT Freeride SQS 伸缩', 'Pine Olive / Orange 青松橘', '#36453A', '#F97316', '#FFFFFF', 'matte', 'colorblock', 'telescopic_touring', 1090, 7.5, ['freeride', 'all_mountain'], ['SQS防腕伤释放+防滑EVA长把', '85mm深雪篮', '自由切换长短'], '在公园和道外野雪两面开弓的高安全性伸缩杖。'],
      ['pl-atomic-amt-sqs', 'AMT SQS 全能高耐操', 'Matte Slate / Amber 石灰琥珀', '#475569', '#1E293B', '#F59E0B', 'matte', 'solid', 'alpine_straight', 580, 6.5, ['all_mountain', 'park'], ['轻铝4*级杆身', 'SQS安全手腕系统', '百搭性价比'], '双板人手一根的耐操好用主力直杖。'],
      ['pl-atomic-bct-tour', 'BCT Touring Carbon SQS', 'Sage Sand / Carbon 鼠尾草', '#6B7F75', '#18181B', '#EAB308', 'metallic', 'carbon_weave', 'telescopic_touring', 1290, 8, ['freeride', 'all_mountain'], ['混合碳+铝轻量登山杖', '加长EVA保暖把', '95mm深粉雪盘'], '爬升省力下滑刚猛的道外全碳混伸缩杖。'],
    ],
  },
  {
    brand: 'Salomon',
    country: '法国',
    skus: [
      ['pl-salomon-smax-carbon', 'S/Max Carbon 碳纤雕刻', 'Ink Black / Cobalt 黑蓝', '#141518', '#2563EB', '#FFFFFF', 'matte', 'carbon_weave', 'carbon_ultralight', 998, 8, ['carving', 'all_mountain'], ['100%碳纤16mm超细管', '双料人体工学护把', '轻量敏锐'], '搭配 S/Max 全系列双板极度帅气的法系赛道轻碳杖。'],
      ['pl-salomon-mtn-carbon', 'MTN Carbon S3 越野碳杖', 'Pine Teal / Sunset 青橘', '#134E4A', '#F97316', '#E2E8F0', 'matte', 'colorblock', 'telescopic_touring', 1198, 8, ['freeride', 'all_mountain'], ['S3防滑脱腕带', '不对称加大型粉雪大雪篮', '易调外锁'], '即使零下 25 度也能一秒卡紧不滑落的法系大粉雪杖。'],
      ['pl-salomon-arctic-s3', 'Arctic S3', 'Chalk Grey / Coral 灰珊瑚', '#CBD5E1', '#F43F5E', '#1E293B', 'satin', 'solid', 'alpine_straight', 598, 6.5, ['all_mountain', 'carving'], ['高频6061轻航空铝', 'S3快脱保护', '颜色选择多'], '最温和好用、点杖绝不伤手掌的经典全山铝杖。'],
      ['pl-salomon-shift-gs', 'S/Race Carbon GS 竞速弯', 'Team Blue / Neon 红蓝竞赛', '#1D4ED8', '#EF4444', '#FFFFFF', 'glossy', 'racing_stripe', 'race_gs_curved', 1298, 9, ['racing', 'carving'], ['赛级Carbon复合抗撞弯杆', 'Wind风洞抓把', '硬派竞技'], '高颜值蓝红法系国家队同款竞速弯杆。'],
    ],
  },
  {
    brand: 'Komperdell',
    country: '奥地利',
    skus: [
      ['pl-komperdell-carbon-c2', 'Carbon C2 Ultralight', 'Raw Carbon / Lime 原碳绿', '#18181B', '#374151', '#84CC16', 'metallic', 'carbon_weave', 'carbon_ultralight', 1380, 8.5, ['carving', 'freeride'], ['奥地利自产碳晶管+3年免费保换', 'Powerlock 3.0极坚固铝锁', '极轻'], '奥地利全球最大滑雪杖专业厂出品，以 3 年不管咋断都免费换杆出名。'],
      ['pl-komperdell-nationalteam-gs', 'Nationalteam Carbon GS 弯杖', 'Vibrant Green / Charcoal 奥地利队绿', '#22C55E', '#18181B', '#FFFFFF', 'glossy', 'racing_stripe', 'race_gs_curved', 1580, 9.5, ['racing', 'carving'], ['世界杯常见标志亮绿色弯曲杖', 'Duplo赛车手柄', '风阻最小'], '看冬奥会和世界杯高山赛时出场率最高的绿色大回转弯杖！'],
      ['pl-komperdell-protector', 'Carbon Cloud Bamboo 软木杖', 'Natural Wood / Black 原木碳', '#B89F86', '#18181B', '#F97316', 'matte', 'woodgrain', 'alpine_straight', 1280, 7.5, ['freeride', 'carving'], ['真正天然软木人体工学把', '吸汗不冻手', '质感绝美'], '把手使用真正保温天然软木，寒风里光手拿也不冰手掌。'],
      ['pl-komperdell-titanal', 'Titanal Pro 钛合金伸缩', 'Titanium Silver / Orange 钛银橘', '#9CA3AF', '#EA580C', '#18181B', 'metallic', 'solid', 'telescopic_touring', 1180, 8.5, ['freeride', 'all_mountain'], ['Titanal高硬度钛铝壁极抗撞击', '不惧滑雪板边削刮', '可靠锁定'], '即使被别人双板边刃刮中也绝不变形的钛铝铁汉。'],
    ],
  },
  {
    brand: 'Scott',
    country: '瑞士',
    skus: [
      ['pl-scott-scrapper-srs', 'Scrapper SRS 道外快脱杖', 'Matte Slate / Ochre 岩灰黄', '#334155', '#EAB308', '#111827', 'matte', 'colorblock', 'telescopic_touring', 1080, 7.5, ['freeride', 'all_mountain'], ['SRS跌倒安全腕带自动拉脱', '加长EVA防滑握套', 'S4最强铝材'], '用双倍抗屈服强度的 S4 航空铝合金做成。'],
      ['pl-scott-team-issue', 'Team Issue SRS 经典白红', 'Chalk White / Red 冠军白红', '#F8FAFC', '#DC2626', '#18181B', 'glossy', 'racing_stripe', 'alpine_straight', 880, 8, ['carving', 'freeride'], ['80mm双料握把完美防打滑', 'SRS保护', '极帅涂装'], '几乎能搭遍所有高饱和赛级雪服与雪板的主力全山杖。'],
      ['pl-scott-nike-riots', 'Riot 18 2-Part 野雪', 'Forest Olive / Cyan 森绿青', '#36453A', '#06B6D4', '#FFFFFF', 'matte', 'solid', 'telescopic_touring', 980, 7.5, ['freeride', 'park'], ['加粗18mm杆身极其皮实', '快调金属外扣', '深粉雪篮'], '滑遍崇礼大小山谷的厚实皮实伙伴。'],
      ['pl-scott-540-pro', '540 Pro 轻量公园直杖', 'Obsidian / Gold 黑金直杖', '#18181B', '#D4AF37', '#FFFFFF', 'satin', 'solid', 'alpine_straight', 580, 6.5, ['park', 'all_mountain'], ['极轻巧挥摆方便做公园抓取', '18mm耐用', '价格亲民'], '公园做 Grab 和跳台不怕摔弯曲的入门神器。'],
    ],
  },
  {
    brand: 'Armada',
    country: '美国',
    skus: [
      ['pl-armada-triad-bb', 'Triad BB 公园防滑', 'Matte Chalk / Coral 奶白珊瑚', '#F1F5F9', '#FB7185', '#18181B', 'matte', 'geometric_art', 'alpine_straight', 680, 6.5, ['park', 'freestyle'], ['BMX单车把感超粘握把', '7075高韧轻铝', '街头极简'], '手感像玩小轮车握把一样的公园神杖，不挂腕带也能单指钩住。'],
      ['pl-armada-carbon-adj', 'Carbon Adjustable 野雪', 'Stealth Slate / Ochre 黑赭碳', '#141518', '#D97706', '#FFFFFF', 'metallic', 'carbon_weave', 'telescopic_touring', 1180, 8, ['freeride', 'all_mountain'], ['纯碳伸缩野雪', '80mm深粉雪专用大篮', '轻快高弹'], '配 ARV 或 JJ 大板进林子耍帅的不二选。'],
      ['pl-armada-ar-pole', 'AK Adjustable Pro', 'Cobalt Charcoal 钴蓝炭', '#1D4ED8', '#27272A', '#FACC15', 'matte', 'chevron_alpine', 'telescopic_touring', 1080, 7.5, ['freeride', 'park'], ['超硬合金外锁防坠落', '高辨识涂鸦', '公园/野雪全能'], '一根可在公园缩短、道外拉长的两用帅杖。'],
      ['pl-armada-reliance', 'Legion Straight 军团直杖', 'Forest Ink 深绿水墨', '#27382B', '#111827', '#F8FAFC', 'matte', 'solid', 'alpine_straight', 580, 6.5, ['all_mountain', 'park'], ['简洁利落轻巧', 'Steel Tip强刺冰尖', '耐磨烤漆'], '百搭不挑雪板的自由式经典。'],
    ],
  },
  {
    brand: 'Line',
    country: '美国',
    skus: [
      ['pl-line-paint-brush', 'Paintbrush 油画刷伸缩神杖', 'Cream / Emerald / Gold 艺术绿', '#EFECE6', '#065F46', '#D97706', 'satin', 'geometric_art', 'telescopic_touring', 980, 7, ['park', 'freeride'], ['头部独创螺丝刀可现场拧固定器', '可调95-125cm', '超高艺术感'], '超贴心黑科技：拔开顶部竟然是一把可以紧雪板固定器螺丝的小工具！'],
      ['pl-line-pin', 'Pin 轻量极简公园杖', 'Obsidian / Neon Cyan 黑青霓虹', '#18181B', '#06B6D4', '#FFFFFF', 'glossy', 'solid', 'alpine_straight', 580, 6, ['park', 'freestyle'], ['BMX软泥把手', '50mm小篮轻点冰面', '极其轻盈'], '最轻便最极简的双板公园网红短杖。'],
      ['pl-line-pollard-cloud', 'Wallis Pro 职业公园杖', 'Midnight Violet / Gold 幻紫金', '#5B21B6', '#FACC15', '#FFFFFF', 'glossy', 'chevron_alpine', 'alpine_straight', 780, 7, ['park', 'freestyle'], ['Tom Wallisch公园大神签名', 'Grab Tab手指抓钩', '7075高韧'], '专门做了方便抓板时中指卡住的护翼，绝不会在空中滑落。'],
      ['pl-line-tackle', 'Tack 全山耐操', 'Burnt Orange / Black 焦糖黑', '#EA580C', '#111827', '#F8FAFC', 'matte', 'solid', 'alpine_straight', 680, 7, ['all_mountain', 'park'], ['6061耐用航空铝', '防打滑纹理握柄', '潮牌色彩'], '结实耐用又出片的橘黑街头涂装。'],
    ],
  },
  {
    brand: 'K2',
    country: '美国',
    skus: [
      ['pl-k2-lockjaw-carbon', 'LockJaw Carbon+ 越野碳杖', 'Slate Charcoal / Lime 碳绿', '#1F2937', '#84CC16', '#FFFFFF', 'metallic', 'carbon_weave', 'telescopic_touring', 1280, 8, ['freeride', 'all_mountain'], ['杆体带雪坡倾斜角测量气泡水准器', '外露刻度尺直接量雪深', '纯碳防寒'], '不仅好滑，杖身上自带坡度计与雪层尺，道外大神真爱！'],
      ['pl-k2-freeride-18', 'Freeride 18 自由式粗管', 'Sandstone / Ink 沙棕墨', '#B8A086', '#18181B', '#F97316', 'matte', 'solid', 'alpine_straight', 680, 7.5, ['freeride', 'park'], ['18mm加厚7075铝抵抗雪板磕断', '加宽粉雪小篮', '舒适抓握'], '极其防磕折的结实全山日常杖。'],
      ['pl-k2-power-carbon', 'Power Carbon 碳纤雕刻', 'Titanium Silver / Red 银红碳', '#94A3B8', '#DC2626', '#111827', 'metallic', 'carbon_weave', 'carbon_ultralight', 880, 8, ['carving', 'all_mountain'], ['14mm超细降风阻全碳管', '高弹极快点杖', '百搭耐看'], '高速切弯如羽毛伴随手中。'],
      ['pl-k2-style-carbon', 'Style Carbon 女神轻碳杖', 'Pearl Rose / Chalk 珍珠玫瑰', '#F4F1EA', '#EC4899', '#334155', 'satin', 'solid', 'carbon_ultralight', 780, 7, ['carving', 'all_mountain'], ['细握把适应女生纤细手掌', '超轻挥动不累肩', '优雅柔和'], '彻底改善欧美粗杆抓握不稳痛点的女士专用细柄全碳杖。'],
    ],
  },
  {
    brand: 'G3',
    country: '加拿大',
    skus: [
      ['pl-g3-via-carbon', 'VIA Carbon 攀登之王', 'Forest Yellow / Carbon 黄黑碳', '#111827', '#EAB308', '#F8FAFC', 'metallic', 'carbon_weave', 'telescopic_touring', 1280, 8.5, ['freeride', 'all_mountain'], ['顶部钩状把手方便伸杆单手拨鞋后跟托', '双色防雪攀登下抓套', '超轻硬'], '专为山岳攀登优化的一体钩头把手，全程不用弯腰就能拨动固定器爬坡档！'],
      ['pl-g3-pivot', 'PIVOT 全铝合金折杖', 'Slate Orange / Black 灰橘', '#334155', '#F97316', '#FFFFFF', 'matte', 'solid', 'telescopic_touring', 1180, 8, ['freeride', 'all_mountain'], ['秒折叠装进30L小雪包', '磁吸防甩大雪篮扣', '零晃动接头'], '单双板通用超级便携折杖。'],
      ['pl-g3-via-alu', 'VIA Aluminum 高韧远征', 'Cobalt Silver / Black 蓝银', '#2563EB', '#D1D5DB', '#18181B', 'metallic', 'solid', 'telescopic_touring', 980, 7.5, ['freeride', 'all_mountain'], ['7075高韧抗折铝杆', '登山大斜坡抓手', '防脱落大锁'], '经济耐造、怎么压都不心疼的重型高山杖。'],
      ['pl-g3-spitfire', 'VIA Short 轻巧女士登山版', 'Glacier Teal / Sand 极光浅青', '#2DD4BF', '#C4B39A', '#18181B', 'matte', 'colorblock', 'telescopic_touring', 1180, 7.5, ['freeride', 'all_mountain'], ['精细女士细手柄', '钩状拨托', '极轻碳身'], '轻盈如风的女玩家野雪探索拐杖。'],
    ],
  },
  {
    brand: 'Rossignol',
    country: '法国',
    skus: [
      ['pl-rossignol-hero-carbon', 'Hero Carbon GS 竞赛弯杖', 'Hero Red / Obsidian 黑红竞赛', '#E11D48', '#141518', '#FFFFFF', 'glossy', 'racing_stripe', 'race_gs_curved', 1280, 9, ['racing', 'carving'], ['赛级Carbon复合弧线弯杆', '金鸡冠军红色图腾', '防滑护把'], '和 Hero Elite 系列双板凑齐一身完整金鸡法式赛场套装。'],
      ['pl-rossignol-tactic-carbon', 'Tactic Carbon 20 全能', 'Ink Navy / Amber 墨蓝金', '#1E293B', '#F59E0B', '#F8FAFC', 'matte', 'carbon_weave', 'carbon_ultralight', 780, 7.5, ['all_mountain', 'carving'], ['20%碳注入抗弯铝混合', '人体工学抓把', '高性价比碳混'], '兼顾碳的轻与铝的耐折，双板通吃高销好品。'],
      ['pl-rossignol-escaper-tel', 'Escaper Telescopic 野雪', 'Pine Grey / Rust 松灰铁锈', '#475569', '#EA580C', '#FFFFFF', 'matte', 'solid', 'telescopic_touring', 880, 7, ['freeride', 'all_mountain'], ['加长泡棉坡面把手', '85mm粉雪可换篮', '铝质牢靠锁'], '价格友好且做工扎实的法系长徒步杖。'],
      ['pl-rossignol-electra-premium', 'Electra Premium Carbon 女子', 'Pearl White / Copper 珍珠铜金', '#F8FAFC', '#D97706', '#18181B', 'satin', 'solid', 'carbon_ultralight', 880, 7.5, ['carving', 'all_mountain'], ['细握径防抖全碳', '轻柔腕带', '珍珠白配铜金'], '崇礼高阶女双板玩家颜值心头好。'],
    ],
  },
];

const skiPoles = expandBrandGroups(poleGroups, (g, s) =>
  makeHardware({
    id: s[0],
    brand: g.brand,
    brandCountry: g.country,
    model: s[1],
    category: 'ski_poles',
    discipline: 'ski',
    colorwayName: s[2],
    primaryColor: s[3],
    secondaryColor: s[4],
    accentColor: s[5],
    finish: s[6],
    pattern: s[7],
    silhouette: s[8],
    price: s[9],
    flexRating: s[10],
    terrainStyle: s[11],
    craftDetails: s[12],
    description: s[13],
    sizes: SIZES.poles,
  })
);

const allItems = [
  ...jackets,
  ...pants,
  ...helmets,
  ...goggles,
  ...snowboards,
  ...snowboardBindings,
  ...snowboardBoots,
  ...skis,
  ...skiBoots,
  ...skiPoles,
];

const catalog = {
  version: '2.0.0',
  updatedAt: '2026-12-06',
  disclaimer:
    '本装备库内置 10 大滑雪品类共 520 款全球主流专业品牌与经典型号参数，配有多版型 3D 轮廓与程序化 PBR 材质，用于实景穿搭与滑行物理模拟；正式商业发布前请切换自研版权资产。',
  items: allItems,
};

fs.writeFileSync(OUT_PATH, JSON.stringify(catalog, null, 2) + '\n', 'utf8');
console.log(`Generated ${allItems.length} gear items -> ${OUT_PATH}`);
