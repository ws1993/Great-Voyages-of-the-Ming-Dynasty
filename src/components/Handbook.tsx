/**
 * 航海手册（Handbook）—— 右栏辅助位的「真手册」形态
 *
 * 内容来自原来的 Dossier（航程 / 航线 / 大事 / 动物），拆成四页，
 * 一页答一个问题，右栏高度因此收敛到地图以内，地图才是页面主体。
 *
 * 设计约束（与 docs/VISUAL-UX-PLAN.md §3 一致）：
 * 1) 纯展示：不读写 localStorage，不做数据副作用，状态只在自己身上（当前页）；
 * 2) 页内不滚动：翻页是唯一的前进方式，滚动条会把它退化成普通面板；
 * 3) 四条翻页路径：按钮 / 键盘 / 指针拖拽 / 右下折角；
 * 4) prefers-reduced-motion 下取消 3D 跟手旋转，翻页功能不降级。
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import type { JSX } from 'react'
import type {
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from 'react'

import { ANIMAL_MAP } from '../data/voyages'
import type { Voyage } from '../data/voyages'
import { port } from '../data/ports'
import { Art } from '../lib/art'

const PAGE_NAMES = ['航程', '航线', '大事', '动物'] as const

/** 松手判定：位移超过页宽的这个比例，或速度超过该值（px/ms），就翻页 */
const TURN_RATIO = 0.25
const TURN_VELOCITY = 0.4
/** 位移超过这个像素数就当作「在拖」，而不是「在点」 */
const DRAG_SLOP = 8

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export interface HandbookProps {
  voyage: Voyage
  /** 本次航行已经点开过的港口 id */
  visited: string[]
  /** 当前在地图上选中的港口，列表里会高亮 */
  focus: string | null
  /** 已解锁图鉴的动物 id 列表 */
  unlockedAnimals: string[]
  onSelectStop: (id: string) => void
  onSelectAnimal: (id: string, unlocked: boolean) => void
}

export function Handbook({
  voyage,
  visited,
  focus,
  unlockedAnimals,
  onSelectStop,
  onSelectAnimal,
}: HandbookProps): JSX.Element {
  const [page, setPage] = useState(0)
  /** 翻页方向：决定入场动画从哪一侧进来 */
  const [dir, setDir] = useState<1 | -1>(1)
  /** 跟手位移（px），0 表示没在拖 */
  const [dragX, setDragX] = useState(0)
  const [dragging, setDragging] = useState(false)

  const rootRef = useRef<HTMLDivElement | null>(null)
  const dragRef = useRef({ startX: 0, startT: 0, moved: 0, active: false })

  // 换航次：回到第一页，避免停留在上一程的「动物」页
  useEffect(() => {
    setPage(0)
    setDir(1)
    setDragX(0)
  }, [voyage.n])

  const go = useCallback(
    (next: number) => {
      if (next < 0 || next >= PAGE_NAMES.length || next === page) return
      setDir(next > page ? 1 : -1)
      setPage(next)
      setDragX(0)
    },
    [page],
  )

  const next = useCallback(() => go(page + 1), [go, page])
  const prev = useCallback(() => go(page - 1), [go, page])

  /* ---------- 键盘：只在手册自己有焦点时响应，不劫持页面方向键 ---------- */
  const onKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        next()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        prev()
      } else if (e.key === 'Home') {
        e.preventDefault()
        go(0)
      } else if (e.key === 'End') {
        e.preventDefault()
        go(PAGE_NAMES.length - 1)
      }
    },
    [next, prev, go],
  )

  /* ---------- 指针拖拽：跟手 + 阈值判定 + 中断复位 ---------- */
  const onPointerDown = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    // 只处理主键；触摸与笔同样走这条路
    if (e.button !== 0) return
    dragRef.current = { startX: e.clientX, startT: performance.now(), moved: 0, active: true }
    setDragging(true)
  }, [])

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const d = dragRef.current
      if (!d.active) return
      const dx = e.clientX - d.startX
      d.moved = Math.abs(dx)
      if (d.moved < DRAG_SLOP) {
        setDragX(0)
        return
      }
      // 首/末页之外不允许继续拖出画面，给一个阻尼
      const atEdge = (page === 0 && dx > 0) || (page === PAGE_NAMES.length - 1 && dx < 0)
      setDragX(atEdge ? dx * 0.22 : dx)
      // 鼠标按住拖动时禁止选中文字
      e.preventDefault()
    },
    [page],
  )

  const endDrag = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const d = dragRef.current
      if (!d.active) return
      d.active = false
      setDragging(false)

      const dx = e.clientX - d.startX
      const dt = Math.max(1, performance.now() - d.startT)
      const width = rootRef.current?.clientWidth ?? 320
      const fast = Math.abs(dx) / dt > TURN_VELOCITY
      const far = Math.abs(dx) > width * TURN_RATIO

      if (d.moved >= DRAG_SLOP && (fast || far)) {
        if (dx < 0) next()
        else prev()
      }
      setDragX(0)
    },
    [next, prev],
  )

  // 指针被系统收走（来电、切窗口、手势冲突）：复位，不留半开状态
  const cancelDrag = useCallback(() => {
    dragRef.current.active = false
    setDragging(false)
    setDragX(0)
  }, [])

  // 拖过之后的那一下 click 不该被当成点击站点
  const onClickCapture = useCallback((e: ReactMouseEvent<HTMLDivElement>) => {
    if (dragRef.current.moved >= DRAG_SLOP) {
      e.preventDefault()
      e.stopPropagation()
      dragRef.current.moved = 0
    }
  }, [])

  const turnStyle =
    dragging && dragX !== 0 && !prefersReducedMotion()
      ? {
          transform: `translateX(${dragX}px) rotateY(${(-dragX / 18).toFixed(2)}deg)`,
          transition: 'none',
        }
      : undefined

  return (
    <section className="hb card" aria-label="航海手册">
      {/* 线装脊：四枚线眼均分脊高（缝线由 CSS 斜纹绘制，不占 DOM） */}
      <div className="hb__spine" aria-hidden="true">
        <span className="hb__eye" />
        <span className="hb__eye" />
        <span className="hb__eye" />
        <span className="hb__eye" />
      </div>

      <div
        className={'hb__body' + (dragging ? ' is-dragging' : '')}
        ref={rootRef}
        role="group"
        aria-roledescription="航海手册"
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={cancelDrag}
        onPointerLeave={cancelDrag}
        onClickCapture={onClickCapture}
      >
        <div className="hb__head">
          <b>航海手册</b>
          <span className="hb__tab" aria-hidden="true">
            {PAGE_NAMES[page]}
          </span>
        </div>

        {/* key 变化才重挂载：入场动画由 CSS 类名驱动，不需要手写过渡 */}
        <div
          key={`${voyage.n}-${page}`}
          className={
            'hb__page' + (dir === 1 ? ' hb__page--next' : ' hb__page--prev')
          }
          style={turnStyle}
          role="group"
          aria-label={`第 ${page + 1} 页，共 ${PAGE_NAMES.length} 页，${PAGE_NAMES[page]}`}
        >
          {page === 0 && <LegPage voyage={voyage} />}
          {page === 1 && (
            <StopsPage
              voyage={voyage}
              visited={visited}
              focus={focus}
              onSelectStop={onSelectStop}
            />
          )}
          {page === 2 && <EventsPage voyage={voyage} />}
          {page === 3 && (
            <AnimalsPage
              voyage={voyage}
              unlockedAnimals={unlockedAnimals}
              onSelectAnimal={onSelectAnimal}
            />
          )}
        </div>

        <div className="hb__foot">
          <button
            type="button"
            className="hb__nav"
            onClick={prev}
            disabled={page === 0}
            aria-label="上一页"
          >
            ◀ 上一页
          </button>
          <span className="hb__pager" aria-live="polite">
            第 {page + 1} / {PAGE_NAMES.length} 页
          </span>
          <button
            type="button"
            className="hb__nav"
            onClick={next}
            disabled={page === PAGE_NAMES.length - 1}
            aria-label="下一页"
          >
            下一页 ▶
          </button>
        </div>
      </div>

      {/* 右下折角：点一下翻下一页，视觉上像捏住书角 */}
      <button
        type="button"
        className="hb__corner"
        onClick={next}
        disabled={page === PAGE_NAMES.length - 1}
        aria-label="翻到下一页"
        tabIndex={-1}
      />
    </section>
  )
}

/* ============================================================
   第 1 页：航程
   ============================================================ */

function LegPage({ voyage }: { voyage: Voyage }): JSX.Element {
  return (
    <div className="hb-leg">
      <div className="dossier__top">
        <div className="dossier__num">{voyage.n}</div>
        <div>
          <div className="dossier__title">{voyage.title}</div>
          <div className="dossier__sub">
            {voyage.era} · {voyage.years}
          </div>
        </div>
      </div>

      <div className="dossier__depart">
        <div className="k">出发年份</div>
        <div className="v">{voyage.depart}</div>
        <div className="u">{voyage.scale}</div>
      </div>

      <p className="hb-note">{voyage.short}</p>

      <div className="chips">
        <span className="chip">{voyage.range}</span>
        <span className="chip chip--soft">{voyage.scale}</span>
      </div>

      {voyage.weather && (
        <div className="hb-sea" data-sea={voyage.weather.state}>
          <b className="hb-sea__label">{voyage.weather.label}</b>
          <span className="hb-sea__note">{voyage.weather.note}</span>
        </div>
      )}
    </div>
  )
}

/* ============================================================
   第 2 页：航线（点一站 → 地图上跟着走）
   ============================================================ */

function StopsPage({
  voyage,
  visited,
  focus,
  onSelectStop,
}: {
  voyage: Voyage
  visited: string[]
  focus: string | null
  onSelectStop: (id: string) => void
}): JSX.Element {
  return (
    <div className="hb-stops">
      {voyage.stops.map((id, i) => {
        const p = port(id)
        const seen = visited.includes(id)
        const cls = 'stop' + (seen ? ' is-visited' : '') + (focus === id ? ' is-here' : '')
        return (
          <button key={id} type="button" className={cls} onClick={() => onSelectStop(id)}>
            <span className="stop__dot">{seen ? '✓' : i + 1}</span>
            <span className="stop__name">{p.name}</span>
            {focus === id && <span className="stop__now">现在在这里</span>}
            <span className="stop__tag">{p.modern}</span>
          </button>
        )
      })}
    </div>
  )
}

/* ============================================================
   第 3 页：大事
   ============================================================ */

function EventsPage({ voyage }: { voyage: Voyage }): JSX.Element {
  return (
    <div className="hb-events">
      <ol className="events">
        {voyage.events.map((e, i) => (
          <li className="event" key={i}>
            <b>{i + 1}</b>
            <span>{e}</span>
          </li>
        ))}
      </ol>

      <details className="fact">
        <summary>史实档案</summary>
        <p>{voyage.fact}</p>
      </details>
    </div>
  )
}

/* ============================================================
   第 4 页：动物
   ============================================================ */

function AnimalsPage({
  voyage,
  unlockedAnimals,
  onSelectAnimal,
}: {
  voyage: Voyage
  unlockedAnimals: string[]
  onSelectAnimal: (id: string, unlocked: boolean) => void
}): JSX.Element {
  if (voyage.animals.length === 0) {
    return <p className="hb-note">这一程的船上没有带动物回来，下次就有了。</p>
  }

  return (
    <div className="hb-animals">
      <div className="dossier-animals__head">
        <b>远道动物</b>
        <span>点完航线可收入图鉴</span>
      </div>
      <div className="dossier-animals__list">
        {voyage.animals.map((va) => {
          const info = ANIMAL_MAP[va.id]
          if (!info) return null
          const open = unlockedAnimals.includes(va.id)
          const isRecord = va.confidence === 'record'
          return (
            <button
              key={va.id}
              type="button"
              className={'da-item' + (open ? ' is-unlocked' : ' is-locked')}
              onClick={() => onSelectAnimal(va.id, open)}
              aria-label={`${info.name}${info.alias ? `（明代称${info.alias}）` : ''}，${
                isRecord ? '史书明确记本程进贡' : '该时期来华方物'
              }：${va.note}`}
            >
              <span className="da-item__art">
                <Art
                  spec={{
                    id: 'animal.' + info.id,
                    figure: info.figure,
                    tone: info.tone,
                    accent: info.accent,
                    label: info.name.slice(0, 2),
                  }}
                  size={38}
                />
              </span>
              <span className="da-item__body">
                <span className="da-item__top">
                  <b>{info.name}</b>
                  {info.alias && <em>「{info.alias}」</em>}
                  <i className={'conf-tag ' + (isRecord ? 'conf-tag--record' : 'conf-tag--period')}>
                    {isRecord ? '史载本程' : '同期来华'}
                  </i>
                </span>
                <small className="da-item__note">{va.note}</small>
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
