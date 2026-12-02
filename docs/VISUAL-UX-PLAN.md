# 视觉与交互改造方案 · 以地图为绝对主体

> 状态：**方案待确认，尚未改动任何代码**。本文只描述改造内容、边界、验收方法。
> 勘察范围：`src/App.tsx`、`src/components/*`、`src/styles/*`、`src/lib/art.tsx`、`scripts/verify-art-assets.mjs`。
> 结论先行：四件事都可行，成本从低到高为 **对齐基线 < 海浪 < 动物 < 手册 < 天气**，
> 但对"地图成为视觉中心"的收益排序是 **手册 > 对齐基线 > 海浪 > 动物 > 天气**。

---

## 0. 一个必须先澄清的落点问题

代码里**没有**叫"航海手册"的组件。现页面骨架（[App.tsx](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/App.tsx:254)）只有三块：

| 区块 | 组件 | 形态 |
| :--- | :--- | :--- |
| 顶栏 HUD | `TopBar` | 横条 |
| 主舞台左：地图 | `MapBoard` | 主体 |
| 主舞台右：辅助栏 | `GoalsCard` + `Dossier` | 两张竖卡 |
| 地图下方 | `VoyageTabs` | 航次条 |

其中最接近"手册"的是 **`Dossier`「这一程的航海档案」**（[Panels.tsx](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/components/Panels.tsx:19)），它现在是**一张长卡片**，内含四块内容：航程信息、站点列表、大事记、远道动物。它也是右栏所以比地图更长的原因。

**三个落点，请拍板一个：**

| 方案 | 做法 | 影响面 | 评价 |
| :--- | :--- | :--- | :--- |
| **A（推荐）** | 把 `Dossier` 升级为 4 页可翻的「航海手册」组件，右栏第 2 位就是它 | 新增 1 组件 + 1 样式文件，`Panels.tsx` 的 `Dossier` 保留为纯展示页内容 | 收益最大：右栏高度立刻收敛到地图高度以内，顺手解决"辅助要素比主体高"这个最伤主体性的问题 |
| B | 新增独立「手册」，把档案 + 趣事 + 年表都塞进去 | 触碰弹层体系（`Modal`）与 `App` 状态 | 改动面大，且年表/趣事已有入口，重复所有权 |
| C | 手册做成右下角"书签"，点开才是浮层 | 新增浮层层级 | 最不抢注意力，但 5–9 岁孩子不会主动去点角落，会被忽略 |

下文按 **A** 展开；B/C 只在摆放建议里作为备选提及。

---

## 1. 现状诊断：为什么现在地图还不够"中心"

三条实测证据，都不是感觉：

1. **辅助栏比主体高。** `.stage` 是 `minmax(0,1.62fr) / minmax(320px,1fr)`（[layout.css](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/styles/layout.css:129)），`align-items: start`。左栏高度 = 地图板（顶条 + SVG + 控制条 + 图例），右栏 = 目标卡 + 档案卡，后者内容量远超前者，于是**右栏把首屏拉长，地图在最上方"够不着"第一屏的下半部分**。视觉重心被右侧的文本框接管。
2. **视觉权重没有阶梯。** 地图板与右侧卡片用的是同一档描边与阴影：`.board` 是 `5px 边 / 30px 角 / 0 9px 0 #d9bc8e + 0 16px 30px`（[layout.css](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/styles/layout.css:145)），`.card` 是 `5px 边 / 26px 角 / 0 8px 0 #d9bc8e + --shadow-float`（[panels.css](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/styles/panels.css:13)）。差 1px 的阴影高度，人眼根本读不出"谁是主体"。
3. **度量系统失控。** 全站 CSS 实测：**15 种圆角**（7/8/9/10/11/12/13/14/18/20/22/24/26/30px）、**18 种字号**（10→26px，含 10.5/11.5/12.5/13.5/14.5）、**55 种 padding 写法**、**75 个唯一 hex 色值**（`tokens.css` 只覆盖了其中约 40 个）、`#d9bc8e` 在 8 处直接写字面量而不是 `var(--paper-edge)`。这种密度下，任何"对齐"都只能靠逐个改数值，无法靠规则推导。

结论：**先建度量基线，再做手册，最后加动效**——否则动效做在会变的底盘上，返工一次等于白做。

---

## 2. 优先级总表

| # | 事项 | 优先级 | 收益 | 成本 | 风险 |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | 对齐与度量基线（§6） | **P0** | 高（长期） | 0.5–1 人天 | 低（纯 CSS） |
| 2 | 航海手册 + 翻页（§3） | **P0** | 最高（直接确立主体） | 1.5–2 人天 | 中（交互与无障碍） |
| 3 | 海浪持续动效（§4.1） | **P1** | 高 | 0.5 人天 | 中（重绘性能） |
| 4 | 海洋动物活动（§4.2） | **P1** | 中高 | 0.5–1 人天 | 中（SVG transform 陷阱） |
| 5 | 天气系统（§5） | **P2** | 中 | 1–1.5 人天 | 中（可读性压制） |

执行顺序建议：**1 → 2 → 3 → 4 → 5**。理由：1 让后面所有数值有据可依；2 直接兑现"手册是辅助位"；3/4 是纯增强，可随时回退；5 依赖 3 的变量钩子，必须最后做。

---

## 3. 航海手册（方案 A）

### 3.1 信息结构：一张长卡 → 四页小册

把 `Dossier` 现有四块内容（`voyage` 概览 / `voyage.stops` / `voyage.events` / `voyage.animals`）拆成四页，**内容零删减**：

| 页 | 内容 | 来源（现状行号） |
| :---: | :--- | :--- |
| 1 · 航程 | 航次序号、标题、朝代年号、出发年份大字、范围/规模 chip | [Panels.tsx](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/components/Panels.tsx:43) |
| 2 · 航线 | 站点列表（点一下仍会飞地图、仍高亮"现在在这里"） | [Panels.tsx](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/components/Panels.tsx:70) |
| 3 · 大事 | 事件时间线（原 `events`，改成竖排"记事"样式） | [Panels.tsx](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/components/Panels.tsx:87) |
| 4 · 动物 | 远道动物九宫格（史载/同期标注保留，点击进详情） | [Panels.tsx](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/components/Panels.tsx:97) |

组件拆分：

- 新建 `src/components/Handbook.tsx`：只管翻页状态与交互（`page` / `dir` / `drag`）。
- `Panels.tsx` 的 `Dossier` 改名为内部页组件（或新增 `HandbookPages`），**保持纯展示**——这是 [Panels.tsx](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/components/Panels.tsx:1) 头部约定的硬规矩（不读 localStorage、不做副作用），必须延续。
- 新建 `src/styles/handbook.css`，不动 `panels.css` 里现有 `.dossier*`（先留着给可选回退，收尾再统一删）。
- `App.tsx` 只换一个组件名（[App.tsx](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/App.tsx:300)），其余状态不动。

### 3.2 翻页交互规格（四条路径全支持）

| 触发 | 规则 |
| :--- | :--- |
| 底部左侧「◀ 上一页」/ 右侧「下一页 ▶」 | 第一页时上一页禁用（`disabled` + `aria-disabled`），末页时下一页禁用 |
| 键盘 | 手册获得焦点后 ← → 翻页，Home/End 跳首末；**不劫持全局方向键**（避免和地图站点抢） |
| 指针拖拽 | `pointerdown → move → up`，跟手位移用 `transform: translateX(dx)`；松手判定：`|dx| > 0.25 × 页宽` 或速度 `> 0.4px/ms` 即翻页，否则回弹 |
| 页角折角 | 右下角折角按钮（8–12px 视觉、24px 命中区）点一下翻下一页 |

边界与容错：

- 首页再左拖：只回弹，不循环（循环会让"这是第几页"失去意义）。
- 拖到一半 `pointercancel`（来电、切窗口）：状态复位到当前页，不半开。
- 连续快速点击：仅当上一次翻页动画未结束时不响应，避免页序错乱。
- 页序**不持久化**（v1）。理由：写进 `useProgress` 会动存档结构（[hooks.ts](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/lib/hooks.ts)），而"上次翻到第几页"对连续体验价值极低，不值得为它承担存档迁移风险。

### 3.3 "真手册"的视觉清单（不动画也要像书）

按手感从重到轻排，前四条必须有：

1. **书脊**：左侧 10–12px 深色渐变条 + 右缘一道内阴影，暗示装订。
2. **纸叠**：右侧外沿露出 2 层错位 1–2px 的浅色纸边（`::after`/`::before`），暗示"后面还有页"。
3. **中缝阴影**：当前页越靠近翻页中点，右缘阴影越深（`box-shadow` 变化，不用滤镜）。
4. **页码 + 骑缝**：底栏 `第 2 页 / 共 4 页`，配合竖排小标题（`writing-mode: vertical-rl`）当作书眉。
5. **折角**：右下角三角形，hover 时放大 1.15 倍并变色（`--coral`）。
6. **纸纹**：复用 body 已有的圆点纸纹（[base.css](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/styles/base.css:18)）作为极淡叠层，`opacity ≤ 0.05`。
7. **翻页动效（中档）**：`perspective: 1200px` + `rotateY(±14deg)` + `transform-origin: left/right center`，`--dur-3`（340ms）+ `--ease-spring`。

**不做真"翻书 3D"**：需要把当前页与下一页各裁一半（`clip-path`），元素翻倍、低端机掉帧，且 5–9 岁孩子在斜切变形下读不清字。中档已足够"像书"。

### 3.4 版面辅助位建议（核心诉求）

目标是让手册**服务地图**，所以用"三档视觉权重"把它压到第二档：

| 档 | 成员 | 描边 | 圆角 | 阴影 | 纸色 |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **L1 主体** | 地图板 `.board` | 5px | 30px | `0 9px 0` + 30px 大模糊 | `--paper` 高饱和海色 |
| **L2 辅助** | 顶栏、手册 | 4px | 18px | `0 4px 0`，无大模糊 | `--paper-deep`（更浅） |
| **L3 零件** | 小卡、按钮、chip | 2.5–3.5px | 12–14px | `0 2–3px 0` | 白 |

摆放细则：

- **位置**：右栏第 2 位（现 `Dossier` 位置），第 1 位仍是 `GoalsCard`（唯一主动作，不能被手册挤掉）。
- **高度**：`clamp(300px, 46vh, 420px)`，**必须矮于地图内容区**。这样右栏总高 ≈ 目标卡 + 手册 ≈ 地图板高度，首屏不再被右侧拉长。
- **宽度**：沿用右栏 `minmax(320px, 1fr)`。手册内文控制在每行 20–24 个汉字（12.5px 字号下约 260px 内容宽），超出就分页，**不缩字号**。
- **内部滚动禁止**：手册页内不做 `overflow-y: auto`。一旦出现滚动条，它就从"手册"退化成"面板"，且会和翻页手势抢方向。
- **移动/窄屏**：现在 `≤1080px` 直接塌成单列（[layout.css](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/styles/layout.css:433)），地图在上、手册被推到首屏外。建议改成两档：`1080–760px` 保持两列（地图 `1fr` / 手册 `minmax(280px,0.68fr)`），让手册仍在地图右侧一屏内；`≤760px` 才退回单列，且单列时手册默认只显示封面 + 页码（点击展开），避免手机上占掉半屏。
- **不建议**：把手册放地图下方（会把地图挤下首屏，和诉求相反）；做成浮动贴图卡片（会盖住航线与地名）。

### 3.5 无障碍与回退

- 容器 `role="group"` + `aria-roledescription="航海手册"`；每页 `role="group"` + `aria-label="第 N 页，共 4 页，航程"`。
- 翻页后 `aria-live="polite"` 播报当前页码与页名；焦点留在翻页按钮上，不跳到页面顶部。
- 键盘焦点环沿用全局（[base.css](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/styles/base.css:55)），但手册内部 3D 翻页**不得**用 `outline: none` 抹掉。
- 地图与罗盘里**可点的 SVG 图形**是例外：`<g role="button" tabindex="0">` 若被全局焦点环命中，会围出一个方块黑框（点一下就会留在屏上），所以一律 `.X:focus, .X:focus-visible { outline: none }`，再把焦点环画进图形本身（`.port` / `.land-animal` / `.seek-target` / `.map-egg` / [games.css 的 `.cw`](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/styles/games.css:130)）。原生 `<button>` 与手册仍走全局虚线环。
- `prefers-reduced-motion: reduce` 下：取消 `rotateY`，改为 120ms 透明交叉淡入，翻页仍然可用（功能不降级）。

---

## 4. 地图动效

### 4.0 三条硬约束（先立规矩，否则会踩坑）

1. **CSS `transform` 会覆盖 SVG 的 `transform` 属性。** 地图里所有装饰都是 `<g transform="translate(168 708)">` 形式（如鲸鱼 [MapBoard.tsx](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/components/MapBoard.tsx:789)）。若直接给这个 `<g>` 加 CSS 动画，它会跳到画布原点。
   → 正确做法：**外层 `g` 用属性管位置，内层新增 `g` 用 CSS 管动画**。宝船已经是这个模式（外层 `setAttribute('transform')` + 内层 `.float` 做 `bob`，[MapBoard.tsx](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/components/MapBoard.tsx:443)、[map.css](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/styles/map.css:206)），直接沿用。
2. **只用 CSS 动画，不用 SMIL（`<animate>` / `<animateTransform>`）。** 全局"减少动效"收口只作用于 CSS animation（[base.css](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/styles/base.css:80)），SMIL 不受 `@media` 控制，会绕过无障碍承诺。
3. **只用 `transform` / `opacity`。** 不碰 `stroke-dashoffset` 以外会触发重排/重绘的属性；不碰 `filter` 动画（地图已用两个 `feDropShadow`，再叠滤镜动画会显著掉帧）。

### 4.1 海浪：持续、低速、不抢航线

现有海浪是 `#waves` pattern 平铺在整幅海面上（[MapBoard.tsx](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/components/MapBoard.tsx:650)、[MapBoard.tsx](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/components/MapBoard.tsx:680)），完全静止。

**推荐做法（W3，性能最好）**：保留静态 pattern 作为首帧与降级底，另外**新增两层独立的波浪 `<path>` 组**平铺在海面之上：

- 每层 3 条横向波浪曲线，覆盖宽度 = 画布宽 + 一个波长（`x` 从 `-96` 起，`width` 到 `1296`），保证位移一个周期后无缝接回。
- 两层速度不同（慢层 `26s`、快层 `14s`），形成视差，比单一层"更像活的海"。
- 位移量恰好等于 pattern 周期（96），避免接缝跳变。
- 两层整体 `opacity` 分别 0.22 / 0.34，**不得超过现有最亮那条的 0.38**——海上最亮的东西必须是航线。

**备选（W1，最快落地）**：直接让一层把现有 `#waves` pattern 的 rect 包进 `g.wave-drift` 做 `translateX(0 → 96px)`，10 分钟能上。缺点是整幅 1296×780 的 pattern 会区域重绘，低端机上不如 W3。

**不做**：`filter: url(#turbulence)` 位移贴图。它确实最像水，但在移动端是帧率杀手，且和现有 `feDropShadow` 叠加。

**变量钩子（为天气系统预留）**：`--wave-speed`、`--wave-opacity`、`--wave-amp`（振幅通过 `scaleY` 实现，不动 `d` 路径）。

### 4.2 海洋动物：1 个主角 + 2 个配角，其余保持静止

现有可动的素材都是现成的（`map.deco.whale / dolphin / gull / cloud / coral / star`，见 [art.tsx](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/lib/art.tsx:78)），**不需要新增美术资源**——这点很重要，因为新增素材位有硬门槛（见 §7）。

| 角色 | 动作 | 周期 | 幅度 |
| :--- | :--- | :--- | :--- |
| **鲸鱼**（主角） | "出没"：`opacity 0→1→0` + 下沉/上浮 12px + 轻微 `rotate(±1.5deg)` 摆尾 + 缓慢横移 40px | 24–30s，与其它动物错相位 | 位移不越过空海域边界 |
| **海豚** | 跳跃弧：`translateX + translateY` 四节点 + 入水瞬间 `scaleY` 压扁 | 8–10s，每轮只跳 1–2 次 | 单次跳跃 ≤ 60px |
| **海鸥** | 轻微上下浮动（±4px） | 5s | 小 |
| 水母 / 珊瑚 / 海星 / 宝箱 / 罗盘 / 云 | 水母加"呼吸"起伏（`scaleY` 0.96↔1.04），其余**不动** | — | — |

纪律：

- 地图上同时"在动"的装饰 ≤ 3 个。动得越多，地图越像屏保，越不像"要看地名"的图。
- 云已有 `drift`（[map.css](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/styles/map.css:212)），速度不要再加，避免整图都在飘。
- 所有动物动画的 `animation-delay` 用负值错开（如 `-7s`、`-13s`），首帧就不会"集体同步"。
- 动物不得越过航线与地名胶囊的视觉层级（当前 deco 在航线之前渲染，天然在下层 ✔，保持这个 DOM 顺序）。

---

## 5. 天气系统：可行性评估

**结论：可行，属"中低成本"，但必须限幅；建议做成「每航次一种海况」，不做实时天气。**

### 5.1 为什么可行

- 项目是纯前端静态站（React + Vite，无后端，`base: './'` 可离线部署），天气不需要任何外部数据源。
- 地图内部已是 SVG + CSS 变量体系，海色、波浪、云、船都集中在同一个 SVG 里，**一个 CSS 变量组就能同时驱动它们**。
- 历史契合度极高：郑和船队本就靠季风往返（冬去夏回），"海况随航次变化"不是装饰，是内容。

### 5.2 方案（按史料事件驱动 · 已实施）

> 原方案是「每航次一种海况」。落地时改为**史料事件驱动**：只在《瀛涯胜览》等
> 随行记录确实写到的那一段海上起风浪，没有记载就保持平静。这样天气不是装饰，
> 而是可考的内容。下面三条是实际采用的史料。

| 航次 | 挂在哪段 | 档位 | 给孩子的一句 | 史料出处（原文） |
| :--- | :--- | :--- | :--- | :--- |
| 第一次 | 长乐 → 占城 | `monsoon` | 在长乐等季风 | 《瀛涯胜览·占城国》「自福建福州府长乐县五虎门开，往西南行，好风十日可到」 |
| 第三次 | 古里 → 溜山 | `squall` | 溜山的风与暗流 | 《瀛涯胜览·溜山国》「设遇风水不便，舟师失钉舵船过其溜，落泻水，渐无力而沉没」 |
| 第七次 | 忽鲁谟斯 → 天方 | `squall` | 过海遇飓风 | 《瀛涯胜览·天方国》「过海倘遇飓风，即以此水洒之，风浪顿息」（传说记载，界面如实标注） |

数据模型（`src/data/voyages.ts`）：

```ts
export type SeaState = 'monsoon' | 'squall'
export interface SeaWeather {
  leg: [string, string] // 挂在相邻两站之间的航段
  state: SeaState
  label: string         // 给孩子的一句话
  note: string          // 为什么这一段是这样
  source: string        // 史料原文与出处
}
```

`Voyage` 增加可选字段 `weather?: SeaWeather`，缺省即平静。判定在地图侧：
当前站（`focus` 或下一站）落在这段航线的两端之间 → 该段海况生效，否则 `calm`。

渲染分三层，全部在地图 SVG 内部：

1. **氛围层**：`#sea-veil` 线性渐变（顶部压暗），插在「海 rect」之后、「陆地」之前 → 天然在航线、地名胶囊与船只之下，压不住文字。
2. **粒子层**：`#rain` pattern 斜线，只在 `squall` 开启，`pointer-events: none`。
3. **运动层**：只改 CSS 变量（`--wave-speed` / `--sea-veil` / `--rain`），由 `.map-wrap[data-sea]` 切换，不新增元素。

实测档位：`monsoon` 浪速 12s、veil 0.12；`squall` 浪速 7s、veil 0.2、雨 0.35
（有效不透明度 = opacity × stopOpacity ≈ 0.11，仍在 §5.3 的上限内）。

状态切换用 `transition` 400ms 渐变，**不做闪电/闪白**。

> 苏门答剌「海口浪大，常有船只沉没」也是好材料，但本作没有为该地设站点，
> 没有可挂靠的航段，因此只留在档案里，不做成天气事件——不把推测写死成史实。

### 5.3 硬上限（保可读性，这几条不能谈）

- 任何覆盖层的 `opacity ≤ 0.18`；海色偏移 ≤ 8%。
- 氛围层与粒子层 **`pointer-events: none`**，且 DOM 顺序在文字与航线之前。
- 不得对含文字的 `<g>` 施加位移或抖动（现在 `<text>` 与胶囊是独立元素 ✔）。
- 不得使用 `filter` 动画；不得用 canvas 粒子（成本高、和低端机冲突）。
- `prefers-reduced-motion` 下：雨/风粒子层整体不渲染（`display: none` 或 `opacity: 0`），海况仍靠静态色调差表达。

### 5.4 如果不想做系统：两小时轻量替代

只做 `calm` / `monsoon` 两档，仅调三件事：`--wave-speed`、云速、一条更深的蓝色海面叠加（`opacity 0.08`）。零新组件、零新数据字段（直接按 `voyage.n` 奇偶或写死 3 个例外），收益已拿到 70%。

### 5.5 成本过高的信号（什么时候该砍）

若出现以下任一，就退回 5.4：需要真的"实时"天气（要外部 API、要缓存、要失败降级）、需要按城市/经纬度取气象（引入地理数据）、需要昼夜循环（会牵动全站配色与对比度校验）。

---

## 6. 对齐与度量：统一规则 + 改进清单

### 6.1 四条基线规则（先定规则，再改数值）

1. **4px 栅格**：所有 `padding / margin / gap / 圆角 / 描边` 取 4 的倍数（描边允许 2 与 3 作为细线档）。
2. **圆角四档**：`--r-sm 12px`（零件）/ `--r-md 18px`（辅助卡）/ `--r-lg 26px`→`--r-map 30px`（主体）/ `--r-pill`。**新增数值必须落到已有档位**。
3. **高度四档（硬阴影）**：`--elev-1 0 2px 0` / `--elev-2 0 3px 0` / `--elev-3 0 4px 0` / `--elev-4 0 9px 0` + `--elev-4` 专属大模糊。主体用 `--elev-4`，辅助用 `--elev-3`，零件用 `--elev-1/2`。
4. **条形带统一**：地图板里的三个横条（`.board-top` / `.explorer` / `.legend`）共用一套 `padding: 12px 20px` + `4px dashed var(--paper-rule)`，只是边位不同（上/下）。

### 6.2 改进清单（逐条可执行，含证据）

| # | 问题 | 证据 | 改法 | 优先级 |
| :---: | :--- | :--- | :--- | :--- |
| A1 | 15 种圆角并存 | 全站 CSS 实测 | 收敛到 4 档；`30px` 只在 `.board`，`26px` 只在 `.voyage-bar` | 高 |
| A2 | 硬阴影高度 2/3/4/6/7/8/9/10px 共 8 种 | `layout.css:18,57,92,125,150,253,259,314`、`panels.css:18,433,497,628,746,892,1088,1116,1167,1174,1182,1220` | 建 `--elev-1..4`，替换 | 高 |
| A3 | `#d9bc8e` 字面量 8 处（`--paper-edge` 已存在） | `layout.css` 5 处、`panels.css` 3 处、`games.css`、`map.css` | 全替换为 `var(--paper-edge)` | 高 |
| A4 | 描边宽度 5 档，其中 `.vbtn` 用 `3px`、`.dossier__num` 用 `4px` 字面量 | [layout.css](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/styles/layout.css:336)、[panels.css](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/styles/panels.css:57) | 统一走 `--stroke-xs/sm/md/lg`，去掉字面量 | 高 |
| A5 | 55 种 padding 写法（含 `8px 9px`、`9px 11px 10px`、`14px 22px 10px 22px`） | 全站 CSS 实测 | 全部对齐到 4px 栅格 | 高 |
| A6 | 18 种字号（含 10.5/11.5/12.5/13.5/14.5 半像素） | `panels.css` + `games.css` 实测 | 收到 8 档：11 / 12 / 13 / 14 / 16 / 19 / 22 / 26；`body` 设 `font-size: 16px` 作基线 | 高 |
| A7 | 三个横条重复同一套样式 | [layout.css](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/styles/layout.css:153)、[:194](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/styles/layout.css:194)、[:285](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/styles/layout.css:285) | 提 `.board-strip` 基类，颜色提 `--paper-rule: #e7cfa3` | 中 |
| A8 | 右栏 `gap: 14px` vs 全局 `--gap: 20px` | [panels.css](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/styles/panels.css:6) vs [tokens.css](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/styles/tokens.css:60) | 加 `--gap-sm: 12px` / `--gap-md: 20px`，右栏用 `--gap-md` | 中 |
| A9 | 地图内框 `rect(18,18,1164,744,rx26)` 与外框（`30px` 角 + `5px` 边）不同心 | [MapBoard.tsx](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/components/MapBoard.tsx:686) | 二选一：①贴合（`inset 20` + `rx 5`，按同心公式 `r_inner = r_outer − 边 − inset`）；②**推荐**：承认它是装饰虚线，固定 `inset 20` 并保持 `rx 26`，不再试图同心 | 中 |
| A10 | 右栏与地图只在"外框"顶部对齐，没有内容基线 | `align-items: start` | 给 `.board-top` 固定高 44px、`.explorer` 44px、`.legend` 40px；手册首卡高度即按"地图 SVG 高度"对齐 | 中 |
| A11 | `≤1080px` 直接单列，手册被推到首屏外 | [layout.css](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/styles/layout.css:433) | 加一档 1080→760 的两列（地图 `1fr` / 手册 `minmax(280px,0.68fr)`），760 以下才单列 | 中 |
| A12 | 小屏 `page` 左右 padding 从 20 突降到 12 | [layout.css](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/styles/layout.css:443) | 改 16，落在栅格上 | 低 |
| A13 | `.card h3 .ico` 是 29×29 / 边 2.5 / 角 9，全奇数 | [panels.css](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/styles/panels.css:30) | 28×28 / 角 8 | 低 |
| A14 | 动效时长 token 有 4 档，但地图里 `2.2s / 3.4s / 9s / 24s` 硬编码 | [map.css](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/styles/map.css:30)、[:207](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/styles/map.css:207)、[:213](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/styles/map.css:213)、[:179](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/styles/map.css:179) | 提 `--dur-sail / --dur-bob / --dur-spin / --dur-drift`，与天气系统的 `--wave-speed` 合并成一组 | 中 |
| A15 | 75 个 hex 字面量，token 覆盖不足 | 全站实测 | 至少把复用 ≥3 次的 8 个提为 token（`#e7cfa3`、`#e3c99f`、`#ffdda8`、`#5bb6e0`、`#cdb68f`、`#8a6e50`、`#2c4687`、`#c9a271`） | 中 |
| A16 | 无全局 z-index 阶梯（`0/1/`内联多层） | `layout.css:38,79`、`panels.css` | 定义 `--z-deco / --z-content / --z-sticky / --z-modal` | 低 |
| A17 | `body` 无字号基线，导致半像素字号泛滥 | [base.css](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/styles/base.css:15) | `html { font-size: 16px }` + 类型阶梯注释块 | 高 |
| A18 | 地图 SVG 内部几何自洽（1200×780、坐标多为 4 的倍数） | [MapBoard.tsx](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/components/MapBoard.tsx:597) | **不动**。对齐只在"外壳"层做，不动地图内几何 | — |

### 6.3 落实顺序

1. `tokens.css` 补：`--paper-rule`、`--elev-1..4`、`--gap-sm/md`、`--r-md` 规范注释、字号阶梯注释、`--z-*`、`--dur-map-*`。
2. 全局替换 A3（字面量→token）：纯机械替换，零视觉变化，可单独提交、单独回滚。
3. 按 A1/A2/A4/A5 逐个文件收敛：`layout.css` → `panels.css` → `games.css` → `map.css`。
4. A7/A8/A10/A11 结构调整（会改布局，需截图对比）。
5. A13/A15/A16 收尾。

---

## 7. 护栏：改这些地方之前必须知道

1. **新增地图装饰素材不是"放个 svg 就行"。** `scripts/verify-art-assets.mjs` 硬锁 `ART_SLOTS` 数量为 **48**，且必须与 `docs/ART-ASSETS.md` §10 清单逐项一致，否则 `npm run check:art` 直接 FAIL（[verify-art-assets.mjs](F:/AI/Great-Voyages-of-the-Ming-Dynasty/scripts/verify-art-assets.mjs:43)）。
   → 本方案的所有动效**只用现有 7 个 deco 素材**，不新增素材位。若确实要加（如"鱼群"），必须同改三处：`art.tsx` 的 `ART_SLOTS`、`docs/ART-ASSETS.md` §10、脚本里的 `48` 常量。
2. **不要手改 `dist/`。** 它是构建产物目录，改代码后重新构建覆盖即可。
3. **别改 `prefers-reduced-motion` 的收口方式。** 全站靠 [base.css](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/styles/base.css:80) 一处统一压制，任何绕过它的写法（SMIL、JS 驱动的 rAF 循环动画）都会破坏无障碍承诺。宝船已有的 `matchMedia` 检测（[MapBoard.tsx](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/components/MapBoard.tsx:461)）保持原样。
4. **手册不得引入 localStorage。** 存档结构由 `useProgress` 独占（[hooks.ts](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/lib/hooks.ts)），第二处写入口会造成状态分裂。
5. **`tsc --noEmit` 与 `check:art` 每次收尾必跑。**

---

## 8. 怎么验证（三套，可直接跑）

### 8.1 动效验证

**A. DevTools 面板（人工，5 分钟）**

| 面板 | 操作 | 通过标准 |
| :--- | :--- | :--- |
| Rendering → **Paint flashing** | 静置观察 10s | 不应整幅地图反复泛绿；仅波浪/动物小幅区域闪 |
| Rendering → **Frame rendering stats** | 同上 | FPS 稳定 ≥ 55（桌面）/ ≥ 45（4× CPU 降速） |
| Performance | 录制 5s 静置 | 无 > 50ms 长任务；Scripting 时间接近 0（纯 CSS 动画不该有 JS） |
| Layers | 观察动画元素 | 波浪层、动物层有独立合成层 |
| Rendering → **Emulate CSS media feature `prefers-reduced-motion: reduce`** | 打开后看地图 | 所有循环动画静止；**画面不能破**：波浪回到静态图案、动物停在原位、手册仍可翻页 |

**B. 断言脚本（控制台粘贴，静置时运行）**

```js
// 列出地图内所有带 CSS 动画的元素，人工确认"在动的东西 ≤ 3 个"
[...document.querySelectorAll('.map-svg *')]
  .map(el => [el.tagName + '.' + (el.getAttribute('class') || ''), getComputedStyle(el).animationName])
  .filter(([, n]) => n && n !== 'none');
```

```js
// 减少动效下自检：应全部为 0.001ms，且不得有残留位移
const bad = [...document.querySelectorAll('.map-svg *')].filter(el => {
  const s = getComputedStyle(el);
  return s.animationName !== 'none' && parseFloat(s.animationDuration) > 0.01;
});
console.log('reduced-motion 下仍在动的元素:', bad);
```

**C. 风浪分离检查（肉眼）**：把浏览器缩到 620px 宽，地图进入横向拖动模式（[map.css](F:/AI/Great-Voyages-of-the-Ming-Dynasty/src/styles/map.css:288)），确认波浪与动物动画**不影响横向拖动**（动画层必须 `pointer-events: none`）。

### 8.2 翻页验证

| 用例 | 期望 |
| :--- | :--- |
| 点「下一页」×3 到末页 | 按钮变禁用，页脚显示 `4 / 4`，不再翻 |
| 点「上一页」到首页 | 按钮禁用，左拖只回弹 |
| 键盘 ← → Home End | 与按钮行为一致；焦点不逃出手册 |
| 鼠标拖动 30% 页宽后松手 | 翻页 |
| 鼠标拖动 10% 后松手 | 回弹，页码不变 |
| 拖动中途 `pointercancel`（切标签页） | 复位到当前页，不半开 |
| 连续快速点 10 次 | 页序单调、不错乱、不越界 |
| 触屏模拟拖动 | 与鼠标一致 |
| **内容对拍** | 4 页里站点数 = `voyage.stops.length`、事件数 = `voyage.events.length`、动物数 = `voyage.animals.length`，与原 `Dossier` 完全一致（无内容丢失） |
| 无障碍 | 每页有 `aria-label="第 N 页…"`，翻页有 `aria-live` 播报 |

内容对拍脚本（贴控制台，逐页翻过之后跑）：

```js
const pages = [...document.querySelectorAll('.hb-page')];
console.log('页数', pages.length, '站点', document.querySelectorAll('.hb-page .stop').length,
            '事件', document.querySelectorAll('.hb-page .event').length,
            '动物', document.querySelectorAll('.hb-page .da-item').length);
```

### 8.3 对齐验证

**A. 边缘探针（控制台，任何视口跑一遍）**

```js
const sel = ['.hero', '.board', '.board-top', '.map-wrap', '.explorer', '.legend',
             '.panel > *'];  // .voyage-bar / .site-footer 已退役，见 §12
console.table(sel.map(s => {
  const el = document.querySelector(s); if (!el) return { 选择器: s, 缺失: true };
  const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
  return { 选择器: s, left: Math.round(r.left), right: Math.round(r.right),
           宽: Math.round(r.width), 圆角: cs.borderTopLeftRadius, 描边: cs.borderTopWidth,
           padding: cs.padding };
}));
```

通过标准：
- `.hero`、`.board`、`.panel > *` 的 `left` **完全相同**（同一列对齐）。
- `.board` 的 `right` 与 `.stage` 右栏第一张卡的 `right` 属于同一栅格（不是相等，而是同源 gap）。
- 所有 `padding` 数值能被 4 整除。
- 圆角只出现在 4 个允许值内；描边只出现在 2/3/5（±0.5）。

**B. 断点截图叠差**：1440 / 1280 / 1080 / 768 / 620 / 390 六档各截一张，导入叠加对比（PixelPerfect 或手动差分），重点看：地图板左右边缘、右栏首卡上沿、地图内框与外框的视觉关系。

**C. 样式体检（命令行，改完 CSS 后跑）**

```powershell
# 全站仍有多少种圆角/字号/字面量色值
Select-String -Path src\styles\*.css -Pattern 'border-radius:\s*([0-9]+)px' -AllMatches |
  % { $_.Matches } | % { $_.Groups[1].Value } | Group-Object | Sort-Object {[int]$_.Name}
Select-String -Path src\styles\*.css -Pattern 'font-size:\s*([0-9.]+)px' -AllMatches |
  % { $_.Matches } | % { $_.Groups[1].Value } | Group-Object
(Select-String -Path src\styles\*.css -Pattern '#[0-9A-Fa-f]{3,6}' -AllMatches |
  % { $_.Matches } | % { $_.Value.ToUpper() } | Group-Object).Count
```

目标（相对当前基线）：圆角 15 → ≤ 5，字号 18 → ≤ 9，hex 字面量 75 → ≤ 55。

**D. 构建回归**：`npm run typecheck`、`npm run build`、`npm run check:art` 三条全绿。

---

## 9. 风险与明确不做的事

| 风险 | 缓解 |
| :--- | :--- |
| 手册翻页与地图站点抢方向键 | 手册只在自身有焦点时响应 ←→；不监听 window |
| 波浪平铺位移一周后出现接缝 | 位移量必须等于 pattern 周期（96），覆盖宽度多出一个周期 |
| 动物 CSS transform 覆盖属性 transform，全部跳到原点 | 外层属性管位置、内层 CSS 管动画（§4.0 第 1 条） |
| 天气压低地名/航线可读性 | opacity ≤ 0.18、氛围层插在文字与航线之前的 DOM 位、粒子层 `pointer-events: none` |
| 对齐收敛引发大面积视觉变化 | A3 单独一次机械替换（零视觉变化），其余按文件分批、逐批截图 |
| 右栏变矮后出现大片留白 | 手册高度对齐地图内容区，允许 `GoalsCard` 与手册之间用 `--gap-md` 留白，不做拉伸 |

不做：
- 不做真 3D 翻书（成本/可读性不划算）；
- 不做 SMIL 动画；
- 不做 canvas 粒子天气；
- 不做实时气象 API；
- 不动地图 SVG 内部几何坐标；
- 不新增素材位（除非同步改 48 常量与资产文档）；
- 不把手册做成页内滚动（会退化回面板，并与翻页手势冲突）。

---

## 10. 待你确认的三件事

1. **手册落点**：A（把 `Dossier` 升级为手册，推荐）/ B（新建独立手册）/ C（角落书签浮层）？
2. **手册页数**：4 页（航程 / 航线 / 大事 / 动物，与内容一一对应）是否可以？要不要把「趣事」也并进第 5 页？
3. **天气档位**：先做完整三档（calm / monsoon / squall），还是先做两档轻量版（两小时）验证观感？

---

## 11. 实施记录（已落地，2026-12）

### 11.1 改动的文件

| 文件 | 性质 | 内容 |
| :--- | :--- | :--- |
| `src/styles/tokens.css` | 基线 | 新增 `--elev-1..4`、`--r-card/strip/map`、`--gap-xs/sm/lg`、`--paper-rule`、`--z-*`、`--dur-*`、`--fs-*` 与 8 个高频色变量；原有值全部保留 |
| `src/components/Handbook.tsx` | 新增 | 四页手册（航程 / 航线 / 大事 / 动物）+ 四条翻页路径 |
| `src/styles/handbook.css` | 新增 | 书脊、纸叠、中缝、折角、翻页动画、页 1 紧凑化 |
| `src/components/MapBoard.tsx` | 改造 | 海况派生、`data-sea`、波浪动层、天气氛围层与雨层、三个动物类名、探索条海况 chip |
| `src/styles/map.css` | 新增段 | 波浪 / 鲸鱼 / 海豚 / 海鸥动画、天气变量档位、`reduced-motion` 隐藏动层 |
| `src/styles/layout.css` | 收敛 | `.hero`/`.board` 走 L1/L2 权重、三条带虚线统一为 `--paper-rule`、栅格断点重排 |
| `src/styles/panels.css`、`games.css` | 收敛 | 164 处数值替换（色值 30、字号 29、间距 90、圆角 12、硬阴影 3） |
| `src/data/voyages.ts` | 数据 | `SeaState`/`SeaWeather` 类型 + 三条史料天气 |
| `src/App.tsx`、`src/main.tsx` | 接线 | 用 `Handbook` 替换 `Dossier`；引入 `handbook.css` |

`Dossier` 仍留在 `Panels.tsx` 里未删，作为可回退实现。

### 11.2 与方案的差异（都是实测后改的）

1. **单列断点从 760 提到 900。** 782px 视口下两列把右栏压到 286px，`本程目标`
   被撑到 487px 高，右栏 923px 反而高过地图板 562px——与"地图主体"相反。
2. **手册「史实档案」折叠区允许自身滚动。** 其余三页与页 1 主内容都严格不滚动。
3. **天气从"航次三档"改为"史料事件驱动"**（见 §5.2）。没有记载的航段保持平静。

### 11.3 实测数据

| 检查项 | 结果 |
| :--- | :--- |
| 手册四页内容高度 | need 316 / have 316，四页均不溢出（页 1 压缩前是 381 > 300） |
| 手册高度 vs 地图板 | 420px < 562px（辅助位确实矮于主体） |
| 翻页（按钮路径） | 第 1 / 4 页 → 第 2 / 4 页，页名同步 `航线`；末页 `下一页` 禁用 |
| 天气联动 | 点「下一站」到长乐：`data-sea` 由 `calm` → `monsoon`，chip 显示「在长乐等季风」 |
| 雨层 | `monsoon` 档 `opacity: 0`（只有 `squall` 才下雨），符合设计 |
| 构建 | `npm run typecheck`、`npm run build`、`npm run check:art` 全绿（48/48 素材位） |

### 11.4 你要自己看一眼的两件事

1. **本机系统开启了「减少动效」**（`matchMedia('(prefers-reduced-motion: reduce)')` = `true`）。
   按设计承诺，此时海浪与动物的动层被隐藏（`.waves-drift { display: none }`），
   地图完全静止——这不是没生效。要看到动效：
   Windows 设置 → 辅助功能 → 视觉效果 → 关闭「动画效果」；
   或在 DevTools → Rendering → 勾选 `prefers-reduced-motion: no-preference`。
2. **动效观感**请在关闭减少动效后看：浪层 18s 一循环、鲸鱼 26s 出没、海豚 9s 一跳、
   海鸥 5s 浮动。若觉得闹，只要把 `map.css` 里对应 `animation-duration` 调大即可，
   不需要改结构。

### 11.5 明确未做

- 手册页序不持久化（v1 有意为之，见 §3.2）；
- 水母 / 珊瑚 / 海星保持静止（同时"在动"的装饰控制在 3 个）；
- 天气不做实时天气、不做随机切换、不做闪电；
- 未新增任何素材位（素材位脚本硬锁 48，见 §7）。

---

## 12. 实施记录二：两个「占高度」的控件收敛（2026-12）

### 12.1 需求

用户看图后提了两条：

1. 页脚那两行史料说明（「卡通示意地图，不画现代国界……」）**不要放在下面**，改成专门的「关于」入口，点开在弹窗里说明；
2. 底部「选择航次」那一整条**能不能悬浮、默认隐藏、想换时呼出**，这样不占高度。

两条指向同一件事：**常驻的辅助信息都在跟地图抢首屏高度**。

### 12.2 做法

| 项 | 改前 | 改后 |
| :--- | :--- | :--- |
| 航次选择 | 页面底部常驻一条 `.voyage-bar`（标题 + 7 个按钮），始终占约 110px | 顶栏新增「第 N 次航次 ▾」按钮；点开是 `.voyage-dock` 全屏浮层（遮罩 + 居中面板）。**收起时不渲染 DOM**，高度完全不占 |
| 页脚说明 | `<footer class="site-footer">` 两行小字常驻页面最底 | 顶栏新增「关于」按钮 → `Modal` 里的 `AboutSheet`：作品简介 + 地图与年表 + 怎么玩 + 记录与存档 |
| 呼出方式 | 只能滚到底部点 | 顶栏按钮 / 键盘 `V`；收起：`Esc` / 点遮罩 / 右上角 ✕ / 选中航次后自动收起 |

### 12.3 与既有体系对接（不新增第二套规矩）

- 浮层复用 `Modal` 的行为约定：`role="dialog"` + `aria-modal`、打开时锁背景滚动并在关闭时还原、焦点进面板、`Esc` 关闭；
- 视觉沿用现有语言：遮罩 `rgba(74,53,39,.5)`、面板 `--paper-deep` + 5px `--line` 描边 + `--r-strip` 圆角 + `0 10px 0 var(--gold-deep)` 硬阴影，与 `.modal__card` 同档；
- 层级：`.voyage-dock` `z-index: 60` < `.modal` 70 < `.toast` 90，不会盖住任务/图鉴弹层；
- 动效：入场用现成的 `fadeIn` + `popIn`，`prefers-reduced-motion` 下由 `base.css` 全局规则退化为瞬时切换。

### 12.4 实测数据

| 检查项 | 结果 |
| :--- | :--- |
| 浮层收起时的页面高度 | 比改动前更矮（少掉航次条 + 页脚两块）；浮层展开时 `document.scrollHeight` **不变**（`position: fixed`，不参与布局） |
| 打开 / 关闭路径 | 按钮开 → 面板内 7 个航次按钮；选第 3 次后浮层自动收起、顶栏按钮变「第 3 次航次」、地图标题同步「第三次」 |
| 键盘 | `V` 打开、`Esc` 收起、点遮罩收起三条均通过；打开时 `body.overflow = hidden`，关闭后还原为空 |
| 关于弹层 | 标题「关于本站」，三小节（地图与年表 / 怎么玩 / 记录与存档）+ 简介齐全，内容不溢出、无内层滚动 |
| 构建 | `npm run typecheck`、`npm run build` 全绿 |

### 12.5 顺带修掉的一个裁切

页脚移除后 `.page` 底部内边距被收到 `0`，实测页面底部两张卡（本程目标 / 航海手册）的 5px 描边与 `0 4px 0` 硬阴影会被文档末尾裁掉。
已把底部内边距恢复为 `28px`（窄屏 `24px`），只动底部数值，顶部与侧边不动。
