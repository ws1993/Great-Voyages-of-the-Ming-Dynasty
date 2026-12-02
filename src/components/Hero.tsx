import { useEffect, useRef } from 'react'
import type { JSX } from 'react'
import { VOYAGES } from '../data/voyages'
import { BadgeArt, assetUrl } from '../lib/art'

/* ============================================================
   一、顶栏：作品标识 + 页头横幅/宝船 HUD + 进度读数 + 四个入口
   ============================================================ */

export function TopBar({
  stars,
  starTotal,
  badges,
  badgeTotal,
  animals,
  animalTotal,
  sound,
  onToggleSound,
  voyageN,
  voyageOpen,
  onToggleVoyage,
  onOpenCodex,
  onOpenTimeline,
  onOpenLog,
  onOpenAbout,
  motion,
  systemReducedMotion,
  onToggleMotion,
}: {
  stars: number
  starTotal: number
  badges: number
  badgeTotal: number
  animals: number
  animalTotal: number
  sound: boolean
  /** 当前航次（1–7），显示在「航次」按钮上 */
  voyageN: number
  /** 航次浮层是否展开 */
  voyageOpen: boolean
  onToggleVoyage: () => void
  /** 站内动效是否开启 */
  motion: boolean
  /** 系统是否要求减少动效（决定按钮上要不要给一句解释） */
  systemReducedMotion: boolean
  onToggleMotion: () => void
  onToggleSound: () => void
  onOpenCodex: () => void
  onOpenTimeline: () => void
  onOpenLog: () => void
  onOpenAbout: () => void
}): JSX.Element {
  const bannerUrl = assetUrl('hero.banner')

  return (
    <header className="hero hero--bar">
      {bannerUrl && (
        <img
          className="hero__banner"
          src={bannerUrl}
          alt=""
          aria-hidden="true"
          draggable={false}
        />
      )}

      <div className="hero__brand">
        <span className="hero__ship" aria-hidden="true">
          <img
            className="hero__logo"
            src="./favicon.svg"
            alt=""
            width={52}
            height={52}
            draggable={false}
          />
        </span>
        <div className="hero__id">
          <div className="hero__head">
            <span className="hero__kicker">小小航海家</span>
            <h1>郑和下西洋 <span>七次远航</span></h1>
          </div>
          <p className="hero__meta">1405—1433 · 二十八年 · 七下西洋</p>
        </div>
      </div>

      <div className="hero__side">
        <ul className="stats">
          {/* key 变化 = 重新挂载 = 数值弹跳动画重播一次，让「拿到了」看得见 */}
          <li className="stat">
            <b key={`s${stars}`} className="bump">
              {stars}
            </b>
            <span>/{starTotal}</span>
            <small>星星</small>
          </li>
          <li className="stat">
            <b key={`b${badges}`} className="bump">
              {badges}
            </b>
            <span>/{badgeTotal}</span>
            <small>徽章</small>
          </li>
          <li className="stat">
            <b key={`a${animals}`} className="bump">
              {animals}
            </b>
            <span>/{animalTotal}</span>
            <small>动物</small>
          </li>
        </ul>
        <div className="hero__actions">
          {/* 航次选择原来是页面底部一整条，常驻占掉一行高度；现在默认收进浮层 */}
          <button
            type="button"
            className={'btn btn--soft btn--voyage' + (voyageOpen ? ' is-open' : '')}
            onClick={onToggleVoyage}
            aria-expanded={voyageOpen}
            aria-controls="voyage-dock"
            title="换一程：选择第几次远航"
          >
            <span aria-hidden="true">⛵</span>第{voyageN}次航次▾
          </button>
          <button type="button" className="btn btn--soft" onClick={onOpenCodex}>
            图鉴
          </button>
          <button type="button" className="btn btn--soft" onClick={onOpenTimeline}>
            年表
          </button>
          <button type="button" className="btn btn--soft" onClick={onOpenLog}>
            日志
          </button>
          <button type="button" className="btn btn--soft" onClick={onOpenAbout}>
            关于
          </button>
          <button
            type="button"
            className={'sound-btn' + (sound ? '' : ' off')}
            onClick={onToggleSound}
            aria-pressed={sound}
          >
            {sound ? '♪ 音效开' : '♪ 音效关'}
          </button>
          <button
            type="button"
            className={'sound-btn' + (motion ? '' : ' off')}
            onClick={onToggleMotion}
            aria-pressed={motion}
            title={
              systemReducedMotion && !motion
                ? '你的系统开了「减少动效」，所以海浪和动物默认静止。点这里让它们动起来。'
                : motion
                  ? '海浪与海洋动物正在动'
                  : '海浪与海洋动物已静止'
            }
          >
            {motion ? '〜 动效开' : '〜 动效关'}
          </button>
        </div>
      </div>
    </header>
  )
}

/* ============================================================
   二、航次选择浮层（原底部常驻航次条）
   —— 常驻一整条会吃掉页面高度，改为默认隐藏、需要时呼出
      （顶栏「航次」按钮 / 键盘 V），点遮罩或 Esc 收起。
      收起时 DOM 里不留占位，高度完全还给地图。
   ============================================================ */

export function VoyageDock({
  open,
  current,
  onSelect,
  onClose,
  done,
}: {
  open: boolean
  current: number
  onSelect: (n: number) => void
  onClose: () => void
  done: Record<number, boolean>
}): JSX.Element | null {
  const panelRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    // 与 Modal 同一套约定：浮层开着时锁住背景滚动，关掉还原
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    // 焦点进面板：键盘用户 Tab 就能依次走完 7 个航次
    panelRef.current?.focus()
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="voyage-dock" onClick={onClose}>
      <div
        id="voyage-dock"
        ref={panelRef}
        className="voyage-dock__panel"
        role="dialog"
        aria-modal="true"
        aria-label="选择航次"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="voyage-dock__head">
          <h2>选择航次</h2>
          <span className="voyage-dock__hint">按 V 呼出 · Esc 收起</span>
          <button
            type="button"
            className="voyage-dock__close"
            onClick={onClose}
            aria-label="收起航次选择"
          >
            ✕
          </button>
        </div>
        {/* 图例：一句话说明「每程都有一枚徽章，灰色的是还没点亮」 */}
        <p className="vlegend">
          <span aria-hidden="true">✦</span>
          每程都有一枚徽章，点亮的会打上 ✓ 角标；灰色的还没拿到
        </p>
        <div className="vbtns">
          {VOYAGES.map((v) => {
            const isOn = v.n === current
            const isDone = !!done[v.n]
            return (
              <button
                key={v.n}
                type="button"
                className={'vbtn' + (isOn ? ' on' : '') + (isDone ? ' done' : '')}
                data-n={v.n}
                aria-current={isOn}
                aria-label={`第 ${v.n} 次远航 ${v.years} · 徽章「${v.badge.name}」${
                  isDone ? '已点亮' : '还没点亮'
                }`}
                onClick={() => onSelect(v.n)}
              >
                <span className="vn">第{v.n}次</span>
                <span className="vy">{v.years}</span>
                {/* 这一程的徽章：拿到前是灰的，拿到后上色 */}
                <span className="vbadge" aria-hidden="true">
                  <BadgeArt icon={v.badge.icon} size={26} />
                </span>
                <span className="vbname">{v.badge.name}</span>
                <span className="badge-dot" aria-hidden="true">
                  ✓
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
