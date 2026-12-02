/**
 * 航海图地理与地形数据（1200 × 780 viewBox · 标准上北下南、左西右东）
 *
 * 严格遵循真实地理方位与零压盖原则：
 * - 东非大陆锚定左侧画幅边缘，勾勒清晰的非洲之角与东非弧线；
 * - 阿拉伯半岛、印度半岛、中南与马来半岛、中国东南沿海各具优雅手绘海岸线与真实海湾，
 *   彼此保持清晰海道间距，绝不互相压盖；
 * - 岛屿（马达加斯加、锡兰、溜山珊瑚礁、苏门答腊、爪哇、台湾、海南）独立落位，
 *   为右下罗盘与各航段留出充裕开阔水域。
 */
import { ANIMAL_MAP } from '../../data/voyages'
import type { Voyage } from '../../data/voyages'

export interface LandShape {
  id: string
  name: string
  d: string
  fill: 'url(#landA)' | 'url(#landB)'
  island?: boolean
}

export const LAND_SHAPES: readonly LandShape[] = [
  {
    id: 'africa',
    name: '东非大陆',
    fill: 'url(#landA)',
    // 锚定左缘（x=18 内框线附近），勾勒辨识度高的非洲之角与柔和东非海岸
    d: 'M18 334 C66 324 124 334 166 360 C196 378 224 398 224 418 C224 436 208 456 198 480 C186 508 178 538 164 572 C152 604 140 638 128 674 C118 704 106 730 88 746 C64 762 34 760 18 746 Z',
  },
  {
    id: 'madagascar',
    name: '马达加斯加',
    fill: 'url(#landB)',
    island: true,
    d: 'M262 634 C278 636 284 664 274 696 C266 720 248 724 240 706 C234 686 246 632 262 634 Z',
  },
  {
    id: 'arabia',
    name: '阿拉伯半岛',
    fill: 'url(#landB)',
    // 西临红海、南临亚丁湾、东探阿曼角、东北凹入波斯湾（霍尔木兹）
    d: 'M226 154 C264 134 328 136 374 160 C406 176 420 198 408 220 C398 238 418 264 410 294 C402 324 374 352 340 370 C310 386 276 388 256 368 C236 348 226 306 216 262 C208 224 206 168 226 154 Z',
  },
  {
    id: 'india',
    name: '印度半岛',
    fill: 'url(#landB)',
    // 经典南亚次大陆：西岸卡提阿瓦微凸与马拉巴尔海岸，南端科摩林角，东岸孟加拉湾
    d: 'M512 168 C562 146 632 150 678 180 C704 198 708 232 694 268 C678 308 656 356 632 406 C614 444 596 476 582 480 C566 482 552 444 538 398 C524 350 510 302 496 262 C486 230 488 182 512 168 Z',
  },
  {
    id: 'lanka',
    name: '锡兰岛',
    fill: 'url(#landA)',
    island: true,
    d: 'M622 496 C638 502 646 528 634 550 C622 564 606 554 606 534 C606 516 610 498 622 496 Z',
  },
  {
    id: 'malay',
    name: '中南与马来半岛',
    fill: 'url(#landB)',
    // 真实优雅的中南半岛轮廓：缅甸西岸弧线 + 越南 S 形东岸 + 清晰暹罗湾凹口 + 匀称马来半岛
    d: 'M752 292 C792 276 846 278 886 300 C902 310 902 332 908 352 C918 378 924 406 908 434 C898 450 882 452 872 438 C860 422 850 412 838 416 C824 420 822 444 832 468 C846 498 870 526 874 554 C876 570 860 578 846 568 C828 556 814 520 802 484 C794 458 794 434 780 418 C762 400 746 376 744 344 C742 320 744 298 752 292 Z',
  },
  {
    id: 'sumatra',
    name: '苏门答腊',
    fill: 'url(#landB)',
    island: true,
    // 与马来半岛隔宽阔马六甲海峡相望
    d: 'M752 590 C770 582 806 604 840 632 C868 654 882 672 872 686 C860 698 820 684 786 656 C758 632 736 600 752 590 Z',
  },
  {
    id: 'java',
    name: '爪哇岛',
    fill: 'url(#landB)',
    island: true,
    // 优雅长岛止于 x=1012，给右下罗盘留出 60px+ 纯净海面
    d: 'M896 694 C930 686 978 688 1006 696 C1018 700 1014 714 992 716 C956 720 914 718 896 708 C886 702 886 696 896 694 Z',
  },
  {
    id: 'china',
    name: '中国东南沿海',
    fill: 'url(#landA)',
    // 位于右上（x>=928, y<=322），拥有长江口、浙江湾、福建丘陵与雷州半岛，不碰中南半岛
    d: 'M942 66 C1014 54 1106 60 1164 84 C1180 96 1178 140 1158 172 C1138 202 1112 204 1094 234 C1076 266 1044 294 1004 310 C972 322 942 320 932 302 C922 282 924 226 926 164 C928 112 928 74 942 66 Z',
  },
  {
    id: 'taiwan',
    name: '台湾岛',
    fill: 'url(#landA)',
    island: true,
    d: 'M1134 258 C1146 262 1150 282 1142 302 C1136 314 1124 314 1120 300 C1116 284 1122 262 1134 258 Z',
  },
  {
    id: 'hainan',
    name: '海南岛',
    fill: 'url(#landA)',
    island: true,
    // 位于雷州半岛正南、北部湾东侧，远离中南半岛与航线
    d: 'M960 338 C974 334 988 340 986 350 C984 360 966 364 954 358 C946 352 948 342 960 338 Z',
  },
]

/** 溜山（马尔代夫）珊瑚小礁群：印度半岛西南方 */
export const MALDIVES_ISLETS: readonly { cx: number; cy: number; rx: number; ry: number }[] = [
  { cx: 506, cy: 536, rx: 5.5, ry: 3.5 },
  { cx: 516, cy: 546, rx: 6.5, ry: 4 },
  { cx: 508, cy: 558, rx: 5.5, ry: 3.5 },
  { cx: 518, cy: 568, rx: 4.5, ry: 3 },
  { cx: 504, cy: 576, rx: 4, ry: 2.5 },
]

/** 手绘连绵小山脉（双峰+暖棕浅勾线，提升绘本感） */
export const HILLS: readonly { x: number; y: number; s: number }[] = [
  { x: 980, y: 122, s: 1.05 },
  { x: 1054, y: 108, s: 0.92 },
  { x: 978, y: 204, s: 0.88 },
  { x: 562, y: 214, s: 1.0 },
  { x: 616, y: 266, s: 0.88 },
  { x: 586, y: 344, s: 0.8 },
  { x: 828, y: 304, s: 0.82 },
  { x: 76, y: 392, s: 0.96 },
  { x: 64, y: 554, s: 0.88 },
]

/** 阿拉伯半岛暖色沙丘波纹 */
export const DUNES: readonly { x: number; y: number; s: number }[] = [
  { x: 288, y: 192, s: 0.95 },
  { x: 334, y: 236, s: 0.9 },
  { x: 294, y: 304, s: 0.85 },
]

/** 柔和草坡色块 */
export const MEADOWS: readonly { cx: number; cy: number; rx: number; ry: number }[] = [
  { cx: 1004, cy: 158, rx: 38, ry: 18 },
  { cx: 984, cy: 256, rx: 28, ry: 13 },
  { cx: 586, cy: 256, rx: 32, ry: 16 },
  { cx: 620, cy: 528, rx: 11, ry: 7 },
  { cx: 836, cy: 364, rx: 24, ry: 13 },
  { cx: 92, cy: 454, rx: 30, ry: 15 },
  { cx: 74, cy: 612, rx: 24, ry: 13 },
]

/** 陆地微小手绘树丛（点缀绿洲与森林，不抢眼） */
export const TREE_TUFTS: readonly { x: number; y: number }[] = [
  { x: 1036, y: 174 },
  { x: 960, y: 262 },
  { x: 614, y: 318 },
  { x: 846, y: 326 },
  { x: 112, y: 416 },
]

/** 古海图针路辐射线（从右下罗盘中心 1112, 682 向外辐射） */
export const RHUMB_CENTER = { x: 1112, y: 682 } as const
export const RHUMB_ANGLES: readonly number[] = [-168, -150, -132, -114, -96, -184]

/** 海域水名标注（严格落于开阔海面，与所有港口胶囊及陆地零压盖） */
export const SEA_LABELS: readonly { x: number; y: number; text: string; sub?: string; rot?: number }[] = [
  { x: 1054, y: 468, text: '南  海', rot: -6 },
  { x: 706, y: 422, text: '孟加拉湾', rot: 5 },
  { x: 430, y: 398, text: '阿拉伯海', rot: -8 },
  { x: 406, y: 618, text: '西  洋', sub: '印度洋', rot: -4 },
]

/** W3 双层视差波浪曲线 + 水面流光微闪 */
function buildWaveStrip(y: number, amp: number, step = 48): string {
  const parts: string[] = [`M-96 ${y}`]
  for (let x = -96; x < 1344; x += step) {
    const cx = x + step / 2
    parts.push(`Q${cx} ${y - amp} ${x + step} ${y}`)
  }
  return parts.join(' ')
}

export const WAVE_LAYER_SLOW: readonly string[] = [
  buildWaveStrip(126, 6.5, 48),
  buildWaveStrip(268, 7, 48),
  buildWaveStrip(426, 6.5, 48),
  buildWaveStrip(574, 7, 48),
  buildWaveStrip(712, 6.5, 48),
]

export const WAVE_LAYER_FAST: readonly string[] = [
  buildWaveStrip(196, 5.5, 48),
  buildWaveStrip(348, 6, 48),
  buildWaveStrip(502, 5.5, 48),
  buildWaveStrip(646, 6, 48),
]

export const WATER_SHIMMERS: readonly { x: number; y: number; w: number; delay: number }[] = [
  { x: 356, y: 472, w: 34, delay: 0 },
  { x: 454, y: 544, w: 40, delay: -1.4 },
  { x: 682, y: 512, w: 32, delay: -2.6 },
  { x: 718, y: 642, w: 38, delay: -0.9 },
  { x: 966, y: 548, w: 36, delay: -3.1 },
  { x: 1068, y: 404, w: 30, delay: -2.0 },
  { x: 318, y: 586, w: 34, delay: -1.8 },
  { x: 584, y: 668, w: 42, delay: -0.5 },
]

/** 季风流线（东北→西南吹向） */
export const MONSOON_STREAMS: readonly string[] = [
  'M1090 368 Q1016 392 942 424 T812 482',
  'M1020 420 Q944 446 868 476 T740 524',
  'M784 358 Q712 384 644 416 T518 468',
  'M544 310 Q468 334 396 368 T282 418',
]

/* ============================================================
   路线上的陆地动物定位（按航次与经过站点一一对应到正确地块）
   ============================================================ */

export interface LandAnimalPlacement {
  id: string
  name: string
  alias?: string
  note: string
  x: number
  y: number
  landId: string
  portId: string
}

interface AnimalSpotCandidate {
  portId: string
  landId: string
  x: number
  y: number
}

const ANIMAL_LAND_SPOTS: Record<string, readonly AnimalSpotCandidate[]> = {
  peacock: [
    { portId: 'zhancheng', landId: 'malay', x: 882, y: 344 },
    { portId: 'manlajia', landId: 'malay', x: 848, y: 500 },
  ],
  elephant: [
    { portId: 'xianluo', landId: 'malay', x: 778, y: 342 },
    { portId: 'zhancheng', landId: 'malay', x: 874, y: 346 },
  ],
  parrot: [
    { portId: 'jiugang', landId: 'sumatra', x: 788, y: 626 },
    { portId: 'manlajia', landId: 'java', x: 954, y: 702 },
  ],
  turtle: [
    { portId: 'jiugang', landId: 'sumatra', x: 794, y: 632 },
    { portId: 'manlajia', landId: 'malay', x: 838, y: 504 },
  ],
  lion: [
    { portId: 'hulumosi', landId: 'arabia', x: 344, y: 222 },
    { portId: 'tianfang', landId: 'arabia', x: 300, y: 256 },
    { portId: 'mugudushu', landId: 'africa', x: 128, y: 440 },
  ],
  leopard: [
    { portId: 'hulumosi', landId: 'arabia', x: 334, y: 304 },
    { portId: 'adan', landId: 'arabia', x: 312, y: 318 },
  ],
  oryx: [
    { portId: 'adan', landId: 'arabia', x: 298, y: 314 },
  ],
  zebra: [
    { portId: 'mugudushu', landId: 'africa', x: 132, y: 462 },
    { portId: 'malin', landId: 'africa', x: 94, y: 586 },
  ],
  camel: [
    { portId: 'bulawa', landId: 'africa', x: 118, y: 526 },
    { portId: 'mugudushu', landId: 'africa', x: 132, y: 456 },
  ],
  ostrich: [
    { portId: 'tianfang', landId: 'arabia', x: 304, y: 298 },
    { portId: 'bulawa', landId: 'africa', x: 68, y: 496 },
    { portId: 'manbasa', landId: 'africa', x: 70, y: 652 },
    { portId: 'zhubu', landId: 'africa', x: 82, y: 584 },
  ],
  giraffe: [
    { portId: 'malin', landId: 'africa', x: 82, y: 620 },
    { portId: 'banggelac', landId: 'india', x: 604, y: 268 },
    { portId: 'adan', landId: 'arabia', x: 306, y: 310 },
  ],
}

export function resolveVoyageLandAnimals(
  voyage: Voyage,
  hideGiraffeForSeek = false,
): LandAnimalPlacement[] {
  const stopSet = new Set(voyage.stops)
  const placed: LandAnimalPlacement[] = []

  for (const va of voyage.animals) {
    if (hideGiraffeForSeek && va.id === 'giraffe') continue
    const info = ANIMAL_MAP[va.id]
    const candidates = ANIMAL_LAND_SPOTS[va.id]
    if (!info || !candidates || candidates.length === 0) continue

    const matched = candidates.find((c) => stopSet.has(c.portId)) ?? candidates[0]
    placed.push({
      id: va.id,
      name: info.name,
      alias: info.alias,
      note: va.note,
      x: matched.x,
      y: matched.y,
      landId: matched.landId,
      portId: matched.portId,
    })
  }

  return placed
}
