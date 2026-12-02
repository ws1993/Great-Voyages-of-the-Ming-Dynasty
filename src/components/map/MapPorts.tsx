/**
 * 站点与寻宝目标层（MapPorts）
 *
 * - 支持 MapConfig 对地名胶囊字号、高度、圆角、配色与显隐的按需定制；
 * - 寻宝目标按标准地理方位落位：长颈鹿在东非内陆（左），石碑在福建长乐内陆（右）；
 * - 全部 18 个港口胶囊经四向防撞校准，与图形要素互不遮挡。
 */
import type { JSX } from 'react'
import { PORT_LIST, port } from '../../data/ports'
import type { Port } from '../../data/ports'
import { assetUrl } from '../../lib/art'
import type { MapConfig } from './mapConfig'

export interface SeekState {
  kind: 'giraffe' | 'stele'
  done: boolean
  onHit: () => void
}

const capWidth = (name: string, fontSize: number): number =>
  Math.max(48, Math.round(name.length * (fontSize + 1) + 20))

function capsuleCenter(p: Port, w: number, h: number): { cx: number; cy: number } {
  const dx = p.dx ?? 0
  const dy = p.dy ?? 0
  switch (p.label) {
    case 'top':
      return { cx: dx, cy: -(h / 2 + 16) + dy }
    case 'bottom':
      return { cx: dx, cy: h / 2 + 14 + dy }
    case 'left':
      return { cx: -(w / 2 + 14) + dx, cy: dy }
    case 'right':
      return { cx: w / 2 + 14 + dx, cy: dy }
  }
}

function GiraffeFigure(): JSX.Element {
  const legs = ['M-16 12 L-18 40', 'M-4 14 L-3 42', 'M12 14 L13 42', 'M22 10 L27 38']
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <ellipse cx={2} cy={44} rx={30} ry={5.5} fill="#5A402C" opacity={0.16} />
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
      <ellipse cx={0} cy={4} rx={24} ry={14} fill="#FFC93C" stroke="#5A402C" strokeWidth={4} />
      <path
        d="M12 0 C16 -18 22 -32 28 -42 L40 -36 C32 -24 26 -10 22 6 Z"
        fill="#FFC93C"
        stroke="#5A402C"
        strokeWidth={4}
      />
      <ellipse cx={36} cy={-44} rx={11} ry={7} transform="rotate(-18 36 -44)" fill="#FFC93C" stroke="#5A402C" strokeWidth={4} />
      <circle cx={38} cy={-46} r={1.9} fill="#4A3527" />
    </g>
  )
}

function SteleFigure(): JSX.Element {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <ellipse cx={0} cy={38} rx={34} ry={6} fill="#5A402C" opacity={0.16} />
      <path d="M-34 22 L34 22 L28 36 L-28 36 Z" fill="#C9B79A" stroke="#5A402C" strokeWidth={4} />
      <path
        d="M-23 22 L-23 -18 C-23 -34 23 -34 23 -18 L23 22 Z"
        fill="#EDE6D6"
        stroke="#5A402C"
        strokeWidth={4}
      />
      <circle cx={0} cy={-30} r={4} fill="#FFC93C" stroke="#5A402C" strokeWidth={2.5} />
    </g>
  )
}

/** 寻宝目标图层（长颈鹿在东非左内陆，石碑在福建长乐内陆，均避开港口胶囊） */
export function MapSeekTarget({ seek }: { seek: SeekState | null }): JSX.Element | null {
  if (!seek || seek.done) return null
  const giraffeUrl = assetUrl('animal.giraffe')
  const steleUrl = assetUrl('icon.stele')

  return (
    <g transform={seek.kind === 'giraffe' ? 'translate(82 618)' : 'translate(964 256)'}>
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
        <circle className="seek-ring" r={48} />
        <g className="seek-sparkles" fill="#FFFDF0" stroke="#E8AE2C" strokeWidth={1.2} pointerEvents="none">
          <g transform="translate(-38 -34)">
            <path className="seek-sparkle sp1" d="M0 -6.5 Q1.1 -1.1 6.5 0 Q1.1 1.1 0 6.5 Q-1.1 1.1 -6.5 0 Q-1.1 -1.1 0 -6.5 Z" />
          </g>
          <g transform="translate(40 -26) scale(0.85)">
            <path className="seek-sparkle sp2" d="M0 -6.5 Q1.1 -1.1 6.5 0 Q1.1 1.1 0 6.5 Q-1.1 1.1 -6.5 0 Q-1.1 -1.1 0 -6.5 Z" />
          </g>
          <g transform="translate(32 36) scale(0.75)">
            <path className="seek-sparkle sp3" d="M0 -6.5 Q1.1 -1.1 6.5 0 Q1.1 1.1 0 6.5 Q-1.1 1.1 -6.5 0 Q-1.1 -1.1 0 -6.5 Z" />
          </g>
        </g>
        <circle r={68} fill="#FFFFFF" fillOpacity={0} pointerEvents="all" />
        {seek.kind === 'giraffe' ? (
          giraffeUrl ? (
            <image href={giraffeUrl} x={-40} y={-40} width={80} height={80} preserveAspectRatio="xMidYMid meet" />
          ) : (
            <g transform="translate(2 6) scale(0.65)">
              <GiraffeFigure />
            </g>
          )
        ) : steleUrl ? (
          <image href={steleUrl} x={-38} y={-38} width={76} height={76} preserveAspectRatio="xMidYMid meet" />
        ) : (
          <g transform="translate(0 6) scale(0.8)">
            <SteleFigure />
          </g>
        )}
      </g>
    </g>
  )
}

export interface MapPortsProps {
  stops: string[]
  visitedSet: Set<string>
  focus: string | null
  nextTarget?: string | null
  config: MapConfig
  onPortClick: (id: string) => void
}

export function MapPorts({
  stops,
  visitedSet,
  focus,
  nextTarget,
  config,
  onPortClick,
}: MapPortsProps): JSX.Element {
  const offPorts = PORT_LIST.filter((p) => !stops.includes(p.id))
  const { labels, layers } = config

  const renderPort = (p: Port, on: boolean): JSX.Element => {
    const w = capWidth(p.name, labels.fontSize)
    const h = labels.height
    const { cx, cy } = capsuleCenter(p, w, h)
    const isFocus = p.id === focus
    const isVisited = visitedSet.has(p.id)
    const isNext = p.id === nextTarget
    const interactive = on

    const cls = [
      'port',
      on ? 'active' : 'off',
      isFocus ? 'is-focus' : '',
      isNext ? 'is-next' : '',
      isVisited ? 'is-visited' : '',
      interactive ? '' : 'is-deco',
    ]
      .join(' ')
      .trim()

    const capFill = isFocus || isNext ? labels.focusFill : on ? labels.activeFill : labels.fill
    const capStroke = isFocus ? labels.stroke : on ? labels.activeStroke : labels.stroke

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

        {isNext && (
          <>
            <circle className="port-next-ring" r={20} />
            <circle className="port-next-ring alt" r={20} />
          </>
        )}
        {isFocus && <circle className="port-halo" r={17} />}
        {isFocus && <circle className="port-burst" r={7} />}

        {on && <circle className="port-dot-ring" r={9.5} fill="#FFFDF6" fillOpacity={0.78} />}
        <circle className="port-dot" r={on ? 6.5 : 4.5} />

        {layers.portLabels && (
          <g className="port-label" transform={`translate(${cx} ${cy})`}>
            <rect
              className="port-cap"
              x={-w / 2}
              y={-h / 2}
              width={w}
              height={h}
              rx={labels.radius}
              style={{ fill: capFill, stroke: capStroke }}
            />
            <text
              className="port-name"
              x={0}
              y={Math.round(labels.fontSize * 0.38)}
              fontSize={labels.fontSize}
              fontWeight={900}
              textAnchor="middle"
              fill={labels.textColor}
            >
              {p.name}
            </text>

            {isVisited && on && (
              <g transform={`translate(${w / 2 - 2} ${-h / 2 + 2})`}>
                <g className="port-check">
                  <circle r={6.5} fill="#6CC24A" stroke="#5A402C" strokeWidth={2} />
                  <path
                    d="M-2.8 0.2 L-0.6 2.6 L3.2 -2.4"
                    fill="none"
                    stroke="#FFFDF6"
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              </g>
            )}
          </g>
        )}
      </g>
    )
  }

  return (
    <g>
      {offPorts.map((p) => renderPort(p, false))}
      {stops.map((id) => renderPort(port(id), true))}
    </g>
  )
}
