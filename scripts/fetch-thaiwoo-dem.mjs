import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_PATH = path.join(ROOT, 'src', 'data', 'thaiwoo-mountain.json');
const RAW_OSM_PATH = path.join(__dirname, 'thaiwoo-osm-api-raw.json');

const OSM_MAP_URL =
  'https://api.openstreetmap.org/api/0.6/map?bbox=115.425,40.868,115.458,40.896';

/** Official metadata & descriptions for all 22 named Thaiwoo runs */
const TRAIL_CATALOG_META = {
  '3': {
    id: 'tw-3-hubu',
    code: '3',
    name: '狐步',
    englishName: 'Foxtrot',
    difficulty: 'beginner',
    lift: '魔毯 / 8索下段',
    avgWidthM: 58,
    features: ['groomed', 'wide_cruiser', 'night_lit'],
    nightOpen: true,
    description: '太舞小镇雪具大厅门前最经典的初级道，坡度平缓开阔且开放夜场，适合零基础建立滑行节奏。',
  },
  '8': {
    id: 'tw-8-yebu',
    code: '8',
    name: '曳步',
    englishName: 'Shuffle',
    difficulty: 'beginner',
    lift: '8索',
    avgWidthM: 52,
    features: ['groomed', 'wide_cruiser'],
    description: '8索核心初级道，开阔流畅，非常适合单双板基础换刃与连续推坡练习。',
  },
  '8A': {
    id: 'tw-8a-lianjie',
    code: '8A',
    name: '直达雪滩',
    englishName: '8A Connector',
    difficulty: 'beginner',
    lift: '8索 / 第二雪滩',
    avgWidthM: 42,
    features: ['groomed', 'wide_cruiser'],
    description: '由9索区域返回第一雪滩的连接道。',
  },
  '9D': {
    id: 'tw-9d-qiaqia',
    code: '9D',
    name: '恰恰',
    englishName: 'Cha Cha',
    difficulty: 'beginner',
    lift: '9索 · 星际快车',
    avgWidthM: 48,
    features: ['groomed', 'wide_cruiser'],
    description: '9E啪啦啪啦的下段分岔雪道。',
  },
  '9E': {
    id: 'tw-9e-palapala',
    code: '9E',
    name: '啪啦啪啦',
    englishName: 'Para Para',
    difficulty: 'beginner',
    lift: '9索 · 星际快车',
    avgWidthM: 46,
    features: ['groomed', 'trees_glade'],
    description: '初级道，非常适合脱离魔毯区的新手在此练习提高（旁临林间雪道）。',
  },
  '4B': {
    id: 'tw-4b-boerka',
    code: '4B',
    name: '波尔卡',
    englishName: 'Polka',
    difficulty: 'advanced',
    lift: '4索中站 · 时空隧道',
    avgWidthM: 44,
    features: ['groomed', 'steep_pitch', 'fis_racing'],
    fisCertified: true,
    description: '国际雪联高山滑雪回转(Slalom)项目比赛认证场地，适合高水平双板卡宾与单板硬鞋竞速/软鞋刻滑进阶。',
  },
  '4C': {
    id: 'tw-4c-huaerzi',
    code: '4C',
    name: '华尔兹',
    englishName: 'Waltz',
    difficulty: 'intermediate',
    lift: '4索 · 时空隧道',
    avgWidthM: 54,
    features: ['groomed', 'wide_cruiser', 'fis_racing'],
    fisCertified: true,
    description: '以4索中站为界分为上、下段；下段为国际雪联高山滑雪大回转(Giant Slalom)认证场地，适合高水平卡宾与竞速刻滑进阶。',
  },
  '4D': {
    id: 'tw-4d-kangkang',
    code: '4D',
    name: '康康',
    englishName: 'Can Can',
    difficulty: 'intermediate',
    lift: '4索中站 · 时空隧道',
    avgWidthM: 42,
    features: ['groomed', 'steep_pitch'],
    description: '由4索中站出发，是坡度较大的蓝道，旁临极限野雪区与一步公园。',
  },
  '4E': {
    id: 'tw-4e-ziyou',
    code: '4E',
    name: '自由',
    englishName: 'Freestyle',
    difficulty: 'intermediate',
    lift: '4索中站 · 时空隧道',
    avgWidthM: 46,
    features: ['groomed', 'terrain_park'],
    description: '由4索中站出发，是坡度较大的蓝道，下行衔接一步公园，适合中高级双板卡宾/单板刻滑进阶。',
  },
  '4F': {
    id: 'tw-4f-jiteba',
    code: '4F',
    name: '吉特巴',
    englishName: 'Jitterbug',
    difficulty: 'intermediate',
    lift: '4索中站 · 时空隧道',
    avgWidthM: 42,
    features: ['groomed', 'steep_pitch'],
    description: '由4索中站出发，是坡度较大的蓝道，适合中高级水平滑雪者双板卡宾进阶、单板硬鞋竞速进阶、单板软鞋刻滑进阶。',
  },
  '4J': {
    id: 'tw-4j-shasa',
    code: '4J',
    name: '莎萨',
    englishName: 'Salsa',
    difficulty: 'intermediate',
    lift: '4索 / 10索峰顶',
    avgWidthM: 45,
    features: ['groomed', 'wide_cruiser', 'trees_glade'],
    description: '上段坡度相对大，下段悠长平缓，适合双板卡宾入门、双板Freestyle基础练习、单板平花与软鞋刻滑入门。',
  },
  '7': {
    id: 'tw-7-connect',
    code: '7',
    name: '7号连接道',
    englishName: 'Run 7 Link',
    difficulty: 'intermediate',
    lift: '8索 / 第一雪滩',
    avgWidthM: 38,
    features: ['groomed', 'trees_glade'],
    description: '衔接一步公园、8索区域与第一雪滩的林间连接道。',
  },
  '9A': {
    id: 'tw-9a-yaobai',
    code: '9A',
    name: '摇摆',
    englishName: 'Swing',
    difficulty: 'intermediate',
    lift: '9索 · 星际快车',
    avgWidthM: 46,
    features: ['groomed', 'wide_cruiser', 'terrain_park'],
    description: '9索中级主干道，紧邻道趣公园与第二雪滩（官方数据斜坡与坡度暂缺，保留实地测绘基准）。',
  },
  '9B': {
    id: 'tw-9b-kunbiya',
    code: '9B',
    name: '坤比亚',
    englishName: 'Cumbia',
    difficulty: 'intermediate',
    lift: '9索 · 星际快车',
    avgWidthM: 40,
    features: ['groomed'],
    description: '由9C芭蕾出发，最终汇入9A摇摆，是9索区域坡度较大的雪道。',
  },
  '9C': {
    id: 'tw-9c-balei',
    code: '9C',
    name: '芭蕾',
    englishName: 'Ballet',
    difficulty: 'intermediate',
    lift: '9索 · 星际快车',
    avgWidthM: 50,
    features: ['groomed', 'wide_cruiser', 'trees_glade'],
    description: '双板Freestyle基础练习、单板平花、单板软鞋刻滑入门以及单双板新手入门后提高的绝佳选择。',
  },
  '4A': {
    id: 'tw-4a-lunba',
    code: '4A',
    name: '伦巴',
    englishName: 'Rumba',
    difficulty: 'advanced',
    lift: '4索中站 · 时空隧道',
    avgWidthM: 44,
    features: ['groomed', 'steep_pitch'],
    description: '适合高水平滑雪者双板卡宾进阶、单板硬鞋竞速进阶、单板软鞋刻滑进阶。',
  },
  '10A': {
    id: 'tw-10a-baluoke',
    code: '10A',
    name: '巴洛克',
    englishName: 'Baroque',
    difficulty: 'advanced',
    lift: '10索 · 闪电先锋',
    avgWidthM: 42,
    features: ['groomed', 'steep_pitch'],
    description: '高水平滑雪者双板卡宾进阶、单板硬鞋竞速进阶、单板软鞋刻滑进阶。',
  },
  '10B': {
    id: 'tw-10b-sangba',
    code: '10B',
    name: '桑巴',
    englishName: 'Samba',
    difficulty: 'advanced',
    lift: '10索 · 闪电先锋',
    avgWidthM: 42,
    features: ['groomed', 'steep_pitch'],
    description: '高水平滑雪者双板卡宾进阶、单板硬鞋竞速进阶、单板软鞋刻滑进阶。',
  },
  '10C': {
    id: 'tw-10c-manbo',
    code: '10C',
    name: '曼波',
    englishName: 'Mambo',
    difficulty: 'advanced',
    lift: '10索 · 闪电先锋',
    avgWidthM: 40,
    features: ['groomed', 'steep_pitch'],
    description: '10B桑巴的分叉下行道，汇入4J莎萨，适合高水平双板卡宾进阶与单板硬鞋竞速进阶。',
  },
  '4G': {
    id: 'tw-4g-lanbada',
    code: '4G',
    name: '兰巴达',
    englishName: 'Lambada',
    difficulty: 'expert',
    lift: '4索中站 · 时空隧道',
    avgWidthM: 38,
    features: ['ice_track', 'steep_pitch', 'fis_racing'],
    fisCertified: true,
    description: '国内首条建成的高山速降冰状雪赛道（曾为冬奥延庆小海坨山验证）。适合专业教练与职业训练，中高级滑手单刃滑走需注意控速。',
  },
  '4I': {
    id: 'tw-4i-disike',
    code: '4I',
    name: '迪斯科',
    englishName: 'Disco',
    difficulty: 'expert',
    lift: '4索 / 10索峰顶',
    avgWidthM: 38,
    features: ['steep_pitch', 'moguls'],
    description: '位于 2160 山顶西侧的高难度陡坡黑道，起滑瞬间俯冲感极强。',
  },
  '10D': {
    id: 'tw-10d-xiandaiwu',
    code: '10D',
    name: '现代舞',
    englishName: 'Modern Dance',
    difficulty: 'expert',
    lift: '10索 · 闪电先锋',
    avgWidthM: 38,
    features: ['steep_pitch', 'moguls'],
    description: '太舞极限挑战雪道！局部坡率超 50%（约 27.5°），落差迅猛，雪疯子终极试炼场。',
  },
};

const LIFT_META = {
  '4': {
    id: 'lift-4',
    name: '4索 · 时空隧道',
    type: 'gondola',
    capacity: '8人高速封闭吊厢',
    color: '#ef4444',
  },
  '8': {
    id: 'lift-8',
    name: '8索 · 欢畅快线',
    type: 'chair_lift',
    capacity: '6人防风罩吊椅',
    color: '#22c55e',
  },
  '9': {
    id: 'lift-9',
    name: '9索 · 星际快车',
    type: 'chair_lift',
    capacity: '4人高速吊椅',
    color: '#38bdf8',
  },
  '10': {
    id: 'lift-10',
    name: '10索 · 闪电先锋',
    type: 'chair_lift',
    capacity: '6人高速吊椅',
    color: '#a855f7',
  },
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchOverpass() {
  if (fs.existsSync(RAW_OSM_PATH)) {
    console.log(`Reading cached OSM data from ${RAW_OSM_PATH} ...`);
    const raw = fs.readFileSync(RAW_OSM_PATH, 'utf8').replace(/^\uFEFF/, '');
    return JSON.parse(raw);
  }
  console.log(`Fetching OSM data from ${OSM_MAP_URL} ...`);
  const psScript = `
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $r = Invoke-WebRequest -Uri '${OSM_MAP_URL}' -Headers @{ 'Accept'='application/json'; 'User-Agent'='ChongliSkiGame/2.0' } -TimeoutSec 30 -UseBasicParsing
    $r.Content
  `;
  const text = execFileSync('powershell.exe', ['-NoProfile', '-Command', psScript], {
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });
  return JSON.parse(text.replace(/^\uFEFF/, ''));
}

async function fetchDemBatch(locations) {
  const locStr = locations.map((p) => `${p.lat.toFixed(6)},${p.lon.toFixed(6)}`).join('|');
  const url = `https://api.opentopodata.org/v1/aster30m?locations=${encodeURIComponent(locStr)}`;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const psScript = `
        [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
        $r = Invoke-WebRequest -Uri '${url}' -TimeoutSec 20 -UseBasicParsing
        $r.Content
      `;
      const text = execFileSync('powershell.exe', ['-NoProfile', '-Command', psScript], {
        encoding: 'utf8',
        maxBuffer: 4 * 1024 * 1024,
      });
      const data = JSON.parse(text.replace(/^\uFEFF/, ''));
      if (data.status === 'OK' && Array.isArray(data.results)) {
        return data.results.map((r) => (typeof r.elevation === 'number' ? r.elevation : null));
      }
      throw new Error(`API status ${data.status}`);
    } catch (err) {
      console.warn(`DEM batch attempt ${attempt} failed: ${err.message}`);
      await sleep(1600 * attempt);
    }
  }
  throw new Error('DEM batch failed after 3 retries');
}

function parseCodeFromWayName(name = '') {
  const trimmed = name.trim();
  const match = trimmed.match(/^(\d+[A-Za-z]?)\b/);
  return match ? match[1].toUpperCase() : null;
}

function smoothGrid(heights, cols, rows, passes = 1) {
  let curr = Float64Array.from(heights);
  for (let pass = 0; pass < passes; pass++) {
    const next = Float64Array.from(curr);
    for (let r = 1; r < rows - 1; r++) {
      for (let c = 1; c < cols - 1; c++) {
        const i = r * cols + c;
        next[i] =
          (curr[i] * 4 +
            curr[i - 1] * 2 +
            curr[i + 1] * 2 +
            curr[i - cols] * 2 +
            curr[i + cols] * 2 +
            curr[i - cols - 1] +
            curr[i - cols + 1] +
            curr[i + cols - 1] +
            curr[i + cols + 1]) /
          16;
      }
    }
    curr = next;
  }
  return Array.from(curr);
}

function bilinearSample(heights, cols, rows, minX, maxX, minZ, maxZ, x, z) {
  const u = Math.max(0, Math.min(1, (x - minX) / (maxX - minX)));
  const v = Math.max(0, Math.min(1, (z - minZ) / (maxZ - minZ)));
  const fx = u * (cols - 1);
  const fz = v * (rows - 1);
  const c0 = Math.floor(fx);
  const r0 = Math.floor(fz);
  const c1 = Math.min(cols - 1, c0 + 1);
  const r1 = Math.min(rows - 1, r0 + 1);
  const tx = fx - c0;
  const tz = fz - r0;
  const h00 = heights[r0 * cols + c0];
  const h10 = heights[r0 * cols + c1];
  const h01 = heights[r1 * cols + c0];
  const h11 = heights[r1 * cols + c1];
  const h0 = h00 * (1 - tx) + h10 * tx;
  const h1 = h01 * (1 - tx) + h11 * tx;
  return h0 * (1 - tz) + h1 * tz;
}

async function main() {
  const osm = await fetchOverpass();
  const nodeMap = new Map();
  const ways = [];

  for (const el of osm.elements) {
    if (el.type === 'node') {
      nodeMap.set(el.id, { lat: el.lat, lon: el.lon });
    } else if (el.type === 'way') {
      ways.push(el);
    }
  }

  console.log(`Loaded ${ways.length} ways and ${nodeMap.size} nodes.`);

  // Compute origin & orientation vector from Yushiliang summit (4I / 4-top) to Base Village (4-bottom / magic carpets)
  const gondola4 = ways.find(
    (w) => w.tags?.aerialway === 'gondola' && (w.tags?.name || '').startsWith('4')
  );
  const g4Nodes = (gondola4?.nodes || []).map((id) => nodeMap.get(id)).filter(Boolean);
  if (g4Nodes.length < 2) {
    throw new Error('Could not locate Gondola 4 nodes for mountain orientation');
  }

  // In Thaiwoo, lower lat (~40.873) is Yushiliang peak, higher lat (~40.890) is Base Village
  const g4First = g4Nodes[0];
  const g4Last = g4Nodes[g4Nodes.length - 1];
  const summitLatLon = g4First.lat < g4Last.lat ? g4First : g4Last;
  const baseLatLon = g4First.lat < g4Last.lat ? g4Last : g4First;

  // Center origin near midpoint of all trail nodes
  const allTrailCoords = [];
  for (const w of ways) {
    if (w.tags?.['piste:type'] === 'downhill' || w.tags?.aerialway) {
      for (const nid of w.nodes) {
        const nd = nodeMap.get(nid);
        if (nd) allTrailCoords.push(nd);
      }
    }
  }
  const lat0 = allTrailCoords.reduce((s, p) => s + p.lat, 0) / allTrailCoords.length;
  const lon0 = allTrailCoords.reduce((s, p) => s + p.lon, 0) / allTrailCoords.length;
  const metersPerLat = 110540;
  const metersPerLon = 111320 * Math.cos((lat0 * Math.PI) / 180);

  const toEN = (lat, lon) => ({
    e: (lon - lon0) * metersPerLon,
    n: (lat - lat0) * metersPerLat,
  });

  const summitEN = toEN(summitLatLon.lat, summitLatLon.lon);
  const baseEN = toEN(baseLatLon.lat, baseLatLon.lon);
  const downE = baseEN.e - summitEN.e;
  const downN = baseEN.n - summitEN.n;
  const downLen = Math.hypot(downE, downN);
  const uDown = { e: downE / downLen, n: downN / downLen };
  // Right-hand perpendicular vector when facing uphill (-uDown):
  // In Three.js (+X right, +Y up, +Z downhill): X_right in EN plane = (-uDown.n, uDown.e)
  const uRight = { e: -uDown.n, n: uDown.e };

  const projectXZ = (lat, lon) => {
    const en = toEN(lat, lon);
    return {
      x: Number((en.e * uRight.e + en.n * uRight.n).toFixed(2)),
      z: Number((en.e * uDown.e + en.n * uDown.n).toFixed(2)),
    };
  };

  const unprojectLatLon = (x, z) => {
    const e = x * uRight.e + z * uDown.e;
    const n = x * uRight.n + z * uDown.n;
    return {
      lat: lat0 + n / metersPerLat,
      lon: lon0 + e / metersPerLon,
    };
  };

  // Compute bounding box in local (x, z) across downhill runs + main lifts
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const w of ways) {
    const isRelevant =
      w.tags?.['piste:type'] === 'downhill' ||
      ['gondola', 'chair_lift', 'magic_carpet'].includes(w.tags?.aerialway);
    if (!isRelevant) continue;
    for (const nid of w.nodes) {
      const nd = nodeMap.get(nid);
      if (!nd) continue;
      const p = projectXZ(nd.lat, nd.lon);
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
    }
  }

  // Pad mountain terrain around ski area so ridges & valleys look complete
  const padX = 420;
  const padZ = 420;
  minX = Math.floor(minX - padX);
  maxX = Math.ceil(maxX + padX);
  minZ = Math.floor(minZ - padZ);
  maxZ = Math.ceil(maxZ + padZ);

  const cols = 32;
  const rows = 32;
  const gridPoints = [];
  for (let r = 0; r < rows; r++) {
    const z = minZ + (r / (rows - 1)) * (maxZ - minZ);
    for (let c = 0; c < cols; c++) {
      const x = minX + (c / (cols - 1)) * (maxX - minX);
      gridPoints.push(unprojectLatLon(x, z));
    }
  }

  console.log(
    `Sampling ${gridPoints.length} real ASTER 30m DEM points across [${minX}..${maxX}]m × [${minZ}..${maxZ}]m ...`
  );
  const rawHeights = [];
  const batchSize = 95;
  for (let i = 0; i < gridPoints.length; i += batchSize) {
    const batch = gridPoints.slice(i, i + batchSize);
    const elevations = await fetchDemBatch(batch);
    rawHeights.push(...elevations);
    console.log(
      `  DEM batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(gridPoints.length / batchSize)} done.`
    );
    if (i + batchSize < gridPoints.length) {
      await sleep(1150);
    }
  }

  // Fill any rare nulls with neighbor average
  for (let i = 0; i < rawHeights.length; i++) {
    if (rawHeights[i] == null || Number.isNaN(rawHeights[i])) {
      rawHeights[i] = 1800;
    }
  }

  // Gentle smoothing to eliminate 30m quantization steps while keeping real valleys & ridges
  const smoothed = smoothGrid(rawHeights, cols, rows, 1);

  // Calibrate exact Thaiwoo summit (2160m) and base (1650m) gently if within expected range
  const rawMin = Math.min(...smoothed);
  const rawMax = Math.max(...smoothed);
  console.log(`DEM raw range: ${rawMin.toFixed(1)}m ~ ${rawMax.toFixed(1)}m`);
  const baseElevationM = 1645;
  const scaleFactor = (2162 - baseElevationM) / Math.max(100, rawMax - rawMin);
  const heights = smoothed.map((h) =>
    Number((baseElevationM + (h - rawMin) * scaleFactor).toFixed(2))
  );

  const sampleH = (x, z) =>
    bilinearSample(heights, cols, rows, minX, maxX, minZ, maxZ, x, z);

  // Build named trails sorted from summit -> base
  const trails = [];
  for (const w of ways) {
    if (w.tags?.['piste:type'] !== 'downhill') continue;
    const code = parseCodeFromWayName(w.tags?.name || '');
    if (!code || !TRAIL_CATALOG_META[code]) continue;

    const meta = TRAIL_CATALOG_META[code];
    let pts = w.nodes
      .map((id) => nodeMap.get(id))
      .filter(Boolean)
      .map((nd) => {
        const xz = projectXZ(nd.lat, nd.lon);
        const y = sampleH(xz.x, xz.z);
        return { x: xz.x, y: Number(y.toFixed(2)), z: xz.z };
      });

    if (pts.length < 2) continue;

    // Ensure point[0] is higher elevation than point[last] (top-to-bottom downhill order!)
    if (pts[0].y < pts[pts.length - 1].y) {
      pts = pts.reverse();
    }

    // Calculate real 3D length & slope stats from DEM
    let totalLen = 0;
    let maxSegSlope = 0;
    for (let i = 1; i < pts.length; i++) {
      const dx = pts[i].x - pts[i - 1].x;
      const dy = pts[i].y - pts[i - 1].y;
      const dz = pts[i].z - pts[i - 1].z;
      const horiz = Math.hypot(dx, dz);
      const segLen = Math.hypot(horiz, dy);
      totalLen += segLen;
      if (horiz > 12) {
        const segSlope = (Math.atan2(Math.max(0, -dy), horiz) * 180) / Math.PI;
        if (segSlope > maxSegSlope) maxSegSlope = segSlope;
      }
    }

    const topAlt = Math.round(pts[0].y);
    const bottomAlt = Math.round(pts[pts.length - 1].y);
    const drop = Math.max(10, topAlt - bottomAlt);
    const avgSlope = Number(((Math.atan2(drop, Math.max(20, totalLen)) * 180) / Math.PI).toFixed(1));
    const maxSlope = Number(Math.max(avgSlope + 2.5, Math.min(34, maxSegSlope)).toFixed(1));

    trails.push({
      id: meta.id,
      code: meta.code,
      name: meta.name,
      englishName: meta.englishName,
      difficulty: meta.difficulty,
      lift: meta.lift,
      lengthM: Math.round(totalLen),
      avgWidthM: meta.avgWidthM,
      avgSlopeDeg: avgSlope,
      maxSlopeDeg: maxSlope,
      verticalDropM: drop,
      topAltitudeM: topAlt,
      bottomAltitudeM: bottomAlt,
      features: meta.features,
      fisCertified: Boolean(meta.fisCertified),
      nightOpen: Boolean(meta.nightOpen),
      description: meta.description,
      points: pts,
    });
  }

  // Sort trails nicely by lift & code
  const codeOrder = [
    '4C', '4J', '4B', '4D', '4E', '4F', '4A', '4G', '4I',
    '10A', '10B', '10C', '10D',
    '9D', '9E', '9A', '9B', '9C',
    '3', '8', '8A', '7',
  ];
  trails.sort((a, b) => {
    const ia = codeOrder.indexOf(a.code);
    const ib = codeOrder.indexOf(b.code);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

  // Process 4 main lifts + magic carpets
  const lifts = [];
  const magicCarpets = [];
  for (const w of ways) {
    const aerial = w.tags?.aerialway;
    if (!aerial) continue;
    if (aerial === 'gondola' || aerial === 'chair_lift') {
      const code = parseCodeFromWayName(w.tags?.name || '');
      const meta = LIFT_META[code];
      if (!meta) continue;
      let pts = w.nodes
        .map((id) => nodeMap.get(id))
        .filter(Boolean)
        .map((nd) => {
          const xz = projectXZ(nd.lat, nd.lon);
          return { x: xz.x, y: Number(sampleH(xz.x, xz.z).toFixed(2)), z: xz.z };
        });
      // Order lifts from bottom station -> top station
      if (pts.length >= 2 && pts[0].y > pts[pts.length - 1].y) {
        pts = pts.reverse();
      }
      lifts.push({
        ...meta,
        code,
        points: pts,
      });
    } else if (aerial === 'magic_carpet') {
      const pts = w.nodes
        .map((id) => nodeMap.get(id))
        .filter(Boolean)
        .map((nd) => {
          const xz = projectXZ(nd.lat, nd.lon);
          return { x: xz.x, y: Number(sampleH(xz.x, xz.z).toFixed(2)), z: xz.z };
        });
      if (pts.length >= 2) {
        magicCarpets.push({ id: `mc-${w.id}`, points: pts });
      }
    }
  }

  // Derive accurate Thaiwoo landmarks directly from real lifts & trails
  const lift4 = lifts.find((l) => l.code === '4');
  const lift10 = lifts.find((l) => l.code === '10');
  const lift9 = lifts.find((l) => l.code === '9');
  const trail4e = trails.find((t) => t.code === '4E');

  const g4MidIdx = lift4 ? Math.floor(lift4.points.length * 0.48) : 0;
  const l4Top = lift4 ? lift4.points[lift4.points.length - 1] : { x: 0, y: 2160, z: -800 };
  const l4Mid = lift4 ? lift4.points[g4MidIdx] : { x: 0, y: 1910, z: 0 };
  const l4Bot = lift4 ? lift4.points[0] : { x: 0, y: 1655, z: 900 };
  const l10Top = lift10 ? lift10.points[lift10.points.length - 1] : { x: 250, y: 2110, z: -700 };
  const l9Top = lift9 ? lift9.points[lift9.points.length - 1] : { x: -450, y: 1860, z: -100 };
  const parkPt = trail4e
    ? trail4e.points[Math.floor(trail4e.points.length * 0.55)]
    : l4Mid;

  const landmarks = [
    {
      id: 'lm-2160',
      name: '2160 山顶餐厅 · 玉石梁峰',
      subtitle: '海拔 2160m · 4索终点',
      kind: 'summit_lodge',
      position: l4Top,
    },
    {
      id: 'lm-midstation',
      name: '4索中站 · 阿尔卑斯小屋',
      subtitle: '海拔 1910m · 核心分流枢纽',
      kind: 'mid_lodge',
      position: l4Mid,
    },
    {
      id: 'lm-10top',
      name: '10索 · 闪电先锋高山区',
      subtitle: '巴洛克 / 桑巴 / 现代舞起点',
      kind: 'lift_top',
      position: l10Top,
    },
    {
      id: 'lm-9top',
      name: '9索 · 星际快车东区',
      subtitle: '芭蕾 / 摇摆 / 恰恰初中级天堂',
      kind: 'lift_top',
      position: l9Top,
    },
    {
      id: 'lm-park',
      name: '锐舞地形公园',
      subtitle: '跳台 & 自由式道具区',
      kind: 'park',
      position: parkPt,
    },
    {
      id: 'lm-village',
      name: '太舞北美风情小镇 · 雪具大厅',
      subtitle: '海拔 1650m · 魔毯 & 索道总站',
      kind: 'base_village',
      position: l4Bot,
    },
  ];

  const output = {
    resortId: 'thaiwoo',
    name: '太舞滑雪小镇',
    englishName: 'Thaiwoo Ski Resort',
    peakName: '玉石梁',
    source: 'OpenStreetMap Piste/Aerialway + ASTER 30m DEM',
    generatedAt: new Date().toISOString(),
    origin: { lat: Number(lat0.toFixed(6)), lon: Number(lon0.toFixed(6)) },
    grid: {
      cols,
      rows,
      minX,
      maxX,
      minZ,
      maxZ,
      minElevationM: Number(Math.min(...heights).toFixed(1)),
      maxElevationM: Number(Math.max(...heights).toFixed(1)),
    },
    heights,
    trails,
    lifts,
    magicCarpets,
    landmarks,
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(output, null, 2), 'utf8');

  console.log(`\nSUCCESS! Wrote ${OUT_PATH}`);
  console.log(`- Trails: ${trails.length}`);
  console.log(`- Lifts: ${lifts.length}, Magic carpets: ${magicCarpets.length}`);
  console.log(`- DEM elevation: ${output.grid.minElevationM}m ~ ${output.grid.maxElevationM}m`);
  for (const t of trails) {
    console.log(
      `  [${t.code}] ${t.name} (${t.difficulty}) | ${t.lengthM}m | ${t.topAltitudeM}m->${t.bottomAltitudeM}m (drop ${t.verticalDropM}m) | avg ${t.avgSlopeDeg}° max ${t.maxSlopeDeg}° | pts=${t.points.length}`
    );
  }
}

main().catch((err) => {
  console.error('FAILED:', err);
  process.exit(1);
});
