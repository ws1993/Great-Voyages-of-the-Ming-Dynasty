/**
 * 航海图（MapBoard）
 *
 * 一块手绘卡通海图：暖色粗描边的圆润陆地、会自己流动的珊瑚色航线、
 * 一艘会沿着航线「开过去」的大明宝船，以及两处「找一找」寻宝目标。
 *
 * 位置数据全部来自 src/data/ports.ts（1200 × 780 的 viewBox），
 * 动画只在 useEffect 里碰 DOM（getTotalLength / requestAnimationFrame），
 * 首帧渲染不读任何需要布局的 API，因此首次绘制就是正确的。
 */
import { useEffect, useRef } from 'react'
import type { JSX } from 'react'
import { VOYAGES } from '../data/voyages'
import type { Voyage } from '../data/voyages'
import { PORT_LIST, fullRoutePath, legPaths, port } from '../data/ports'
import type { Port } from '../data/ports'
import { assetUrl } from '../lib/art'
import '../styles/map.css'

/* ------------------------------------------------------------
   常量与工具（都是纯函数，可以在 render 里安全调用）
   ------------------------------------------------------------ */

/** 中文数字：第 n 次远航 */
const CN_NUM = ['一', '二', '三', '四', '五', '六', '七']

/** 船的缩放：280 × 200 的原图缩到地图上约 150 宽 */
const SHIP_SCALE = 0.54
/** 船在航线上的移动时长（毫秒） */
const SHIP_MS = 700

const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2

/** 站点胶囊宽度：每个字 13px，再留 22px 内边距（与端口数据无关，纯排版估算） */
const capWidth = (name: string): number => name.length * 13 + 22

/** 一段航线的二次贝塞尔几何（控制点算法与 ports.ts 的 legPath 完全一致） */
interface LegGeom {
  ax: number
  ay: number
  cx: number
  cy: number
  bx: number
  by: number
}

function legGeom(a: Port, b: Port): LegGeom {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy) || 1
  const bend = Math.min(58, len * 0.16)
  return {
    ax: a.x,
    ay: a.y,
    cx: (a.x + b.x) / 2 - (dy / len) * bend,
    cy: (a.y + b.y) / 2 + (dx / len) * bend,
    bx: b.x,
    by: b.y,
  }
}

/** 取贝塞尔曲线上 t 处的点与切线角度（用来摆方向箭头） */
function pointOnLeg(g: LegGeom, t: number): { x: number; y: number; angle: number } {
  const u = 1 - t
  const x = u * u * g.ax + 2 * u * t * g.cx + t * t * g.bx
  const y = u * u * g.ay + 2 * u * t * g.cy + t * t * g.by
  const tx = 2 * u * (g.cx - g.ax) + 2 * t * (g.bx - g.cx)
  const ty = 2 * u * (g.cy - g.ay) + 2 * t * (g.by - g.cy)
  return { x, y, angle: (Math.atan2(ty, tx) * 180) / Math.PI }
}

/* ------------------------------------------------------------
   陆地轮廓（与 ports.ts 的坐标配套，改动前请先核对站点位置）
   ------------------------------------------------------------ */

const LAND_CHINA =
  'M52 148 C140 132 236 138 306 164 C336 176 338 204 324 230 C312 254 318 274 306 300 C294 328 312 352 292 378 C270 404 234 398 214 414 C176 442 116 430 82 400 C52 374 56 330 58 298 C60 248 44 198 52 148 Z'
const LAND_MALAY_TOP =
  'M296 402 C338 400 378 420 394 458 C410 498 400 540 380 570 C362 592 340 572 334 542 C328 502 308 470 292 446 Z'
const LAND_MALAY_TAIL =
  'M382 552 C400 558 416 580 420 610 C423 636 408 646 398 630 C390 610 380 584 382 552 Z'
const LAND_INDIA =
  'M566 418 C616 402 686 408 708 438 C724 468 698 510 658 558 C638 584 618 600 604 580 C584 546 558 490 556 454 C555 434 558 424 566 418 Z'
const LAND_LANKA = 'M714 552 C736 568 742 600 722 622 C708 636 692 620 695 598 C698 578 704 558 714 552 Z'
const LAND_ARABIA =
  'M786 348 C838 328 890 334 916 358 C938 380 922 420 896 450 C870 476 828 470 804 444 C784 424 772 374 786 348 Z'
const LAND_AFRICA =
  'M1000 398 C1062 388 1132 400 1180 430 C1202 446 1196 500 1180 540 C1160 590 1140 642 1100 690 C1074 722 1028 730 998 700 C974 674 968 630 974 590 C980 540 968 490 974 450 C978 420 986 404 1000 398 Z'

/* ------------------------------------------------------------
   装饰小件（全部纯 SVG，无外链图片）
   ------------------------------------------------------------ */

/** 宝船：约 244 宽 × 250 高，以原点为船身中心 */
function ShipBody(): JSX.Element {
  return (
    <g>
      {/* 船底浪花 */}
      <g fill="#FFFDF6" opacity={0.9}>
        <ellipse cx={-58} cy={82} rx={30} ry={9} opacity={0.9} />
        <ellipse cx={62} cy={86} rx={24} ry={8} opacity={0.8} />
        <path
          d="M-34 92 q 14 -12 28 0"
          fill="none"
          stroke="#FFFDF6"
          strokeWidth={6}
          strokeLinecap="round"
          opacity={0.85}
        />
        <path
          d="M16 94 q 12 -10 24 0"
          fill="none"
          stroke="#FFFDF6"
          strokeWidth={5}
          strokeLinecap="round"
          opacity={0.7}
        />
      </g>

      {/* 船体 */}
      <path
        d="M-122 0 C-116 52 -66 80 0 80 C66 80 116 52 122 0 C74 24 -74 24 -122 0 Z"
        fill="url(#hull)"
        stroke="#5A402C"
        strokeWidth={5}
        strokeLinejoin="round"
      />
      {/* 金色腰线 */}
      <path
        d="M-114 20 C-68 38 68 38 114 20"
        fill="none"
        stroke="url(#gold)"
        strokeWidth={6}
        strokeLinecap="round"
      />
      <path
        d="M-88 52 C-50 64 50 64 88 52"
        fill="none"
        stroke="#E8AE2C"
        strokeWidth={3.5}
        strokeLinecap="round"
        opacity={0.75}
      />
      {/* 龙目（船首的眼睛） */}
      <circle cx={97} cy={4} r={10} fill="#FFFDF6" stroke="#5A402C" strokeWidth={4} />
      <circle cx={99} cy={5} r={4.5} fill="#4A3527" />

      {/* 三层船楼 */}
      <rect x={-62} y={-22} width={124} height={30} rx={9} fill="#F4694C" stroke="#5A402C" strokeWidth={4} />
      <path
        d="M-72 -22 L72 -22 L56 -38 L-56 -38 Z"
        fill="#3B5BA9"
        stroke="#5A402C"
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <rect x={-42} y={-50} width={84} height={26} rx={7} fill="#FFFDF0" stroke="#5A402C" strokeWidth={4} />
      <path
        d="M-52 -50 L52 -50 L38 -64 L-38 -64 Z"
        fill="#F4694C"
        stroke="#5A402C"
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <rect x={-24} y={-76} width={48} height={22} rx={6} fill="#F4694C" stroke="#5A402C" strokeWidth={4} />
      <path
        d="M-32 -76 L32 -76 L20 -88 L-20 -88 Z"
        fill="url(#gold)"
        stroke="#5A402C"
        strokeWidth={4}
        strokeLinejoin="round"
      />
      {/* 船楼门窗 */}
      <g fill="#FFE887" stroke="#5A402C" strokeWidth={2.5}>
        <circle cx={-34} cy={-8} r={4} />
        <circle cx={-12} cy={-8} r={4} />
        <circle cx={10} cy={-8} r={4} />
        <circle cx={32} cy={-8} r={4} />
      </g>

      {/* 灯笼（船尾） */}
      <g transform="translate(-86 -16)">
        <path d="M0 -12 L0 -4" stroke="#5A402C" strokeWidth={3} strokeLinecap="round" />
        <circle cy={4} r={8} fill="#FFC93C" stroke="#5A402C" strokeWidth={3} />
        <circle cy={4} r={3} fill="#FFF6C9" />
      </g>

      {/* 桅杆（先画杆，再画帆，帆才会盖住杆的下半段） */}
      <rect x={-4} y={-158} width={8} height={162} rx={4} fill="#8A5628" stroke="#5A402C" strokeWidth={3} />
      <rect x={-98} y={-76} width={6} height={70} rx={3} fill="#8A5628" stroke="#5A402C" strokeWidth={2.5} />
      <rect x={84} y={-80} width={6} height={72} rx={3} fill="#8A5628" stroke="#5A402C" strokeWidth={2.5} />
      {/* 简单缆绳 */}
      <path d="M0 -158 L-120 -8" stroke="#8A5628" strokeWidth={2} opacity={0.5} fill="none" />
      <path d="M0 -158 L120 -6" stroke="#8A5628" strokeWidth={2} opacity={0.5} fill="none" />

      {/* 主帆：珊瑚红（右） */}
      <path
        d="M8 -152 L96 -140 L100 -94 L8 -100 Z"
        fill="url(#sailRed)"
        stroke="#5A402C"
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <g stroke="#B83A25" strokeWidth={2.5} opacity={0.5} strokeLinecap="round">
        <path d="M10 -138 L98 -127" />
        <path d="M9 -124 L99 -113" />
        <path d="M9 -110 L99 -101" />
      </g>
      {/* 主帆：米白（左） */}
      <path
        d="M-8 -150 L-92 -138 L-96 -96 L-8 -102 Z"
        fill="url(#sailCream)"
        stroke="#5A402C"
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <g stroke="#C9B79A" strokeWidth={2.5} opacity={0.8} strokeLinecap="round">
        <path d="M-10 -136 L-90 -125" />
        <path d="M-10 -120 L-92 -111" />
      </g>
      {/* 尾帆：小红 */}
      <path
        d="M-72 -70 L-108 -62 L-110 -26 L-72 -32 Z"
        fill="url(#sailRed)"
        stroke="#5A402C"
        strokeWidth={3.5}
        strokeLinejoin="round"
      />
      {/* 前帆：小米白 */}
      <path
        d="M72 -74 L106 -66 L108 -28 L72 -34 Z"
        fill="url(#sailCream)"
        stroke="#5A402C"
        strokeWidth={3.5}
        strokeLinejoin="round"
      />

      {/* 桅顶旗 */}
      <path
        d="M4 -158 L44 -150 L4 -138 Z"
        fill="#FF7457"
        stroke="#5A402C"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <circle cx={0} cy={-158} r={4.5} fill="#FFC93C" stroke="#5A402C" strokeWidth={2.5} />
    </g>
  )
}

/** 「找一找」目标之一：非洲东岸的长颈鹿（孩子眼里的「麒麟」） */
function GiraffeFigure(): JSX.Element {
  const legs = ['M-16 12 L-18 40', 'M-4 14 L-3 42', 'M12 14 L13 42', 'M22 10 L27 38']
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <ellipse cx={2} cy={44} rx={30} ry={5.5} fill="#5A402C" opacity={0.16} />
      {/* 四条细长腿 */}
      <g fill="none">
        <g stroke="#5A402C" strokeWidth={9}>
          {legs.map((d) => (
            <path key={`o-${d}`} d={d} />
          ))}
        </g>
        <g stroke="#FFC93C" strokeWidth={5}>
          {legs.map((d) => (
            <path key={`i-${d}`} d={d} />
          ))}
        </g>
      </g>
      {/* 身体 */}
      <ellipse cx={0} cy={4} rx={24} ry={14} fill="#FFC93C" stroke="#5A402C" strokeWidth={4} />
      {/* 长脖子 */}
      <path
        d="M12 0 C16 -18 22 -32 28 -42 L40 -36 C32 -24 26 -10 22 6 Z"
        fill="#FFC93C"
        stroke="#5A402C"
        strokeWidth={4}
      />
      {/* 头 + 口鼻 */}
      <ellipse cx={36} cy={-44} rx={11} ry={7} transform="rotate(-18 36 -44)" fill="#FFC93C" stroke="#5A402C" strokeWidth={4} />
      <ellipse cx={45} cy={-49} rx={5} ry={4} transform="rotate(-18 45 -49)" fill="#B9702A" stroke="#5A402C" strokeWidth={3} />
      {/* 两只小角 + 耳朵 */}
      <g stroke="#5A402C" strokeWidth={3} fill="#B9702A">
        <path d="M32 -50 L30 -58" />
        <path d="M39 -52 L39 -60" />
        <circle cx={30} cy={-58} r={2.6} />
        <circle cx={39} cy={-60} r={2.6} />
      </g>
      <ellipse cx={29} cy={-47} rx={4} ry={2.6} transform="rotate(-30 29 -47)" fill="#FFC93C" stroke="#5A402C" strokeWidth={2.5} />
      {/* 眼睛 */}
      <circle cx={38} cy={-46} r={1.9} fill="#4A3527" />
      {/* 斑块 */}
      <g fill="#B9702A" opacity={0.85}>
        <circle cx={-2} cy={2} r={5} />
        <circle cx={12} cy={10} r={4} />
        <circle cx={-13} cy={10} r={4} />
        <circle cx={-16} cy={-2} r={3.2} />
        <circle cx={25} cy={-29} r={3} />
      </g>
      {/* 尾巴 */}
      <path d="M-24 2 C-30 8 -32 16 -31 22" fill="none" stroke="#B9702A" strokeWidth={3.5} strokeLinecap="round" />
      <circle cx={-31} cy={24} r={2.8} fill="#B9702A" />
    </g>
  )
}

/** 「找一找」目标之二：锡兰／长乐一带的圆顶石碑 */
function SteleFigure(): JSX.Element {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <ellipse cx={0} cy={38} rx={34} ry={6} fill="#5A402C" opacity={0.16} />
      {/* 底座 */}
      <path d="M-34 22 L34 22 L28 36 L-28 36 Z" fill="#C9B79A" stroke="#5A402C" strokeWidth={4} />
      {/* 圆顶碑身 */}
      <path
        d="M-23 22 L-23 -18 C-23 -34 23 -34 23 -18 L23 22 Z"
        fill="#EDE6D6"
        stroke="#5A402C"
        strokeWidth={4}
      />
      {/* 竖排小字（用细线示意三种文字） */}
      <g stroke="#A9884F" strokeWidth={3} strokeLinecap="round" opacity={0.8}>
        <path d="M-13 -12 L-13 10" />
        <path d="M-13 -18 L-13 -16" />
        <path d="M-4 -15 L-4 12" />
        <path d="M5 -15 L5 12" />
        <path d="M13 -12 L13 10" />
      </g>
      {/* 碑顶一颗小珠子 */}
      <circle cx={0} cy={-30} r={4} fill="#FFC93C" stroke="#5A402C" strokeWidth={2.5} />
    </g>
  )
}

/** 云朵（外圈负责位置，内圈 class 负责漂移，避免 transform 互相覆盖） */
function CloudShape(): JSX.Element {
  return (
    <g fill="#FFFDF6" stroke="#5A402C" strokeWidth={4} strokeLinejoin="round">
      <ellipse cx={-30} cy={6} rx={26} ry={17} />
      <ellipse cx={6} cy={-4} rx={30} ry={22} />
      <ellipse cx={38} cy={8} rx={22} ry={15} />
      <rect x={-52} y={6} width={104} height={16} rx={8} />
    </g>
  )
}

/* ------------------------------------------------------------
   组件
   ------------------------------------------------------------ */

export interface SeekState {
  kind: 'giraffe' | 'stele'
  done: boolean
  onHit: () => void
}

export interface MapBoardProps {
  voyage: Voyage
  visited: string[]
  focus: string | null
  onPortClick: (id: string) => void
  onNext: () => void
  onPrev: () => void
  onReset: () => void
  seek: SeekState | null
  /** 下一个该去的站点 id：地图上给它加声呐引导（null = 本程已走完） */
  nextTarget?: string | null
}

export function MapBoard(props: MapBoardProps): JSX.Element {
  const { voyage, visited, focus, onPortClick, onNext, onPrev, onReset, seek, nextTarget } = props
  const cloudUrl = assetUrl('map.deco.cloud')
  const gullUrl = assetUrl('map.deco.gull')
  const palmUrl = assetUrl('map.deco.palm')
  const coralUrl = assetUrl('map.deco.coral')
  const starUrl = assetUrl('map.deco.star')
  const whaleUrl = assetUrl('map.deco.whale')
  const dolphinUrl = assetUrl('map.deco.dolphin')
  const depotUrl = assetUrl('icon.depot')
  const treasureUrl = assetUrl('icon.treasure')
  const compassUrl = assetUrl('icon.compass')
  const giraffeUrl = assetUrl('animal.giraffe')
  const steleUrl = assetUrl('icon.stele')

  /* ---------- 航线与站点派生数据 ---------- */
  const stops = voyage.stops
  const legs = legPaths(stops)
  // 「其他航次」的浅色底图：拿第七次（最长的一程）当海图的旧航线
  const ghostRoute = fullRoutePath(VOYAGES[6].stops)
  const visitedSet = new Set(visited)
  const focusIdx = focus ? stops.indexOf(focus) : -1
  // 已走到的最远一站（按 stops 顺序），用来决定哪几段航线「已经走过」
  const reachedIdx = stops.reduce((acc, id, i) => (visitedSet.has(id) ? i : acc), 0)
  // 下一站：地图上的声呐引导与「航线流动」都指向它（-1 = 本程已走完）
  const nextIdx = stops.findIndex((id) => !visitedSet.has(id))
  const explored = stops.filter((id) => visitedSet.has(id)).length
  const progressPct = stops.length ? Math.round((explored / stops.length) * 100) : 0
  const startPort = port(stops[0])

  // 方向箭头：在 2–3 段航线上各放一个小三角，位置和角度都能在首帧算出来
  const arrowLegs = Array.from(
    new Set([0.28, 0.62, 0.9].map((f) => Math.min(legs.length - 1, Math.floor(f * legs.length)))),
  ).filter((i) => i >= 0)
  const arrows = arrowLegs.map((i) => pointOnLeg(legGeom(port(stops[i]), port(stops[i + 1])), 0.55))

  /* ---------- 海况：只有史料写到的那一段才起风浪 ---------- */
  // 当前所在站落在这一段（含两端）之间，就等于「正行驶在这片海上」
  const seaHere = (() => {
    const w = voyage.weather
    if (!w) return null
    const here = focus ?? nextTarget
    if (!here) return null
    const [a, b] = w.leg
    const idx = stops.indexOf(here)
    const ai = stops.indexOf(a)
    const bi = stops.indexOf(b)
    if (idx < 0 || ai < 0 || bi < 0) return null
    const lo = Math.min(ai, bi)
    const hi = Math.max(ai, bi)
    return idx >= lo && idx <= hi ? w : null
  })()
  const sea: 'calm' | 'monsoon' | 'squall' = seaHere ? seaHere.state : 'calm'

  /* ---------- 宝船动画用到的引用 ---------- */
  const shipRef = useRef<SVGGElement | null>(null)
  const trackRef = useRef<SVGPathElement | null>(null)
  const legRefs = useRef<Array<SVGPathElement | null>>([])
  // 站点 i 在整条航线上的长度（= 前 i 段长度之和）
  const lengthsRef = useRef<number[]>([0])
  // 船当前停在航线上的哪个长度位置
  const posRef = useRef(0)
  // 上一次的合法目标（点到本航次之外的灰点时，船继续开完这一段）
  const targetRef = useRef<number | undefined>(undefined)
  const rafRef = useRef(0)
  const measuredRef = useRef<number | null>(null)

  useEffect(() => {
    const isNewVoyage = measuredRef.current !== voyage.n

    if (isNewVoyage) {
      // 1) 逐段量长度：站点 0 在 0，站点 i 在前 i 段长度之和处
      const lens: number[] = [0]
      for (let i = 1; i < stops.length; i++) {
        const el = legRefs.current[i - 1]
        lens.push((lens[i - 1] ?? 0) + (el ? el.getTotalLength() : 0))
      }
      lengthsRef.current = lens
      measuredRef.current = voyage.n
    }

    const idx = focus ? stops.indexOf(focus) : 0
    const target = idx >= 0 ? lengthsRef.current[idx] : targetRef.current
    if (target === undefined) return
    targetRef.current = target

    const ship = shipRef.current
    const track = trackRef.current
    if (!ship || !track) return

    const place = (len: number) => {
      const p = track.getPointAtLength(len)
      ship.setAttribute(
        'transform',
        `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${SHIP_SCALE})`,
      )
    }

    // 换航次：直接把船摆到目标站（旧航线的长度对新航线没有意义，不能拿来动画）
    if (isNewVoyage) {
      posRef.current = target
      place(target)
      return
    }

    const from = posRef.current
    cancelAnimationFrame(rafRef.current)

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (Math.abs(target - from) < 0.5 || reduceMotion) {
      posRef.current = target
      place(target)
      return
    }

    const t0 = performance.now()
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / SHIP_MS)
      const len = from + (target - from) * easeInOutCubic(k)
      posRef.current = len
      place(len)
      if (k < 1) rafRef.current = requestAnimationFrame(step)
    }
    rafRef.current = requestAnimationFrame(step)

    return () => cancelAnimationFrame(rafRef.current)
  }, [voyage.n, stops, focus])

  // 卸载时收掉最后一帧，避免泄漏
  useEffect(() => () => cancelAnimationFrame(rafRef.current), [])

  /* ---------- 站点（点 + 地名胶囊） ---------- */
  const renderPort = (p: Port, on: boolean): JSX.Element => {
    const w = capWidth(p.name)
    // top 放圆点上方，bottom 放下方；dx 用来避开邻居
    const capY = p.label === 'top' ? -30 : 22
    const isFocus = p.id === focus
    const isVisited = visitedSet.has(p.id)
    const isNext = p.id === nextTarget
    // 非本航次的港口只作背景信息：不可点、不进 Tab 顺序，
    // 否则首屏会多出十来个「点了什么也不会发生」的灰点，把人绕晕。
    const interactive = on
    const cls = [
      'port',
      on ? 'active' : 'off',
      isFocus ? 'is-focus' : '',
      isNext ? 'is-next' : '',
      interactive ? '' : 'is-deco',
    ]
      .join(' ')
      .trim()

    return (
      <g
        key={p.id}
        className={cls}
        transform={`translate(${p.x} ${p.y})`}
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : undefined}
        aria-hidden={interactive ? undefined : true}
        aria-pressed={interactive ? isFocus : undefined}
        aria-label={
          interactive
            ? `${p.name}，今${p.modern}${isVisited ? '，已探索' : isNext ? '，下一站' : ''}`
            : undefined
        }
        onClick={interactive ? () => onPortClick(p.id) : undefined}
        onKeyDown={
          interactive
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onPortClick(p.id)
                }
              }
            : undefined
        }
      >
        {!interactive && <title>{`${p.name}（今${p.modern}）· 以后的航次才去`}</title>}
        {/* 下一站：两圈声呐波，一深一浅错开，视线最先落在这里 */}
        {isNext && (
          <>
            <circle className="port-next-ring" r={19} />
            <circle className="port-next-ring alt" r={19} />
          </>
        )}
        {isFocus && <circle className="port-halo" r={17} />}
        {isFocus && <circle className="port-burst" r={7} />}
        <circle className="port-dot" r={on ? 6 : 5} />
        <g className="port-label" transform={`translate(${p.dx ?? 0} 0)`}>
          <rect className="port-cap" x={-w / 2} y={capY - 12} width={w} height={24} rx={12} />
          <text
            className="port-name"
            x={0}
            y={capY + 5}
            fontSize={13}
            fontWeight={900}
            textAnchor="middle"
            fill="#4A3527"
          >
            {p.name}
          </text>
        </g>
        {isVisited && (
          <g className="port-check" transform="translate(12 11)">
            <circle r={7} fill="#6CC24A" stroke="#5A402C" strokeWidth={2} />
            <path
              d="M-3 0 L-0.6 3 L3.4 -2.6"
              fill="none"
              stroke="#FFFDF6"
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}
      </g>
    )
  }

  const offPorts = PORT_LIST.filter((p) => !stops.includes(p.id))

  return (
    <>
      <div className="board">
        <div className="board-top">
          <div className="board-title">
            <b>航海图</b> <span>第{CN_NUM[voyage.n - 1] ?? voyage.n}次 · {voyage.short}</span>
          </div>
          <span className="board-note">
            {explored === 0
              ? '先点地图上闪动的港口出发'
              : explored >= stops.length
                ? '本程航线已走完，去右侧做任务'
                : '接着点闪动的下一站'}
          </span>
        </div>

        <div className="map-wrap" data-sea={sea}>
          <svg
            className="map-svg"
            viewBox="0 0 1200 780"
            role="img"
            aria-label={`郑和第${CN_NUM[voyage.n - 1] ?? voyage.n}次远航航海图：从${startPort.name}出发，共 ${stops.length} 站，最远到${port(stops[stops.length - 1]).name}`}
          >
            <defs>
              {/* 海 */}
              <linearGradient id="sea" x1="0" y1="0" x2="0.25" y2="1">
                <stop offset="0" stopColor="#A6EBF5" />
                <stop offset="0.55" stopColor="#6FCFE9" />
                <stop offset="1" stopColor="#43A9D4" />
              </linearGradient>
              {/* 陆地：草绿与暖沙两种 */}
              <linearGradient id="landA" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#CDEF92" />
                <stop offset="1" stopColor="#9BD35F" />
              </linearGradient>
              <linearGradient id="landB" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#FFE8AC" />
                <stop offset="1" stopColor="#F4C978" />
              </linearGradient>
              {/* 船体与帆 */}
              <linearGradient id="hull" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#D9A15E" />
                <stop offset="0.55" stopColor="#B87C3E" />
                <stop offset="1" stopColor="#8A5628" />
              </linearGradient>
              <linearGradient id="sailRed" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#FF9E7A" />
                <stop offset="0.5" stopColor="#F4694C" />
                <stop offset="1" stopColor="#D84A32" />
              </linearGradient>
              <linearGradient id="sailCream" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#FFFDF0" />
                <stop offset="1" stopColor="#EBD9A8" />
              </linearGradient>
              <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#FFE887" />
                <stop offset="1" stopColor="#E8AE2C" />
              </linearGradient>
              {/* 太阳 */}
              <radialGradient id="sun">
                <stop offset="0" stopColor="#FFF6C9" stopOpacity="0.95" />
                <stop offset="0.55" stopColor="#FFE887" stopOpacity="0.55" />
                <stop offset="1" stopColor="#FFE887" stopOpacity="0" />
              </radialGradient>
              {/* 阴影：陆地一圈软影、小物件一圈硬一点的小影 */}
              <filter id="soft" x="-20%" y="-20%" width="140%" height="150%">
                <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#2E5A70" floodOpacity="0.3" />
              </filter>
              <filter id="tiny" x="-30%" y="-30%" width="160%" height="160%">
                <feDropShadow dx="0" dy="3" stdDeviation="2" floodColor="#5A402C" floodOpacity="0.32" />
              </filter>
              {/* 白色波浪线平铺 */}
              <pattern id="waves" width="96" height="48" patternUnits="userSpaceOnUse">
                <path
                  d="M-12 8 q 12 -8 24 0 t 24 0 t 24 0 t 24 0"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity="0.28"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <path
                  d="M-12 26 q 12 -8 24 0 t 24 0 t 24 0 t 24 0"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity="0.38"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <path
                  d="M-12 42 q 12 -8 24 0 t 24 0 t 24 0 t 24 0"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity="0.2"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </pattern>

              {/* 天气用：海面压暗的薄雾，以及风浪时的雨丝 */}
              <linearGradient id="sea-veil" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#2E5A70" stopOpacity="0.55" />
                <stop offset="0.45" stopColor="#2E5A70" stopOpacity="0" />
              </linearGradient>
              <pattern id="rain" width="26" height="40" patternUnits="userSpaceOnUse">
                <path
                  d="M6 0 L2 20"
                  stroke="#FFFDF6"
                  strokeOpacity="0.5"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <path
                  d="M20 8 L16 28"
                  stroke="#FFFDF6"
                  strokeOpacity="0.35"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </pattern>
            </defs>

            {/* ---------- 底板：海、浪、太阳、内框 ---------- */}
            <rect x={0} y={0} width={1200} height={780} fill="url(#sea)" />
            <rect x={0} y={0} width={1200} height={780} fill="url(#waves)" />

            {/* ---------- 会动的浪 ----------
                静态 pattern 保留作底；这一层整体平移一个 pattern 周期（96px），
                循环时正好接回原处，所以看不到接缝。
                速度由 --wave-speed 控制：天气系统只改这个变量，不加元素。 */}
            <g className="waves-drift" aria-hidden="true">
              <rect x={-96} y={0} width={1392} height={780} fill="url(#waves)" />
            </g>

            {/* ---------- 天气氛围（史料里写到的海况才开） ----------
                必须在陆地之前、航线与地名之后渲染，才压不住文字。
                有效不透明度 = 本层 opacity × 渐变 stopOpacity，实测量级约 0.11。 */}
            <g className="sea-weather" aria-hidden="true">
              <rect x={0} y={0} width={1200} height={780} fill="url(#sea-veil)" />
              <rect className="sea-rain" x={-96} y={0} width={1392} height={780} fill="url(#rain)" />
            </g>
            <g aria-hidden="true">
              <circle cx={1076} cy={126} r={104} fill="url(#sun)" />
              <circle cx={1076} cy={126} r={54} fill="#FFE887" stroke="#E8AE2C" strokeWidth={5} />
              <circle cx={1076} cy={126} r={38} fill="#FFF6C9" opacity={0.75} />
            </g>
            <rect
              x={18}
              y={18}
              width={1164}
              height={744}
              rx={26}
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity={0.7}
              strokeWidth={3}
              strokeDasharray="3 13"
              strokeLinecap="round"
            />

            {/* ---------- 陆地 ---------- */}
            <g filter="url(#soft)" strokeLinejoin="round">
              <path d={LAND_CHINA} fill="url(#landA)" stroke="#5A402C" strokeWidth={6} />
              <path d={LAND_MALAY_TOP} fill="url(#landB)" stroke="#5A402C" strokeWidth={6} />
              <path d={LAND_MALAY_TAIL} fill="url(#landB)" stroke="#5A402C" strokeWidth={6} />
              <path
                d={LAND_INDIA}
                fill="url(#landB)"
                stroke="#5A402C"
                strokeWidth={6}
              />
              <path d={LAND_LANKA} fill="url(#landA)" stroke="#5A402C" strokeWidth={6} />
              <path d={LAND_ARABIA} fill="url(#landB)" stroke="#5A402C" strokeWidth={6} />
              <path d={LAND_AFRICA} fill="url(#landA)" stroke="#5A402C" strokeWidth={6} />
            </g>
            {/* 印尼群岛（三条小岛，暖沙色） */}
            <g fill="url(#landB)" stroke="#5A402C" strokeWidth={6} filter="url(#soft)">
              <ellipse cx={472} cy={652} rx={72} ry={17} transform="rotate(-11 472 652)" />
              <ellipse cx={566} cy={676} rx={66} ry={14} transform="rotate(-7 566 676)" />
              <ellipse cx={648} cy={664} rx={38} ry={12} transform="rotate(-9 648 664)" />
            </g>
            {/* 马达加斯加示意 */}
            <ellipse
              cx={1132}
              cy={696}
              rx={20}
              ry={42}
              transform="rotate(24 1132 696)"
              fill="url(#landB)"
              stroke="#5A402C"
              strokeWidth={6}
              filter="url(#soft)"
            />

            {/* 陆地内部的植被色块 */}
            <g className="deco" fill="#7FC24F" opacity={0.5} aria-hidden="true">
              <ellipse cx={146} cy={232} rx={40} ry={22} />
              <ellipse cx={204} cy={332} rx={30} ry={16} />
              <ellipse cx={108} cy={362} rx={26} ry={14} />
              <ellipse cx={272} cy={292} rx={24} ry={13} />
              <ellipse cx={330} cy={470} rx={18} ry={12} />
              <ellipse cx={600} cy={470} rx={34} ry={16} />
              <ellipse cx={658} cy={522} rx={24} ry={12} />
              <ellipse cx={716} cy={590} rx={14} ry={9} />
              <ellipse cx={850} cy={392} rx={30} ry={14} />
              <ellipse cx={1052} cy={470} rx={36} ry={18} />
              <ellipse cx={1062} cy={600} rx={30} ry={15} />
              <ellipse cx={1070} cy={646} rx={24} ry={12} />
            </g>

            {/* ---------- 陆上小景：宝船厂、椰子树 ---------- */}
            <g className="deco" aria-hidden="true">
              {/* 宝船厂/仓库（优先使用 icon.depot） */}
              <g transform="translate(142 302)" filter="url(#tiny)">
                {depotUrl ? (
                  <image href={depotUrl} x={-30} y={-34} width={60} height={60} preserveAspectRatio="xMidYMid meet" />
                ) : (
                  <>
                    <rect x={-26} y={20} width={52} height={9} rx={4} fill="#D9A15E" stroke="#5A402C" strokeWidth={3} />
                    <rect x={-16} y={4} width={32} height={18} rx={4} fill="#F4694C" stroke="#5A402C" strokeWidth={3} />
                    <path d="M-22 4 L22 4 L14 -6 L-14 -6 Z" fill="#FFC93C" stroke="#5A402C" strokeWidth={3} strokeLinejoin="round" />
                    <rect x={-9} y={-20} width={18} height={15} rx={3} fill="#FFFDF0" stroke="#5A402C" strokeWidth={3} />
                    <path d="M-13 -20 L13 -20 L7 -29 L-7 -29 Z" fill="#F4694C" stroke="#5A402C" strokeWidth={3} strokeLinejoin="round" />
                    <path d="M0 -29 L0 -38" stroke="#5A402C" strokeWidth={2.5} />
                    <path d="M0 -38 L11 -35 L0 -31 Z" fill="#FF7457" stroke="#5A402C" strokeWidth={2} strokeLinejoin="round" />
                  </>
                )}
              </g>
              {/* 椰子树（优先使用 map.deco.palm） */}
              <g transform="translate(198 356)" filter="url(#tiny)">
                {palmUrl ? (
                  <image href={palmUrl} x={-32} y={-42} width={64} height={64} preserveAspectRatio="xMidYMid meet" />
                ) : (
                  <>
                    <path d="M0 26 C2 12 3 0 2 -14" fill="none" stroke="#B87C3E" strokeWidth={7} strokeLinecap="round" />
                    <path d="M2 -14 C-10 -22 -20 -20 -26 -12" fill="none" stroke="#3E7A22" strokeWidth={5} strokeLinecap="round" />
                    <path d="M2 -14 C12 -24 22 -22 28 -13" fill="none" stroke="#3E7A22" strokeWidth={5} strokeLinecap="round" />
                    <path d="M2 -14 C-4 -26 -2 -34 6 -38" fill="none" stroke="#6CC24A" strokeWidth={5} strokeLinecap="round" />
                    <path d="M2 -14 C10 -26 18 -30 24 -27" fill="none" stroke="#6CC24A" strokeWidth={5} strokeLinecap="round" />
                    <circle cx={-2} cy={-10} r={4} fill="#B87C3E" stroke="#5A402C" strokeWidth={2} />
                    <circle cx={7} cy={-9} r={3.5} fill="#B87C3E" stroke="#5A402C" strokeWidth={2} />
                  </>
                )}
              </g>
            </g>

            {/* 海上点缀：鲸鱼、海豚、珊瑚、海星、宝箱、海鸥 */}
            <g className="deco" aria-hidden="true">
              {/* 鲸鱼（左下空海面） */}
              <g transform="translate(168 708)" filter="url(#tiny)">
                {whaleUrl ? (
                  <image
                    className="swim-whale"
                    href={whaleUrl}
                    x={-56}
                    y={-48}
                    width={112}
                    height={96}
                    preserveAspectRatio="xMidYMid meet"
                  />
                ) : (
                  <>
                    <ellipse cx={0} cy={0} rx={48} ry={24} fill="#5E93AC" stroke="#2E5A70" strokeWidth={4} />
                    <path d="M-40 -8 L-66 -24 L-58 0 L-66 22 L-40 8 Z" fill="#5E93AC" stroke="#2E5A70" strokeWidth={4} strokeLinejoin="round" />
                    <path d="M-30 10 C-6 22 26 20 42 8 C30 22 2 30 -30 10 Z" fill="#FFFDF6" opacity={0.85} />
                    <circle cx={26} cy={-6} r={3.4} fill="#2E5A70" />
                    <path d="M10 -24 q 6 -12 0 -20 M20 -22 q 8 -10 4 -20" fill="none" stroke="#FFFDF6" strokeWidth={4} strokeLinecap="round" opacity={0.9} />
                  </>
                )}
              </g>
              {/* 海豚（阿拉伯海上方） */}
              <g transform="translate(596 236) rotate(-12)" filter="url(#tiny)">
                {dolphinUrl ? (
                  <image
                    className="jump-dolphin"
                    href={dolphinUrl}
                    x={-42}
                    y={-36}
                    width={84}
                    height={72}
                    preserveAspectRatio="xMidYMid meet"
                  />
                ) : (
                  <>
                    <path
                      d="M-30 8 C-18 -10 6 -18 26 -8 C16 -2 2 4 -8 12 C-16 18 -24 16 -30 8 Z"
                      fill="#6FA9C4"
                      stroke="#2E5A70"
                      strokeWidth={4}
                      strokeLinejoin="round"
                    />
                    <path d="M-6 -12 L-2 -24 L6 -14 Z" fill="#6FA9C4" stroke="#2E5A70" strokeWidth={3} strokeLinejoin="round" />
                    <circle cx={14} cy={-4} r={2.6} fill="#2E5A70" />
                    <path d="M-34 12 q 8 8 18 6" fill="none" stroke="#FFFDF6" strokeWidth={4} strokeLinecap="round" />
                  </>
                )}
              </g>
              {/* 珊瑚 */}
              <g transform="translate(126 646)">
                {coralUrl ? (
                  <image href={coralUrl} x={-26} y={-26} width={52} height={52} preserveAspectRatio="xMidYMid meet" />
                ) : (
                  <g fill="none" stroke="#FF9E7A" strokeWidth={8} strokeLinecap="round">
                    <path d="M0 20 L0 0" />
                    <path d="M0 6 C-10 2 -12 -8 -8 -16" />
                    <path d="M0 2 C10 -2 14 -10 12 -18" />
                    <path d="M0 12 C-8 10 -12 4 -12 0" />
                  </g>
                )}
              </g>
              {/* 海星 */}
              {starUrl ? (
                <image href={starUrl} x={278} y={704} width={44} height={44} preserveAspectRatio="xMidYMid meet" />
              ) : (
                <path
                  transform="translate(300 726) scale(1.5)"
                  d="M0 -13 L4 -4 L13 -3 L6 3 L8 12 L0 7 L-8 12 L-6 3 L-13 -3 L-4 -4 Z"
                  fill="#FFC93C"
                  stroke="#D9A521"
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                />
              )}
              {/* 小宝箱 */}
              <g transform="translate(772 708)" filter="url(#tiny)">
                {treasureUrl ? (
                  <image href={treasureUrl} x={-30} y={-28} width={60} height={56} preserveAspectRatio="xMidYMid meet" />
                ) : (
                  <>
                    <rect x={-24} y={-8} width={48} height={24} rx={5} fill="#B87C3E" stroke="#5A402C" strokeWidth={3.5} />
                    <path d="M-24 -8 C-24 -20 24 -20 24 -8 Z" fill="#D9A15E" stroke="#5A402C" strokeWidth={3.5} strokeLinejoin="round" />
                    <rect x={-5} y={-16} width={10} height={12} rx={2} fill="#FFC93C" stroke="#5A402C" strokeWidth={2.5} />
                    <circle cx={0} cy={4} r={3} fill="#FFC93C" stroke="#5A402C" strokeWidth={2} />
                  </>
                )}
              </g>
              {/* 海鸥 */}
              {gullUrl ? (
                <image
                  className="fly-gull"
                  href={gullUrl}
                  x={456}
                  y={108}
                  width={96}
                  height={72}
                  preserveAspectRatio="xMidYMid meet"
                  filter="url(#tiny)"
                />
              ) : (
                <g fill="none" stroke="#FFFDF6" strokeWidth={4.5} strokeLinecap="round" filter="url(#tiny)">
                  <path d="M496 142 q 10 -9 20 0 q 10 -9 20 0" />
                  <path d="M536 120 q 8 -7 16 0 q 8 -7 16 0" />
                  <path d="M458 172 q 7 -6 14 0 q 7 -6 14 0" />
                </g>
              )}
            </g>

            {/* ---------- 补充点缀：罗盘、小岛、水母（填满空白海域，别太抢眼） ---------- */}
            <g className="deco" aria-hidden="true">
              {/* 指北罗盘（优先使用 icon.compass） */}
              <g transform="translate(1058 212) rotate(-8)" filter="url(#tiny)">
                {compassUrl ? (
                  <image href={compassUrl} x={-44} y={-44} width={88} height={88} preserveAspectRatio="xMidYMid meet" />
                ) : (
                  <>
                    <circle r={42} fill="#FFFDF6" fillOpacity={0.92} stroke="#5A402C" strokeWidth={4} />
                    <circle r={32} fill="#A6EBF5" stroke="#5A402C" strokeWidth={2.5} />
                    <path d="M0 -28 L8 -6 L0 0 L-8 -6 Z" fill="#FF7457" stroke="#5A402C" strokeWidth={2.5} strokeLinejoin="round" />
                    <path d="M0 28 L8 6 L0 0 L-8 6 Z" fill="#FFFDF6" stroke="#5A402C" strokeWidth={2.5} strokeLinejoin="round" />
                    <circle r={4} fill="#5A402C" />
                  </>
                )}
              </g>
              {/* 小岛 + 椰影 */}
              <g transform="translate(902 194)" filter="url(#tiny)">
                <ellipse cx={0} cy={6} rx={44} ry={15} fill="#F8D98D" stroke="#5A402C" strokeWidth={4} />
                <path d="M6 6 C2 -12 6 -24 10 -34" fill="none" stroke="#A8703A" strokeWidth={5} strokeLinecap="round" />
                <path d="M10 -34 C-6 -40 -16 -34 -18 -26 C-8 -28 2 -28 10 -34 Z" fill="#6CC24A" stroke="#5A402C" strokeWidth={2.5} strokeLinejoin="round" />
                <path d="M10 -34 C26 -42 38 -34 38 -26 C26 -30 16 -30 10 -34 Z" fill="#8AD45E" stroke="#5A402C" strokeWidth={2.5} strokeLinejoin="round" />
              </g>
              {/* 水母 */}
              <g transform="translate(468 712)" filter="url(#tiny)">
                <path d="M-16 4 C-16 -12 -6 -18 0 -18 C6 -18 16 -12 16 4 Z" fill="#FF9E7A" fillOpacity={0.92} stroke="#5A402C" strokeWidth={3} strokeLinejoin="round" />
                <path d="M-10 4 q3 12 -1 18 M0 4 q0 13 2 20 M10 4 q-3 12 1 18" fill="none" stroke="#FF7457" strokeWidth={3} strokeLinecap="round" />
              </g>
            </g>


            {/* ---------- 航线 ---------- */}
            <g fill="none" strokeLinecap="round">
              {/* 其他航次的淡色底图 */}
              <path className="route-ghost" d={ghostRoute} />
              {/* 白色粗描边，保证珊瑚色虚线在陆地/海面上都看得清 */}
              {legs.map((d, i) => (
                <path key={`under-${i}`} className="route-under" d={d} />
              ))}
              {/* 本次航线的珊瑚色虚线：走过的更亮，没走的更淡 */}
              {legs.map((d, i) => (
                <path
                  key={`active-${i}`}
                  ref={(el) => {
                    legRefs.current[i] = el
                  }}
                  className={`route-active ${i < reachedIdx ? 'route-done' : 'route-todo'}${
                    i === nextIdx - 1 ? ' route-next' : ''
                  }`}
                  d={d}
                />
              ))}
              {/* 方向箭头 */}
              {arrows.map((a, i) => (
                <path
                  key={`arrow-${i}`}
                  className="route-arrow"
                  d="M-7 -5.5 L7 0 L-7 5.5 Z"
                  transform={`translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) rotate(${a.angle.toFixed(1)})`}
                />
              ))}
            </g>

            {/* 量长度用：整条航线藏起来，只给 getTotalLength / getPointAtLength 用 */}
            <path ref={trackRef} d={fullRoutePath(stops)} fill="none" stroke="none" aria-hidden="true" />

            {/* ---------- 「找一找」目标 ---------- */}
            {/* 画在站点下面：地名胶囊（主交互）永远抢到点击，寻宝光环只做背景提示 */}
            {seek && !seek.done && (
              <g transform={seek.kind === 'giraffe' ? 'translate(1068 486)' : 'translate(232 400)'}>
                <g
                  className="seek-target"
                  role="button"
                  tabIndex={0}
                  aria-label={seek.kind === 'giraffe' ? '找一找：非洲东岸的长颈鹿' : '找一找：福建长乐的天妃灵应之记碑'}
                  onClick={seek.onHit}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      seek.onHit()
                    }
                  }}
                >
                  <circle className="seek-ring" r={58} />
                  {/* 放大点击热区（透明，但能收到指针事件） */}
                  <circle r={78} fill="#FFFFFF" fillOpacity={0} pointerEvents="all" />
                  {seek.kind === 'giraffe' ? (
                    giraffeUrl ? (
                      <image href={giraffeUrl} x={-46} y={-46} width={92} height={92} preserveAspectRatio="xMidYMid meet" />
                    ) : (
                      <g transform="translate(2 6) scale(0.72)">
                        <GiraffeFigure />
                      </g>
                    )
                  ) : steleUrl ? (
                    <image href={steleUrl} x={-44} y={-44} width={88} height={88} preserveAspectRatio="xMidYMid meet" />
                  ) : (
                    <g transform="translate(0 6) scale(0.9)">
                      <SteleFigure />
                    </g>
                  )}
                </g>
              </g>
            )}

            {/* ---------- 宝船（画在地名下层，避免压住地名胶囊） ---------- */}
            <g
              ref={shipRef}
              className="ship"
              transform={`translate(${startPort.x} ${startPort.y}) scale(${SHIP_SCALE})`}
              filter="url(#tiny)"
            >
              {/* 内层负责上下浮动：CSS 动画的 transform 会覆盖属性 transform，所以必须再套一层 */}
              <g className="float">
                <ShipBody />
              </g>
            </g>
            {/* ---------- 站点 ---------- */}
            <g>
              {/* 先画灰点（别的航次才会去），再画本次站点，避免被压住 */}
              {offPorts.map((p) => renderPort(p, false))}
              {stops.map((id) => renderPort(port(id), true))}
            </g>


            {/* ---------- 顶部飘带横幅 ---------- */}
            <g transform="translate(600 86)" aria-hidden="true">
              <path
                d="M-232 0 L-196 -21 L-196 21 Z"
                fill="#E9553B"
                stroke="#5A402C"
                strokeWidth={4}
                strokeLinejoin="round"
              />
              <path
                d="M232 0 L196 -21 L196 21 Z"
                fill="#E9553B"
                stroke="#5A402C"
                strokeWidth={4}
                strokeLinejoin="round"
              />
              <rect x={-198} y={-23} width={396} height={46} rx={13} fill="#FFFDF0" stroke="#5A402C" strokeWidth={4} />
              <text
                id="voyage-banner"
                x={0}
                y={7}
                fontSize={19}
                fontWeight={900}
                fill="#4A3527"
                textAnchor="middle"
                letterSpacing={1}
              >
                第{CN_NUM[voyage.n - 1] ?? voyage.n}次远航 · {voyage.years}
              </text>
            </g>

            {/* ---------- 云（最上层，缓缓漂） ---------- */}
            <g transform="translate(170 92)">
              <g className="cloud" aria-hidden="true">
                {cloudUrl ? (
                  <image href={cloudUrl} x={-60} y={-42} width={120} height={84} preserveAspectRatio="xMidYMid meet" />
                ) : (
                  <CloudShape />
                )}
              </g>
            </g>
            <g transform="translate(852 196)">
              <g className="cloud b" aria-hidden="true">
                {cloudUrl ? (
                  <image href={cloudUrl} x={-60} y={-42} width={120} height={84} preserveAspectRatio="xMidYMid meet" />
                ) : (
                  <CloudShape />
                )}
              </g>
            </g>
          </svg>
        </div>

        {/* 窄屏专用提示：地图可左右拖动查看（宽屏不显示） */}
        <p className="map-hint" aria-hidden="true">
          ← 左右拖动，看整张航海图 →
        </p>

        {/* ---------- 探索控制条 ---------- */}
        <div className="explorer">
          {seaHere && (
            <span className="sea-chip" data-sea={seaHere.state} title={seaHere.note}>
              {seaHere.label}
            </span>
          )}
          <div className="explorer__progress">
            已探索 {explored}/{stops.length} 站
            <span
              className="explorer__bar"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={stops.length}
              aria-valuenow={explored}
              aria-label="本次航行的探索进度"
            >
              <i style={{ width: `${progressPct}%` }} />
            </span>
          </div>
          <button className="btn btn--ghost" type="button" onClick={onReset}>
            重新开始
          </button>
          <button className="btn" type="button" onClick={onPrev} disabled={focusIdx <= 0}>
            上一站
          </button>
          <button
            className="btn btn--soft"
            type="button"
            onClick={onNext}
            disabled={focusIdx === stops.length - 1}
          >
            下一站 →
          </button>
        </div>

        {/* ---------- 图例 ---------- */}
        <div className="legend">
          <div className="lg">
            <svg width={26} height={14} viewBox="0 0 26 14" aria-hidden="true">
              <path d="M2 7 h22" stroke="#FF7457" strokeWidth={4} strokeDasharray="6 4" strokeLinecap="round" fill="none" />
            </svg>
            本次航线
          </div>
          <div className="lg">
            <svg width={26} height={14} viewBox="0 0 26 14" aria-hidden="true">
              <path d="M2 7 h22" stroke="#FFFFFF" strokeWidth={6} opacity={0.6} strokeLinecap="round" fill="none" />
            </svg>
            其他航次
          </div>
          <div className="lg">
            <svg width={32} height={16} viewBox="0 0 32 16" aria-hidden="true">
              <rect x={1.5} y={1.5} width={29} height={13} rx={6.5} fill="#FFDDA8" stroke="#E9553B" strokeWidth={2} />
            </svg>
            这一程到达
          </div>
          <div className="lg">
            <svg width={16} height={16} viewBox="0 0 16 16" aria-hidden="true">
              <circle cx={8} cy={8} r={4.5} fill="#9FB6C2" stroke="#6F8B9B" strokeWidth={2} />
            </svg>
            还没到过
          </div>
        </div>
      </div>
    </>
  )
}