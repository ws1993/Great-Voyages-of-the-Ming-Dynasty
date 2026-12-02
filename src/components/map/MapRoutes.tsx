/**
 * 航线与大明宝船层（MapRoutes）
 *
 * - 支持通过 MapConfig 自定义路线颜色、线宽、虚线样式、底边、流动速度与航向箭头；
 * - 贝塞尔弧线公式与 src/data/ports.ts 严格同步（标准方位下向海面微弯）；
 * - 宝船默认从中国（右）驶向西洋（左），初始朝向 -1，并在航行中按切线自动转向。
 */
import type { JSX, MutableRefObject, RefObject } from 'react'
import type { Port } from '../../data/ports'
import { fullRoutePath, port } from '../../data/ports'
import type { MapConfig } from './mapConfig'

export const SHIP_SCALE = 0.35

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
  const bend = Math.min(54, len * 0.16)
  return {
    ax: a.x,
    ay: a.y,
    cx: (a.x + b.x) / 2 + (dy / len) * bend,
    cy: (a.y + b.y) / 2 - (dx / len) * bend,
    bx: b.x,
    by: b.y,
  }
}

function pointOnLeg(g: LegGeom, t: number): { x: number; y: number; angle: number } {
  const u = 1 - t
  const x = u * u * g.ax + 2 * u * t * g.cx + t * t * g.bx
  const y = u * u * g.ay + 2 * u * t * g.cy + t * t * g.by
  const tx = 2 * u * (g.cx - g.ax) + 2 * t * (g.bx - g.cx)
  const ty = 2 * u * (g.cy - g.ay) + 2 * t * (g.by - g.cy)
  return { x, y, angle: (Math.atan2(ty, tx) * 180) / Math.PI }
}

function ShipBody(): JSX.Element {
  return (
    <g>
      {/* 船尾航行尾迹水花（航行时流动舒展） */}
      <g className="ship-wake" fill="none" stroke="#FFFDF6" strokeLinecap="round">
        <path className="ship-wake-line" d="M-112 68 Q-154 78 -196 92" strokeWidth={5.5} strokeOpacity={0.78} />
        <path className="ship-wake-line alt" d="M-108 56 Q-148 54 -184 62" strokeWidth={4} strokeOpacity={0.55} />
        <path className="ship-wake-line" d="M-96 80 Q-132 94 -164 106" strokeWidth={3.5} strokeOpacity={0.45} />
      </g>

      {/* 船底拍岸浪花（随船行节奏起伏） */}
      <g className="ship-bow-foam" fill="#FFFDF6" opacity={0.9}>
        <ellipse cx={-56} cy={82} rx={28} ry={8.5} opacity={0.88} />
        <ellipse cx={60} cy={85} rx={22} ry={7.5} opacity={0.8} />
        <path
          d="M-34 92 q 14 -11 28 0"
          fill="none"
          stroke="#FFFDF6"
          strokeWidth={5.5}
          strokeLinecap="round"
          opacity={0.85}
        />
        <path
          d="M16 94 q 12 -9 24 0"
          fill="none"
          stroke="#FFFDF6"
          strokeWidth={4.5}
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
      <g fill="#FFE887" stroke="#5A402C" strokeWidth={2.5}>
        <circle cx={-34} cy={-8} r={4} />
        <circle cx={-12} cy={-8} r={4} />
        <circle cx={10} cy={-8} r={4} />
        <circle cx={32} cy={-8} r={4} />
      </g>

      {/* 灯笼（悬垂轻摆 + 暖光呼吸） */}
      <g transform="translate(-86 -16)">
        <g className="ship-lantern">
          <circle className="ship-lantern-glow" cy={4} r={16} fill="#FFE887" />
          <path d="M0 -12 L0 -4" stroke="#5A402C" strokeWidth={3} strokeLinecap="round" />
          <circle cy={4} r={8} fill="#FFC93C" stroke="#5A402C" strokeWidth={3} />
          <circle cy={4} r={3} fill="#FFF6C9" />
        </g>
      </g>

      {/* 桅杆与缆绳 */}
      <rect x={-4} y={-158} width={8} height={162} rx={4} fill="#8A5628" stroke="#5A402C" strokeWidth={3} />
      <rect x={-98} y={-76} width={6} height={70} rx={3} fill="#8A5628" stroke="#5A402C" strokeWidth={2.5} />
      <rect x={84} y={-80} width={6} height={72} rx={3} fill="#8A5628" stroke="#5A402C" strokeWidth={2.5} />
      <path d="M0 -158 L-120 -8" stroke="#8A5628" strokeWidth={2} opacity={0.5} fill="none" />
      <path d="M0 -158 L120 -6" stroke="#8A5628" strokeWidth={2} opacity={0.5} fill="none" />

      {/* 帆（迎风鼓动） */}
      <g className="ship-sails">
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
        <path
          d="M-72 -70 L-108 -62 L-110 -26 L-72 -32 Z"
          fill="url(#sailRed)"
          stroke="#5A402C"
          strokeWidth={3.5}
          strokeLinejoin="round"
        />
        <path
          d="M72 -74 L106 -66 L108 -28 L72 -34 Z"
          fill="url(#sailCream)"
          stroke="#5A402C"
          strokeWidth={3.5}
          strokeLinejoin="round"
        />
      </g>

      {/* 桅顶旗（海风中猎猎飘扬） */}
      <g className="ship-flag">
        <path
          d="M4 -158 L44 -150 L4 -138 Z"
          fill="#FF7457"
          stroke="#5A402C"
          strokeWidth={3}
          strokeLinejoin="round"
        />
      </g>
      <circle cx={0} cy={-158} r={4.5} fill="#FFC93C" stroke="#5A402C" strokeWidth={2.5} />
    </g>
  )
}

export interface MapRoutesProps {
  stops: string[]
  legs: string[]
  ghostRoute: string
  reachedIdx: number
  nextIdx: number
  config: MapConfig
  legRefs: MutableRefObject<Array<SVGPathElement | null>>
  trackRef: RefObject<SVGPathElement>
}

export function MapRoutes({
  stops,
  legs,
  ghostRoute,
  reachedIdx,
  nextIdx,
  config,
  legRefs,
  trackRef,
}: MapRoutesProps): JSX.Element {
  const { layers, route } = config
  const arrowLegs = Array.from(
    new Set([0.28, 0.62, 0.9].map((f) => Math.min(legs.length - 1, Math.floor(f * legs.length)))),
  ).filter((i) => i >= 0)
  const arrows = arrowLegs.map((i) => pointOnLeg(legGeom(port(stops[i]), port(stops[i + 1])), 0.55))
  const isSolid = route.dashArray === 'none'

  return (
    <>
      <g fill="none" strokeLinecap="round" pointerEvents="none">
        {layers.ghostRoute && (
          <path
            className="route-ghost"
            d={ghostRoute}
            style={{
              stroke: route.ghostColor,
              strokeWidth: route.ghostWidth,
              opacity: route.ghostOpacity,
            }}
          />
        )}
        {legs.map((d, i) => (
          <path
            key={`under-${i}`}
            className="route-under"
            d={d}
            style={{
              stroke: route.underColor,
              strokeWidth: route.underWidth,
              opacity: route.underOpacity,
            }}
          />
        ))}
        {legs.map((d, i) => {
          const isDone = i < reachedIdx
          const isNext = i === nextIdx - 1
          const segOpacity = isNext ? route.nextOpacity : isDone ? route.doneOpacity : route.todoOpacity
          const segDuration = isNext
            ? route.flowDurationSec * 0.55
            : isDone
              ? route.flowDurationSec
              : route.flowDurationSec * 1.6
          return (
            <path
              key={`active-${i}`}
              ref={(el) => {
                legRefs.current[i] = el
              }}
              className={`route-active ${isDone ? 'route-done' : 'route-todo'}${isNext ? ' route-next' : ''
                }${isSolid ? ' route-solid' : ''}`}
              d={d}
              style={{
                stroke: route.color,
                strokeWidth: route.width,
                strokeDasharray: isSolid ? 'none' : route.dashArray,
                opacity: segOpacity,
                animationDuration: isSolid ? undefined : `${segDuration.toFixed(2)}s`,
              }}
            />
          )
        })}
        {legs.map((d, i) => {
          const isNext = i === nextIdx - 1
          if (!isNext) return null
          return (
            <path
              key={`next-glow-${i}`}
              className="route-next-glow"
              d={d}
              style={{
                stroke: route.color,
                strokeWidth: route.width + 8,
              }}
            />
          )
        })}
        {route.showArrows &&
          arrows.map((a, i) => (
            <g
              key={`arrow-${i}`}
              transform={`translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) rotate(${a.angle.toFixed(1)})`}
            >
              <path
                className="route-arrow"
                style={{ fill: route.arrowColor, animationDelay: `${(i * 0.55).toFixed(2)}s` }}
                d="M-7 -5.5 L7 0 L-7 5.5 Z"
              />
            </g>
          ))}
      </g>

      <path ref={trackRef} d={fullRoutePath(stops)} fill="none" stroke="none" aria-hidden="true" />
    </>
  )
}

export function MapShip({
  shipRef,
  startPort,
}: {
  shipRef: RefObject<SVGGElement>
  startPort: Port
}): JSX.Element {
  return (
    <g
      ref={shipRef}
      className="ship"
      // 从中国出发默认朝西（-x）航行
      transform={`translate(${startPort.x} ${startPort.y}) scale(${-SHIP_SCALE} ${SHIP_SCALE})`}
      filter="url(#tiny)"
    >
      <g className="float">
        <g className="ship-arrive">
          <ShipBody />
        </g>
      </g>
    </g>
  )
}
