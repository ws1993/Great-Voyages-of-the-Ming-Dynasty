/**
 * 航海图（MapBoard）
 *
 * - 标准地理方位（上北下南、左西右东）：从中国（右）驶向西洋与东非（左）；
 * - 支持通过 `config` prop 编程式配置所有地图要素，亦可在顶栏点「地图配置」按需调整
 *   路线颜色/线宽/虚线样式及各图层显隐；
 * - 每次切换航次，自动将本程路线对应的动物安放到相应地块上；
 * - 宝船沿真实曲线航行并按切线自动左右转向，兼容站内动效开关与系统 reduced-motion。
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, JSX } from 'react'
import { VOYAGES } from '../data/voyages'
import type { Voyage } from '../data/voyages'
import { fullRoutePath, legPaths, port } from '../data/ports'
import {
  DEFAULT_MAP_CONFIG,
  ROUTE_COLOR_PRESETS,
  ROUTE_DASH_PRESETS,
  ROUTE_WIDTH_PRESETS,
  resolveMapConfig,
} from './map/mapConfig'
import type { MapConfig, MapLayerFlags, PartialMapConfig } from './map/mapConfig'
import {
  MapDecorations,
  MapDefs,
  MapEggBubble,
  MapLandAnimals,
  MapLandLayer,
  MapOceanAndWeather,
  MapTopOverlay,
} from './map/MapLayers'
import type { EggBubbleState, EggPulseMap } from './map/MapLayers'
import { EASTER_EGGS } from './map/mapEasterEggs'
import type { EasterEggId } from './map/mapEasterEggs'
import type { SoundKind } from '../lib/hooks'
import { MapPorts, MapSeekTarget } from './map/MapPorts'
import type { SeekState } from './map/MapPorts'
import { MapRoutes, MapShip, SHIP_SCALE } from './map/MapRoutes'
import { useMapView } from './map/useMapView'
import '../styles/map.css'

export type { MapConfig, PartialMapConfig, SeekState }

const CN_NUM = ['一', '二', '三', '四', '五', '六', '七']
const SHIP_MS = 760
/** 缩放控件静置多久后淡出（ms）：期间任何地图交互立刻唤醒 */
const ZOOM_IDLE_MS = 2400

const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2

function shouldSkipShipMotion(): boolean {
  if (typeof window === 'undefined') return false
  if (document.documentElement.dataset.motion === 'on') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export interface MapBoardProps {
  voyage: Voyage
  visited: string[]
  focus: string | null
  onPortClick: (id: string) => void
  onAnimalClick?: (id: string, note: string) => void
  onPlaySound?: (kind: SoundKind) => void
  onNext: () => void
  onPrev: () => void
  onReset: () => void
  seek: SeekState | null
  /** 下一个该去的站点 id：地图上给它加声呐引导（null = 本程已走完） */
  nextTarget?: string | null
  /** 可选编程式配置：按需覆写地块、标注、路线与水文样式 */
  config?: PartialMapConfig
}

const LAYER_TOGGLES: readonly { key: keyof MapLayerFlags; label: string }[] = [
  { key: 'animalsOnLand', label: '路线动物' },
  { key: 'waves', label: '水面动效' },
  { key: 'seaLabels', label: '海域水名' },
  { key: 'terrain', label: '地形肌理' },
  { key: 'ghostRoute', label: '其他航次' },
  { key: 'portLabels', label: '地名标注' },
]

export function MapBoard(props: MapBoardProps): JSX.Element {
  const {
    voyage,
    visited,
    focus,
    onPortClick,
    onAnimalClick,
    onPlaySound,
    onNext,
    onPrev,
    onReset,
    seek,
    nextTarget,
    config,
  } = props
  const [seaOpen, setSeaOpen] = useState(false)
  const [cfgOpen, setCfgOpen] = useState(false)
  const [userCfg, setUserCfg] = useState<PartialMapConfig>({})
  const [eggPulse, setEggPulse] = useState<EggPulseMap>({})
  const [eggBubble, setEggBubble] = useState<EggBubbleState | null>(null)
  const eggCountRef = useRef<Partial<Record<EasterEggId, number>>>({})
  const eggSeqRef = useRef(0)
  const eggBubbleTimerRef = useRef(0)
  const mapView = useMapView()

  const handleEggClick = useCallback(
    (id: EasterEggId) => {
      const def = EASTER_EGGS[id]
      const count = eggCountRef.current[id] ?? 0
      eggCountRef.current[id] = count + 1
      const seq = ++eggSeqRef.current
      const text = def.lines[count % def.lines.length]

      setEggPulse((prev) => ({ ...prev, [id]: seq }))
      setEggBubble({ id, text, seq })
      onPlaySound?.(def.sound)

      window.clearTimeout(eggBubbleTimerRef.current)
      eggBubbleTimerRef.current = window.setTimeout(() => {
        setEggBubble((cur) => (cur?.seq === seq ? null : cur))
      }, 2600)
    },
    [onPlaySound],
  )

  useEffect(() => {
    setEggBubble(null)
    window.clearTimeout(eggBubbleTimerRef.current)
  }, [voyage.n])

  useEffect(() => () => window.clearTimeout(eggBubbleTimerRef.current), [])

  const activeConfig = useMemo<MapConfig>(() => {
    const withProp = resolveMapConfig(DEFAULT_MAP_CONFIG, config)
    return resolveMapConfig(withProp, userCfg)
  }, [config, userCfg])

  const hasUserOverrides =
    Boolean(userCfg.route && Object.keys(userCfg.route).length > 0) ||
    Boolean(userCfg.layers && Object.keys(userCfg.layers).length > 0)

  const updateRouteCfg = (patch: NonNullable<PartialMapConfig['route']>) => {
    setUserCfg((prev) => ({
      ...prev,
      route: { ...prev.route, ...patch },
    }))
  }

  const toggleLayerCfg = (key: keyof MapLayerFlags) => {
    setUserCfg((prev) => ({
      ...prev,
      layers: { ...prev.layers, [key]: !activeConfig.layers[key] },
    }))
  }

  /* ---------- 航线与站点派生数据 ---------- */
  const stops = voyage.stops
  const legs = legPaths(stops)
  const ghostRoute = fullRoutePath(VOYAGES[6].stops)
  const visitedSet = new Set(visited)
  const focusIdx = focus ? stops.indexOf(focus) : -1
  const reachedIdx = stops.reduce((acc, id, i) => (visitedSet.has(id) ? i : acc), 0)
  /** 「还没出发」与「已抵达第 1 站」在站点进度上同为 0，靠这一位区分两者的船态 */
  const departed = visited.length > 0
  const nextIdx = stops.findIndex((id) => !visitedSet.has(id))
  const explored = stops.filter((id) => visitedSet.has(id)).length
  const progressPct = stops.length ? Math.round((explored / stops.length) * 100) : 0
  const startPort = port(stops[0])
  const voyageLabel = `第${CN_NUM[voyage.n - 1] ?? voyage.n}次远航`

  /* ---------- 海况：只有史料写到的那一段才起风浪 ---------- */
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
    return idx >= Math.min(ai, bi) && idx <= Math.max(ai, bi) ? w : null
  })()
  const sea: 'calm' | 'monsoon' | 'squall' = seaHere ? seaHere.state : 'calm'

  useEffect(() => {
    if (!seaHere) setSeaOpen(false)
  }, [seaHere, voyage.n])

  /* ---------- 宝船沿曲线航行与自动转向 ---------- */
  const shipRef = useRef<SVGGElement | null>(null)
  const trackRef = useRef<SVGPathElement | null>(null)
  const legRefs = useRef<Array<SVGPathElement | null>>([])
  const lengthsRef = useRef<number[]>([0])
  const posRef = useRef(0)
  // 从东（中国）往西（西洋）出发，默认船首朝左（-1）
  const facingRef = useRef<1 | -1>(-1)
  const targetRef = useRef<number | undefined>(undefined)
  const rafRef = useRef(0)
  const measuredRef = useRef<number | null>(null)

  useEffect(() => {
    const isNewVoyage = measuredRef.current !== voyage.n

    if (isNewVoyage) {
      const lens: number[] = [0]
      for (let i = 1; i < stops.length; i++) {
        const el = legRefs.current[i - 1]
        lens.push((lens[i - 1] ?? 0) + (el ? el.getTotalLength() : 0))
      }
      lengthsRef.current = lens
      measuredRef.current = voyage.n
      facingRef.current = -1
    }

    // 船位取「焦点站」与「已走过最远站」中较大者：
    // 正常推进（含「上一站」退一步）时两者同步，宝船跟着焦点一起挪；
    // 只有点地图上靠前的港口「回看」时焦点才落后于进度，此时船留在最远处不乱跳。
    const focusIdxNow = focus ? stops.indexOf(focus) : 0
    const shipIdx = Math.max(focusIdxNow >= 0 ? focusIdxNow : 0, reachedIdx)
    const stationLen = lengthsRef.current[shipIdx]
    if (stationLen === undefined) return
    // 船位停在站点圆心，不做泊位偏移：全线一致，不改变原有构图。
    //「未出发」与「已抵达第 1 站」靠船态区分（is-moored），不靠位移。
    const target = stationLen
    targetRef.current = target

    // 出发港既是起点又是第 1 站：两态船位完全相同，
    // 所以用「未整装」船态（半透明 + 小一号 + 收帆）把「还没出发」画出来。
    shipRef.current?.classList.toggle('is-moored', !departed)
    const ship = shipRef.current
    const track = trackRef.current
    if (!ship || !track) return

    const totalLen = track.getTotalLength()

    const place = (len: number, facing: 1 | -1) => {
      const clamped = Math.max(0, Math.min(totalLen, len))
      const p = track.getPointAtLength(clamped)
      const sx = facing * SHIP_SCALE
      ship.setAttribute(
        'transform',
        `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${sx} ${SHIP_SCALE})`,
      )
    }

    if (isNewVoyage) {
      ship.classList.remove('is-sailing')
      posRef.current = target
      place(target, -1)
      return
    }

    const from = posRef.current
    cancelAnimationFrame(rafRef.current)

    const pFrom = track.getPointAtLength(Math.max(0, Math.min(totalLen, from)))
    const pTo = track.getPointAtLength(Math.max(0, Math.min(totalLen, target)))
    if (Math.abs(pTo.x - pFrom.x) > 4) {
      facingRef.current = pTo.x >= pFrom.x ? 1 : -1
    }

    if (Math.abs(target - from) < 0.5 || shouldSkipShipMotion()) {
      ship.classList.remove('is-sailing')
      posRef.current = target
      place(target, facingRef.current)
      return
    }

    ship.classList.remove('is-arrived')
    ship.classList.add('is-sailing')
    const dir = target >= from ? 1 : -1
    const t0 = performance.now()
    let arriveTimer = 0
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / SHIP_MS)
      const len = from + (target - from) * easeInOutCubic(k)
      const ahead = Math.max(0, Math.min(totalLen, len + dir * 2))
      const pa = track.getPointAtLength(Math.max(0, Math.min(totalLen, len)))
      const pb = track.getPointAtLength(ahead)
      if (Math.abs(pb.x - pa.x) > 0.3) {
        facingRef.current = pb.x >= pa.x ? 1 : -1
      }
      posRef.current = len
      place(len, facingRef.current)
      if (k < 1) {
        rafRef.current = requestAnimationFrame(step)
      } else {
        ship.classList.remove('is-sailing')
        ship.classList.add('is-arrived')
        arriveTimer = window.setTimeout(() => {
          ship.classList.remove('is-arrived')
        }, 560)
      }
    }
    rafRef.current = requestAnimationFrame(step)

    return () => {
      cancelAnimationFrame(rafRef.current)
      window.clearTimeout(arriveTimer)
      ship.classList.remove('is-sailing')
      ship.classList.remove('is-arrived')
    }
  }, [voyage.n, stops, focus, reachedIdx, departed])

  useEffect(() => () => cancelAnimationFrame(rafRef.current), [])

  const waterVars = {
    '--wave-slow-cfg': `${activeConfig.water.slowDurationSec}s`,
    '--wave-fast-cfg': `${activeConfig.water.fastDurationSec}s`,
  } as CSSProperties

  const hideGiraffeForSeek = Boolean(seek && !seek.done && seek.kind === 'giraffe')

  /* ---------- 缩放控件静置淡出：交互即唤醒，命中区不受透明度影响 ---------- */
  const [zoomIdle, setZoomIdle] = useState(false)
  const zoomIdleTimer = useRef(0)

  const wakeZoom = useCallback(() => {
    window.clearTimeout(zoomIdleTimer.current)
    setZoomIdle(false)
    zoomIdleTimer.current = window.setTimeout(() => setZoomIdle(true), ZOOM_IDLE_MS)
  }, [])

  useEffect(() => {
    const el = mapView.wrapRef.current
    if (!el) return
    const events = ['pointerdown', 'pointermove', 'wheel', 'dblclick'] as const
    for (const name of events) el.addEventListener(name, wakeZoom, { passive: true })
    wakeZoom()
    return () => {
      for (const name of events) el.removeEventListener(name, wakeZoom)
      window.clearTimeout(zoomIdleTimer.current)
    }
  }, [mapView.wrapRef, wakeZoom])

  return (
    <div className="board">
      {/* 顶栏与配置面板共用定位上下文：面板浮在地图上方，不再挤压地图高度 */}
      <div className="board-head">
        <div className="board-top">
          <div className="board-title">
            <b>航海图</b>
            <span>
              第{CN_NUM[voyage.n - 1] ?? voyage.n}次 · {voyage.short}
            </span>
          </div>
          <div className="board-top__right">
            <span className="board-note">
              {explored === 0
                ? '先点地图上闪动的港口出发'
                : explored >= stops.length
                  ? '本程航线已走完，去右侧做任务'
                  : '接着点闪动的下一站'}
            </span>
            <button
              type="button"
              className={`map-cfg-btn${cfgOpen ? ' is-open' : ''}`}
              aria-expanded={cfgOpen}
              onClick={() => setCfgOpen((v) => !v)}
            >
              地图配置 {cfgOpen ? '▴' : '▾'}
            </button>
          </div>
        </div>

        {/* ---------- 可展开的地图要素与路线配置条 ---------- */}
        {cfgOpen && (
          <div className="map-cfg-bar" role="region" aria-label="地图要素与路线样式配置">
            <div className="map-cfg-group">
              <span className="map-cfg-label">路线颜色</span>
              <div className="map-cfg-chips">
                {ROUTE_COLOR_PRESETS.map((c) => {
                  const active = activeConfig.route.color.toUpperCase() === c.color.toUpperCase()
                  return (
                    <button
                      key={c.id}
                      type="button"
                      className={`cfg-swatch${active ? ' is-on' : ''}`}
                      aria-pressed={active}
                      title={c.label}
                      onClick={() => updateRouteCfg({ color: c.color, arrowColor: c.color })}
                    >
                      <i style={{ background: c.color }} />
                      {c.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="map-cfg-group">
              <span className="map-cfg-label">线宽</span>
              <div className="map-cfg-chips">
                {ROUTE_WIDTH_PRESETS.map((w) => {
                  const active = activeConfig.route.width === w.width
                  return (
                    <button
                      key={w.id}
                      type="button"
                      className={`cfg-pill${active ? ' is-on' : ''}`}
                      aria-pressed={active}
                      onClick={() => updateRouteCfg({ width: w.width, underWidth: w.underWidth })}
                    >
                      {w.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="map-cfg-group">
              <span className="map-cfg-label">线型</span>
              <div className="map-cfg-chips">
                {ROUTE_DASH_PRESETS.map((d) => {
                  const active = activeConfig.route.dashArray === d.dashArray
                  return (
                    <button
                      key={d.id}
                      type="button"
                      className={`cfg-pill${active ? ' is-on' : ''}`}
                      aria-pressed={active}
                      onClick={() => updateRouteCfg({ dashArray: d.dashArray })}
                    >
                      {d.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="map-cfg-group map-cfg-group--layers">
              <span className="map-cfg-label">显示要素</span>
              <div className="map-cfg-chips">
                {LAYER_TOGGLES.map((t) => {
                  const on = activeConfig.layers[t.key]
                  return (
                    <button
                      key={t.key}
                      type="button"
                      className={`cfg-pill${on ? ' is-on' : ''}`}
                      aria-pressed={on}
                      onClick={() => toggleLayerCfg(t.key)}
                    >
                      {t.label}
                    </button>
                  )
                })}
                {hasUserOverrides && (
                  <button
                    type="button"
                    className="cfg-reset"
                    onClick={() => setUserCfg({})}
                  >
                    恢复默认
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <div
        ref={mapView.wrapRef}
        className={`map-wrap${mapView.isPannable ? ' is-pannable' : ''}${mapView.isPanning ? ' is-panning' : ''}`}
        data-sea={sea}
        data-zoom={mapView.isPannable ? 'on' : 'off'}
        style={waterVars}
        {...mapView.handlers}
      >
        <svg
          className="map-svg"
          viewBox="0 0 1200 780"
          role="img"
          aria-label={`郑和${voyageLabel}航海图：从${startPort.name}出发向西航行，共 ${stops.length} 站，最远到${port(stops[stops.length - 1]).name}`}
        >
          <MapDefs />
          <g className="map-view" ref={mapView.zoomRef}>
            <MapOceanAndWeather
              config={activeConfig}
              eggPulse={eggPulse}
              onEggClick={handleEggClick}
            />
            <MapLandLayer config={activeConfig} />
            <MapDecorations
              config={activeConfig}
              eggPulse={eggPulse}
              onEggClick={handleEggClick}
            />
            <MapLandAnimals
              voyage={voyage}
              config={activeConfig}
              hideGiraffeForSeek={hideGiraffeForSeek}
              onAnimalClick={onAnimalClick}
            />
            <MapRoutes
              stops={stops}
              legs={legs}
              ghostRoute={ghostRoute}
              reachedIdx={reachedIdx}
              nextIdx={nextIdx}
              config={activeConfig}
              legRefs={legRefs}
              trackRef={trackRef}
            />
            <MapSeekTarget seek={seek} />
            <MapShip shipRef={shipRef} startPort={startPort} />
            <MapPorts
              stops={stops}
              visitedSet={visitedSet}
              focus={focus}
              nextTarget={nextTarget}
              config={activeConfig}
              onPortClick={onPortClick}
            />
            <MapTopOverlay
              voyageLabel={voyageLabel}
              years={voyage.years}
              showDecorations={activeConfig.layers.decorations}
            />
            <MapEggBubble bubble={eggBubble} />
          </g>
        </svg>

        {/* ---------- 缩放 / 复位（贴在画框右上角） ---------- */}
        <div
          className="map-zoom"
          data-idle={zoomIdle ? 'on' : 'off'}
          role="group"
          aria-label="地图缩放与复位"
          onFocus={wakeZoom}
          onClick={wakeZoom}
        >
          <button
            type="button"
            className="map-zoom__btn"
            onClick={mapView.zoomIn}
            disabled={!mapView.canZoomIn}
            aria-label="放大地图"
            title="放大"
          >
            ＋
          </button>
          <button
            type="button"
            className="map-zoom__btn"
            onClick={mapView.zoomOut}
            disabled={!mapView.canZoomOut}
            aria-label="缩小地图"
            title="缩小"
          >
            －
          </button>
          {!mapView.isDefault && (
            <button
              type="button"
              className="map-zoom__btn map-zoom__btn--reset"
              onClick={mapView.reset}
              aria-label="回到初始视角"
              title="回到初始视角"
            >
              <svg width={16} height={16} viewBox="0 0 16 16" aria-hidden="true">
                <path
                  d="M2.6 8.4 L8 3.6 L13.4 8.4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M4.6 8.3 V13 H11.4 V8.3"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          )}
        </div>
      </div>

      <p className="map-hint" aria-hidden="true">
        拖动查看 · 滚轮或双指缩放 · 双击放大 · 放大后右上角会多出小房子，点它回到初始视角
      </p>
      {/* ---------- 探索控制条 ---------- */}
      <div className="explorer">
        {seaHere && (
          <button
            type="button"
            className="sea-chip"
            data-sea={seaHere.state}
            aria-expanded={seaOpen}
            title="点开看这一段海况的史料记载"
            onClick={() => setSeaOpen((o) => !o)}
          >
            <span className="sea-chip__dot" aria-hidden="true" />
            {seaHere.label}
            <span className="sea-chip__caret" aria-hidden="true">
              {seaOpen ? '▴' : '▾'}
            </span>
          </button>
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
        <button className="btn" type="button" onClick={onPrev} disabled={reachedIdx <= 0}>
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

      {seaHere && seaOpen && (
        <div className="sea-note" data-sea={seaHere.state} role="note">
          <p className="sea-note__body">{seaHere.note}</p>
          <p className="sea-note__src">史料：{seaHere.source}</p>
        </div>
      )}

      {/* ---------- 紧凑图例（实时同步路线颜色与虚线配置） ---------- */}
      <div className="legend">
        <div className="lg">
          <svg width={24} height={12} viewBox="0 0 24 12" aria-hidden="true">
            <path
              d="M2 6 h20"
              stroke={activeConfig.route.color}
              strokeWidth={Math.min(5, Math.max(2.5, activeConfig.route.width * 0.45))}
              strokeDasharray={activeConfig.route.dashArray === 'none' ? undefined : '5 4'}
              strokeLinecap="round"
              fill="none"
            />
          </svg>
          本次航线
        </div>
        <div className="lg">
          <svg width={24} height={12} viewBox="0 0 24 12" aria-hidden="true">
            <path d="M2 6 h20" stroke="#FFFFFF" strokeWidth={5} opacity={0.7} strokeLinecap="round" fill="none" />
          </svg>
          其他航次
        </div>
        <div className="lg">
          <svg width={28} height={14} viewBox="0 0 28 14" aria-hidden="true">
            <rect x={1.5} y={1.5} width={25} height={11} rx={5.5} fill="#FFDDA8" stroke="#E9553B" strokeWidth={2} />
          </svg>
          这一程到达
        </div>
        <div className="lg">
          <svg width={16} height={16} viewBox="0 0 16 16" aria-hidden="true">
            <circle cx={8} cy={8} r={6} fill="#FFFDF6" stroke="#5A402C" strokeWidth={2} />
            <circle cx={8} cy={8} r={2.5} fill="#FFC93C" />
          </svg>
          沿线动物
        </div>
      </div>
    </div>
  )
}
