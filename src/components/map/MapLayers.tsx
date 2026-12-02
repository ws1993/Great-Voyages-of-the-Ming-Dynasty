/**
 * 航海图背景、水文、陆地与路线动物层（MapLayers）
 *
 * 严格遵循真实地理方位（左西非洲 → 右东中国）与 DOM 叠放顺序：
 * 1. 深海渐变 + 静态底纹 + 可配置针路辐射线 + W3 双层视差波浪 + 水面流光微闪 + 海域水名
 * 2. 独立平级天气层（薄雾 / 东北季风流线 / 风浪斜雨）
 * 3. 太阳 + 浅海双层岸带 + 可配置陆地与地形 + 溜山珊瑚礁群
 * 4. 陆上小景（宝船厂、椰树）与海上装饰（右下罗盘、鲸鱼、海豚、海鸥、珊瑚、海星、宝箱、水母）
 * 5. 路线上的陆地动物（随当前航次路线一一对应到相应地块上）
 */
import type { JSX, KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent } from 'react'
import type { Voyage } from '../../data/voyages'
import { assetUrl } from '../../lib/art'
import type { MapConfig } from './mapConfig'
import { EASTER_EGGS } from './mapEasterEggs'
import type { EasterEggId } from './mapEasterEggs'
import {
  DUNES,
  HILLS,
  LAND_SHAPES,
  MALDIVES_ISLETS,
  MEADOWS,
  MONSOON_STREAMS,
  RHUMB_ANGLES,
  RHUMB_CENTER,
  SEA_LABELS,
  TREE_TUFTS,
  WATER_SHIMMERS,
  WAVE_LAYER_FAST,
  WAVE_LAYER_SLOW,
  resolveVoyageLandAnimals,
} from './mapGeometry'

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

const SUN_RAY_ANGLES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330] as const

const SPARKLE_STAR = 'M0 -5.2 Q0.9 -0.9 5.2 0 Q0.9 0.9 0 5.2 Q-0.9 0.9 -5.2 0 Q-0.9 -0.9 0 -5.2 Z'

export function MapDefs(): JSX.Element {
  return (
    <defs>
      <linearGradient id="sea" x1="0" y1="0" x2="0.28" y2="1">
        <stop offset="0" stopColor="#A6EBF5" />
        <stop offset="0.52" stopColor="#6BCBE6" />
        <stop offset="1" stopColor="#3E9EC9" />
      </linearGradient>

      <linearGradient id="landA" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#D1F198" />
        <stop offset="1" stopColor="#97D05B" />
      </linearGradient>
      <linearGradient id="landB" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFE9B0" />
        <stop offset="1" stopColor="#F2C672" />
      </linearGradient>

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

      <radialGradient id="sun">
        <stop offset="0" stopColor="#FFF6C9" stopOpacity="0.92" />
        <stop offset="0.55" stopColor="#FFE887" stopOpacity="0.48" />
        <stop offset="1" stopColor="#FFE887" stopOpacity="0" />
      </radialGradient>

      <filter id="soft" x="-18%" y="-18%" width="136%" height="146%">
        <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#2A586E" floodOpacity="0.26" />
      </filter>
      <filter id="tiny" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="3" stdDeviation="2" floodColor="#5A402C" floodOpacity="0.3" />
      </filter>

      <pattern id="waves-static" width="96" height="56" patternUnits="userSpaceOnUse">
        <path
          d="M-12 18 q 12 -6 24 0 t 24 0 t 24 0 t 24 0"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.16"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M-12 44 q 12 -6 24 0 t 24 0 t 24 0 t 24 0"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.12"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </pattern>

      <linearGradient id="sea-veil" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#264D63" stopOpacity="0.55" />
        <stop offset="0.52" stopColor="#264D63" stopOpacity="0.1" />
        <stop offset="1" stopColor="#264D63" stopOpacity="0" />
      </linearGradient>

      <pattern id="rain" width="32" height="44" patternUnits="userSpaceOnUse">
        <path
          d="M8 2 L2 22"
          stroke="#FFFDF6"
          strokeOpacity="0.72"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M24 14 L18 34"
          stroke="#FFFDF6"
          strokeOpacity="0.5"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </pattern>
    </defs>
  )
}

export type EggPulseMap = Partial<Record<EasterEggId, number>>

function makeEggA11y(id: EasterEggId, onEggClick?: (id: EasterEggId) => void) {
  const trigger = () => onEggClick?.(id)
  return {
    role: 'button' as const,
    tabIndex: 0,
    'aria-label': EASTER_EGGS[id].label,
    onClick: trigger,
    onDoubleClick: (e: ReactMouseEvent<SVGGElement>) => e.stopPropagation(),
    onKeyDown: (e: ReactKeyboardEvent<SVGGElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        trigger()
      }
    },
  }
}

/** 海面、针路、W3 双层视差波浪 + 流光微闪 + 海域水名 + 天气层 + 可点太阳彩蛋 */
export function MapOceanAndWeather({
  config,
  eggPulse,
  onEggClick,
}: {
  config: MapConfig
  eggPulse?: EggPulseMap
  onEggClick?: (id: EasterEggId) => void
}): JSX.Element {
  const { layers, water, labels } = config
  const sunPulse = eggPulse?.sun

  return (
    <g>
      <g aria-hidden="true">
        {/* 1) 深海渐变 + 静态微浪底 */}
        <rect x={0} y={0} width={1200} height={780} fill="url(#sea)" />
        <rect x={0} y={0} width={1200} height={780} fill="url(#waves-static)" />

        {/* 2) 古海图针路辐射线（从右下罗盘中心发出） */}
        {layers.rhumbLines && (
          <g stroke="#FFFDF6" strokeOpacity={0.14} strokeWidth={1.5} strokeDasharray="6 10">
            {RHUMB_ANGLES.map((deg) => {
              const rad = (deg * Math.PI) / 180
              const x2 = RHUMB_CENTER.x + Math.cos(rad) * 1260
              const y2 = RHUMB_CENTER.y + Math.sin(rad) * 1260
              return (
                <line
                  key={deg}
                  x1={RHUMB_CENTER.x}
                  y1={RHUMB_CENTER.y}
                  x2={x2.toFixed(1)}
                  y2={y2.toFixed(1)}
                />
              )
            })}
            <path d="M24 278 Q600 248 1176 278" fill="none" />
            <path d="M24 532 Q600 502 1176 532" fill="none" />
          </g>
        )}

        {/* 3) W3 双层视差流动波浪 + 水面流光微闪 */}
        {layers.waves && (
          <>
            <g className="waves-drift waves-slow" fill="none" stroke={water.waveColor} strokeLinecap="round">
              {WAVE_LAYER_SLOW.map((d, i) => (
                <path key={`ws-${i}`} d={d} strokeWidth={3} strokeOpacity={water.slowOpacity} />
              ))}
            </g>
            <g className="waves-drift waves-fast" fill="none" stroke={water.waveColor} strokeLinecap="round">
              {WAVE_LAYER_FAST.map((d, i) => (
                <path key={`wf-${i}`} d={d} strokeWidth={2.4} strokeOpacity={water.fastOpacity} />
              ))}
            </g>
            {water.showShimmer && (
              <g className="water-shimmers" fill="none" stroke={water.waveColor} strokeLinecap="round">
                {WATER_SHIMMERS.map((s, i) => (
                  <g key={`sh-${i}`}>
                    <path
                      className="water-shimmer"
                      style={{ animationDelay: `${s.delay}s` }}
                      d={`M${s.x} ${s.y} q${s.w / 4} -4 ${s.w / 2} 0 t${s.w / 2} 0`}
                      strokeWidth={2.6}
                    />
                    {i % 2 === 0 && (
                      <g transform={`translate(${s.x + s.w * 0.5} ${s.y - 7})`}>
                        <path
                          className="sea-sparkle"
                          style={{ animationDelay: `${(s.delay - 0.8).toFixed(1)}s` }}
                          d={SPARKLE_STAR}
                          fill="#FFFDF6"
                          stroke="none"
                        />
                      </g>
                    )}
                  </g>
                ))}
              </g>
            )}
          </>
        )}

        {/* 4) 海域水名标注 */}
        {layers.seaLabels && (
          <g
            fill="#E9FAFF"
            fillOpacity={labels.seaLabelOpacity}
            fontWeight={800}
            letterSpacing={4}
          >
            {SEA_LABELS.map((s) => (
              <g key={s.text} transform={`translate(${s.x} ${s.y}) rotate(${s.rot ?? 0})`}>
                <text x={0} y={0} fontSize={labels.seaLabelFontSize} textAnchor="middle" fontStyle="italic">
                  {s.text}
                </text>
                {s.sub && (
                  <text x={0} y={19} fontSize={12} textAnchor="middle" letterSpacing={3} fillOpacity={0.8}>
                    {s.sub}
                  </text>
                )}
              </g>
            ))}
          </g>
        )}

        {/* 5) 天气三层（独立平级，不压字） */}
        {layers.weather && (
          <>
            <rect className="sea-weather" x={0} y={0} width={1200} height={780} fill="url(#sea-veil)" />
            <g className="sea-monsoon" fill="none" stroke="#FFFDF6" strokeLinecap="round">
              {MONSOON_STREAMS.map((d, i) => (
                <path
                  key={`wind-${i}`}
                  className={`wind-stream wind-${i % 2}`}
                  d={d}
                  strokeWidth={i % 2 === 0 ? 3.2 : 2.4}
                  strokeDasharray="42 30 16 26"
                />
              ))}
            </g>
            <g className="sea-rain-wrap">
              <rect className="sea-rain" x={-64} y={-44} width={1328} height={868} fill="url(#rain)" />
            </g>
          </>
        )}
      </g>

      {/* 6) 太阳（上中偏左开阔天空：可点彩蛋，点击发出耀眼光芒脉冲） */}
      <g
        className="map-sun map-egg map-egg--sun"
        transform="translate(476 92)"
        {...makeEggA11y('sun', onEggClick)}
      >
        <circle r={58} fill="#FFFFFF" fillOpacity={0} pointerEvents="all" />
        <g key={sunPulse ? `sun-${sunPulse}` : 'sun-idle'} className={sunPulse ? 'egg-react egg-react--sun' : undefined}>
          <circle className="sun-halo" r={74} fill="url(#sun)" />
          <g className="sun-rays" stroke="#FFE066" strokeLinecap="round">
            {SUN_RAY_ANGLES.map((deg, i) => {
              const rad = (deg * Math.PI) / 180
              const r1 = 46
              const r2 = i % 2 === 0 ? 59 : 53
              return (
                <line
                  key={deg}
                  x1={(Math.cos(rad) * r1).toFixed(1)}
                  y1={(Math.sin(rad) * r1).toFixed(1)}
                  x2={(Math.cos(rad) * r2).toFixed(1)}
                  y2={(Math.sin(rad) * r2).toFixed(1)}
                  strokeWidth={i % 2 === 0 ? 3.5 : 2.5}
                  strokeOpacity={i % 2 === 0 ? 0.86 : 0.62}
                />
              )
            })}
          </g>
          <circle
            className="sun-crown"
            r={43}
            fill="none"
            stroke="#FFF6C9"
            strokeOpacity={0.72}
            strokeWidth={2.4}
            strokeDasharray="3 9"
            strokeLinecap="round"
          />
          <circle r={37} fill="#FFE887" stroke="#E8AE2C" strokeWidth={4} />
          <circle className="sun-core" r={24} fill="#FFF6C9" opacity={0.78} />
        </g>
        {sunPulse && (
          <circle
            key={`sun-ring-${sunPulse}`}
            className="egg-burst-ring egg-burst-ring--gold"
            r={40}
            fill="none"
            stroke="#FFF6C9"
            strokeWidth={4}
            pointerEvents="none"
          />
        )}
      </g>

      {/* 7) 装饰虚线内框 */}
      <rect
        aria-hidden="true"
        pointerEvents="none"
        x={18}
        y={18}
        width={1164}
        height={744}
        rx={24}
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity={0.68}
        strokeWidth={3}
        strokeDasharray="3 13"
        strokeLinecap="round"
      />
    </g>
  )
}

/** 陆地（浅海岸带 + 大陆与岛屿 + 山丘/沙丘/草坡 + 溜山珊瑚礁群） */
export function MapLandLayer({ config }: { config: MapConfig }): JSX.Element | null {
  if (!config.layers.lands) return null
  const { layers, land } = config
  const visibleLands = LAND_SHAPES.filter((s) => land.byId[s.id]?.visible !== false)

  return (
    <g aria-hidden="true">
      {/* 浅海双层岸带（带柔和潮汐呼吸） */}
      {layers.shoals && (
        <g fill="none" strokeLinejoin="round" strokeLinecap="round">
          <g className="shoal-outer">
            {visibleLands.map((s) => (
              <path
                key={`shoal-outer-${s.id}`}
                d={s.d}
                stroke={land.shoalOuterColor}
                strokeOpacity={land.shoalOuterOpacity}
                strokeWidth={s.island ? 18 : 26}
              />
            ))}
          </g>
          <g className="shoal-inner">
            {visibleLands.map((s) => (
              <path
                key={`shoal-inner-${s.id}`}
                d={s.d}
                stroke={land.shoalInnerColor}
                strokeOpacity={land.shoalInnerOpacity}
                strokeWidth={s.island ? 10 : 13}
              />
            ))}
          </g>
        </g>
      )}

      {/* 陆地本体 */}
      <g filter="url(#soft)" strokeLinejoin="round">
        {visibleLands.map((s) => {
          const ov = land.byId[s.id]
          return (
            <path
              key={s.id}
              d={s.d}
              fill={ov?.fill ?? s.fill}
              stroke={ov?.stroke ?? land.stroke}
              strokeWidth={ov?.strokeWidth ?? (s.island ? land.islandStrokeWidth : land.strokeWidth)}
            />
          )
        })}
      </g>

      {/* 溜山（马尔代夫）珊瑚小礁群 */}
      <g>
        {MALDIVES_ISLETS.map((isl, idx) => (
          <g key={`maldive-${idx}`}>
            {layers.shoals && (
              <ellipse
                cx={isl.cx}
                cy={isl.cy}
                rx={isl.rx + 4}
                ry={isl.ry + 3}
                fill={land.shoalOuterColor}
                fillOpacity={0.45}
              />
            )}
            <ellipse
              cx={isl.cx}
              cy={isl.cy}
              rx={isl.rx}
              ry={isl.ry}
              fill="#FFE9B0"
              stroke={land.stroke}
              strokeWidth={2}
            />
          </g>
        ))}
      </g>

      {/* 分区地形肌理：草坡、绘本双峰小山脉、手绘微树丛、阿拉伯沙丘 */}
      {layers.terrain && (
        <>
          <g className="deco" fill="#7AC04B" opacity={0.36}>
            {MEADOWS.map((m, i) => (
              <ellipse key={`meadow-${i}`} cx={m.cx} cy={m.cy} rx={m.rx} ry={m.ry} />
            ))}
          </g>
          <g className="deco" strokeLinecap="round" strokeLinejoin="round">
            {HILLS.map((h, i) => (
              <g key={`hill-${i}`} transform={`translate(${h.x} ${h.y}) scale(${h.s})`}>
                <path
                  d="M-20 8 Q-8 -11 4 8 Z"
                  fill="#87BA4E"
                  fillOpacity={0.35}
                  stroke="#5E8B32"
                  strokeOpacity={0.58}
                  strokeWidth={2.4}
                />
                <path
                  d="M-4 8 Q9 -15 22 8 Z"
                  fill="#78AC42"
                  fillOpacity={0.4}
                  stroke="#5E8B32"
                  strokeOpacity={0.62}
                  strokeWidth={2.5}
                />
              </g>
            ))}
          </g>
          <g className="deco" fill="#5D9B35" fillOpacity={0.52}>
            {TREE_TUFTS.map((t, i) => (
              <g key={`tree-${i}`} transform={`translate(${t.x} ${t.y})`}>
                <g className="tree-tuft" style={{ animationDelay: `${(-i * 1.1).toFixed(1)}s` }}>
                  <circle cx={-5} cy={1} r={4.2} />
                  <circle cx={4} cy={1} r={3.8} />
                  <circle cx={0} cy={-3.5} r={4.6} />
                </g>
              </g>
            ))}
          </g>
          <g className="deco" fill="none" stroke="#CC8F3D" strokeWidth={2.6} strokeLinecap="round" opacity={0.64}>
            {DUNES.map((d, i) => (
              <g key={`dune-${i}`} transform={`translate(${d.x} ${d.y}) scale(${d.s})`}>
                <path d="M-22 4 Q-7 -8 9 2 T30 0" />
                <path d="M-12 11 Q2 4 16 10" strokeWidth={2} opacity={0.65} />
              </g>
            ))}
          </g>
        </>
      )}
    </g>
  )
}

/** 陆上小景与海上装饰（全部支持彩蛋点击互动，按标准方位重排，零遮挡） */
export function MapDecorations({
  config,
  eggPulse,
  onEggClick,
}: {
  config: MapConfig
  eggPulse?: EggPulseMap
  onEggClick?: (id: EasterEggId) => void
}): JSX.Element | null {
  if (!config.layers.decorations) return null

  const gullUrl = assetUrl('map.deco.gull')
  const palmUrl = assetUrl('map.deco.palm')
  const coralUrl = assetUrl('map.deco.coral')
  const starUrl = assetUrl('map.deco.star')
  const whaleUrl = assetUrl('map.deco.whale')
  const dolphinUrl = assetUrl('map.deco.dolphin')
  const depotUrl = assetUrl('icon.depot')
  const treasureUrl = assetUrl('icon.treasure')
  const compassUrl = assetUrl('icon.compass')

  const p = eggPulse ?? {}

  return (
    <g className="map-decos">
      {/* 宝船厂（中国南京/太仓一带，避开刘家港胶囊；点击喷出一团喜庆炊烟并弹跳） */}
      <g
        className="map-egg map-egg--depot"
        transform="translate(992 188)"
        filter="url(#tiny)"
        {...makeEggA11y('depot', onEggClick)}
      >
        <circle r={30} fill="#FFFFFF" fillOpacity={0} pointerEvents="all" />
        <g className="depot-smoke-group" fill="#FFFDF6" pointerEvents="none">
          <circle className="depot-smoke s1" cx={6} cy={-20} r={4.5} />
          <circle className="depot-smoke s2" cx={9} cy={-22} r={5.2} />
          <circle className="depot-smoke s3" cx={4} cy={-21} r={4} />
        </g>
        {p.depot && (
          <g key={`depot-puff-${p.depot}`} className="egg-burst-puffs" fill="#FFFDF6" pointerEvents="none">
            <circle className="egg-puff p1" cx={4} cy={-18} r={6} />
            <circle className="egg-puff p2" cx={12} cy={-22} r={7.5} />
            <circle className="egg-puff p3" cx={-4} cy={-20} r={5} />
          </g>
        )}
        <g key={p.depot ? `depot-${p.depot}` : 'depot-idle'} className={p.depot ? 'egg-react egg-react--depot' : undefined}>
          {depotUrl ? (
            <image href={depotUrl} x={-24} y={-26} width={48} height={48} preserveAspectRatio="xMidYMid meet" />
          ) : (
            <>
              <rect x={-22} y={16} width={44} height={7} rx={3.5} fill="#D9A15E" stroke="#5A402C" strokeWidth={3} />
              <rect x={-14} y={2} width={28} height={15} rx={4} fill="#F4694C" stroke="#5A402C" strokeWidth={3} />
              <path d="M-19 2 L19 2 L12 -7 L-12 -7 Z" fill="#FFC93C" stroke="#5A402C" strokeWidth={3} strokeLinejoin="round" />
            </>
          )}
        </g>
      </g>

      {/* 东南亚热带椰树（点击猛摇一通，掉下一颗蹦跳的小椰子） */}
      <g
        className="map-egg map-egg--palm"
        transform="translate(832 346)"
        filter="url(#tiny)"
        {...makeEggA11y('palm', onEggClick)}
      >
        <circle r={28} fill="#FFFFFF" fillOpacity={0} pointerEvents="all" />
        <g key={p.palm ? `palm-${p.palm}` : 'palm-idle'} className={p.palm ? 'egg-react egg-react--palm' : undefined}>
          <g className="palm-sway">
            {palmUrl ? (
              <image href={palmUrl} x={-19} y={-26} width={38} height={38} preserveAspectRatio="xMidYMid meet" />
            ) : (
              <g>
                <path d="M0 14 C2 4 3 -4 2 -12" fill="none" stroke="#B87C3E" strokeWidth={5} strokeLinecap="round" />
                <path d="M2 -12 C-8 -18 -14 -16 -18 -8" fill="none" stroke="#3E7A22" strokeWidth={3.5} strokeLinecap="round" />
                <path d="M2 -12 C10 -18 16 -16 20 -9" fill="none" stroke="#3E7A22" strokeWidth={3.5} strokeLinecap="round" />
              </g>
            )}
          </g>
        </g>
        {p.palm && (
          <g key={`coconut-${p.palm}`} className="egg-coconut" pointerEvents="none">
            <circle cx={9} cy={-8} r={5.2} fill="#8A5628" stroke="#5A402C" strokeWidth={2} />
            <circle cx={7.5} cy={-9.5} r={1.4} fill="#D9A15E" />
          </g>
        )}
      </g>

      {/* 右下经典罗盘玫瑰位（点击指针飞快转一圈重新指北） */}
      <g
        className="map-egg map-egg--compass"
        transform="translate(1112 682)"
        filter="url(#tiny)"
        {...makeEggA11y('compass', onEggClick)}
      >
        <circle r={50} fill="#FFFFFF" fillOpacity={0} pointerEvents="all" />
        <circle
          className="compass-ring"
          r={48}
          fill="none"
          stroke="#FFFDF6"
          strokeOpacity={0.55}
          strokeWidth={2}
          strokeDasharray="2 9"
          strokeLinecap="round"
        />
        {p.compass && (
          <circle
            key={`compass-ring-${p.compass}`}
            className="egg-burst-ring egg-burst-ring--gold"
            r={44}
            fill="none"
            stroke="#FFE887"
            strokeWidth={3.5}
            pointerEvents="none"
          />
        )}
        <g key={p.compass ? `compass-${p.compass}` : 'compass-idle'} className={p.compass ? 'egg-react egg-react--compass' : undefined}>
          <g className="compass-body">
            {compassUrl ? (
              <image href={compassUrl} x={-44} y={-44} width={88} height={88} preserveAspectRatio="xMidYMid meet" />
            ) : (
              <>
                <circle r={40} fill="#FFFDF6" fillOpacity={0.94} stroke="#5A402C" strokeWidth={4} />
                <circle r={30} fill="#A6EBF5" stroke="#5A402C" strokeWidth={2.5} />
                <path d="M0 -26 L7 -5 L0 0 L-7 -5 Z" fill="#FF7457" stroke="#5A402C" strokeWidth={2.5} strokeLinejoin="round" />
                <path d="M0 26 L7 5 L0 0 L-7 5 Z" fill="#FFFDF6" stroke="#5A402C" strokeWidth={2.5} strokeLinejoin="round" />
                <circle r={3.5} fill="#5A402C" />
              </>
            )}
          </g>
        </g>
      </g>

      {/* 海上生灵点缀：珊瑚（点击扭一扭+吐出一串大泡泡） */}
      <g
        className="map-egg map-egg--coral"
        transform="translate(344 700)"
        {...makeEggA11y('coral', onEggClick)}
      >
        <circle r={28} fill="#FFFFFF" fillOpacity={0} pointerEvents="all" />
        <g className="coral-bubbles" fill="none" stroke="#FFFDF6" strokeWidth={1.8} pointerEvents="none">
          <circle className="coral-bubble b1" cx={-6} cy={-12} r={2.8} />
          <circle className="coral-bubble b2" cx={6} cy={-16} r={2.2} />
          <circle className="coral-bubble b3" cx={0} cy={-10} r={3.2} />
        </g>
        {p.coral && (
          <g key={`coral-b-${p.coral}`} fill="#E9FAFF" fillOpacity={0.45} stroke="#FFFDF6" strokeWidth={2} pointerEvents="none">
            <circle className="egg-bubble eb1" cx={-10} cy={-10} r={4.5} />
            <circle className="egg-bubble eb2" cx={8} cy={-14} r={3.6} />
            <circle className="egg-bubble eb3" cx={-1} cy={-18} r={5.4} />
            <circle className="egg-bubble eb4" cx={12} cy={-6} r={3} />
          </g>
        )}
        <g key={p.coral ? `coral-${p.coral}` : 'coral-idle'} className={p.coral ? 'egg-react egg-react--coral' : undefined}>
          <g className="coral-sway">
            {coralUrl ? (
              <image href={coralUrl} x={-22} y={-22} width={44} height={44} preserveAspectRatio="xMidYMid meet" />
            ) : (
              <g fill="none" stroke="#FF9E7A" strokeWidth={6.5} strokeLinecap="round">
                <path d="M0 16 L0 0" />
                <path d="M0 5 C-8 2 -10 -6 -6 -12" />
                <path d="M0 2 C8 -2 10 -8 9 -14" />
              </g>
            )}
          </g>
        </g>
      </g>

      {/* 海星（点击开心翻跟头 360° + 蹦出星芒） */}
      <g
        className="map-egg map-egg--starfish"
        transform="translate(429 723)"
        {...makeEggA11y('starfish', onEggClick)}
      >
        <circle r={26} fill="#FFFFFF" fillOpacity={0} pointerEvents="all" />
        <g key={p.starfish ? `star-${p.starfish}` : 'star-idle'} className={p.starfish ? 'egg-react egg-react--starfish' : undefined}>
          <g className="starfish-wiggle">
            {starUrl ? (
              <image href={starUrl} x={-19} y={-19} width={38} height={38} preserveAspectRatio="xMidYMid meet" />
            ) : (
              <path
                transform="scale(1.25)"
                d="M0 -13 L4 -4 L13 -3 L6 3 L8 12 L0 7 L-8 12 L-6 3 L-13 -3 L-4 -4 Z"
                fill="#FFC93C"
                stroke="#D9A521"
                strokeWidth={2.5}
                strokeLinejoin="round"
              />
            )}
          </g>
        </g>
        {p.starfish && (
          <g key={`star-sp-${p.starfish}`} fill="#FFF6C9" stroke="#E8AE2C" strokeWidth={0.9} pointerEvents="none">
            <g transform="translate(-18 -14)">
              <path className="egg-spark s1" d={SPARKLE_STAR} />
            </g>
            <g transform="translate(18 -12)">
              <path className="egg-spark s2" d={SPARKLE_STAR} />
            </g>
            <g transform="translate(0 -24)">
              <path className="egg-spark s3" d={SPARKLE_STAR} />
            </g>
          </g>
        )}
      </g>

      {/* 宝箱（点击欢快跳起 + 金光四射 + 宝光星芒爆发） */}
      <g
        className="map-egg map-egg--treasure"
        transform="translate(1014 606)"
        filter="url(#tiny)"
        {...makeEggA11y('treasure', onEggClick)}
      >
        <circle r={32} fill="#FFFFFF" fillOpacity={0} pointerEvents="all" />
        <circle className="treasure-glow" r={26} fill="#FFE887" />
        {p.treasure && (
          <circle
            key={`tr-ring-${p.treasure}`}
            className="egg-burst-ring egg-burst-ring--gold"
            r={26}
            fill="#FFE887"
            fillOpacity={0.35}
            stroke="#FFFDF0"
            strokeWidth={3}
            pointerEvents="none"
          />
        )}
        <g key={p.treasure ? `tr-${p.treasure}` : 'tr-idle'} className={p.treasure ? 'egg-react egg-react--treasure' : undefined}>
          <g className="treasure-hop">
            {treasureUrl ? (
              <image href={treasureUrl} x={-24} y={-22} width={48} height={44} preserveAspectRatio="xMidYMid meet" />
            ) : (
              <>
                <rect x={-20} y={-6} width={40} height={20} rx={5} fill="#B87C3E" stroke="#5A402C" strokeWidth={3} />
                <path d="M-20 -6 C-20 -16 20 -16 20 -6 Z" fill="#D9A15E" stroke="#5A402C" strokeWidth={3} strokeLinejoin="round" />
              </>
            )}
          </g>
        </g>
        <g className="treasure-sparkles" fill="#FFFDF0" pointerEvents="none">
          <g transform="translate(-20 -16)">
            <path className="treasure-sparkle sp1" d={SPARKLE_STAR} />
          </g>
          <g transform="translate(21 -14) scale(0.82)">
            <path className="treasure-sparkle sp2" d={SPARKLE_STAR} />
          </g>
          <g transform="translate(2 -26) scale(0.68)">
            <path className="treasure-sparkle sp3" d={SPARKLE_STAR} />
          </g>
        </g>
        {p.treasure && (
          <g key={`tr-sp-${p.treasure}`} fill="#FFE887" stroke="#D9A521" strokeWidth={1} pointerEvents="none">
            <g transform="translate(-26 -20) scale(1.2)">
              <path className="egg-spark s1" d={SPARKLE_STAR} />
            </g>
            <g transform="translate(26 -20) scale(1.1)">
              <path className="egg-spark s2" d={SPARKLE_STAR} />
            </g>
            <g transform="translate(0 -34) scale(1.3)">
              <path className="egg-spark s3" d={SPARKLE_STAR} />
            </g>
          </g>
        )}
      </g>

      {/* 水母（点击软绵绵缩身一弹 + 散发橘暖荧光） */}
      <g
        className="map-egg map-egg--jelly"
        transform="translate(524 704)"
        filter="url(#tiny)"
        {...makeEggA11y('jelly', onEggClick)}
      >
        <circle r={26} fill="#FFFFFF" fillOpacity={0} pointerEvents="all" />
        {p.jelly && (
          <circle
            key={`jelly-ring-${p.jelly}`}
            className="egg-burst-ring egg-burst-ring--warm"
            r={18}
            fill="#FF9E7A"
            fillOpacity={0.28}
            stroke="#FFFDF6"
            strokeWidth={2.5}
            pointerEvents="none"
          />
        )}
        <g key={p.jelly ? `jelly-${p.jelly}` : 'jelly-idle'} className={p.jelly ? 'egg-react egg-react--jelly' : undefined}>
          <g className="breathe-jelly">
            <path
              d="M-13 3 C-13 -10 -5 -15 0 -15 C5 -15 13 -10 13 3 Z"
              fill="#FF9E7A"
              fillOpacity={0.9}
              stroke="#5A402C"
              strokeWidth={2.6}
              strokeLinejoin="round"
            />
            <path
              className="jelly-tentacles"
              d="M-7 3 q3 9 -1 14 M0 3 q0 10 2 15 M7 3 q-3 9 1 14"
              fill="none"
              stroke="#FF7457"
              strokeWidth={2.4}
              strokeLinecap="round"
            />
          </g>
        </g>
      </g>

      {/* 三组活动海洋动物：鲸鱼（点击浮起喷出超大水柱 + 水圈扩散） */}
      <g
        className="map-egg map-egg--whale"
        transform="translate(658 684)"
        filter="url(#tiny)"
        {...makeEggA11y('whale', onEggClick)}
      >
        <ellipse cx={8} cy={0} rx={56} ry={40} fill="#FFFFFF" fillOpacity={0} pointerEvents="all" />
        <ellipse className="whale-ripple" cx={8} cy={14} rx={44} ry={11} fill="none" stroke="#FFFDF6" strokeWidth={2.2} pointerEvents="none" />
        <ellipse className="whale-ripple alt" cx={18} cy={14} rx={36} ry={9} fill="none" stroke="#FFFDF6" strokeWidth={1.8} pointerEvents="none" />
        {p.whale && (
          <ellipse
            key={`wh-rip-${p.whale}`}
            className="egg-burst-ring"
            cx={8}
            cy={14}
            rx={48}
            ry={13}
            fill="none"
            stroke="#FFFDF6"
            strokeWidth={3}
            pointerEvents="none"
          />
        )}
        <g key={p.whale ? `whale-${p.whale}` : 'whale-idle'} className={p.whale ? 'egg-react egg-react--whale' : undefined}>
          <g className="swim-whale">
            {whaleUrl ? (
              <image href={whaleUrl} x={-48} y={-40} width={96} height={80} preserveAspectRatio="xMidYMid meet" />
            ) : (
              <ellipse cx={0} cy={0} rx={40} ry={20} fill="#5E93AC" stroke="#2E5A70" strokeWidth={3.5} />
            )}
            <g className="whale-spout" fill="none" stroke="#FFFDF6" strokeWidth={3} strokeLinecap="round">
              <path d="M10 -24 Q3 -42 -6 -38" />
              <path d="M14 -24 Q22 -44 31 -38" />
              <circle cx={-8} cy={-34} r={2.2} fill="#FFFDF6" stroke="none" />
              <circle cx={12} cy={-44} r={2} fill="#FFFDF6" stroke="none" />
              <circle cx={33} cy={-34} r={2.2} fill="#FFFDF6" stroke="none" />
            </g>
          </g>
        </g>
        {p.whale && (
          <g key={`wh-sp-${p.whale}`} className="egg-whale-spout" fill="none" stroke="#FFFDF6" strokeWidth={3.5} strokeLinecap="round" pointerEvents="none">
            <path d="M12 -18 Q0 -52 -16 -46" />
            <path d="M16 -18 Q28 -54 44 -46" />
            <path d="M14 -20 Q14 -56 14 -62" />
            <circle cx={-18} cy={-40} r={3} fill="#FFFDF6" stroke="none" />
            <circle cx={14} cy={-66} r={2.8} fill="#FFFDF6" stroke="none" />
            <circle cx={46} cy={-40} r={3} fill="#FFFDF6" stroke="none" />
          </g>
        )}
      </g>

      {/* 海豚（点击高高跃起空翻一圈 + 水花飞溅） */}
      <g
        className="map-egg map-egg--dolphin"
        transform="translate(412 496)"
        filter="url(#tiny)"
        {...makeEggA11y('dolphin', onEggClick)}
      >
        <circle cx={-8} cy={-4} r={42} fill="#FFFFFF" fillOpacity={0} pointerEvents="all" />
        <ellipse className="dolphin-splash" cx={-32} cy={12} rx={16} ry={4.8} fill="none" stroke="#FFFDF6" strokeWidth={2.4} pointerEvents="none" />
        <ellipse className="dolphin-splash alt" cx={-32} cy={12} rx={13} ry={3.8} fill="none" stroke="#FFFDF6" strokeWidth={1.8} pointerEvents="none" />
        <g className="dolphin-drops" fill="#FFFDF6" pointerEvents="none">
          <circle cx={-42} cy={2} r={2.2} />
          <circle cx={-28} cy={-4} r={2} />
          <circle cx={-20} cy={4} r={1.8} />
        </g>
        {p.dolphin && (
          <g key={`dol-sp-${p.dolphin}`} fill="#FFFDF6" pointerEvents="none">
            <ellipse className="egg-burst-ring" cx={-10} cy={12} rx={24} ry={7} fill="none" stroke="#FFFDF6" strokeWidth={2.6} />
            <circle className="egg-bubble eb1" cx={-28} cy={-6} r={3.2} />
            <circle className="egg-bubble eb2" cx={6} cy={-12} r={2.8} />
            <circle className="egg-bubble eb3" cx={-10} cy={-20} r={3.5} />
          </g>
        )}
        <g key={p.dolphin ? `dol-${p.dolphin}` : 'dol-idle'} className={p.dolphin ? 'egg-react egg-react--dolphin' : undefined}>
          <g className="jump-dolphin">
            {dolphinUrl ? (
              <image href={dolphinUrl} x={-36} y={-30} width={72} height={60} preserveAspectRatio="xMidYMid meet" />
            ) : (
              <path
                d="M-26 7 C-15 -9 5 -15 22 -6 C14 -1 2 4 -7 10 Z"
                fill="#6FA9C4"
                stroke="#2E5A70"
                strokeWidth={3.5}
                strokeLinejoin="round"
              />
            )}
          </g>
        </g>
      </g>

      {/* 双海鸥（点击欢快振翅盘旋 + 飘出音符） */}
      <g
        className="map-egg map-egg--gulls"
        transform="translate(756 154)"
        filter="url(#tiny)"
        {...makeEggA11y('gulls', onEggClick)}
      >
        <ellipse cx={14} cy={-6} rx={58} ry={36} fill="#FFFFFF" fillOpacity={0} pointerEvents="all" />
        <g key={p.gulls ? `gulls-${p.gulls}` : 'gulls-idle'} className={p.gulls ? 'egg-react egg-react--gulls' : undefined}>
          <g className="fly-gull">
            {gullUrl ? (
              <image href={gullUrl} x={-42} y={-30} width={84} height={60} preserveAspectRatio="xMidYMid meet" />
            ) : (
              <g fill="none" stroke="#FFFDF6" strokeWidth={3.8} strokeLinecap="round">
                <path d="M-18 4 q 8 -7 16 0 q 8 -7 16 0" />
              </g>
            )}
          </g>
          <g transform="translate(46 -22) scale(0.62)">
            <g className="fly-gull companion">
              {gullUrl ? (
                <image href={gullUrl} x={-42} y={-30} width={84} height={60} preserveAspectRatio="xMidYMid meet" />
              ) : (
                <g fill="none" stroke="#FFFDF6" strokeWidth={3.8} strokeLinecap="round">
                  <path d="M-18 4 q 8 -7 16 0 q 8 -7 16 0" />
                </g>
              )}
            </g>
          </g>
        </g>
        {p.gulls && (
          <g key={`gull-note-${p.gulls}`} fill="#FFFDF6" stroke="#5A402C" strokeWidth={1.2} fontWeight={900} fontSize={15} pointerEvents="none">
            <text className="egg-bubble eb1" x={-16} y={-24}>♪</text>
            <text className="egg-bubble eb2" x={28} y={-34}>♫</text>
          </g>
        )}
      </g>
    </g>
  )
}

/** 路线上的陆地动物层：每次切换航次，把该航次对应动物精准贴在路线经过的正确地块上；点击打开动物图鉴详情 */
export function MapLandAnimals({
  voyage,
  config,
  hideGiraffeForSeek,
  onAnimalClick,
}: {
  voyage: Voyage
  config: MapConfig
  hideGiraffeForSeek: boolean
  onAnimalClick?: (id: string, note: string) => void
}): JSX.Element | null {
  if (!config.layers.animalsOnLand) return null
  const placements = resolveVoyageLandAnimals(voyage, hideGiraffeForSeek)
  if (placements.length === 0) return null

  return (
    <g className="land-animals" aria-label="本次航线经过地块上的动物">
      {placements.map((item, idx) => {
        const url = assetUrl(`animal.${item.id}`)
        const shortLabel = item.alias ? `${item.name}（${item.alias}）` : item.name
        const openDetail = () => onAnimalClick?.(item.id, item.note)
        return (
          <g
            key={`${voyage.n}-${item.id}`}
            className="land-animal"
            transform={`translate(${item.x} ${item.y})`}
            filter="url(#tiny)"
            role="button"
            tabIndex={0}
            aria-label={`查看${shortLabel}的图鉴详情`}
            onClick={openDetail}
            onDoubleClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                openDetail()
              }
            }}
          >
            <g
              className="land-animal__enter"
              style={{ animationDelay: `${idx * 75}ms` }}
            >
              <g
                className="land-animal__idle"
                style={{ animationDelay: `${(idx * 1.9 + 0.6).toFixed(1)}s` }}
              >
                {/* 手绘圆徽底盘，确保动物与绿地/沙漠都有清晰边界 */}
                <circle r={20} fill="#FFFDF6" fillOpacity={0.94} stroke="#5A402C" strokeWidth={2.5} />
                <circle r={16.5} fill="#FFF6E2" stroke="#E7CFA3" strokeWidth={1.2} strokeDasharray="3 2" />
                {url ? (
                  <image
                    href={url}
                    x={-16}
                    y={-16}
                    width={32}
                    height={32}
                    preserveAspectRatio="xMidYMid meet"
                  />
                ) : (
                  <text x={0} y={4} fontSize={11} fontWeight={900} fill="#4A3527" textAnchor="middle">
                    {item.name.slice(0, 2)}
                  </text>
                )}
              </g>
            </g>
          </g>
        )
      })}
    </g>
  )
}

export interface EggBubbleState {
  id: EasterEggId
  text: string
  seq: number
}

/** 彩蛋点击后浮在最顶层的绘本小气泡（自动避开地图四边裁切） */
export function MapEggBubble({ bubble }: { bubble: EggBubbleState | null }): JSX.Element | null {
  if (!bubble) return null
  const def = EASTER_EGGS[bubble.id]
  const w = Math.max(128, Math.round(bubble.text.length * 13.5 + 30))
  const h = 34
  const pad = 26
  const bx = Math.min(1200 - w / 2 - pad, Math.max(w / 2 + pad, def.x))
  const by = Math.min(780 - h / 2 - pad, Math.max(h / 2 + pad, def.y + def.bubbleDy))
  const pointUp = def.bubbleDy > 0
  const tailX = Math.max(-w / 2 + 16, Math.min(w / 2 - 16, def.x - bx))

  return (
    <g
      key={`${bubble.id}-${bubble.seq}`}
      className="egg-bubble-tip"
      transform={`translate(${bx.toFixed(1)} ${by.toFixed(1)})`}
      pointerEvents="none"
      role="status"
      aria-live="polite"
    >
      <g className="egg-bubble-tip__inner" filter="url(#tiny)">
        <rect
          x={-w / 2}
          y={-h / 2}
          width={w}
          height={h}
          rx={14}
          fill="#FFFDF6"
          stroke="#5A402C"
          strokeWidth={2.8}
        />
        {pointUp ? (
          <path
            d={`M${tailX - 6} ${-h / 2 + 1} L${tailX} ${-h / 2 - 8} L${tailX + 6} ${-h / 2 + 1} Z`}
            fill="#FFFDF6"
            stroke="#5A402C"
            strokeWidth={2.4}
            strokeLinejoin="round"
          />
        ) : (
          <path
            d={`M${tailX - 6} ${h / 2 - 1} L${tailX} ${h / 2 + 8} L${tailX + 6} ${h / 2 - 1} Z`}
            fill="#FFFDF6"
            stroke="#5A402C"
            strokeWidth={2.4}
            strokeLinejoin="round"
          />
        )}
        {/* 盖住尖角与矩形接缝的描边 */}
        <line
          x1={tailX - 5}
          y1={pointUp ? -h / 2 : h / 2}
          x2={tailX + 5}
          y2={pointUp ? -h / 2 : h / 2}
          stroke="#FFFDF6"
          strokeWidth={3.2}
        />
        <text
          x={0}
          y={4.5}
          fontSize={12.5}
          fontWeight={900}
          fill="#4A3527"
          textAnchor="middle"
        >
          {bubble.text}
        </text>
      </g>
    </g>
  )
}

/** 顶层云朵 + 左上角小巧年份图签印章 */
export function MapTopOverlay({
  voyageLabel,
  years,
  showDecorations,
}: {
  voyageLabel: string
  years: string
  showDecorations: boolean
}): JSX.Element {
  const cloudUrl = assetUrl('map.deco.cloud')

  return (
    <g aria-hidden="true">
      <g transform="translate(38 38)" filter="url(#tiny)">
        <rect
          x={0}
          y={0}
          width={168}
          height={48}
          rx={14}
          fill="#FFFDF0"
          stroke="#5A402C"
          strokeWidth={3.5}
        />
        <rect
          x={5}
          y={5}
          width={158}
          height={38}
          rx={10}
          fill="none"
          stroke="#E7CFA3"
          strokeWidth={2}
          strokeDasharray="4 4"
        />
        <text x={84} y={21} fontSize={12} fontWeight={900} fill="#E9553B" textAnchor="middle" letterSpacing={1}>
          {voyageLabel}
        </text>
        <text
          id="voyage-banner"
          x={84}
          y={38}
          fontSize={13}
          fontWeight={900}
          fill="#4A3527"
          textAnchor="middle"
          letterSpacing={0.5}
        >
          {years}
        </text>
      </g>

      {showDecorations && (
        <>
          <g transform="translate(274 88)">
            <g className="cloud">
              {cloudUrl ? (
                <image href={cloudUrl} x={-48} y={-34} width={96} height={68} preserveAspectRatio="xMidYMid meet" />
              ) : (
                <CloudShape />
              )}
            </g>
          </g>
          <g transform="translate(646 112)">
            <g className="cloud b">
              {cloudUrl ? (
                <image href={cloudUrl} x={-48} y={-34} width={96} height={68} preserveAspectRatio="xMidYMid meet" />
              ) : (
                <CloudShape />
              )}
            </g>
          </g>
          <g transform="translate(848 72) scale(0.72)">
            <g className="cloud c">
              {cloudUrl ? (
                <image href={cloudUrl} x={-48} y={-34} width={96} height={68} preserveAspectRatio="xMidYMid meet" />
              ) : (
                <CloudShape />
              )}
            </g>
          </g>
        </>
      )}
    </g>
  )
}
