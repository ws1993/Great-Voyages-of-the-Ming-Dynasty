# 美术素材投放说明

把正式美术素材（SVG / PNG / WebP）直接放进本目录即可，**不需要改任何前端代码**。

> 完整生产工单、配色令牌、各槽位画面要点与验收打勾表，请以 [`docs/ART-ASSETS.md`](../../../docs/ART-ASSETS.md) 为准；代码侧唯一槽位事实源见 [`src/lib/art.tsx`](../../lib/art.tsx) 中的 `ART_SLOTS`。

## 命名规则

文件名（不含扩展名）就是「素材位 id」，全部**小写 + 点号分段、无空格、无下划线、不建子目录**，构建时由 `src/lib/art.tsx` 自动扫描绑定：

```text
src/assets/pictures/animal.giraffe.svg        →  素材位 'animal.giraffe'
src/assets/pictures/icon.cargo.porcelain.svg  →  素材位 'icon.cargo.porcelain'
src/assets/pictures/scene.voyage4.svg         →  素材位 'scene.voyage4'
src/assets/pictures/badge.compass.svg         →  素材位 'badge.compass'
```

若某个素材位文件缺省，界面会自动回退到内置手绘风 SVG 图形，不会出现破图或白屏。

## 规格一览

| 分组 | 数量 | 标准画布 | 背景 | 核心规范 |
| :--- | :--- | :--- | :--- | :--- |
| `animal.*` | 11 | `512 × 512` | 透明底 | 描边 `#5A402C`（2–4px）、四周留 ≥8% 安全边距 |
| `icon.*` / `icon.cargo.*` | 15 | `256 × 256` | 透明底 | 描边 `#5A402C`（2–3px）；其中 `icon.gem` 为 `#FFFDF6` 单色填充可着色版 |
| `badge.*` | 7 | `256 × 256` | 正圆外透明 | 正圆直径 220，外圈 `#5A402C`（8–10px），底色柠檬 `#FFC93C` / 珊瑚 `#FF7457` 交替 |
| `scene.voyage1..7` | 7 | `1200 × 800` | 实色分段底 | 3:2 横图，无渐变，上下避让安全边，不出现任何文字 |
| `hero.banner` + `map.deco.*` | 8 | `1600 × 400` / `256 × 256` | 透明底 | 横幅左轻右重；海图装饰单色平涂 + `#5A402C` 描边 |

通用红线：**单文件 < 120KB**、严禁图内出现任何文字/数字/印章字样、严禁渐变与写实光影、严禁纯黑 `#000000` 与清单外色相。

## 一键自检

投放或替换文件后，在项目根目录运行：

```powershell
npm run check:art
```

脚本会自动核对 48 个槽位命名、扩展名冲突、`< 120KB` 体积上限、SVG `viewBox`、图层分组与全部红线规则。
