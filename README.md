# 崇礼雪季 3D（Chongli Ski 3D）

一款主打 **「真实品牌滑雪装备 3D 穿搭展示 + 崇礼八大雪场实景雪道滑行」** 的 Web 3D 滑雪游戏原型。

## 核心功能

1. **角色设定与流派联动**
   - 自由选择性别、身高（150cm – 200cm，3D 人物与雪板比例同步缩放）以及单板（正脚 Regular / 反脚 Goofy）或双板模式。
   - 自动根据身高与流派计算推荐雪板与雪杖长度。
2. **真实品牌滑雪装备库（10 大品类 × 40 款旗舰装备）**
   - 通用装备：雪服（Arc'teryx、Burton [ak]、The North Face、NOBADAY）、雪裤、头盔（Smith、Oakley、POC、Anon）、球面/柱面镀膜反光雪镜（Oakley Flight Deck、Smith 4D MAG、Anon M4、Dragon PXV）。
   - 单板专属：单板（Burton Custom、CAPiTA DOA、Jones Flagship、Nitro Team Pro）、固定器（Burton Step On / Cartel X、Union Force、FLUX XF）、单板鞋。
   - 双板专属：双板（Atomic Redster G9、Salomon QST 98、HEAD Supershape、Faction Prodigy 2）、双板鞋（Lange RS 130、Atomic Hawx 等）、雪杖（LEKI、Black Diamond、SWIX、Atomic）。
3. **360° 3D 全景试穿 & 社交分享**
   - 支持自由旋转缩放、镜头特写切换（全身 / 头盔雪镜 / 雪板鞋靴 / 背面）、4 种展示动作与 3 种崇礼/影棚背景。
   - **导出高清 OOTD 海报（PNG）**：自动合成 1200×1600 穿搭图 + 真实品牌装备清单与参考总价。
   - **分享 3D 链接**：将完整穿搭参数编码至 `?ootd=...` URL，好友点开即可 360° 查看并同款试穿。
4. **崇礼八大雪场 & 72 条真实雪道实景滑行**
   - 覆盖万龙、云顶滑雪公园、太舞、富龙（含夜场）、翠云山银河（十二星座全收录）、多乐美地（意大利城市全收录）、雪如意、阿那亚·拾雪川（诗意雪道全收录）。
   - 穿着你搭配好的真实装备直接进入雪道滑行，支持键盘/触屏操控、旗门刻滑、公园跳台 360° 炫技、第一人称雪镜视角切换与完赛战绩卡。

## 本地运行

```bash
npm install
npm run dev
```

打开浏览器访问 `http://localhost:5173/`。

## 技术栈

- Vite + React + TypeScript + Tailwind CSS
- Three.js + React Three Fiber (`@react-three/fiber`, `@react-three/drei`)
- Zustand 状态管理
