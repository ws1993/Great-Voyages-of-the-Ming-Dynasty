/**
 * 手绘卡通素材层（唯一槽位事实源）
 *
 * 原则：
 * 1. 全项目 48 个素材位全部登记在 ART_SLOTS 中，与 docs/ART-ASSETS.md 一一对应；
 * 2. 有正式美术素材（src/assets/pictures/ 里的同名 .svg/.png/.webp 文件）就直接采用；
 * 3. 缺图时自动回退到内置手绘风 SVG 占位图形（粗棕描边、圆角、纯色填充），绝不出现破图；
 * 4. 美术交付只需按「素材位 id」命名丢进 src/assets/pictures/，前端零改代码自动生效。
 */

import type { JSX } from 'react'
import { useId } from 'react'
import type { AnimalFigure } from '../data/voyages'

/* ============================================================
   一、48 个标准素材槽位表（代码侧唯一事实源）
   ============================================================ */

export type ArtGroup = 'animal' | 'icon' | 'badge' | 'scene' | 'hero' | 'deco'

export interface ArtSlotMeta {
  id: string
  group: ArtGroup
  width: number
  height: number
  label: string
}

export const ART_SLOTS = [
  // 1) 动物立绘（11 · 512×512）
  { id: 'animal.giraffe', group: 'animal', width: 512, height: 512, label: '长颈鹿' },
  { id: 'animal.lion', group: 'animal', width: 512, height: 512, label: '狮子' },
  { id: 'animal.leopard', group: 'animal', width: 512, height: 512, label: '金钱豹' },
  { id: 'animal.ostrich', group: 'animal', width: 512, height: 512, label: '鸵鸟' },
  { id: 'animal.zebra', group: 'animal', width: 512, height: 512, label: '斑马' },
  { id: 'animal.camel', group: 'animal', width: 512, height: 512, label: '骆驼' },
  { id: 'animal.oryx', group: 'animal', width: 512, height: 512, label: '长角羚' },
  { id: 'animal.elephant', group: 'animal', width: 512, height: 512, label: '大象' },
  { id: 'animal.peacock', group: 'animal', width: 512, height: 512, label: '孔雀' },
  { id: 'animal.parrot', group: 'animal', width: 512, height: 512, label: '鹦鹉' },
  { id: 'animal.turtle', group: 'animal', width: 512, height: 512, label: '玳瑁' },

  // 2) 航海物件与图标（15 · 256×256）
  { id: 'icon.ship', group: 'icon', width: 256, height: 256, label: '宝船' },
  { id: 'icon.compass', group: 'icon', width: 256, height: 256, label: '罗盘' },
  { id: 'icon.stele', group: 'icon', width: 256, height: 256, label: '石碑' },
  { id: 'icon.depot', group: 'icon', width: 256, height: 256, label: '仓库' },
  { id: 'icon.temple', group: 'icon', width: 256, height: 256, label: '牌坊' },
  { id: 'icon.treasure', group: 'icon', width: 256, height: 256, label: '宝箱' },
  { id: 'icon.gem', group: 'icon', width: 256, height: 256, label: '宝石' },
  { id: 'icon.cargo.porcelain', group: 'icon', width: 256, height: 256, label: '青花瓷瓶' },
  { id: 'icon.cargo.silk', group: 'icon', width: 256, height: 256, label: '绸缎' },
  { id: 'icon.cargo.tea', group: 'icon', width: 256, height: 256, label: '茶叶' },
  { id: 'icon.cargo.iron', group: 'icon', width: 256, height: 256, label: '铁锅' },
  { id: 'icon.cargo.phone', group: 'icon', width: 256, height: 256, label: '手机' },
  { id: 'icon.cargo.burger', group: 'icon', width: 256, height: 256, label: '汉堡' },
  { id: 'icon.cargo.car', group: 'icon', width: 256, height: 256, label: '汽车' },
  { id: 'icon.cargo.plane', group: 'icon', width: 256, height: 256, label: '飞机' },

  // 3) 徽章（7 · 256×256）
  { id: 'badge.ship', group: 'badge', width: 256, height: 256, label: '宝船徽章' },
  { id: 'badge.stele', group: 'badge', width: 256, height: 256, label: '三语石碑徽章' },
  { id: 'badge.depot', group: 'badge', width: 256, height: 256, label: '官厂徽章' },
  { id: 'badge.giraffe', group: 'badge', width: 256, height: 256, label: '麒麟徽章' },
  { id: 'badge.lion', group: 'badge', width: 256, height: 256, label: '狮子徽章' },
  { id: 'badge.compass', group: 'badge', width: 256, height: 256, label: '罗盘与季风徽章' },
  { id: 'badge.temple', group: 'badge', width: 256, height: 256, label: '天妃碑徽章' },

  // 4) 场景插画（7 · 1200×800）
  { id: 'scene.voyage1', group: 'scene', width: 1200, height: 800, label: '第一次远航趣事插画' },
  { id: 'scene.voyage2', group: 'scene', width: 1200, height: 800, label: '第二次远航趣事插画' },
  { id: 'scene.voyage3', group: 'scene', width: 1200, height: 800, label: '第三次远航趣事插画' },
  { id: 'scene.voyage4', group: 'scene', width: 1200, height: 800, label: '第四次远航趣事插画' },
  { id: 'scene.voyage5', group: 'scene', width: 1200, height: 800, label: '第五次远航趣事插画' },
  { id: 'scene.voyage6', group: 'scene', width: 1200, height: 800, label: '第六次远航趣事插画' },
  { id: 'scene.voyage7', group: 'scene', width: 1200, height: 800, label: '第七次远航趣事插画' },

  // 5) 页头与地图装饰（8：横幅 1600×400 + 装饰 256×256 × 7）
  { id: 'hero.banner', group: 'hero', width: 1600, height: 400, label: '页头横幅' },
  { id: 'map.deco.cloud', group: 'deco', width: 256, height: 256, label: '云朵' },
  { id: 'map.deco.gull', group: 'deco', width: 256, height: 256, label: '海鸥' },
  { id: 'map.deco.palm', group: 'deco', width: 256, height: 256, label: '椰树' },
  { id: 'map.deco.coral', group: 'deco', width: 256, height: 256, label: '珊瑚' },
  { id: 'map.deco.star', group: 'deco', width: 256, height: 256, label: '海星' },
  { id: 'map.deco.whale', group: 'deco', width: 256, height: 256, label: '鲸鱼' },
  { id: 'map.deco.dolphin', group: 'deco', width: 256, height: 256, label: '海豚' },
] as const satisfies readonly ArtSlotMeta[]

export type ArtSlotId = (typeof ART_SLOTS)[number]['id']

// 文件名（不含扩展名）即素材位 id：animal.giraffe.svg → 'animal.giraffe'
const FILES = import.meta.glob('../assets/pictures/*.{png,svg,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

/** basename → 资源地址 */
const ASSETS: Record<string, string> = (() => {
  const map: Record<string, string> = {}
  for (const [path, url] of Object.entries(FILES)) {
    const file = path.split('/').pop() ?? path
    map[file.replace(/\.[^.]+$/, '')] = url
  }
  return map
})()

/** 按素材位 id 取已打包的资源 URL；目录中未投放对应文件时返回 undefined */
export function assetUrl(id: ArtSlotId | string): string | undefined {
  return ASSETS[id]
}

/* ============================================================
   二、配色与通用小零件
   ============================================================ */

const LINE = '#5A402C' // 描边棕
const INK = '#4A3527' // 墨色（文字/眼睛）
const PAPER_LIGHT = '#FFF9EA' // 浅纸色（底板）
const WHITE = '#FFFDF6' // 象牙白
const TONE_DEFAULT = '#FFC93C'
const ACCENT_DEFAULT = '#FF7457'

/** 粗描边管状部件：先画深色粗线，再叠一层浅色细线，得到「有描边的脖子/尾巴」 */
function Tube({ d, width, tone }: { d: string; width: number; tone: string }): JSX.Element {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke={LINE} strokeWidth={width + 3} />
      <path d={d} stroke={tone} strokeWidth={width} />
    </g>
  )
}

/** 腿：一排圆角小柱子 */
function Legs({
  xs,
  y,
  h,
  tone,
  w = 5,
}: {
  xs: number[]
  y: number
  h: number
  tone: string
  w?: number
}): JSX.Element {
  return (
    <g fill={tone} stroke={LINE} strokeWidth={2.5} strokeLinejoin="round">
      {xs.map((x) => (
        <rect key={x} x={x - w / 2} y={y} width={w} height={h} rx={2.2} />
      ))}
    </g>
  )
}

function Eye({ x, y, r = 1.7 }: { x: number; y: number; r?: number }): JSX.Element {
  return <circle cx={x} cy={y} r={r} fill={INK} />
}

/** 齿轮状外轮廓（狮子鬃毛用） */
function gearPath(cx: number, cy: number, outer: number, inner: number, teeth: number): string {
  const pts: string[] = []
  const step = Math.PI / teeth
  for (let i = 0; i < teeth * 2; i += 1) {
    const r = i % 2 === 0 ? outer : inner
    const a = i * step - Math.PI / 2
    pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`)
  }
  return pts.join(' ')
}

/** 正多边形顶点（宝石用） */
function hexPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = []
  for (let i = 0; i < 6; i += 1) {
    const a = (Math.PI / 3) * i - Math.PI / 2
    pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`)
  }
  return pts.join(' ')
}

/** #RRGGBB → 0..1 的归一化 RGB，用于 feColorMatrix 正片叠底着色 */
function hexToUnitRgb(hex: string): [number, number, number] {
  const raw = hex.replace('#', '')
  const n = Number.parseInt(raw, 16)
  if (!Number.isFinite(n) || raw.length !== 6) return [1, 1, 1]
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

/* ============================================================
   三、11 种动物占位造型
   ============================================================ */

function FigureShape({
  figure,
  tone,
  accent,
}: {
  figure: AnimalFigure
  tone: string
  accent: string
}): JSX.Element {
  // 斑马条纹需要裁剪路径，id 必须唯一，避免同一页多次渲染串味
  const uid = `f${useId().replace(/:/g, '') || 'x'}`

  switch (figure) {
    case 'longneck':
      return (
        <g>
          <path
            d="M13 43 C9 42 9 48 12 49"
            fill="none"
            stroke={LINE}
            strokeWidth={3}
            strokeLinecap="round"
          />
          <Tube d="M33 44 C32 33 40 30 42 21" width={7} tone={tone} />
          <ellipse cx={26} cy={46} rx={13} ry={7.5} fill={tone} stroke={LINE} strokeWidth={3} />
          <Legs xs={[18, 30]} y={50} h={10} tone={tone} />
          <g fill={accent}>
            <circle cx={20} cy={45} r={2.2} />
            <circle cx={28} cy={47} r={2} />
            <circle cx={33.5} cy={44} r={1.8} />
            <circle cx={37.5} cy={31} r={2} />
            <circle cx={40} cy={25.5} r={1.8} />
          </g>
          <g transform="rotate(-14 44 17)">
            <ellipse cx={44} cy={17} rx={6.5} ry={5} fill={tone} stroke={LINE} strokeWidth={3} />
            <ellipse cx={48.5} cy={19} rx={3} ry={2.2} fill={accent} stroke={LINE} strokeWidth={2} />
            <ellipse cx={39} cy={13} rx={2.4} ry={1.5} fill={tone} stroke={LINE} strokeWidth={2} />
            <path d="M41.5 13 L40 8" stroke={LINE} strokeWidth={2.4} strokeLinecap="round" />
            <path d="M46.5 12.5 L46 8" stroke={LINE} strokeWidth={2.4} strokeLinecap="round" />
            <circle cx={40} cy={8} r={1.5} fill={tone} stroke={LINE} strokeWidth={1.6} />
            <circle cx={46} cy={8} r={1.5} fill={tone} stroke={LINE} strokeWidth={1.6} />
            <Eye x={45} y={15.5} />
          </g>
        </g>
      )

    case 'mane':
      return (
        <g>
          <path
            d="M12 43 C8 40 7 34 11 31"
            fill="none"
            stroke={LINE}
            strokeWidth={3}
            strokeLinecap="round"
          />
          <circle cx={9.5} cy={30} r={2.6} fill={accent} stroke={LINE} strokeWidth={2} />
          <ellipse cx={24} cy={45} rx={13} ry={8} fill={tone} stroke={LINE} strokeWidth={3} />
          <Legs xs={[16, 31]} y={50} h={9} tone={tone} />
          <polygon
            points={gearPath(43, 28, 15, 10.5, 11)}
            fill={accent}
            stroke={LINE}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <circle cx={43} cy={28} r={10} fill={tone} stroke={LINE} strokeWidth={3} />
          <ellipse cx={47.5} cy={31} rx={4} ry={3} fill={WHITE} stroke={LINE} strokeWidth={2} />
          <Eye x={40.5} y={26} />
          <Eye x={46} y={26} />
          <path d="M45.5 30 L44 32" stroke={LINE} strokeWidth={2} strokeLinecap="round" />
        </g>
      )

    case 'cat':
      return (
        <g>
          <Tube d="M13 44 C6 44 6 32 13 28" width={4} tone={tone} />
          <ellipse cx={26} cy={43} rx={13} ry={7.5} fill={tone} stroke={LINE} strokeWidth={3} />
          <Legs xs={[19, 32]} y={47} h={11} tone={tone} />
          <g fill="none" stroke={accent} strokeWidth={2}>
            <circle cx={21} cy={41} r={2.2} />
            <circle cx={27} cy={45} r={2} />
            <circle cx={32} cy={41} r={2.2} />
          </g>
          <path d="M38.5 26 L36 19 L42 22 Z" fill={tone} stroke={LINE} strokeWidth={2.4} strokeLinejoin="round" />
          <path d="M49 25 L52 19 L53.5 26 Z" fill={tone} stroke={LINE} strokeWidth={2.4} strokeLinejoin="round" />
          <circle cx={44} cy={32} r={8.5} fill={tone} stroke={LINE} strokeWidth={3} />
          <ellipse cx={48} cy={34} rx={4} ry={3} fill={WHITE} stroke={LINE} strokeWidth={2} />
          <Eye x={41} y={30} />
          <Eye x={47} y={30} />
          <path d="M47 32.5 L45.5 34" stroke={LINE} strokeWidth={2} strokeLinecap="round" />
        </g>
      )

    case 'birdLong':
      return (
        <g>
          <g stroke={LINE} strokeWidth={2.6} strokeLinecap="round">
            <path d="M25 40 L23 56" stroke={tone} strokeWidth={5} />
            <path d="M25 40 L23 56" />
            <path d="M33 40 L35 56" stroke={tone} strokeWidth={5} />
            <path d="M33 40 L35 56" />
            <path d="M23 56 L19 58" />
            <path d="M35 56 L39 58" />
          </g>
          <g stroke={accent} strokeWidth={2.4} strokeLinecap="round" fill="none">
            <path d="M18 27 C15 24 14 29 17 31" />
            <path d="M17 34 C14 32 13 37 16 38" />
            <path d="M19 40 C16 39 15 43 18 44" />
          </g>
          <ellipse cx={28} cy={33} rx={12} ry={9} fill={tone} stroke={LINE} strokeWidth={3} />
          <Tube d="M34 27 C39 25 41 21 44 17" width={6} tone={tone} />
          <circle cx={45} cy={15} r={4.6} fill={tone} stroke={LINE} strokeWidth={2.6} />
          <path d="M49 14 L54 15.5 L49 17.5 Z" fill={accent} stroke={LINE} strokeWidth={2} strokeLinejoin="round" />
          <Eye x={46} y={13.5} r={1.4} />
        </g>
      )

    case 'stripes':
      return (
        <g>
          <defs>
            <clipPath id={`${uid}-body`}>
              <ellipse cx={30} cy={40} rx={14} ry={8} />
            </clipPath>
          </defs>
          <Legs xs={[19, 26, 34, 41]} y={45} h={13} tone={tone} />
          <path
            d="M13 38 C10 36 10 32 13 30"
            fill="none"
            stroke={accent}
            strokeWidth={3}
            strokeLinecap="round"
          />
          <ellipse cx={30} cy={40} rx={14} ry={8} fill={tone} stroke={LINE} strokeWidth={3} />
          <g clipPath={`url(#${uid}-body)`} stroke={accent} strokeWidth={2.6} strokeLinecap="round">
            <line x1={17} y1={31} x2={21} y2={49} />
            <line x1={23} y1={31} x2={27} y2={49} />
            <line x1={29} y1={31} x2={33} y2={49} />
            <line x1={35} y1={31} x2={39} y2={49} />
            <line x1={41} y1={31} x2={45} y2={49} />
          </g>
          <path d="M40 36 L47 24" fill="none" stroke={LINE} strokeWidth={11} strokeLinecap="round" />
          <path d="M40 36 L47 24" fill="none" stroke={tone} strokeWidth={8} strokeLinecap="round" />
          <g stroke={accent} strokeWidth={2.4} strokeLinecap="round">
            <path d="M42 33 L45 33.6" />
            <path d="M44 29.5 L47 30" />
          </g>
          <ellipse
            cx={50}
            cy={22}
            rx={6}
            ry={4.4}
            fill={tone}
            stroke={LINE}
            strokeWidth={2.6}
            transform="rotate(20 50 22)"
          />
          <path d="M48 16.5 L49 12 L51.5 16" fill={tone} stroke={LINE} strokeWidth={2.2} strokeLinejoin="round" />
          <Eye x={52} y={21} r={1.4} />
        </g>
      )

    case 'hump':
      return (
        <g>
          <path
            d="M13 42 C12 38 14 35 17 34"
            fill="none"
            stroke={LINE}
            strokeWidth={3}
            strokeLinecap="round"
          />
          <Legs xs={[20, 30, 40]} y={48} h={10} tone={tone} />
          <path d="M16 42 Q30 18 44 42" fill={tone} stroke={LINE} strokeWidth={3} strokeLinejoin="round" />
          <ellipse cx={30} cy={44} rx={15} ry={7} fill={tone} stroke={LINE} strokeWidth={3} />
          <path d="M37 36 Q31 26 25 34" fill="none" stroke={accent} strokeWidth={2.2} strokeLinecap="round" />
          <Tube d="M44 40 C49 36 48 30 50 25" width={6.5} tone={tone} />
          <ellipse cx={51} cy={23} rx={5.5} ry={4} fill={tone} stroke={LINE} strokeWidth={2.6} />
          <ellipse cx={54} cy={23} rx={2} ry={1.6} fill={accent} stroke={LINE} strokeWidth={1.8} />
          <path d="M47.5 19.5 L46.5 16.5" stroke={LINE} strokeWidth={2.2} strokeLinecap="round" />
          <Eye x={50} y={21.5} r={1.4} />
        </g>
      )

    case 'horned':
      return (
        <g>
          <path
            d="M14 42 C11 40 11 36 14 34"
            fill="none"
            stroke={LINE}
            strokeWidth={3}
            strokeLinecap="round"
          />
          <ellipse cx={27} cy={44} rx={13} ry={7} fill={tone} stroke={LINE} strokeWidth={3} />
          <Legs xs={[19, 33]} y={48} h={10} tone={tone} />
          <path d="M36 41 L45 31" fill="none" stroke={LINE} strokeWidth={11} strokeLinecap="round" />
          <path d="M36 41 L45 31" fill="none" stroke={tone} strokeWidth={8} strokeLinecap="round" />
          <ellipse
            cx={47}
            cy={29}
            rx={6.5}
            ry={4.4}
            fill={tone}
            stroke={LINE}
            strokeWidth={2.6}
            transform="rotate(-16 47 29)"
          />
          <g stroke={LINE} strokeWidth={3} strokeLinecap="round" fill="none">
            <path d="M44 25 C42 18 41 13 40 7" />
            <path d="M49 25 C48 18 47.5 13 47 7" />
          </g>
          <path d="M44 25.5 L49 25.5" stroke={accent} strokeWidth={3} strokeLinecap="round" />
          <Eye x={49} y={28.5} r={1.4} />
        </g>
      )

    case 'tusker':
      return (
        <g>
          <path
            d="M10 40 C7 38 7 33 10 31"
            fill="none"
            stroke={LINE}
            strokeWidth={3}
            strokeLinecap="round"
          />
          <ellipse cx={24} cy={40} rx={14} ry={10} fill={tone} stroke={LINE} strokeWidth={3} />
          <Legs xs={[15, 24, 33]} y={46} h={12} tone={tone} />
          <ellipse cx={43} cy={32} rx={9} ry={10} fill={accent} stroke={LINE} strokeWidth={3} />
          <circle cx={42} cy={33} r={9} fill={tone} stroke={LINE} strokeWidth={3} />
          <Tube d="M47 38 C53 41 52 49 47 55" width={6} tone={tone} />
          <path d="M51 41 C56 43 55 48 51 49" fill="none" stroke={LINE} strokeWidth={4.6} strokeLinecap="round" />
          <path d="M51 41 C56 43 55 48 51 49" fill="none" stroke={WHITE} strokeWidth={2.6} strokeLinecap="round" />
          <Eye x={44} y={29} />
        </g>
      )

    case 'plume':
      return (
        <g>
          <g stroke={LINE} strokeWidth={2.6} strokeLinecap="round">
            <path d="M24 52 L22 60" />
            <path d="M29 52 L31 60" />
          </g>
          {[-48, -24, 0, 24, 48].map((a) => (
            <g key={a} transform={`rotate(${a} 26 46)`}>
              <ellipse cx={26} cy={26} rx={3.6} ry={16} fill={tone} stroke={LINE} strokeWidth={2.4} />
              <circle cx={26} cy={13} r={3} fill={accent} stroke={LINE} strokeWidth={1.8} />
              <circle cx={26} cy={13} r={1} fill={INK} />
            </g>
          ))}
          <ellipse cx={26} cy={46} rx={6.5} ry={8.5} fill={tone} stroke={LINE} strokeWidth={2.6} />
          <circle cx={28} cy={35} r={4.6} fill={tone} stroke={LINE} strokeWidth={2.4} />
          <path d="M27 30.6 L26 27" stroke={accent} strokeWidth={2.4} strokeLinecap="round" />
          <path d="M30 30.6 L31 27" stroke={accent} strokeWidth={2.4} strokeLinecap="round" />
          <path d="M32 35 L36 36 L32 37.5 Z" fill={accent} stroke={LINE} strokeWidth={1.8} strokeLinejoin="round" />
          <Eye x={29} y={34} r={1.3} />
        </g>
      )

    case 'perch':
      return (
        <g>
          <Tube d="M23 40 L13 59" width={5} tone={tone} />
          <Tube d="M26 42 L19 61" width={4} tone={tone} />
          <ellipse cx={30} cy={34} rx={11} ry={12} fill={tone} stroke={LINE} strokeWidth={3} />
          <ellipse cx={31} cy={37} rx={6} ry={8} fill={accent} stroke={LINE} strokeWidth={2.2} />
          <path d="M28 52 L26 60" stroke={LINE} strokeWidth={2.6} strokeLinecap="round" />
          <circle cx={34} cy={22} r={7.5} fill={tone} stroke={LINE} strokeWidth={3} />
          <path
            d="M40 19 C46 20 46 27 40 28 C42 24 41 21 40 19 Z"
            fill={accent}
            stroke={LINE}
            strokeWidth={2.2}
            strokeLinejoin="round"
          />
          <path d="M33 15 C33 11 35 10 37 9" fill="none" stroke={accent} strokeWidth={2.4} strokeLinecap="round" />
          <Eye x={36} y={21} r={1.5} />
        </g>
      )

    case 'shell':
      return (
        <g>
          <g fill={tone} stroke={LINE} strokeWidth={2.4} strokeLinejoin="round">
            <ellipse cx={16} cy={19} rx={5} ry={3} transform="rotate(-28 16 19)" />
            <ellipse cx={34} cy={16} rx={5} ry={3} transform="rotate(-14 34 16)" />
            <ellipse cx={16} cy={46} rx={5} ry={3} transform="rotate(26 16 46)" />
            <ellipse cx={34} cy={48} rx={5} ry={3} transform="rotate(14 34 48)" />
          </g>
          <circle cx={53} cy={33} r={5} fill={tone} stroke={LINE} strokeWidth={2.6} />
          <ellipse cx={30} cy={32} rx={19} ry={14} fill={tone} stroke={LINE} strokeWidth={3} />
          <g fill="none" stroke={accent} strokeWidth={2.2} strokeLinecap="round">
            <path d="M30 18 L30 46" />
            <path d="M14 26 L46 26" />
            <path d="M13 38 L47 38" />
            <path d="M22 20 L22 44" />
            <path d="M38 20 L38 44" />
          </g>
          <Eye x={54} y={32} r={1.4} />
        </g>
      )

    default:
      return <g />
  }
}

/* ============================================================
   四、占位药丸与对外组件：Art / SceneArt
   ============================================================ */

function PillPlaceholder({ tone, label }: { tone: string; label: string }): JSX.Element {
  const text = label.trim().slice(0, 2) || '待绘'
  return (
    <g>
      <rect x={6} y={14} width={52} height={36} rx={18} fill={tone} stroke={LINE} strokeWidth={3} />
      <rect
        x={11}
        y={19}
        width={42}
        height={26}
        rx={13}
        fill="none"
        stroke={WHITE}
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <text x={32} y={39.5} textAnchor="middle" fontSize={22} fontWeight={900} fill={INK}>
        {text}
      </text>
    </g>
  )
}

export interface ArtSpec {
  /** 素材位 id，例如 'animal.giraffe'、'scene.voyage1'、'icon.compass' */
  id: string
  /** 无图片时用来选占位造型 */
  figure?: AnimalFigure
  tone?: string
  accent?: string
  /** 无图片时显示的中文短标签（1–2 字） */
  label?: string
}

export function Art({
  spec,
  size = 160,
  className,
}: {
  spec: ArtSpec
  size?: number
  className?: string
}): JSX.Element {
  const url = ASSETS[spec.id]
  const tone = spec.tone ?? TONE_DEFAULT
  const accent = spec.accent ?? ACCENT_DEFAULT
  const alt = spec.label ?? spec.id

  if (url) {
    return (
      <img
        className={className}
        src={url}
        alt={alt}
        width={size}
        height={size}
        style={{ objectFit: 'contain' }}
        draggable={false}
      />
    )
  }

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label={alt}
    >
      <title>{alt}</title>
      {spec.figure ? (
        <FigureShape figure={spec.figure} tone={tone} accent={accent} />
      ) : (
        <PillPlaceholder tone={tone} label={spec.label ?? ''} />
      )}
    </svg>
  )
}

/** 航次趣事 3:2 宽幅场景插画（对应 scene.voyage1..7 · 1200×800） */
export function SceneArt({
  voyageN,
  title,
  className,
}: {
  voyageN: number
  title: string
  className?: string
}): JSX.Element {
  const url = ASSETS[`scene.voyage${voyageN}`]

  if (url) {
    return (
      <img
        className={className}
        src={url}
        alt={title}
        width={600}
        height={400}
        draggable={false}
      />
    )
  }

  return (
    <svg
      className={className}
      viewBox="0 0 300 200"
      role="img"
      aria-label={title}
    >
      <title>{title}</title>
      <rect x={0} y={0} width={300} height={126} fill="#FFF6E2" />
      <circle cx={244} cy={52} r={22} fill="#FFC93C" stroke={LINE} strokeWidth={3} />
      <rect x={0} y={126} width={300} height={34} fill="#A6EBF5" stroke={LINE} strokeWidth={3} />
      <rect x={0} y={156} width={300} height={44} fill="#43A9D4" stroke={LINE} strokeWidth={3} />
      <g transform="translate(136 122)">
        <path d="M-44 0 H44 L34 18 H-34 Z" fill="#B9702A" stroke={LINE} strokeWidth={3} strokeLinejoin="round" />
        <path d="M0 -52 V0" stroke={LINE} strokeWidth={3.5} strokeLinecap="round" />
        <path d="M4 -48 L36 -38 L38 -12 L4 -14 Z" fill="#FF7457" stroke={LINE} strokeWidth={3} strokeLinejoin="round" />
        <path d="M-4 -44 L-30 -36 L-32 -14 L-4 -16 Z" fill={WHITE} stroke={LINE} strokeWidth={3} strokeLinejoin="round" />
      </g>
    </svg>
  )
}

/* ============================================================
   五、航海物件图标（icon.ship / compass / stele / depot / temple / treasure）
   ============================================================ */

export type NauticalIconKind = 'ship' | 'compass' | 'stele' | 'depot' | 'temple' | 'treasure'

const NAUTICAL_NAMES: Record<NauticalIconKind, string> = {
  ship: '宝船',
  compass: '罗盘',
  stele: '石碑',
  depot: '官厂仓库',
  temple: '牌坊',
  treasure: '宝箱',
}

/* ============================================================
   六、徽章图标（7 种）与通用航海物件渲染
   ============================================================ */

export type BadgeIcon = 'ship' | 'stele' | 'depot' | 'giraffe' | 'lion' | 'compass' | 'temple'

const BADGE_NAMES: Record<BadgeIcon, string> = {
  ship: '宝船',
  stele: '石碑',
  depot: '仓库',
  giraffe: '长颈鹿',
  lion: '狮子',
  compass: '罗盘',
  temple: '牌坊',
}

function BadgeGlyph({ icon }: { icon: BadgeIcon | 'treasure' }): JSX.Element {
  switch (icon) {
    case 'ship':
      return (
        <g>
          <path d="M9 30 H39 L33 39 H15 Z" fill="#E3B472" stroke={LINE} strokeWidth={2.5} strokeLinejoin="round" />
          <path d="M8 39 H40" stroke={LINE} strokeWidth={2.2} strokeLinecap="round" />
          <path d="M24 8 V29" stroke="#B9702A" strokeWidth={3} strokeLinecap="round" />
          <path d="M27 11 C33 14 34 21 27 25 Z" fill={WHITE} stroke={LINE} strokeWidth={2.2} strokeLinejoin="round" />
          <path d="M21 13 C15 16 15 21 21 24 Z" fill={WHITE} stroke={LINE} strokeWidth={2.2} strokeLinejoin="round" />
          <path d="M24 8 L30 10.5 L24 12.5 Z" fill={ACCENT_DEFAULT} stroke={LINE} strokeWidth={1.8} strokeLinejoin="round" />
        </g>
      )
    case 'stele':
      return (
        <g>
          <rect x={17} y={10} width={14} height={26} rx={5} fill={PAPER_LIGHT} stroke={LINE} strokeWidth={2.5} />
          <path d="M17 17 H31" stroke={LINE} strokeWidth={2} strokeLinecap="round" />
          <g stroke="#B9702A" strokeWidth={1.8} strokeLinecap="round">
            <path d="M21 21 H27" />
            <path d="M21 25 H27" />
            <path d="M21 29 H24" />
          </g>
          <rect x={12} y={36} width={24} height={5} rx={2.2} fill="#E3B472" stroke={LINE} strokeWidth={2.2} />
          <path d="M13 41 H35" stroke={LINE} strokeWidth={2} strokeLinecap="round" />
        </g>
      )
    case 'depot':
      return (
        <g>
          <rect x={12} y={22} width={24} height={18} rx={2.5} fill="#E3B472" stroke={LINE} strokeWidth={2.5} />
          <path d="M8 23 L24 11 L40 23 Z" fill={ACCENT_DEFAULT} stroke={LINE} strokeWidth={2.5} strokeLinejoin="round" />
          <rect x={20} y={28} width={8} height={12} rx={1.5} fill={PAPER_LIGHT} stroke={LINE} strokeWidth={2.2} />
          <path d="M24 28 V40" stroke={LINE} strokeWidth={1.6} />
          <path d="M14 26 H34" stroke={LINE} strokeWidth={2} strokeLinecap="round" />
        </g>
      )
    case 'giraffe':
      return (
        <g>
          <Tube d="M19 40 C21 30 23 23 26 16" width={6} tone="#FFC93C" />
          <ellipse cx={26} cy={40} rx={9} ry={5} fill="#FFC93C" stroke={LINE} strokeWidth={2.4} />
          <g transform="rotate(-12 28 13)">
            <ellipse cx={28} cy={13} rx={7} ry={5} fill="#FFC93C" stroke={LINE} strokeWidth={2.4} />
            <ellipse cx={33} cy={15} rx={2.8} ry={2} fill="#B9702A" stroke={LINE} strokeWidth={1.8} />
            <path d="M25 8.5 L24 4" stroke={LINE} strokeWidth={2.2} strokeLinecap="round" />
            <path d="M30 8.5 L30 4" stroke={LINE} strokeWidth={2.2} strokeLinecap="round" />
            <circle cx={24} cy={4} r={1.4} fill="#FFC93C" stroke={LINE} strokeWidth={1.4} />
            <circle cx={30} cy={4} r={1.4} fill="#FFC93C" stroke={LINE} strokeWidth={1.4} />
            <Eye x={29} y={11.5} r={1.4} />
          </g>
          <g fill="#B9702A">
            <circle cx={22.5} cy={31} r={1.8} />
            <circle cx={21} cy={24} r={1.6} />
            <circle cx={20} cy={36} r={1.6} />
          </g>
        </g>
      )
    case 'lion':
      return (
        <g>
          <polygon points={gearPath(24, 22, 15, 10.5, 11)} fill="#F6CE79" stroke={LINE} strokeWidth={2.4} strokeLinejoin="round" />
          <circle cx={24} cy={22} r={10} fill="#F6CE79" stroke={LINE} strokeWidth={2.4} />
          <ellipse cx={24} cy={27} rx={4.5} ry={3.4} fill={WHITE} stroke={LINE} strokeWidth={2} />
          <Eye x={20.5} y={20} r={1.5} />
          <Eye x={27.5} y={20} r={1.5} />
          <path d="M24 25 L24 27" stroke={LINE} strokeWidth={1.8} strokeLinecap="round" />
          <path d="M14 40 H34" stroke={LINE} strokeWidth={2.2} strokeLinecap="round" strokeDasharray="4 3" />
        </g>
      )
    case 'compass':
      return (
        <g>
          <circle cx={24} cy={24} r={15} fill={WHITE} stroke={LINE} strokeWidth={2.6} />
          <circle cx={24} cy={24} r={11} fill="none" stroke={LINE} strokeWidth={1.4} strokeDasharray="3 3" />
          <g stroke={LINE} strokeWidth={2} strokeLinecap="round">
            <path d="M24 9 V12" />
            <path d="M24 36 V39" />
            <path d="M9 24 H12" />
            <path d="M36 24 H39" />
          </g>
          <path d="M24 12 L28 24 L20 24 Z" fill={ACCENT_DEFAULT} stroke={LINE} strokeWidth={1.8} strokeLinejoin="round" />
          <path d="M24 36 L20 24 L28 24 Z" fill="#43A9D4" stroke={LINE} strokeWidth={1.8} strokeLinejoin="round" />
          <circle cx={24} cy={24} r={2.2} fill={LINE} />
        </g>
      )
    case 'temple':
      return (
        <g>
          <path d="M6 17 H42 L38 10 H10 Z" fill={ACCENT_DEFAULT} stroke={LINE} strokeWidth={2.5} strokeLinejoin="round" />
          <rect x={9} y={17} width={30} height={4} rx={1.6} fill="#E3B472" stroke={LINE} strokeWidth={2} />
          <rect x={13} y={21} width={22} height={4} rx={1.6} fill="#E3B472" stroke={LINE} strokeWidth={2} />
          <g fill="#E3B472" stroke={LINE} strokeWidth={2}>
            <rect x={12} y={25} width={4} height={17} rx={1.6} />
            <rect x={22} y={25} width={4} height={17} rx={1.6} />
            <rect x={32} y={25} width={4} height={17} rx={1.6} />
          </g>
          <rect x={8} y={40} width={32} height={4} rx={1.8} fill="#E3B472" stroke={LINE} strokeWidth={2} />
        </g>
      )
    case 'treasure':
      return (
        <g>
          <rect x={9} y={21} width={30} height={17} rx={3} fill="#B9702A" stroke={LINE} strokeWidth={2.5} />
          <path d="M9 21 C9 11 39 11 39 21 Z" fill="#E3B472" stroke={LINE} strokeWidth={2.5} strokeLinejoin="round" />
          <ellipse cx={24} cy={21} rx={12} ry={3.5} fill="#FFC93C" stroke={LINE} strokeWidth={2} />
          <rect x={20.5} y={19} width={7} height={8} rx={1.8} fill="#FFC93C" stroke={LINE} strokeWidth={2} />
        </g>
      )
    default:
      return <g />
  }
}

export function IconArt({
  kind,
  size = 36,
  className,
  decorative = false,
}: {
  kind: NauticalIconKind
  size?: number
  className?: string
  decorative?: boolean
}): JSX.Element {
  const url = ASSETS[`icon.${kind}`]
  const name = NAUTICAL_NAMES[kind]

  if (url) {
    return (
      <img
        className={className}
        src={url}
        alt={decorative ? '' : name}
        aria-hidden={decorative || undefined}
        width={size}
        height={size}
        style={{ objectFit: 'contain' }}
        draggable={false}
      />
    )
  }

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative || undefined}
    >
      {!decorative && <title>{name}</title>}
      <BadgeGlyph icon={kind} />
    </svg>
  )
}

export function BadgeArt({
  icon,
  size = 48,
}: {
  icon: BadgeIcon
  size?: number
}): JSX.Element {
  const url = ASSETS[`badge.${icon}`]
  const name = BADGE_NAMES[icon]

  if (url) {
    return (
      <img
        src={url}
        alt={name}
        width={size}
        height={size}
        style={{ objectFit: 'contain' }}
        draggable={false}
      />
    )
  }

  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label={name}>
      <title>{name}</title>
      <circle cx={24} cy={24} r={21} fill={PAPER_LIGHT} stroke={LINE} strokeWidth={2.6} />
      <circle cx={24} cy={24} r={17.5} fill="none" stroke={LINE} strokeWidth={1.4} strokeDasharray="4 3.5" />
      <g transform="translate(0 1.5)">
        <BadgeGlyph icon={icon} />
      </g>
    </svg>
  )
}

/* ============================================================
   七、货物图标（装船小游戏 · icon.cargo.*）
   ============================================================ */

export type CargoKind = 'porcelain' | 'silk' | 'tea' | 'iron' | 'phone' | 'burger' | 'car' | 'plane'

const CARGO_NAMES: Record<CargoKind, string> = {
  porcelain: '青花瓷瓶',
  silk: '绸缎',
  tea: '茶叶',
  iron: '铁锅',
  phone: '手机',
  burger: '汉堡',
  car: '汽车',
  plane: '飞机',
}

function CargoGlyph({ kind }: { kind: CargoKind }): JSX.Element {
  switch (kind) {
    case 'porcelain':
      return (
        <g>
          <path
            d="M16 13 C11 17 11 30 16 33 H24 C29 30 29 17 24 13 Z"
            fill={WHITE}
            stroke={LINE}
            strokeWidth={2.6}
            strokeLinejoin="round"
          />
          <rect x={17} y={6} width={6} height={8} rx={2} fill={WHITE} stroke={LINE} strokeWidth={2.4} />
          <path d="M13 22 C18 25 22 25 27 22" stroke="#43A9D4" strokeWidth={2} fill="none" strokeLinecap="round" />
          <path d="M14 27 H26" stroke="#43A9D4" strokeWidth={1.6} strokeLinecap="round" />
        </g>
      )
    case 'silk':
      return (
        <g>
          <rect x={7} y={14} width={24} height={13} rx={6.5} fill={ACCENT_DEFAULT} stroke={LINE} strokeWidth={2.6} />
          <circle cx={12} cy={20.5} r={3} fill={WHITE} stroke={LINE} strokeWidth={2} />
          <path
            d="M31 18 C36 19 37 28 30 30"
            fill="none"
            stroke={LINE}
            strokeWidth={2.8}
            strokeLinecap="round"
          />
          <path d="M13 27 H26" stroke={LINE} strokeWidth={1.6} strokeLinecap="round" />
        </g>
      )
    case 'tea':
      return (
        <g>
          <path
            d="M20 7 C32 11 32 26 20 32 C8 26 8 11 20 7 Z"
            fill="#6CC24A"
            stroke={LINE}
            strokeWidth={2.6}
            strokeLinejoin="round"
          />
          <path d="M20 9 V31" stroke="#3E7A22" strokeWidth={2} strokeLinecap="round" />
          <g stroke="#3E7A22" strokeWidth={1.6} strokeLinecap="round">
            <path d="M20 14 L14 17" />
            <path d="M20 19 L14 22" />
            <path d="M20 14 L26 17" />
            <path d="M20 19 L26 22" />
          </g>
        </g>
      )
    case 'iron':
      return (
        <g>
          <path
            d="M8 18 H32 C32 27 27 33 20 33 C13 33 8 27 8 18 Z"
            fill="#7C7580"
            stroke={LINE}
            strokeWidth={2.6}
            strokeLinejoin="round"
          />
          <path d="M7 18 H33" stroke={LINE} strokeWidth={2.2} strokeLinecap="round" />
          <g stroke={LINE} strokeWidth={2.6} strokeLinecap="round">
            <path d="M8 16 C4 16 3 20 6 21" />
            <path d="M32 16 C36 16 37 20 34 21" />
          </g>
          <ellipse cx={20} cy={17} rx={11} ry={2.4} fill="#B9C9DA" stroke={LINE} strokeWidth={1.8} />
        </g>
      )
    case 'phone':
      return (
        <g>
          <rect x={12} y={5} width={16} height={30} rx={4} fill={INK} stroke={LINE} strokeWidth={2.6} />
          <rect x={15} y={9} width={10} height={18} rx={1.8} fill="#A6EBF5" stroke={LINE} strokeWidth={1.8} />
          <circle cx={20} cy={31} r={1.8} fill={WHITE} stroke={LINE} strokeWidth={1.4} />
          <path d="M12 7.5 H28" stroke={LINE} strokeWidth={1.6} strokeLinecap="round" />
        </g>
      )
    case 'burger':
      return (
        <g>
          <path
            d="M7 18 C7 9 33 9 33 18 Z"
            fill="#F6CE79"
            stroke={LINE}
            strokeWidth={2.6}
            strokeLinejoin="round"
          />
          <path
            d="M7 19 H33 L30 22.5 L27 19.5 L23.5 23 L20 19.5 L16.5 23 L13 19.5 L10 22.5 Z"
            fill="#6CC24A"
            stroke={LINE}
            strokeWidth={2.2}
            strokeLinejoin="round"
          />
          <rect x={8} y={23} width={24} height={5} rx={2} fill="#B9702A" stroke={LINE} strokeWidth={2.2} />
          <path
            d="M8 29 H32 C32 34 28 36 20 36 C12 36 8 34 8 29 Z"
            fill="#F6CE79"
            stroke={LINE}
            strokeWidth={2.6}
            strokeLinejoin="round"
          />
          <g fill={INK} opacity={0.65}>
            <circle cx={14} cy={14} r={1} />
            <circle cx={20} cy={12.5} r={1} />
            <circle cx={26} cy={14} r={1} />
          </g>
        </g>
      )
    case 'car':
      return (
        <g>
          <path
            d="M6 26 V21 C6 19 7.5 18 9.5 18 H14 L17 12.5 H26 L29 18 H31 C33.5 18 34.5 19.5 34.5 21.5 V26 Z"
            fill={ACCENT_DEFAULT}
            stroke={LINE}
            strokeWidth={2.6}
            strokeLinejoin="round"
          />
          <path d="M18 14 H25 L27 18 H18 Z" fill="#A6EBF5" stroke={LINE} strokeWidth={2} strokeLinejoin="round" />
          <circle cx={12.5} cy={27} r={4.2} fill={INK} stroke={LINE} strokeWidth={2} />
          <circle cx={27.5} cy={27} r={4.2} fill={INK} stroke={LINE} strokeWidth={2} />
          <circle cx={12.5} cy={27} r={1.5} fill={WHITE} />
          <circle cx={27.5} cy={27} r={1.5} fill={WHITE} />
        </g>
      )
    case 'plane':
      return (
        <g>
          <path d="M17 20 L24 7 H28 L22 20 Z" fill="#43A9D4" stroke={LINE} strokeWidth={2.4} strokeLinejoin="round" />
          <path d="M18 20 L25 33 H21 L14 20 Z" fill="#43A9D4" stroke={LINE} strokeWidth={2.4} strokeLinejoin="round" />
          <ellipse cx={20} cy={20} rx={15} ry={4.5} fill={WHITE} stroke={LINE} strokeWidth={2.6} />
          <path d="M32 15 L35 15 L35 20 H31 Z" fill="#43A9D4" stroke={LINE} strokeWidth={2.2} strokeLinejoin="round" />
          <circle cx={12} cy={20} r={1.6} fill={LINE} />
        </g>
      )
    default:
      return <g />
  }
}

export function CargoArt({
  kind,
  size = 44,
}: {
  kind: CargoKind
  size?: number
}): JSX.Element {
  const name = CARGO_NAMES[kind]
  const url = ASSETS[`icon.cargo.${kind}`]

  if (url) {
    return (
      <img
        src={url}
        alt={name}
        width={size}
        height={size}
        style={{ objectFit: 'contain' }}
        draggable={false}
      />
    )
  }

  return (
    <svg width={size} height={size} viewBox="0 0 40 40" role="img" aria-label={name}>
      <title>{name}</title>
      <CargoGlyph kind={kind} />
    </svg>
  )
}

/* ============================================================
   八、六色循环着色宝石（抢宝小游戏 · icon.gem）
   ============================================================ */

const GEM_COLORS = ['#FF7457', '#FFC93C', '#6CC24A', '#43A9D4', '#E9553B', '#A6EBF5']

export function GemArt({ index, size = 44 }: { index: number; size?: number }): JSX.Element {
  const uid = `g${useId().replace(/:/g, '') || 'x'}`
  const color = GEM_COLORS[((index % GEM_COLORS.length) + GEM_COLORS.length) % GEM_COLORS.length]
  const url = ASSETS['icon.gem']

  if (url) {
    const [r, g, b] = hexToUnitRgb(color)
    const matrix = `${r.toFixed(4)} 0 0 0 0  0 ${g.toFixed(4)} 0 0 0  0 0 ${b.toFixed(4)} 0 0  0 0 0 1 0`
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="宝物">
        <title>宝物</title>
        <defs>
          <filter id={uid} colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values={matrix} />
          </filter>
        </defs>
        <image
          href={url}
          x={2}
          y={2}
          width={60}
          height={60}
          preserveAspectRatio="xMidYMid meet"
          filter={`url(#${uid})`}
        />
      </svg>
    )
  }

  const outer = hexPoints(32, 32, 27)
  const inner = hexPoints(32, 32, 14)

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="宝物">
      <title>宝物</title>
      <polygon points={outer} fill={color} stroke={LINE} strokeWidth={3} strokeLinejoin="round" />
      <polygon points={inner} fill="none" stroke={WHITE} strokeWidth={2} strokeLinejoin="round" opacity={0.9} />
      <g stroke={WHITE} strokeWidth={2} strokeLinecap="round" opacity={0.85}>
        <path d="M32 5 L32 18" />
        <path d="M32 46 L32 59" />
        <path d="M8.6 18.5 L20 25" />
        <path d="M55.4 18.5 L44 25" />
        <path d="M8.6 45.5 L20 39" />
        <path d="M55.4 45.5 L44 39" />
      </g>
      <polygon points={hexPoints(24, 22, 7)} fill={WHITE} opacity={0.42} />
    </svg>
  )
}
