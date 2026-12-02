# 郑和下西洋 · 七次远航大冒险

一个给 **5–9 岁孩子**看的互动历史网页游戏：跟着郑和爷爷出海七次，在卡通航海图上点开航线、玩小游戏、收集航海徽章，认识长颈鹿（麒麟）、狮子、斑马这些远道而来的动物朋友。

一句话：**用「点地图 → 读一段趣事 → 玩一个小游戏 → 收一枚徽章」的节奏，把七下西洋讲成一次可以亲手走的冒险。**

- **面向**：5–9 岁儿童（家长/老师陪读更佳），也适合小学低段历史启蒙课
- **玩法**：探索航线（7 次航行 · 18 个地名）· 6 类互动玩法 · 11 种动物图鉴收集 · 7 枚徽章
- **信息分层**：主页只放「顶栏 + 航海图 + 航海档案 + 本程目标」；任务 / 问答 / 趣事 / 图鉴 / 年表 / 关于各自有入口，点开后在弹层里玩，不铺成长页面
- **不占高度的两个控件**：航次选择默认收起（顶栏「第 N 次航次」按钮或键盘 `V` 呼出浮层，Esc / 点遮罩收起）；浮层里每个航次都标着**这一程的徽章**（章面 + 名字，拿到前灰化、拿到后上色并打 ✓ 角标），一眼看出哪几程已经点亮；地图与年份的史料说明从页脚移进「关于」弹层，页面底部不再常驻两行小字
- **形态**：纯前端静态站点，无后端、无外链资源、可离线运行

**6 个小游戏**（每次航行一个任务 + 一道问答）：

| 玩法 | 代码里的类型 | 干什么 |
| :--- | :--- | :--- |
| 装船大挑战 | `cargo` | 从货物里挑出宝船真正会带的（瓷器/丝绸/茶叶/铁锅），别被「穿越来的」手机、汉堡、汽车、飞机骗到 |
| 季风罗盘 | `compass` | 点罗盘上正确的方位，靠季风一路向南向西 |
| 港口配配对 / 贡品配配对 | `match` | 左边地点、右边作用或贡品，两两配对 |
| 找一找 | `seek` | 在地图上把指定的麒麟或石碑点出来 |
| 抢收漂来的宝物 | `collect` | 浪头过去之前把 6 件宝物全部点进船舱 |
| 快问快答 | `quiz` | 每次航行末尾一道选择题 + 一句解释 |

> 说明：前 5 种是航行任务（`VOYAGES[n].task.kind` 的 5 个取值），第 6 种是独立的问答字段（`VOYAGES[n].quiz`）。7 次航行 = 7 个任务 + 7 道问答，任务类型会复用。

---

## 1. 快速开始

环境要求：**Node 18 或更高**（建议 LTS），包管理用 npm。

```powershell
# 1) 安装依赖
npm install

# 2) 启动开发服务器（默认 http://localhost:5173）
npm run dev

# 3) 生产构建（内部先跑 tsc --noEmit 类型检查，再 vite build）
npm run build

# 4) 本地预览构建产物（默认 http://localhost:4173）
npm run preview
```

其它可用脚本：

| 命令 | 作用 |
| :--- | :--- |
| `npm run dev` | 开发服务器，热更新 |
| `npm run build` | 类型检查 + 打包到 `dist/` |
| `npm run preview` | 用本地静态服务器预览 `dist/` |
| `npm run typecheck` | 只跑 `tsc --noEmit`，不打包 |
| `npm run check:art` | 校验 48 个美术素材槽位契约、文件命名、尺寸、体积与红线规则 |

> 首次 `npm run dev` 时如果浏览器白屏，看一眼终端：多半是某个改动引入了类型错误，`npm run typecheck` 会直接指出行号。

---

## 2. 目录结构

```text
Great-Voyages-of-the-Ming-Dynasty/
├── index.html                 # 唯一 HTML 入口，挂载 #root，含 SEO/主题色/描述
├── package.json               # 依赖与脚本（dev / build / preview / typecheck）
├── tsconfig.json              # TypeScript 配置
├── vite.config.ts             # Vite 配置；base: './' 让产物可放任意子目录
├── vercel.json                # Vercel 部署配置（框架、构建命令、产物目录、缓存头）
├── zhenghe-voyage-game.html   # 早期单文件设计稿（视觉参考，不参与构建）
├── public/
│   └── favicon.svg            # 站点图标，构建时原样拷到 dist 根
├── scripts/
│   └── verify-art-assets.mjs  # 美术素材槽位契约与 SVG 规范自动验收脚本
├── docs/
│   └── ART-ASSETS.md          # 美术素材生产清单（48 个素材位 + 命名规则 + 验收表）
└── src/
    ├── main.tsx               # React 入口
    ├── App.tsx                # 页面骨架 + 弹层状态（任务/问答/趣事/图鉴/年表）
    ├── components/
    │   ├── MapBoard.tsx       # 航海图：地名圆点、航线、宝船位置、寻宝目标
    │   ├── map/               # 航海图分层（海域/陆地/路线/地名）+ 缩放平移视口 useMapView.ts
    │   ├── Panels.tsx         # 航海档案 / 趣事 / 动物详情 / 图鉴 / 年表 / 关于 / 提示条
    │   ├── Games.tsx          # 任务小游戏与问答
    │   ├── GoalsCard.tsx      # 「本程目标」：一个自动推导的下一步主按钮 + 四个次级入口
    │   ├── Modal.tsx          # 通用弹层（Esc/遮罩关闭、锁滚动、大号版）
    │   └── Hero.tsx           # 顶栏（进度读数 + 航次/图鉴/年表/日志/关于/音效入口）与航次浮层
    ├── data/
    │   ├── voyages.ts         # 7 次航行内容 + 11 种动物图鉴（文案/问答/任务/徽章）
    │   └── ports.ts           # 18 个地名（明代叫法 + 今地 + 地图坐标 + 小知识）
    ├── lib/
    │   ├── art.tsx            # 素材槽位表 + 内置占位图形 + 目录自动扫描
    │   └── hooks.ts           # 进度存档、音效、提示等通用逻辑
    ├── styles/
    │   ├── tokens.css         # 设计令牌：颜色、圆角、描边、硬阴影、字体栈
    │   ├── base.css           # 全局重置与基础排版
    │   ├── layout.css         # 页面整体栅格与响应式布局
    │   ├── panels.css         # 信息面板 / 卡片 / 徽章 / 图鉴样式
    │   ├── games.css          # 小游戏交互样式
    │   └── map.css            # 航海图、航线、地点、装饰样式
    └── assets/
        └── pictures/          # 美术成品投放目录（按素材位 id 命名，见 docs/ART-ASSETS.md）
```

---

## 3. 如何改内容（不需要动组件代码）

所有文字与关卡数据都集中在两个文件里，改完保存即热更新。

### 3.1 `src/data/voyages.ts` —— 文案、动物、问答、任务

下表里的 `VOYAGES[n]` 是**数组下标**（从 0 开始）：第 1 次航行 = `VOYAGES[0]`，第 7 次 = `VOYAGES[6]`。

| 要改什么 | 改哪里 |
| :--- | :--- |
| 某次航行的标题、年份、规模、航线范围 | `VOYAGES[n].title / era / years / depart / scale / range` |
| 途经哪些港口（顺序即航线顺序） | `VOYAGES[n].stops`（填 `src/data/ports.ts` 里的地名 id） |
| 三句话讲清的事件（给孩子看） | `VOYAGES[n].events` |
| 详细档案（给家长/老师看） | `VOYAGES[n].fact` |
| 趣事卡的标题与正文 | `VOYAGES[n].story.title / story.text` |
| 这次带回/进贡了哪些动物 | `VOYAGES[n].animals`（`note` 一句话说明 + `confidence` 证据强度） |
| 通关徽章 | `VOYAGES[n].badge`（`name` / `desc` / `icon`，`icon` 取 `'ship' \| 'stele' \| 'depot' \| 'giraffe' \| 'lion' \| 'compass' \| 'temple'`） |
| 任务小游戏 | `VOYAGES[n].task`（`kind` 取 `'cargo' \| 'compass' \| 'match' \| 'seek' \| 'collect'`） |
| 快问快答 | `VOYAGES[n].quiz`（`q` / `opts` / `ans` 正确项下标，从 0 开始 / `explain`） |
| 动物图鉴条目 | `ANIMALS`（`id` 与素材位 id 的后半段对应，如 `giraffe` ↔ `animal.giraffe`） |

**关于 `confidence`（很重要，别随手改）：**

```ts
confidence: 'record' | 'period'
```

- `'record'` —— **史书明确记载这一次**带回或进贡（例如第五次：忽鲁谟斯送狮子、木骨都束送「花福鹿」）。
- `'period'` —— 史书明确记载**该时期来华**该类动物，但**没有写明是哪一次船队带回的**（例如孔雀、鹦鹉这类常见方物）。

界面上会按这个字段如实标注。**不要把 `'period'` 悄悄升格成 `'record'`**：那是把推测写成史实，给孩子和家长的说明就失真了。拿不准就保守用 `'period'`，并在 `note` 里写清依据。

### 3.2 `src/data/ports.ts` —— 18 个地名的名称与坐标

```ts
liujiagang: {
  id: 'liujiagang',
  name: '刘家港',        // 明代叫法，显示用
  modern: '江苏太仓',    // 今地，帮孩子对上现实
  x: 255, y: 268,        // 坐标，在 1200 × 780 的地图 viewBox 内
  label: 'top',          // 地名胶囊放在圆点上方还是下方
  info: '今江苏太仓。船队在这里集合编队出海……',
}
```

- 坐标 `x / y` 是手工调过的，改一个点，**航线和宝船会自动跟着走**；
- 地名胶囊互相压住时，先调 `label`（`'top'` / `'bottom'`），再用可选的 `dx` 做横向微调；
- 新增地名必须同时补 `id`，并在某个航次的 `stops` 里引用，否则它不会出现在航线上。

### 3.3 改内容后的自检

1. `npm run typecheck` 通过（改 `kind`、`icon`、`ans` 最容易踩类型错）；
2. 七次航行条都能点开，每次的趣事卡、任务、问答文字正确对应；
3. 图鉴里 11 种动物都能解锁，徽章 7 枚都能点亮；
4. 点开任意一枚徽章能看详情：三项条件逐条打勾（未点亮的给出「还差什么」并可一键去做），
   点亮的显示✓角标与获得时间；三项做齐的那一刻会弹提示并响通关音效。

---

## 4. 如何换美术素材（零改代码）

**详细生产清单见 [`docs/ART-ASSETS.md`](docs/ART-ASSETS.md)**（48 个素材位、尺寸、配色、命名规则、验收打勾表）。

机制一句话：

> `src/lib/art.tsx` 用 `import.meta.glob('../assets/pictures/*.{png,svg,webp}', ...)` 在构建时扫描 `src/assets/pictures/` 目录，**文件名主名 = 素材位 id**。

所以美术交付只需要「按名字丢文件」：

```powershell
# src/assets/pictures/animal.giraffe.png  ← 自动被 id: 'animal.giraffe' 的槽位使用
Copy-Item .\交付\animal.giraffe.png src\assets\pictures\ -Force
npm run dev
```

- 目录里**没有**对应文件时，自动渲染内置的简易 SVG 占位图形，页面不会白屏；
- 命名规则：全小写、点号分段、无空格（`animal.giraffe.svg` / `icon.cargo.porcelain.png` / `scene.voyage4.webp`）；
- 想加一个**新**素材位（现在清单里没有的），才需要改 `src/lib/art.tsx` 加槽位。

---

## 5. 部署到 Vercel

`vercel.json` 已经写好（`framework: vite`、`buildCommand: npm run build`、`outputDirectory: dist`），下面两条路径任选其一。

### 5.1 路径 A：Git 导入（推荐，后续推代码自动部署）

```powershell
# 1) 推到 GitHub（仓库已 git init 过；没有 origin 时才需要这行）
git remote add origin https://github.com/<你的账号>/<仓库名>.git
git add .
git commit -m "chore: 准备部署"
git branch -M main
git push -u origin main
```

2) 打开 <https://vercel.com/new> → **Import Git Repository** → 选中该仓库；
3) 配置页确认以下几项（Vercel 通常已自动识别，看到就直接 Deploy）：

| 配置项 | 值 |
| :--- | :--- |
| Framework Preset | `Vite`（自动识别） |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Install Command | `npm install` |
| Root Directory | 仓库根目录（保持默认） |

4) 点 **Deploy**，等待构建完成即可拿到 `https://<项目名>.vercel.app`。之后每次 `git push` 到 `main` 都会自动重新部署。

### 5.2 路径 B：Vercel CLI（不想接 Git 时）

```powershell
# 1) 全局安装 CLI（只需一次）
npm i -g vercel

# 2) 在项目根目录登录并部署预览环境
cd F:\AI\Great-Voyages-of-the-Ming-Dynasty
vercel            # 首次会问几次（scope / 是否关联已有项目 / 项目名），一路回车即可

# 3) 预览没问题后发生产
vercel --prod
```

- `vercel`（不带参数）= **预览部署**，每次给一个独立的临时域名；
- `vercel --prod` = **生产部署**，更新正式域名；
- 常用附加参数：`vercel --prod --yes`（跳过确认）、`vercel ls`（列部署）、`vercel logs <url>`（看日志）。

### 5.3 部署前先在本地验证生产构建

```powershell
npm run build && npm run preview
```

`npm run preview` 起的是**真正的静态产物服务器**（默认 <http://localhost:4173>）。这里能跑通，线上基本不会有意外——因为本地预览和 Vercel 看到的是同一份 `dist/`。

### 5.4 关于 `base: './'`

`vite.config.ts` 里设置了 `base: './'`，产物的资源引用全部是**相对路径**。带来的好处：

- 部署在 Vercel 根路径 `https://xxx.vercel.app/` 正常；
- 塞进任意子目录（如 `https://example.com/games/zhenghe/`、公司内网静态目录、U 盘本地打开）也正常，不需要改配置；
- 只有一个 HTML 入口、没有前端路由，因此不需要额外的 rewrite 规则。

---

## 6. 内容与史料说明

- 主要依据：《明史·郑和传》《明实录》；刘家港《通番事迹记碑》（第七次出发前所立，追记前六次航程）；长乐《天妃灵应之记》碑。
- 年份采用**通行年表**：学界对个别航次的起讫月份有异说，本作不展开争议，只取通行说法（如第七次 1431 年启航、1433 年郑和于古里病逝）。
- 动物的 `confidence` 字段如实区分「史书明确记载这一次」与「该时期来华但未写明航次」，界面不做升格（见 §3.1）。
- 地图是**卡通示意图**：不按真实比例，不画现代国界与政区，位置为可读性做过调整，用于讲「大致往哪走」，不能当历史地图引用。

---

## 7. 记录与存档（localStorage，无账号、无后端）

所有记录都只存在**孩子这台设备的浏览器里**，不上传、不需要登录、没有服务器：

| 存什么 | 说明 |
| :--- | :--- |
| `voyage` | 上次看到第几程，刷新后回到同一程 |
| `visited` | 每程走过哪些站点（历史足迹，只增不减，星星与徽章看它） |
| `run` | 本轮探索走到第几站（地图上的宝船与进度条看它，「重新开始」只清它） |
| `taskDone` / `quizDone` | 每程的任务与问答是否完成 |
| `animals` | 已收集的动物 |
| `log` | 航海日志：每次「航线走完 / 任务通关 / 问答答对 / 动物加入 / 点亮徽章」都记一条时间戳，最多保留 200 条 |
| `sound` | 音效开关 |

- **存储位置**：`localStorage` 的键 `zhenghe_v1`（JSON）。
- **写入时机**：每次状态变化后立即写盘；写入失败（隐私模式、配额满）静默忽略，不影响继续玩。
- **点站点＝走到那一站**：点第 i 站时，沿途第 1..i 站一并算走过，进度、船位与「下一站」引导始终同源；回看已经走过的站只挪焦点高亮，宝船停在最远处，不会来回倒着开。
- **读取容错**：字段形状不对或 JSON 损坏时，逐字段退回默认值，绝不白屏；老存档里「跳着点」的记录会按最远站补齐中间站。
- **怎么清空**：顶栏「图鉴」→ 拉到最下面「重置全部进度」→「确定清空」。星星、徽章、动物图鉴、日志与航次一并归零，可从头重玩；**音效开关属于设备偏好，保留不动**。按钮是两段式确认（先点重置、再点确定），误触一下不会丢进度；一点进度都没有时按钮置灰。想绕过界面直接在控制台清，也可执行 `localStorage.removeItem('zhenghe_v1')` 后刷新。
- **跨设备不互通**：换电脑、换浏览器、清浏览器数据都会从零开始——这是"不做账号体系"的直接代价，属预期行为。
- **弹层可看**：顶栏「日志」按钮打开航海日志，按时间倒序列出这条记录。

---

## 8. 无障碍与兼容

- **键盘可操作**：所有可点元素都是原生按钮/可聚焦控件，Tab 可达、Enter/Space 可触发，焦点有可见描边。航次浮层可用 `V` 呼出 / `Esc` 收起（打开时焦点进面板，背景滚动锁住），与其余弹层一致。
- **`prefers-reduced-motion` 降级**：系统开启「减少动态效果」后，宝船航行、面板弹出等动画降为静态或瞬时切换。
- **无外部依赖**：字体走系统字体栈（`tokens.css` 的 `--font-sans`），不加载网络字体；图片全部来自本地 `src/assets/pictures/`，无 CDN、无追踪脚本。
- **离线可跑**：构建产物是纯静态文件，双击本地起个静态服务器即可运行；断网不影响任何功能。
- **颜色与对比**：深色文字（`#4A3527` / `#5A402C`）压在暖纸底（`#FFF6E2`）上，正文对比度足够；不单靠颜色传达状态（徽章/进度都配有文字）。
- **浏览器**：Chrome / Edge / Firefox / Safari 近两年版本。
- **地图可缩放平移**：滚轮 / 触控板捏合 / 双指捏合 / 双击放大，拖动平移，右上角 ＋－ 与「小房子」复位；缩放与平移都被限制在地图边界内（放大后不会露底色）。手机上仍可正常上下滚页面（`touch-action: pan-y`），横向拖动才交给地图。
- **弹层与浮层统一约定**：航次浮层与任务/图鉴/关于等弹层共用同一套行为——Esc 关闭、点遮罩关闭、打开时锁背景滚动、关闭后还原；航次浮层收起时不渲染 DOM，页面高度不受影响。

---

## 9. 许可与致谢

- 史料引用均为公有领域古籍；碑文名称与年份依通行整理本。
- 动物「明代叫什么」的叫法（麒麟、花福鹿、鸵鸡、千里骆驼等）取自明代文献中的通行对译，供儿童理解，不作考据结论。
- 美术素材生产规范见 `docs/ART-ASSETS.md`；素材落地后请同步更新该文档的验收打勾表。