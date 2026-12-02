/**
 * 航海图交互视口（useMapView）
 *
 * - 缩放：滚轮 / 触控板捏合 / 双指捏合 / ＋－ 按钮 / 双击；
 * - 平移：鼠标拖动、单指（横向为主）拖动；
 * - 视口状态是 viewBox 坐标内的 `{ k, x, y }`，直接写到内容 `<g>` 的 CSS transform 上，
 *   因此拖动时不做 React 逐帧渲染（3 万字符的图层树不会被拖动拖慢），只在手势结束时同步快照；
 * - 平移与缩放都被 clamp 在地图边界内：放大后画面始终被地图铺满，不会露出画框底色；
 * - `reset()` 回到「初始视角」：宽屏即 k=1 的完整全图，窄屏为可读宽度的等比初始框。
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, RefObject } from 'react'

/** 与 MapBoard 的 `viewBox="0 0 1200 780"` 保持一致 */
export const MAP_VB_W = 1200
export const MAP_VB_H = 780
export const MAP_ZOOM_MIN = 1
export const MAP_ZOOM_MAX = 3

/** 滚轮一格对应的缩放灵敏度（指数缩放，手感接近真实地图） */
const WHEEL_ZOOM_SPEED = 0.0016
/** 触控板捏合与双指捏合的灵敏度 */
const PINCH_ZOOM_SPEED = 0.01
/** 按钮与双击的步进 */
const BUTTON_STEP = 1.5
const DBLCLICK_STEP = 1.6
/** 超过这个像素位移才算拖动，避免误吞港口点击 */
const DRAG_THRESHOLD_PX = 4
/** 窄屏初始视角至少撑到这么宽（CSS 像素），保证地名可读 */
const NARROW_READABLE_PX = 620

/** 与 map.css 的手机断点保持一致 */
const NARROW_QUERY = '(max-width: 620px)'

const IDENTITY: MapView = { k: 1, x: 0, y: 0 }

export interface MapView {
  /** 缩放倍率，1 = 未放大 */
  k: number
  /** 平移量（viewBox 用户单位，≤ 0） */
  x: number
  y: number
}

interface Point {
  x: number
  y: number
}

/** 把视口收进「地图始终铺满画框」的合法区间 */
export function clampView(view: MapView): MapView {
  const k = Math.min(MAP_ZOOM_MAX, Math.max(MAP_ZOOM_MIN, view.k))
  return {
    k,
    x: Math.min(0, Math.max(MAP_VB_W * (1 - k), view.x)),
    y: Math.min(0, Math.max(MAP_VB_H * (1 - k), view.y)),
  }
}

/** 以 (ax, ay) 为锚点缩放：锚点下的地图内容保持不动 */
export function zoomViewAt(view: MapView, nextK: number, ax: number, ay: number): MapView {
  const k = Math.min(MAP_ZOOM_MAX, Math.max(MAP_ZOOM_MIN, nextK))
  const ratio = k / view.k
  return clampView({ k, x: ax - (ax - view.x) * ratio, y: ay - (ay - view.y) * ratio })
}

export interface MapViewHandlers {
  onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => void
  onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => void
  onPointerUp: (event: ReactPointerEvent<HTMLDivElement>) => void
  onPointerCancel: (event: ReactPointerEvent<HTMLDivElement>) => void
  onDoubleClick: (event: ReactMouseEvent<HTMLDivElement>) => void
}

export interface MapViewControls {
  /** 贴在画框上（接管滚轮、触摸与拖动） */
  wrapRef: RefObject<HTMLDivElement>
  /** 施加变换的内容图层：应该包住除 `<defs>` 以外的所有图层 */
  zoomRef: RefObject<SVGGElement>
  canZoomIn: boolean
  canZoomOut: boolean
  isDefault: boolean
  isPanning: boolean
  isPannable: boolean
  zoomIn: () => void
  zoomOut: () => void
  reset: () => void
  handlers: MapViewHandlers
}

export function useMapView(): MapViewControls {
  const wrapRef = useRef<HTMLDivElement>(null)
  const zoomRef = useRef<SVGGElement>(null)

  const viewRef = useRef<MapView>(IDENTITY)
  const initialRef = useRef<MapView>(IDENTITY)
  const [view, setView] = useState<MapView>(IDENTITY)
  const [isPanning, setIsPanning] = useState(false)

  const transitionTimer = useRef(0)
  const pointersRef = useRef<Map<number, Point>>(new Map())
  const dragRef = useRef<{
    id: number
    startX: number
    startY: number
    baseX: number
    baseY: number
    k: number
  } | null>(null)
  const pinchRef = useRef<{ dist: number; k: number; base: MapView; mid: Point } | null>(null)
  /** 本次手势是否真的拖动过：拖动结束后要吞掉随之而来的 click，别误触港口 */
  const draggedRef = useRef(false)

  const paint = useCallback((next: MapView) => {
    viewRef.current = next
    const g = zoomRef.current
    if (g) {
      g.style.transform = `translate(${next.x.toFixed(2)}px, ${next.y.toFixed(2)}px) scale(${next.k.toFixed(4)})`
    }
  }, [])

  const commit = useCallback(
    (next: MapView) => {
      paint(next)
      setView(next)
    },
    [paint],
  )

  /** 滚轮 / 拖动要求跟手：临时关掉 CSS 过渡，静默一小会儿再恢复 */
  const stopTransition = useCallback(() => {
    const g = zoomRef.current
    if (g) g.style.transition = 'none'
    window.clearTimeout(transitionTimer.current)
    transitionTimer.current = window.setTimeout(() => {
      if (zoomRef.current) zoomRef.current.style.transition = ''
    }, 180)
  }, [])

  const startTransition = useCallback(() => {
    window.clearTimeout(transitionTimer.current)
    const g = zoomRef.current
    if (g) g.style.transition = ''
  }, [])

  const toViewBox = useCallback((clientX: number, clientY: number): Point => {
    const svg = zoomRef.current?.ownerSVGElement ?? wrapRef.current?.querySelector('svg') ?? null
    if (!svg) return { x: MAP_VB_W / 2, y: MAP_VB_H / 2 }
    const rect = svg.getBoundingClientRect()
    return {
      x: ((clientX - rect.left) / (rect.width || 1)) * MAP_VB_W,
      y: ((clientY - rect.top) / (rect.height || 1)) * MAP_VB_H,
    }
  }, [])

  /* ---------- 初始视角：手机撑到可读宽度，宽屏保持完整全图 ---------- */
  useEffect(() => {
    const svg = zoomRef.current?.ownerSVGElement ?? wrapRef.current?.querySelector('svg') ?? null
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    if (!rect.width) return
    // 只在手机断点（与 map.css 的 620px 一致）才自动放大，桌面/平板一律先看整张图
    const narrow = window.matchMedia(NARROW_QUERY).matches
    const k = narrow
      ? Math.min(MAP_ZOOM_MAX, Math.max(MAP_ZOOM_MIN, NARROW_READABLE_PX / rect.width))
      : MAP_ZOOM_MIN
    // 放大时从中国一侧（地图右缘）起看，符合「从右往西走」的叙事
    const initial =
      k > MAP_ZOOM_MIN
        ? clampView({ k, x: MAP_VB_W * (1 - k), y: (MAP_VB_H * (1 - k)) / 2 })
        : { ...IDENTITY }
    initialRef.current = initial
    commit(initial)
  }, [commit])

  /* ---------- 滚轮 / 触控板捏合 ---------- */
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const onWheel = (event: WheelEvent) => {
      if (event.deltaY === 0 && event.deltaX === 0) return
      event.preventDefault()
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? MAP_VB_H : 1
      const delta = (event.deltaY || event.deltaX) * unit
      const speed = event.ctrlKey ? PINCH_ZOOM_SPEED : WHEEL_ZOOM_SPEED
      const anchor = toViewBox(event.clientX, event.clientY)
      stopTransition()
      commit(zoomViewAt(viewRef.current, viewRef.current.k * Math.exp(-delta * speed), anchor.x, anchor.y))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [commit, stopTransition, toViewBox])

  /* ---------- 拖动结束后吞掉尾随的 click ---------- */
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const swallowClick = (event: MouseEvent) => {
      if (!draggedRef.current) return
      event.preventDefault()
      event.stopPropagation()
      draggedRef.current = false
    }
    el.addEventListener('click', swallowClick, true)
    return () => el.removeEventListener('click', swallowClick, true)
  }, [])

  /* ---------- 渲染换新后把变换补回去（DOM 复用，一般用不上，兜底） ---------- */
  useEffect(() => {
    paint(viewRef.current)
  })

  useEffect(() => () => window.clearTimeout(transitionTimer.current), [])

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    // 缩放按钮自己处理点击，不参与拖动
    if ((event.target as HTMLElement | null)?.closest('.map-zoom')) return

    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY })

    if (pointersRef.current.size === 1) {
      draggedRef.current = false
      const current = viewRef.current
      dragRef.current = {
        id: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        baseX: current.x,
        baseY: current.y,
        k: current.k,
      }
      // 这里不能夺取指针捕获：一旦捕获，随后的 pointerup / click 会被改派到画框，
      // 港口等子元素上的 onClick 就永远收不到，表现为「鼠标点港口没反应」。
      // 捕获推迟到真正开始拖动（位移超过阈值）时，见 onPointerMove。
      return
    }

    if (pointersRef.current.size === 2) {
      const [a, b] = [...pointersRef.current.values()]
      if (!a || !b) return
      dragRef.current = null
      pinchRef.current = {
        dist: Math.hypot(b.x - a.x, b.y - a.y) || 1,
        k: viewRef.current.k,
        base: { ...viewRef.current },
        mid: toViewBox((a.x + b.x) / 2, (a.y + b.y) / 2),
      }
    }
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(event.pointerId)) return
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY })

    const pinch = pinchRef.current
    if (pinch && pointersRef.current.size >= 2) {
      const [a, b] = [...pointersRef.current.values()]
      if (!a || !b) return
      const dist = Math.hypot(b.x - a.x, b.y - a.y) || 1
      const mid = toViewBox((a.x + b.x) / 2, (a.y + b.y) / 2)
      const zoomed = zoomViewAt(pinch.base, pinch.k * (dist / pinch.dist), pinch.mid.x, pinch.mid.y)
      paint(
        clampView({
          k: zoomed.k,
          x: zoomed.x + (mid.x - pinch.mid.x),
          y: zoomed.y + (mid.y - pinch.mid.y),
        }),
      )
      return
    }

    const drag = dragRef.current
    if (!drag || drag.id !== event.pointerId) return
    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY
    if (!draggedRef.current) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return
      // 真的开始拖了才夺取指针捕获：划出画框也继续跟手，同时不破坏普通点击
      draggedRef.current = true
      setIsPanning(true)
      stopTransition()
      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch {
        // 个别浏览器/合成事件下捕获会失败，不影响拖动本身
      }
    }
    const rect = zoomRef.current?.ownerSVGElement?.getBoundingClientRect()
    const unit = rect && rect.width ? MAP_VB_W / rect.width : 1
    paint(clampView({ k: drag.k, x: drag.baseX + dx * unit, y: drag.baseY + dy * unit }))
  }

  const endPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(event.pointerId)
    if (pointersRef.current.size < 2) pinchRef.current = null
    if (dragRef.current?.id === event.pointerId) dragRef.current = null
    // 拖动时抓到画框上的指针捕获，结束时主动放开，避免影响后续点击命中
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
    } catch {
      // 没有捕获或已被自动释放，忽略
    }
    if (pointersRef.current.size > 0) return
    setIsPanning(false)
    setView({ ...viewRef.current })
    // click 在 pointerup 之后同步派发，等一拍再清标记
    window.setTimeout(() => {
      draggedRef.current = false
    }, 0)
  }

  const zoomBy = useCallback(
    (factor: number, anchor?: Point) => {
      const center = anchor ?? { x: MAP_VB_W / 2, y: MAP_VB_H / 2 }
      startTransition()
      commit(zoomViewAt(viewRef.current, viewRef.current.k * factor, center.x, center.y))
    },
    [commit, startTransition],
  )

  const zoomIn = useCallback(() => zoomBy(BUTTON_STEP), [zoomBy])
  const zoomOut = useCallback(() => zoomBy(1 / BUTTON_STEP), [zoomBy])
  const reset = useCallback(() => {
    startTransition()
    commit({ ...initialRef.current })
  }, [commit, startTransition])

  const onDoubleClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    const target = event.target as Element | null
    if (target?.closest('.map-zoom, [role="button"]')) return
    const anchor = toViewBox(event.clientX, event.clientY)
    startTransition()
    commit(zoomViewAt(viewRef.current, viewRef.current.k * DBLCLICK_STEP, anchor.x, anchor.y))
  }

  const isDefault =
    Math.abs(view.k - initialRef.current.k) < 0.001 &&
    Math.abs(view.x - initialRef.current.x) < 0.5 &&
    Math.abs(view.y - initialRef.current.y) < 0.5

  return {
    wrapRef,
    zoomRef,
    canZoomIn: view.k < MAP_ZOOM_MAX - 0.001,
    canZoomOut: view.k > MAP_ZOOM_MIN + 0.001,
    isDefault,
    isPanning,
    isPannable: view.k > MAP_ZOOM_MIN + 0.001,
    zoomIn,
    zoomOut,
    reset,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: endPointer,
      onPointerCancel: endPointer,
      onDoubleClick,
    },
  }
}
