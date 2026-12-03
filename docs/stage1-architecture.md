# 崇礼 3D 滑雪穿搭与实景滑行游戏 — 阶段 1 架构设计方案

## 1. 技术选型（为什么优先 Web 3D 架构）

本项目的核心传播闭环是 **「真实品牌装备穿搭 → 360° 3D 预览 → 导出海报 / 一键分享链接给朋友看 → 选崇礼雪道直接开滑」**。要实现“点开链接就能 3D 交互看穿搭、抄作业”，**Web 3D（Browser-first）** 是 MVP 到成长期的最优解：

| 维度 | 推荐方案：Web 3D（React Three Fiber） | 备选方案：Unity / Unreal |
| :--- | :--- | :--- |
| **链接分享体验** | 极佳：发一条 URL，朋友微信/浏览器秒开 3D 旋转看穿搭 | 较重：需下载 App 或加载数十 MB WebGL 包 |
| **3D 穿搭换装** | 成熟：GLTF/GLB 骨骼挂点 + PBR 材质热替换 | 极强：影视级次表面散射与布料解算 |
| **物理滑行体验** | 优秀：`@react-three/rapier`（Rust WASM 物理引擎）轻松 60fps | 顶级：复杂粉雪形变、真实布料与多人联机 |
| **开发迭代速度** | 极快：UI + 3D + 导出海报共用一套 TypeScript 技术栈 | 中等：UI 与原生端构建周期较长 |
| **未来升级路径** | 全部 `.glb` 3D 装备模型与 JSON 数据 100% 可无缝迁移到 Unity/UE | — |

### 推荐完整技术栈
- **前端框架**：Vite + React 19 + TypeScript + Tailwind CSS
- **3D 渲染引擎**：Three.js + `@react-three/fiber` + `@react-three/drei` + `@react-three/postprocessing`
- **物理引擎（阶段 3）**：`@react-three/rapier`（WASM 高性能刚体与地形碰撞）
- **状态管理**：Zustand（管理角色身高/性别/流派、当前穿搭 Loadout、雪场选道与局内 HUD）
- **海报导出与链接分享**：Three.js `gl.domElement.toDataURL` + HTML5 Canvas 合成装备清单卡片；`LZ-String` / Base64URL 编码分享链接（阶段 2 **零后端**即可实现永久有效分享链）

---

## 2. 系统总体架构

```mermaid
flowchart TD
    U["用户入口 / 分享链接 (?ootd=...)"] --> A["路由与状态恢复 (Zustand)"]
    A --> B["模块一：角色设定\n身高(150-200cm) / 性别 / 单双板"]
    B --> C["模块二：真实品牌装备穿搭\n(data/gear-catalog.json)"]
    C --> D["模块三：3D 全景试穿台\nOrbitControls + 动作/背景切换"]
    D --> D1["高清 OOTD 海报导出 (PNG)"]
    D --> D2["生成分享链接 (?ootd=Base64)"]
    D --> E["模块四：崇礼八大雪场选道\n(data/chongli-resorts.json)"]
    E --> F["模块五：3D 程序化雪道生成 + 滑行引擎\n(单/双板物理 + 视角切换 + 结算战绩卡)"]
```

---

## 3. 核心数据模型与资产管线设计

### 3.1 目录结构
```text
chongli-ski-game/
├── data/
│   ├── chongli-resorts.json   # 崇礼 8 大雪场 + 72 条真实雪道结构化数据
│   └── gear-catalog.json      # 10 大品类 × 40 款真实品牌旗舰滑雪装备
├── src/
│   └── types/
│       ├── character.ts       # 角色、穿搭 Loadout、分享载荷 Schema
│       ├── gear.ts            # 真实装备视觉 PBR、性能参数与资产路径 Schema
│       ├── resort.ts          # 雪场、雪道与 3D 程序化生成参数 Schema
│       └── index.ts
└── docs/
    └── stage1-architecture.md # 本架构设计文档
```

### 3.2 身高与装备动态适配规则
1. **角色比例缩放**：以 175cm（男）/ 165cm（女）为标准骨骼基准 `scale = heightCm / baseHeight`，同时微调肩宽与头身比，避免单纯等比缩放导致头盔显得过大。
2. **雪板长度自动推荐**：
   - **单板**：推荐长度 ≈ `heightCm - 20` cm（±3cm，取决于自由式或大山刻滑倾向），例如 175cm 推荐 154–158cm。
   - **双板**：推荐长度 ≈ `heightCm - 10` cm（全山）至 `heightCm`（竞速大回转），雪杖长度 ≈ `heightCm × 0.68`。
3. **单双板互斥槽位校验**：
   - 选 **单板 (`snowboard`)**：强制挂载 `snowboard` + `snowboard_bindings` + `snowboard_boots`，隐藏双板与雪杖槽位。
   - 选 **双板 (`ski`)**：强制挂载 `skis` + `ski_boots` + `ski_poles`，隐藏单板与固定器槽位。

### 3.3 真实品牌 3D 外观的“两步走”策略
为了让项目在阶段 2 就能立刻看到高还原度 3D 穿搭，且后续可无缝升级到电影级真实外观：
- **V1（快速原型阶段）**：采用**参数化高精廓形网格 + 程序化真实配色/图案 Canvas 贴图**（利用 `gear-catalog.json` 中的官方主色、辅色、点缀色、图案类型、镜片镀膜反光色与粗糙度），确保 Burton [ak] 拼色、Arc'teryx Rush 黄橘硬壳、Oakley Prizm 火炬红球面镜、Atomic 小红板、Lange 朗格蓝鞋等核心辨识特征一眼可认。
- **V2（高精度真实模型替换）**：每件装备均已预留 `visual.assets.modelGlb` 与 PBR 贴图字段（Albedo / Normal / Roughness）。只需将真实扫描或 Blender 建模导出的 `.glb` 放入对应路径，渲染组件自动优先加载 GLB 并挂载到人体对应骨骼（`Head`、`Spine`、`LeftFoot`、`RightHand` 等），无需改动任何业务代码。

---

## 4. 崇礼雪场 3D 地形演进方案

1. **阶段 1（已完成）**：全覆盖崇礼 8 大主力雪场（万龙、云顶、太舞、富龙、翠云山银河、多乐美地、雪如意、阿那亚·拾雪川），共整理 **72 条真实雪道** 的官方名称、难度分级、长度、平均/最大坡度、落差与地形特色。
2. **阶段 3（程序化真实参数还原）**：
   - 读取每条雪道的 `lengthM`、`avgWidthM`、`avgSlopeDeg`、`maxSlopeDeg` 与 `proceduralProfile`（蜿蜒度、起伏度、树林密度、时段光照、可复现 `seed`）。
   - 使用 Catmull-Rom 3D 样条曲线生成对应长度与真实坡度的雪道网格，两侧自动排布崇礼标志性的白桦林/樟子松、橙色安全防护网、雪道难度指示牌（绿/蓝/红/黑）以及对应雪场的氛围（如富龙夜场高杆灯、云顶冬奥 U 池、翠云山立交桥）。
3. **远期升级（真山实景 GIS）**：
   - 利用每个雪场已录入的经纬度坐标，对接 **OpenSkiMap（OSM 真实雪道 GPS 轨迹）+ 30m/12.5m ALOS DEM 数字高程图**，将程序化样条升级为 1:1 崇礼真实山体地形。

---

## 5. 下一步执行计划（进入阶段 2）
确认本方案与数据无误后，阶段 2 将直接搭建可运行的 Web 3D 项目，交付：
1. 身高 / 性别 / 单双板选择器与实时装备推荐。
2. 40 款真实品牌装备的分类选装面板与“全身装备估价清单”。
3. 3D 实时换装展示台（支持 360° 旋转、局部特写镜头、动作与背景切换）。
4. 一键导出带装备清单的高清 OOTD 穿搭海报（PNG）+ 可还原完整穿搭的分享链接。
