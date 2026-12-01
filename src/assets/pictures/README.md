# 美术素材投放说明

把正式美术素材（PNG / SVG / WebP）直接放进本目录即可，**不需要改任何代码**。

## 命名规则

文件名（不含扩展名）就是「素材位 id」，构建时由 `src/lib/art.tsx` 自动发现：

```
src/assets/pictures/animal.giraffe.png   →  素材位 'animal.giraffe'
src/assets/pictures/scene.pirate.webp    →  素材位 'scene.pirate'
src/assets/pictures/badge.compass.svg    →  素材位 'badge.compass'
```

没有对应文件的素材位会自动画手绘风占位图形（粗棕描边 + 纯色填充 + 中文短标签），
所以缺图时界面依然是完整的，只是简单一些。

## 规格建议

| 项 | 建议 |
| :--- | :--- |
| 尺寸 | 512 × 512（方形，方便统一缩放） |
| 背景 | 透明底 PNG / WebP，或带透明区域的 SVG |
| 风格 | 手绘卡通：描边色 `#5A402C`，粗描边 2.5–4px（按 512 画布折算），圆角、硬阴影，不用写实画法、不用模糊渐变阴影 |
| 文件体积 | 单张尽量 ≤ 300 KB（图片压一遍再放进来） |
| 格式 | 优先 WebP（体积小），复杂插画用 PNG，图标类可用 SVG |

## 当前会去查找的素材位

动物（`Art` 用，`spec.figure` 决定占位造型）：

```
animal.giraffe      长颈鹿（麒麟）
animal.lion         狮子
animal.leopard      金钱豹
animal.ostrich      鸵鸟
animal.zebra        斑马（花福鹿）
animal.camel        骆驼
animal.oryx         长角羚
animal.elephant     大象
animal.peacock      孔雀
animal.parrot       鹦鹉
animal.turtle       玳瑁
```

徽章（`BadgeArt` 用）：

```
badge.ship      宝船
badge.stele     三语石碑
badge.depot     官厂
badge.giraffe   麒麟
badge.lion      狮子
badge.compass   罗盘与季风
badge.temple    天妃碑
```

货物（`CargoArt` 用，可选）：

```
cargo.porcelain  cargo.silk  cargo.tea  cargo.iron
cargo.phone      cargo.burger  cargo.car  cargo.plane
```

场景与其它（`Art` 用，没有 `figure` 时显示药丸形占位）：

```
scene.*   icon.*   map.*   …
```

## 注意

- 只识别 `*.png` / `*.svg` / `*.webp` 三种扩展名（`art.tsx` 里的 glob 写死的）。
- 文件名区分大小写，全部用小写 + 点号分段。
- 换图后重启 `npm run dev`（新增文件时 Vite 需要重新扫描目录）。
- 新素材位想被用到，需要调用方传同样的 `spec.id`；占位会自动兜底，不会出现破图。